"""Authentication utilities for Tiny Office."""
from passlib.context import CryptContext
import jwt
import os
import secrets
from datetime import datetime, timezone, timedelta
from fastapi import HTTPException, Request, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24  # 24 hours

security = HTTPBearer(auto_error=False)

# In-memory revoked token store (jti -> expiry). In production with multiple
# workers this should be backed by Redis/Supabase.
_revoked_tokens: dict[str, float] = {}


def _get_jwt_secret() -> str:
    """Return the JWT secret, raising a clear error if not configured."""
    secret = os.getenv("JWT_SECRET")
    if not secret:
        raise RuntimeError("JWT_SECRET environment variable is required for authentication")
    return secret


def _token_jti(token: str) -> str | None:
    """Extract the JTI (unique identifier) from a JWT token without verification."""
    try:
        payload = jwt.decode(token, options={"verify_signature": False})
        return payload.get("jti")
    except jwt.PyJWTError:
        return None


def revoke_token(token: str) -> None:
    """Add a token to the revocation list."""
    jti = _token_jti(token)
    if jti:
        try:
            payload = jwt.decode(token, options={"verify_signature": False})
            exp = payload.get("exp", 0)
            _revoked_tokens[jti] = exp
        except jwt.PyJWTError:
            pass


def is_token_revoked(token: str) -> bool:
    """Check if a token has been revoked."""
    jti = _token_jti(token)
    if not jti:
        return False
    return jti in _revoked_tokens


def cleanup_revoked_tokens() -> None:
    """Remove expired tokens from the revocation list."""
    now = datetime.now(timezone.utc).timestamp()
    expired = [jti for jti, exp in _revoked_tokens.items() if exp < now]
    for jti in expired:
        del _revoked_tokens[jti]


def hash_password(password: str) -> str:
    """Hash a password using bcrypt."""
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a password against its hash."""
    return pwd_context.verify(plain_password, hashed_password)


def create_access_token(data: dict, expires_delta: timedelta | None = None) -> str:
    """Create a JWT access token with a unique JTI for revocation support."""
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire, "jti": secrets.token_urlsafe(16)})
    encoded_jwt = jwt.encode(to_encode, _get_jwt_secret(), algorithm=JWT_ALGORITHM)
    return encoded_jwt


def decode_token(token: str) -> dict | None:
    """Decode and verify a JWT token, checking revocation."""
    try:
        payload = jwt.decode(token, _get_jwt_secret(), algorithms=[JWT_ALGORITHM])
    except jwt.PyJWTError:
        return None
    if is_token_revoked(token):
        return None
    return payload


async def get_current_user(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(security),
) -> dict | None:
    """Get the current authenticated user from the JWT token."""
    if not credentials:
        return None
    try:
        payload = jwt.decode(credentials.credentials, _get_jwt_secret(), algorithms=[JWT_ALGORITHM])
    except jwt.PyJWTError:
        return None
    if is_token_revoked(credentials.credentials):
        return None
    return payload


async def require_admin(
    request: Request,
    current_user: dict | None = Depends(get_current_user),
) -> bool:
    """Dependency to require admin access. Returns True if authorized."""
    if not current_user:
        raise HTTPException(status_code=401, detail="Authentication required")
    if current_user.get("sub") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return True