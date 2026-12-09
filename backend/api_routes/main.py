"""Main API routes"""
from fastapi import APIRouter, Request, Response, HTTPException
from fastapi.responses import FileResponse
from datetime import datetime
import os

router = APIRouter()


def _map_task_status(backend_status: str) -> str:
    """Map backend task status to frontend expected status"""
    mapping = {
        "pending": "queued",
        "assigned": "waiting",
        "in_progress": "working",
        "delivered": "review",
        "under_review": "review",
        "approved": "done",
        "rejected": "rejected",
        "needs_revision": "working",
        "failed": "error",
    }
    return mapping.get(backend_status, backend_status)


def _map_agent_status(backend_status: str) -> str:
    """Map backend agent status to frontend expected status"""
    mapping = {
        "idle": "idle",
        "working": "working",
        "coffee_break": "coffee",
        "paused": "idle",
    }
    return mapping.get(backend_status, backend_status)


def _transform_task_for_frontend(task: dict) -> dict:
    """Transform backend task dict to frontend expected format"""
    frontend_status = _map_task_status(task.get("status", "pending"))
    return {
        "id": task.get("id"),
        "agent": task.get("agent_id"),
        "title": task.get("title"),
        "status": frontend_status,
        "ts": task.get("created_at"),
        "finished": task.get("delivered_at") or task.get("reviewed_at"),
        "project": task.get("project_slug"),
        "output": task.get("output"),
        "files": task.get("meta", {}).get("files", []),
        "review": {
            "approved": task.get("status") == "approved",
            "feedback": task.get("review_feedback", ""),
            "score": task.get("review_score"),
        } if task.get("status") in ("approved", "rejected", "under_review") else None,
        "revision": task.get("revision_of"),
        "hidden": False,
        "meta": {
            "via": task.get("meta", {}).get("via"),
            "kind": task.get("kind"),
        },
    }


def _transform_agent_for_frontend(agent: dict) -> dict:
    """Transform backend agent dict to frontend expected format"""
    return {
        "id": agent.get("id"),
        "name": agent.get("name"),
        "role": agent.get("role"),
        "team": agent.get("team"),
        "status": _map_agent_status(agent.get("status", "idle")),
        "current_task_id": agent.get("current_task_id"),
    }


@router.get("/")
async def index(request: Request):
    """Serve the main UI"""
    static_dir = request.app.state.static_dir
    return FileResponse(os.path.join(static_dir, "index.html"))


@router.get("/api/state")
async def get_state(request: Request, since: int = 0):
    """Get current office state"""
    agent_manager = request.app.state.agent_manager
    general_manager = request.app.state.general_manager

    if not agent_manager:
        return {"error": "Not initialized"}

    agents = agent_manager.list_agents()
    tasks = list(agent_manager.tasks.values())

    filtered_tasks = [t.to_dict() for t in tasks if t.updated_at.timestamp() > since]

    transformed_agents = [_transform_agent_for_frontend(a) for a in agents]
    transformed_tasks = [_transform_task_for_frontend(t) for t in filtered_tasks]

    event_id = int(datetime.now().timestamp() * 1000)

    events = []
    for task in filtered_tasks:
        events.append({
            "id": event_id,
            "type": "task_update",
            "task": _transform_task_for_frontend(task),
            "timestamp": int(task.get("updated_at", datetime.now()).timestamp() if isinstance(task.get("updated_at"), str) else datetime.now().timestamp()),
        })
        event_id += 1

    return {
        "agents": transformed_agents,
        "tasks": transformed_tasks,
        "events": events,
        "event_id": event_id,
        "timestamp": int(datetime.now().timestamp()),
    }


@router.get("/api/board")
async def get_board(request: Request):
    """Get board data for Kanban and Calendar views"""
    agent_manager = request.app.state.agent_manager
    project_storage = request.app.state.project_storage

    if not agent_manager or not project_storage:
        raise HTTPException(status_code=503, detail="Not initialized")

    from ..models.task import TaskStatus

    tasks = list(agent_manager.tasks.values())
    projects = project_storage.list_projects()

    transformed_tasks = [_transform_task_for_frontend(t.to_dict()) for t in tasks]

    transformed_projects = []
    for project in projects:
        project_tasks = [t for t in transformed_tasks if t.get("project") == project.get("slug")]
        transformed_projects.append({
            "slug": project.get("slug"),
            "name": project.get("name"),
            "description": project.get("description"),
            "url": project.get("url"),
            "tasks": len(project_tasks),
            "counts": {
                "queued": len([t for t in project_tasks if t.get("status") == "queued"]),
                "working": len([t for t in project_tasks if t.get("status") == "working"]),
                "review": len([t for t in project_tasks if t.get("status") == "review"]),
                "done": len([t for t in project_tasks if t.get("status") == "done"]),
                "rejected": len([t for t in project_tasks if t.get("status") == "rejected"]),
            },
            "created_at": project.get("created_at"),
            "updated_at": project.get("updated_at"),
        })

    return {
        "tasks": transformed_tasks,
        "projects": transformed_projects,
        "timestamp": int(datetime.now().timestamp()),
    }


@router.get("/api/agents/{agent_id}/chat")
async def get_agent_chat(agent_id: str, request: Request, limit: int = 50):
    """Get chat history for an agent."""
    agent_manager = request.app.state.agent_manager
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")

    agent = agent_manager.get_agent(agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")

    return agent_manager.get_chat_history(agent_id, limit)


@router.post("/api/agents/{agent_id}/chat")
async def send_agent_chat(agent_id: str, request: Request):
    """Send a message to an agent (chat task)."""
    agent_manager = request.app.state.agent_manager
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")

    agent = agent_manager.get_agent(agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")

    body = await request.json()
    text = body.get("text", "").strip()
    if not text:
        raise HTTPException(status_code=400, detail="Message text is required")

    task = await agent_manager.assign_task(
        agent_id=agent_id,
        kind="chat",
        title=f"Chat: {text[:50]}",
        text=text,
    )

    if not task:
        raise HTTPException(status_code=400, detail="Could not create chat task")

    return task.to_dict()


@router.post("/api/agents/{agent_id}/chat/stream")
async def stream_agent_chat(agent_id: str, request: Request):
    """Stream a chat response from an agent using Server-Sent Events."""
    from fastapi.responses import StreamingResponse
    import json

    agent_manager = request.app.state.agent_manager
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")

    agent = agent_manager.get_agent(agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")

    body = await request.json()
    text = body.get("text", "").strip()
    if not text:
        raise HTTPException(status_code=400, detail="Message text is required")

    async def event_generator():
        try:
            provider = await agent_manager._get_agent_provider(agent)
            if not provider:
                yield f"data: {json.dumps({'error': 'No AI provider configured'})}\n\n"
                return

            system_prompt = agent.personality
            if agent_manager.settings.brand_profile:
                system_prompt += f"\n\nBrand Profile: {agent_manager.settings.brand_profile}"

            history = agent_manager._get_chat_history(agent.id, limit=12)
            messages = history + [{"role": "user", "content": text}]

            async for chunk in provider.stream_chat(
                system=system_prompt,
                messages=messages,
                max_tokens=2000,
                temperature=0.7,
            ):
                yield f"data: {json.dumps({'content': chunk})}\n\n"

            agent_manager._add_chat_message(agent.id, "user", text)
            agent_manager._add_chat_message(agent.id, "assistant", "")

        except Exception as e:
            yield f"data: {json.dumps({'error': str(e)})}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )