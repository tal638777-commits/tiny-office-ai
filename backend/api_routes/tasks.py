"""Tasks API routes"""
from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from typing import Optional, Dict, Any, List

router = APIRouter()


class TaskCreate(BaseModel):
    agent_id: str
    kind: str
    title: str
    text: str
    project_slug: Optional[str] = None
    meta: Optional[Dict[str, Any]] = None


@router.get("/api/tasks")
async def list_tasks(request: Request, agent_id: Optional[str] = None, status: Optional[str] = None, limit: int = 100):
    agent_manager = request.app.state.agent_manager
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")

    tasks = list(agent_manager.tasks.values())

    if agent_id:
        tasks = [t for t in tasks if t.agent_id == agent_id]
    if status:
        from ..models.task import TaskStatus
        tasks = [t for t in tasks if t.status.value == status]

    tasks.sort(key=lambda t: t.created_at, reverse=True)

    return [t.to_dict() for t in tasks[:limit]]


@router.get("/api/tasks/{task_id}")
async def get_task(task_id: int, request: Request):
    agent_manager = request.app.state.agent_manager
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")

    task = agent_manager.get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    return task.to_dict()


@router.post("/api/tasks")
async def create_task(task_data: TaskCreate, request: Request):
    agent_manager = request.app.state.agent_manager
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")

    from ..models.task import TaskKind, TaskStatus

    try:
        kind = TaskKind(task_data.kind)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid task kind")

    task = await agent_manager.assign_task(
        agent_id=task_data.agent_id,
        kind=kind,
        title=task_data.title,
        text=task_data.text,
        project_slug=task_data.project_slug,
        **(task_data.meta or {}),
    )

    if not task:
        raise HTTPException(status_code=400, detail="Could not assign task")

    return task.to_dict()


@router.post("/api/tasks/{task_id}/approve")
async def approve_task(task_id: int, request: Request):
    agent_manager = request.app.state.agent_manager
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")

    task = agent_manager.get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    from ..models.task import TaskStatus
    task.status = TaskStatus.APPROVED
    task.updated_at = datetime.now(timezone.utc)

    await agent_manager._emit_event("task_approved", task.to_dict())

    return task.to_dict()


@router.post("/api/tasks/{task_id}/reject")
async def reject_task(request: Request, task_id: int, feedback: str = ""):
    agent_manager = request.app.state.agent_manager
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")

    task = agent_manager.get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    from ..models.task import TaskStatus, TaskKind
    task.status = TaskStatus.REJECTED
    task.review_feedback = feedback
    task.updated_at = datetime.now(timezone.utc)

    revision = await agent_manager.assign_task(
        agent_id=task.agent_id,
        kind=TaskKind.FIX,
        title=f"Fix: {task.title}",
        text=f"Revision needed: {feedback}\n\nPrevious output: {task.output}",
        project_slug=task.project_slug,
        revision_of=task.id,
    )

    task.status = TaskStatus.NEEDS_REVISION
    task.revision_of = revision.id if revision else None

    return task.to_dict()


@router.get("/api/tasks/{task_id}/subtasks")
async def get_subtasks(task_id: int, request: Request):
    agent_manager = request.app.state.agent_manager
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")

    task = agent_manager.get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    subtasks = []
    for subtask_id in task.subtask_ids:
        subtask = agent_manager.get_task(subtask_id)
        if subtask:
            subtasks.append(subtask.to_dict())

    return subtasks


class TaskClaimRequest(BaseModel):
    worker_id: str
    lease_seconds: Optional[int] = None


@router.post("/api/tasks/{task_id}/claim")
async def claim_task(task_id: int, data: TaskClaimRequest, request: Request):
    """Atomically claim a task for execution with a lease."""
    agent_manager = request.app.state.agent_manager
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")

    task = await agent_manager.claim_task(
        task_id=task_id,
        worker_id=data.worker_id,
        lease_seconds=data.lease_seconds or 300,
    )
    if not task:
        raise HTTPException(status_code=409, detail="Task could not be claimed (already claimed or not claimable)")
    return task.to_dict()


@router.post("/api/tasks/{task_id}/release")
async def release_task(task_id: int, request: Request):
    """Release a task lease."""
    agent_manager = request.app.state.agent_manager
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")

    success = agent_manager.release_task_lease(task_id)
    if not success:
        raise HTTPException(status_code=404, detail="Task not found")
    return {"success": True}


@router.post("/api/tasks/recover-expired")
async def recover_expired_leases(request: Request):
    """Recover tasks with expired leases (called on worker restart)."""
    agent_manager = request.app.state.agent_manager
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")

    recovered = agent_manager.recover_expired_leases()
    return {
        "recovered": len(recovered),
        "tasks": [t.to_dict() for t in recovered],
    }


@router.get("/api/tasks/{task_id}/timeout")
async def check_task_timeout(task_id: int, request: Request):
    """Check if a task has exceeded its timeout."""
    agent_manager = request.app.state.agent_manager
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")

    task = agent_manager.get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    return {"timeout": agent_manager.is_task_timeout(task)}