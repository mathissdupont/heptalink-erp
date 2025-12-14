from datetime import datetime
from pathlib import Path
from typing import List, Optional
import sqlite3
import logging

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from backend.core.module_manager import get_module_manager

logger = logging.getLogger(__name__)

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "maintenance.db"

app = FastAPI(title="Maintenance API")


origins = ["http://localhost:3000", "http://127.0.0.1:3000"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

_manager = get_module_manager()
_maint = _manager.get_module_by_name("maintenance") if _manager else None
MAINT_MODULE_ID = _maint["id"] if _maint else None


def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_conn() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS workorders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                wo_code TEXT,
                assets TEXT,
                labor_minutes REAL,
                total_cost REAL,
                created_at TEXT
            )
            """
        )


class Part(BaseModel):
    sku: str
    qty: float
    unitCost: Optional[float] = 0


class CloseWO(BaseModel):
    assets: List[str] = []
    parts: List[Part] = []
    laborMinutes: float
    totalCost: Optional[float] = None


@app.on_event("startup")
def startup():
    init_db()


@app.post("/api/maintenance/workorders/close")
def close_workorder(payload: CloseWO):
    if payload.laborMinutes < 0:
        raise HTTPException(status_code=400, detail="laborMinutes cannot be negative")

    now = datetime.utcnow().isoformat()
    parts_cost = sum((p.qty or 0) * (p.unitCost or 0) for p in payload.parts)
    total_cost = payload.totalCost if payload.totalCost is not None else parts_cost

    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            "INSERT INTO workorders(wo_code, assets, labor_minutes, total_cost, created_at) VALUES(?,?,?,?,?)",
            (None, ",".join(payload.assets), payload.laborMinutes, total_cost, now),
        )
        wo_id = cur.lastrowid
        wo_code = f"WO-{wo_id:06d}"
        conn.execute("UPDATE workorders SET wo_code=? WHERE id=?", (wo_code, wo_id))
        conn.commit()

    if MAINT_MODULE_ID:
        try:
            _manager.publish_event(
                source_module_id=MAINT_MODULE_ID,
                event_type="maintenance.workorder_closed",
                event_data={
                    "woId": wo_code,
                    "assets": payload.assets,
                    "parts": [p.model_dump() for p in payload.parts],
                    "laborMinutes": payload.laborMinutes,
                    "totalCost": total_cost,
                },
                target_module_id=None,
            )
        except Exception as exc:
            logger.warning("Event publish failed (maintenance.workorder_closed): %s", exc)

    return {"woId": wo_code, "totalCost": total_cost}


@app.get("/api/maintenance/workorders")
def list_wos():
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT wo_code as woId, assets, labor_minutes as laborMinutes, total_cost as totalCost, created_at as createdAt FROM workorders ORDER BY id DESC"
        ).fetchall()
    return [dict(r) for r in rows]


@app.get("/")
def root():
    return {"status": "ok"}
