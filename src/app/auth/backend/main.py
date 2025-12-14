from datetime import datetime, timedelta
from pathlib import Path
from typing import Optional
import sqlite3
import logging
import jwt
import hashlib

from fastapi import FastAPI, HTTPException, Depends, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr

logger = logging.getLogger(__name__)

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "auth.db"

# JWT Configuration
SECRET_KEY = "heptalink-erp-secret-key-change-in-production"  # TODO: Move to env
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24  # 24 hours

app = FastAPI(title="Auth API")
origins = ["http://localhost:3000", "http://127.0.0.1:3000"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_conn() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                email TEXT UNIQUE NOT NULL,
                hashed_password TEXT NOT NULL,
                full_name TEXT,
                is_active BOOLEAN DEFAULT 1,
                is_admin BOOLEAN DEFAULT 0,
                created_at TEXT
            )
            """
        )
        conn.commit()
        # Create default admin user if not exists
        now = datetime.utcnow().isoformat()
        admin_password = hash_password("admin123")
        try:
            conn.execute(
                "INSERT INTO users(email, hashed_password, full_name, is_active, is_admin, created_at) VALUES(?,?,?,?,?,?)",
                ("admin@heptalink.com", admin_password, "Admin User", 1, 1, now),
            )
            conn.commit()
            logger.info("✅ Default admin user created: admin@heptalink.com / admin123")
        except sqlite3.IntegrityError:
            pass  # Admin already exists


def hash_password(password: str) -> str:
    """Hash password using SHA256"""
    return hashlib.sha256(password.encode()).hexdigest()


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify password"""
    return hash_password(plain_password) == hashed_password


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    """Create JWT token"""
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt


def decode_token(token: str) -> dict:
    """Decode JWT token"""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")


def get_current_user(authorization: Optional[str] = Header(None)):
    """Get current user from token"""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    token = authorization.replace("Bearer ", "")
    payload = decode_token(token)
    user_id = payload.get("sub")
    
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token payload")
    
    with get_conn() as conn:
        row = conn.execute(
            "SELECT id, email, full_name, is_active, is_admin FROM users WHERE id = ?",
            (user_id,),
        ).fetchone()
    
    if not row:
        raise HTTPException(status_code=401, detail="User not found")
    
    if not row["is_active"]:
        raise HTTPException(status_code=401, detail="User inactive")
    
    return {
        "id": row["id"],
        "email": row["email"],
        "full_name": row["full_name"],
        "is_admin": bool(row["is_admin"]),
    }


# Pydantic models
class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    full_name: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class LoginResponse(BaseModel):
    access_token: str
    token_type: str
    user: dict


class UserResponse(BaseModel):
    id: int
    email: str
    full_name: Optional[str]
    is_admin: bool


@app.on_event("startup")
def startup():
    init_db()


@app.get("/health")
def health():
    return {"status": "ok", "service": "auth-backend"}


@app.get("/")
def root():
    return {"service": "auth-backend", "version": "1.0.0", "status": "running"}


@app.post("/auth/register", response_model=UserResponse)
def register(req: RegisterRequest):
    """Register new user"""
    if len(req.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
    
    now = datetime.utcnow().isoformat()
    hashed = hash_password(req.password)
    
    try:
        with get_conn() as conn:
            cur = conn.cursor()
            cur.execute(
                "INSERT INTO users(email, hashed_password, full_name, is_active, is_admin, created_at) VALUES(?,?,?,?,?,?)",
                (req.email, hashed, req.full_name, 1, 0, now),
            )
            user_id = cur.lastrowid
            conn.commit()
        
        return UserResponse(
            id=user_id,
            email=req.email,
            full_name=req.full_name,
            is_admin=False,
        )
    except sqlite3.IntegrityError:
        raise HTTPException(status_code=400, detail="Email already registered")


@app.post("/auth/login", response_model=LoginResponse)
def login(req: LoginRequest):
    """Login user and return JWT token"""
    # Ensure DB is initialized
    try:
        with get_conn() as conn:
            conn.execute("SELECT 1 FROM users LIMIT 1")
    except Exception:
        init_db()
    
    with get_conn() as conn:
        row = conn.execute(
            "SELECT id, email, hashed_password, full_name, is_active, is_admin FROM users WHERE email = ?",
            (req.email,),
        ).fetchone()
    
    if not row:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not verify_password(req.password, row["hashed_password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not row["is_active"]:
        raise HTTPException(status_code=401, detail="User inactive")
    
    # Create token
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": str(row["id"])},
        expires_delta=access_token_expires,
    )
    
    return LoginResponse(
        access_token=access_token,
        token_type="bearer",
        user={
            "id": row["id"],
            "email": row["email"],
            "full_name": row["full_name"],
            "is_admin": bool(row["is_admin"]),
        },
    )


@app.get("/auth/me", response_model=UserResponse)
def get_me(current_user: dict = Depends(get_current_user)):
    """Get current user info"""
    return UserResponse(
        id=current_user["id"],
        email=current_user["email"],
        full_name=current_user["full_name"],
        is_admin=current_user["is_admin"],
    )
