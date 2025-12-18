from fastapi import Depends, Header, HTTPException
import os, jwt, requests

AUTH_SECRET_KEY = os.getenv("JWT_SECRET", "super-secret-jwt-key-change-this-in-production")
AUTH_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
AUTH_SERVICE_URL = os.getenv("AUTH_SERVICE_URL", "http://localhost:5006")

def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, AUTH_SECRET_KEY, algorithms=[AUTH_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

def get_current_user(authorization: str = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")

    token = authorization.replace("Bearer ", "")
    payload = decode_token(token)
    if not payload.get("sub"):
        raise HTTPException(status_code=401, detail="Invalid token payload")

    try:
        resp = requests.get(
            f"{AUTH_SERVICE_URL}/auth/me",
            headers={"Authorization": f"Bearer {token}"},
            timeout=3,
        )
        if resp.status_code != 200:
            raise HTTPException(status_code=401, detail="User not found or inactive")
        return resp.json()
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=401, detail="Auth service unreachable")

def require_role(required_roles):
    def role_checker(user=Depends(get_current_user)):
        roles = [required_roles] if isinstance(required_roles, str) else required_roles
        user_role = user.get("role")
        is_admin = user.get("is_admin", False)
        if user_role in roles or (is_admin and "Admin" in roles):
            return user
        raise HTTPException(status_code=403, detail="Insufficient role")
    return role_checker
