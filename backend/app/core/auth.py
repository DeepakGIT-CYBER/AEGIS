from typing import Callable, Optional
from fastapi import Depends, Header, HTTPException, status
from app.schemas.governance import ALLOWED_ROLES, ActorContext


def get_actor_context(
    x_actor_id: Optional[str] = Header(default=None, alias="X-Actor-Id"),
    x_actor_role: Optional[str] = Header(default=None, alias="X-Actor-Role"),
) -> ActorContext:
    if not x_actor_id or not x_actor_role:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": "UNAUTHENTICATED", "message": "Actor identity and role headers are required."},
        )
    if x_actor_role not in ALLOWED_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": "INVALID_ROLE", "message": "Role is not permitted."},
        )
    return ActorContext(user_id=x_actor_id.strip(), role=x_actor_role.strip())


def require_roles(*allowed: str) -> Callable:
    def _check(actor: ActorContext = Depends(get_actor_context)) -> ActorContext:
        if actor.role not in allowed:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={"code": "FORBIDDEN", "message": "Insufficient role permissions for this action."},
            )
        return actor

    return _check
