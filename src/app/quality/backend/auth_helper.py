import os
from typing import Any

import jwt
import requests
from fastapi import Header, Depends, HTTPException

AUTH_SECRET_KEY = os.getenv("JWT_SECRET", "super-secret-jwt-key-change-this-in-production")
AUTH_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")

# start_all.py / docker-compose içinde AUTH_SERVICE_URL set ediliyor
AUTH_SERVICE_URL = os.getenv("AUTH_SERVICE_URL", "http://backend:5006")


def _norm_role(role: str | None) -> str:
    if not role:
        return ""
    r = role.strip().lower()

    # TR -> EN map
    if r in {"çalışan", "calisan", "employee"}:
        return "employee"
    if r in {"yönetici", "yonetici", "manager"}:
        return "manager"
    if r in {"admin", "administrator", "yönetici(admin)", "yonetici(admin)"}:
        return "admin"

    return r


def decode_token(token: str) -> dict[str, Any]:
    try:
        return jwt.decode(token, AUTH_SECRET_KEY, algorithms=[AUTH_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")


def get_current_user(authorization: str = Header(None)) -> dict[str, Any]:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")

    token = authorization.replace("Bearer ", "", 1).strip()
    payload = decode_token(token)

    # Prefer source of truth: auth service /auth/me
    try:
        resp = requests.get(
            f"{AUTH_SERVICE_URL}/auth/me",
            headers={"Authorization": f"Bearer {token}"},
            timeout=3,
        )
        if resp.status_code == 200:
            return resp.json()
    except Exception:
        pass

    # Fallback: token payload
    return {
        "id": payload.get("sub"),
        "email": payload.get("email"),
        "role": payload.get("role"),
        "is_superuser": payload.get("is_superuser", False),
    }


def require_role(required_roles):
    def role_checker(user=Depends(get_current_user)):
        roles = [required_roles] if isinstance(required_roles, str) else list(required_roles)
        allowed = {_norm_role(r) for r in roles}

        user_role = _norm_role(user.get("role"))
        is_superuser = bool(user.get("is_superuser", False))

        # superuser override
        if is_superuser:
            return user

        if user_role in allowed:
            return user

        raise HTTPException(status_code=403, detail="Insufficient role")

    return role_checker