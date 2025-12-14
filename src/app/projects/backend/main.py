from datetime import datetime
from pathlib import Path
import sqlite3
import logging

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from backend.core.module_manager import get_module_manager

logger = logging.getLogger(__name__)

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "projects.db"

app = FastAPI(title="Projects API")


origins = ["http://localhost:3000", "http://127.0.0.1:3000"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

_manager = get_module_manager()
_projects = _manager.get_module_by_name("projects") if _manager else None
_projects_id = _projects["id"] if _projects else None
_accounting = _manager.get_module_by_name("accounting") if _manager else None
ACCOUNTING_MODULE_ID = _accounting["id"] if _accounting else None


def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_conn() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS project_costs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                project_id TEXT,
                source TEXT,
                ref_id TEXT,
                amount REAL,
                currency TEXT,
                category TEXT,
                created_at TEXT
            )
            """
        )


class CostIn(BaseModel):
    projectId: str
    source: str
    refId: str
    amount: float
    currency: str = "TRY"
    category: str


@app.on_event("startup")
def startup():
    init_db()


@app.post("/api/projects/cost")
def record_cost(payload: CostIn):
    if payload.amount < 0:
        raise HTTPException(status_code=400, detail="amount cannot be negative")

    now = datetime.utcnow().isoformat()
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO project_costs(project_id, source, ref_id, amount, currency, category, created_at) VALUES(?,?,?,?,?,?,?)",
            (payload.projectId, payload.source, payload.refId, payload.amount, payload.currency, payload.category, now),
        )
        conn.commit()

    if _projects_id:
        try:
            _manager.publish_event(
                source_module_id=_projects_id,
                event_type="projects.cost_recorded",
                event_data={
                    "projectId": payload.projectId,
                    "source": payload.source,
                    "refId": payload.refId,
                    "amount": payload.amount,
                    "currency": payload.currency,
                    "category": payload.category,
                },
                target_module_id=ACCOUNTING_MODULE_ID,
            )
        except Exception as exc:
            logger.warning("Event publish failed (projects.cost_recorded): %s", exc)

    return {"ok": True}


@app.get("/api/projects/cost")
def list_costs():
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT project_id as projectId, source, ref_id as refId, amount, currency, category, created_at as createdAt FROM project_costs ORDER BY id DESC"
        ).fetchall()
    return [dict(r) for r in rows]


@app.get("/")
def root():
    return {"status": "ok"}
