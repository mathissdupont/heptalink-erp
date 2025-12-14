from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import api_router
from app.db.base import Base
from app.db.session import engine
from app.db import models  # Modelleri yüklemek için


app = FastAPI(
    title="Heptalink Admin API",
    version="0.1.0",
)

origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup():
    Base.metadata.create_all(bind=engine)


@app.get("/")
def root():
    """Root endpoint - Auth/Admin API info"""
    return {
        "service": "auth-backend",
        "version": "0.1.0",
        "status": "running",
        "endpoints": {
            "register": "/api/auth/register",
            "login": "/api/auth/login",
            "me": "/api/auth/me",
            "docs": "/docs"
        }
    }


app.include_router(api_router)
