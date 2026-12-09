"""Projects API routes"""
import re
import subprocess
import sys
import os
import posixpath
from datetime import datetime, timezone
from pathlib import Path
from fastapi import APIRouter, HTTPException, Depends, Request, UploadFile, File
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel
from typing import Optional, Dict, Any, List

from ..auth import require_admin
from ..storage.project_storage import ProjectStorage

router = APIRouter()


class ProjectCreate(BaseModel):
    name: str
    description: str = ""
    url: str = ""


@router.get("/api/projects")
async def list_projects(request: Request):
    project_storage = request.app.state.project_storage
    if not project_storage:
        raise HTTPException(status_code=503, detail="Not initialized")

    return project_storage.list_projects()


@router.get("/api/projects/{slug}")
async def get_project(slug: str, request: Request):
    project_storage = request.app.state.project_storage
    if not project_storage:
        raise HTTPException(status_code=503, detail="Not initialized")

    project = project_storage.load_project(slug)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    return project.to_dict()


@router.post("/api/projects")
async def create_project(project_data: ProjectCreate, request: Request, _: bool = Depends(require_admin)):
    project_storage = request.app.state.project_storage
    agent_manager = request.app.state.agent_manager
    if not project_storage or not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")

    slug = re.sub(r'[^a-z0-9]+', '-', project_data.name.lower()).strip('-')

    existing = project_storage.load_project(slug)
    if existing:
        raise HTTPException(status_code=400, detail="Project slug already exists")

    from ..models.project import Project
    project = Project(
        slug=slug,
        name=project_data.name,
        description=project_data.description,
        url=project_data.url,
    )

    if project_storage.save_project(project):
        if agent_manager:
            await agent_manager.assign_task(
                agent_id="ollie",
                kind="chore",
                title=f"Set up project: {project_data.name}",
                text=f"Initialize project folder structure for '{project_data.name}'",
                project_slug=slug,
            )

    return project.to_dict()


@router.patch("/api/projects/{slug}")
async def update_project(slug: str, updates: Dict[str, Any], request: Request, _: bool = Depends(require_admin)):
    project_storage = request.app.state.project_storage
    if not project_storage:
        raise HTTPException(status_code=503, detail="Not initialized")

    project = project_storage.load_project(slug)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    for key, value in updates.items():
        if hasattr(project, key) and key not in ("slug", "created_at"):
            setattr(project, key, value)

    project.updated_at = datetime.now(timezone.utc)
    project_storage.save_project(project)

    return project.to_dict()


@router.delete("/api/projects/{slug}")
async def delete_project(slug: str, request: Request, _: bool = Depends(require_admin)):
    """Delete a project folder."""
    project_storage = request.app.state.project_storage
    if not project_storage:
        raise HTTPException(status_code=503, detail="Not initialized")

    if not project_storage.delete_project(slug):
        raise HTTPException(status_code=404, detail="Project not found")

    return {"success": True}


@router.get("/api/projects/{slug}/files")
async def list_project_files(request: Request, slug: str, limit: int = 400):
    project_storage = request.app.state.project_storage
    if not project_storage:
        raise HTTPException(status_code=503, detail="Not initialized")

    tree = project_storage.get_file_tree(slug, limit)
    return tree


@router.get("/api/projects/{slug}/file")
async def get_project_file(request: Request, slug: str, path: str):
    project_storage = request.app.state.project_storage
    if not project_storage:
        raise HTTPException(status_code=503, detail="Not initialized")

    content = project_storage.get_project_file(slug, path)
    if content is None:
        raise HTTPException(status_code=404, detail="File not found")

    return {"content": content}


def _validate_project_file_path(rel_path: str) -> str:
    """Validate and normalize a relative file path to prevent path traversal."""
    normalized = posixpath.normpath(rel_path)
    if normalized.startswith("/") or normalized.startswith("\\\\"):
        raise HTTPException(status_code=400, detail="Absolute paths not allowed")
    if ".." in normalized.split("/"):
        raise HTTPException(status_code=400, detail="Path traversal not allowed")
    if "\\x00" in normalized:
        raise HTTPException(status_code=400, detail="Null bytes not allowed")
    return normalized


@router.post("/api/projects/{slug}/upload")
async def upload_project_file(
    slug: str,
    request: Request,
    file: UploadFile = File(...),
    path: str = "",
    _: bool = Depends(require_admin),
):
    """Upload a file to a project with path traversal protection."""
    project_storage = request.app.state.project_storage
    if not project_storage:
        raise HTTPException(status_code=503, detail="Not initialized")

    project = project_storage.load_project(slug)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    safe_path = _validate_project_file_path(path or file.filename)
    project_path = project_storage.projects_dir / slug
    file_path = project_path / safe_path

    resolved = file_path.resolve()
    if not str(resolved).startswith(str(project_path.resolve())):
        raise HTTPException(status_code=400, detail="File path escapes project directory")

    content = await file.read()
    if len(content) > 25 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File too large (max 25 MB)")

    file_path.parent.mkdir(parents=True, exist_ok=True)
    file_path.write_bytes(content)

    from ..models.project import ProjectFile
    project.files[safe_path] = ProjectFile(
        path=safe_path,
        content=content.decode("utf-8", errors="replace"),
        size=len(content),
    )
    project.updated_at = datetime.now(timezone.utc)
    project_storage.save_project(project)

    return {"success": True, "path": safe_path, "size": len(content)}


@router.get("/api/projects/{slug}/download")
async def download_project_file(
    slug: str,
    path: str,
    request: Request,
    _: bool = Depends(require_admin),
):
    """Download a file from a project with path traversal protection."""
    project_storage = request.app.state.project_storage
    if not project_storage:
        raise HTTPException(status_code=503, detail="Not initialized")

    project = project_storage.load_project(slug)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    safe_path = _validate_project_file_path(path)
    project_path = project_storage.projects_dir / slug
    file_path = project_path / safe_path

    resolved = file_path.resolve()
    if not str(resolved).startswith(str(project_path.resolve())):
        raise HTTPException(status_code=400, detail="File path escapes project directory")

    if not file_path.exists() or not file_path.is_file():
        raise HTTPException(status_code=404, detail="File not found")

    return FileResponse(
        path=str(file_path),
        filename=file_path.name,
        media_type="application/octet-stream",
    )


@router.delete("/api/projects/{slug}/file")
async def delete_project_file(
    slug: str,
    path: str,
    request: Request,
    _: bool = Depends(require_admin),
):
    """Delete a file from a project with path traversal protection."""
    project_storage = request.app.state.project_storage
    if not project_storage:
        raise HTTPException(status_code=503, detail="Not initialized")

    project = project_storage.load_project(slug)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    safe_path = _validate_project_file_path(path)
    project_path = project_storage.projects_dir / slug
    file_path = project_path / safe_path

    resolved = file_path.resolve()
    if not str(resolved).startswith(str(project_path.resolve())):
        raise HTTPException(status_code=400, detail="File path escapes project directory")

    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found")

    file_path.unlink()

    if safe_path in project.files:
        del project.files[safe_path]
    project.updated_at = datetime.now(timezone.utc)
    project_storage.save_project(project)

    return {"success": True}