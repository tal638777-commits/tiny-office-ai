"""Task models for Tiny Office"""
from enum import Enum
from dataclasses import dataclass, field
from typing import Optional, Dict, Any, List
from datetime import datetime


class TaskStatus(str, Enum):
    PENDING = "pending"
    ASSIGNED = "assigned"
    IN_PROGRESS = "in_progress"
    DELIVERED = "delivered"
    UNDER_REVIEW = "under_review"
    APPROVED = "approved"
    REJECTED = "rejected"
    NEEDS_REVISION = "needs_revision"
    FAILED = "failed"


class TaskKind(str, Enum):
    ROUTINE = "routine"
    FIX = "fix"
    REVIEW = "review"
    CHORE = "chore"
    COLLABORATION = "collaboration"
    SUBTASK = "subtask"
    CHAT = "chat"


@dataclass
class Task:
    id: int
    agent_id: str
    kind: TaskKind
    title: str
    text: str
    project_slug: Optional[str] = None
    status: TaskStatus = TaskStatus.PENDING
    assigned_at: Optional[datetime] = None
    started_at: Optional[datetime] = None
    delivered_at: Optional[datetime] = None
    reviewed_at: Optional[datetime] = None
    output: Optional[str] = None
    review_score: Optional[int] = None
    review_feedback: Optional[str] = None
    revision_of: Optional[int] = None
    parent_task_id: Optional[int] = None
    subtask_ids: List[int] = field(default_factory=list)
    meta: Dict[str, Any] = field(default_factory=dict)
    created_at: datetime = field(default_factory=datetime.now)
    updated_at: datetime = field(default_factory=datetime.now)

    api_calls: int = 0
    prompt_tokens: int = 0
    completion_tokens: int = 0
    estimated_cost: float = 0.0

    execution_attempts: int = 0
    max_retries: int = 3
    lease_expires_at: Optional[datetime] = None
    claimed_by: Optional[str] = None
    claimed_at: Optional[datetime] = None
    current_stage: Optional[str] = None
    progress_checkpoints: List[Dict[str, Any]] = field(default_factory=list)
    error_details: Optional[str] = None

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "agent_id": self.agent_id,
            "kind": self.kind.value,
            "title": self.title,
            "text": self.text,
            "project_slug": self.project_slug,
            "status": self.status.value,
            "assigned_at": self.assigned_at.isoformat() if self.assigned_at else None,
            "started_at": self.started_at.isoformat() if self.started_at else None,
            "delivered_at": self.delivered_at.isoformat() if self.delivered_at else None,
            "reviewed_at": self.reviewed_at.isoformat() if self.reviewed_at else None,
            "output": self.output,
            "review_score": self.review_score,
            "review_feedback": self.review_feedback,
            "revision_of": self.revision_of,
            "parent_task_id": self.parent_task_id,
            "subtask_ids": self.subtask_ids,
            "meta": self.meta,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat(),
            "api_calls": self.api_calls,
            "prompt_tokens": self.prompt_tokens,
            "completion_tokens": self.completion_tokens,
            "estimated_cost": self.estimated_cost,
            "execution_attempts": self.execution_attempts,
            "max_retries": self.max_retries,
            "lease_expires_at": self.lease_expires_at.isoformat() if self.lease_expires_at else None,
            "claimed_by": self.claimed_by,
            "claimed_at": self.claimed_at.isoformat() if self.claimed_at else None,
            "current_stage": self.current_stage,
            "progress_checkpoints": self.progress_checkpoints,
            "error_details": self.error_details,
        }

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "Task":
        task = cls(
            id=data["id"],
            agent_id=data["agent_id"],
            kind=TaskKind(data["kind"]),
            title=data["title"],
            text=data["text"],
            project_slug=data.get("project_slug"),
            status=TaskStatus(data.get("status", "pending")),
            meta=data.get("meta", {}),
            subtask_ids=data.get("subtask_ids", []),
            revision_of=data.get("revision_of"),
            parent_task_id=data.get("parent_task_id"),
            output=data.get("output"),
            review_score=data.get("review_score"),
            review_feedback=data.get("review_feedback"),
            api_calls=data.get("api_calls", 0),
            prompt_tokens=data.get("prompt_tokens", 0),
            completion_tokens=data.get("completion_tokens", 0),
            estimated_cost=data.get("estimated_cost", 0.0),
            execution_attempts=data.get("execution_attempts", 0),
            max_retries=data.get("max_retries", 3),
            lease_expires_at=datetime.fromisoformat(data["lease_expires_at"]) if data.get("lease_expires_at") else None,
            claimed_by=data.get("claimed_by"),
            claimed_at=datetime.fromisoformat(data["claimed_at"]) if data.get("claimed_at") else None,
            current_stage=data.get("current_stage"),
            progress_checkpoints=data.get("progress_checkpoints", []),
            error_details=data.get("error_details"),
        )
        for field_name in ["assigned_at", "started_at", "delivered_at", "reviewed_at", "created_at", "updated_at"]:
            if data.get(field_name):
                setattr(task, field_name, datetime.fromisoformat(data[field_name]))
        return task