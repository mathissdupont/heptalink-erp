# src/app/personnel/backend/auth_deps_flask.py
import os
from functools import wraps

import jwt
import requests
from flask import request, jsonify

AUTH_SECRET_KEY = os.getenv("JWT_SECRET", "super-secret-jwt-key-change-this-in-production")
AUTH_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")

# Docker içinde servis adıyla (compose env'inde de bu var)
AUTH_SERVICE_URL = os.getenv("AUTH_SERVICE_URL", "http://backend:5006")

# Role normalize (TR/EN/Case farkları yüzünden)
def _norm_role(role: str | None) -> str:
    if not role:
        return ""
    r = role.strip().lower()
    # türkçe varyasyonları mapleyelim
    if r in {"yönetici", "yonetici"}:
        return "manager"
    if r in {"çalışan", "calisan"}:
        return "employee"
    if r == "admin":
        return "admin"
    if r == "manager":
        return "manager"
    if r == "employee":
        return "employee"
    return r  # bilinmeyen rol aynen kalsın

def _decode_token(token: str) -> dict:
    return jwt.decode(token, AUTH_SECRET_KEY, algorithms=[AUTH_ALGORITHM])

def _get_current_user_from_token(token: str) -> dict:
    # İstersen sadece JWT decode ile de biter; ama /auth/me ile aktif mi + güncel rol alıyoruz
    try:
        r = requests.get(
            f"{AUTH_SERVICE_URL}/auth/me",
            headers={"Authorization": f"Bearer {token}"},
            timeout=3,
        )
        if r.status_code != 200:
            raise Exception("auth/me non-200")
        return r.json()
    except Exception:
        # auth servise gidemezsek decode payload'a düş
        payload = _decode_token(token)
        return {
            "id": payload.get("sub"),
            "email": payload.get("email"),
            "role": payload.get("role"),
            "is_superuser": payload.get("is_superuser", False),
        }

def require_role(roles):
    """
    Flask decorator.
    usage:
      @require_role(["employee", "manager", "admin"])
      def my_route(): ...
    """
    if isinstance(roles, str):
        roles = [roles]

    allowed = {_norm_role(x) for x in roles}

    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            auth = request.headers.get("Authorization", "")
            if not auth.startswith("Bearer "):
                return jsonify({"detail": "Not authenticated"}), 401

            token = auth.replace("Bearer ", "").strip()
            try:
                # token valid mi?
                _decode_token(token)
            except jwt.ExpiredSignatureError:
                return jsonify({"detail": "Token expired"}), 401
            except jwt.InvalidTokenError:
                return jsonify({"detail": "Invalid token"}), 401
            except Exception:
                return jsonify({"detail": "Invalid token"}), 401

            user = _get_current_user_from_token(token)
            user_role = _norm_role(user.get("role"))
            is_super = bool(user.get("is_superuser", False))

            # admin override
            if is_super:
                return fn(*args, **kwargs)

            if user_role not in allowed:
                return jsonify({"detail": "Insufficient role"}), 403

            # İstersen user'ı request context'e koyabiliriz
            request.current_user = user
            return fn(*args, **kwargs)

        return wrapper
    return decorator
