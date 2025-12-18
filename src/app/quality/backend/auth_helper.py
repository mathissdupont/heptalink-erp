# src/app/quality/backend/auth_helper.py
import os
import jwt
import requests
from fastapi import Header, Depends, HTTPException

AUTH_SECRET_KEY = os.getenv("JWT_SECRET", "super-secret-jwt-key-change-this-in-production")
AUTH_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")

# start_all.py'da AUTH_PORT=5006 görünüyor, o yüzden burayı 5006 yapıyoruz
AUTH_SERVICE_URL = os.getenv("AUTH_SERVICE_URL", "http://backend:5006")

def decode_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, AUTH_SECRET_KEY, algorithms=[AUTH_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

def get_current_user(authorization: str = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = authorization.replace("Bearer ", "")
    payload = decode_token(token)
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token payload")
    try:
        resp = requests.get(f"{AUTH_SERVICE_URL}/auth/me", headers={"Authorization": f"Bearer {token}"}, timeout=3)
        if resp.status_code != 200:
            raise HTTPException(status_code=401, detail="User not found or inactive")
        user = resp.json()
        return user
    except Exception:
        raise HTTPException(status_code=401, detail="Auth service unreachable")

def require_role(required_roles):
    def role_checker(user=Depends(get_current_user)):
        if isinstance(required_roles, str):
            roles = [required_roles]
        else:
            roles = required_roles
        user_role = user.get("role")
        is_admin = user.get("is_admin", False)
        if user_role in roles or (is_admin and "Admin" in roles):
            return user
        raise HTTPException(status_code=403, detail="Insufficient role")
    return role_checker