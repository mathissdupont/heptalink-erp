from datetime import datetime
from pathlib import Path
from typing import Optional
import sqlite3
import logging

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from backend.core.module_manager import get_module_manager

logger = logging.getLogger(__name__)

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "quality.db"

app = FastAPI(title="Quality API")
origins = ["http://localhost:3000", "http://127.0.0.1:3000"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

_manager = get_module_manager()
_quality = _manager.get_module_by_name("quality") if _manager else None
QUALITY_MODULE_ID = _quality["id"] if _quality else None


def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_conn() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS nonconformance (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                nc_code TEXT,
                sku TEXT,
                qty REAL,
                action TEXT,
                cost REAL,
                created_at TEXT
            )
            """
        )


class NCIn(BaseModel):
    sku: str
    qty: float
    action: str  # scrap|rework
    cost: Optional[float] = 0


@app.on_event("startup")
def startup():
    init_db()


@app.post("/api/quality/nonconformance")
def create_nc(payload: NCIn):
    if payload.qty <= 0:
        raise HTTPException(status_code=400, detail="qty must be positive")

    now = datetime.utcnow().isoformat()
    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            "INSERT INTO nonconformance(nc_code, sku, qty, action, cost, created_at) VALUES(?,?,?,?,?,?)",
            (None, payload.sku, payload.qty, payload.action, payload.cost or 0, now),
        )
        nc_id = cur.lastrowid
        nc_code = f"NC-{nc_id:06d}"
        conn.execute("UPDATE nonconformance SET nc_code=? WHERE id=?", (nc_code, nc_id))
        conn.commit()

    if QUALITY_MODULE_ID:
        try:
            _manager.publish_event(
                source_module_id=QUALITY_MODULE_ID,
                event_type="quality.nonconformance",
                event_data={
                    "ncId": nc_code,
                    "sku": payload.sku,
                    "qty": payload.qty,
                    "action": payload.action,
                    "cost": payload.cost or 0,
                },
                target_module_id=None,  # broadcast so accounting & inventory can consume
            )
        except Exception as exc:
            logger.warning("Event publish failed (quality.nonconformance): %s", exc)

    return {"ncId": nc_code}


@app.get("/api/quality/nonconformance")
def list_nc():
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT nc_code as ncId, sku, qty, action, cost, created_at as createdAt FROM nonconformance ORDER BY id DESC"
        ).fetchall()
    return [dict(r) for r in rows]


@app.get("/")
def root():
    return {"status": "ok"}
