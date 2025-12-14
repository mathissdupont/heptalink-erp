from datetime import datetime
from typing import List, Optional
import sqlite3
from pathlib import Path
import logging

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from backend.core.module_manager import get_module_manager

logger = logging.getLogger(__name__)

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "procurement.db"

app = FastAPI(title="Procurement API")

origins = ["http://localhost:3000", "http://127.0.0.1:3000"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

_manager = get_module_manager()
_proc = _manager.get_module_by_name("procurement") if _manager else None
_accounting = _manager.get_module_by_name("accounting") if _manager else None
PROC_MODULE_ID = _proc["id"] if _proc else None
ACCOUNTING_MODULE_ID = _accounting["id"] if _accounting else None


def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_conn() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS purchase_orders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                po_code TEXT,
                supplier_id TEXT,
                received_at TEXT,
                total REAL,
                created_at TEXT
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS po_lines (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                po_id INTEGER,
                sku TEXT,
                qty REAL,
                unit_cost REAL,
                FOREIGN KEY(po_id) REFERENCES purchase_orders(id)
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS ap_invoices (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                ap_code TEXT,
                supplier_id TEXT,
                total REAL,
                currency TEXT,
                created_at TEXT
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS ap_lines (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                ap_id INTEGER,
                sku TEXT,
                qty REAL,
                unit_cost REAL,
                FOREIGN KEY(ap_id) REFERENCES ap_invoices(id)
            )
            """
        )


class POLine(BaseModel):
    sku: str
    qty: float
    unitCost: float


class POCreate(BaseModel):
    supplierId: str
    lines: List[POLine]
    receivedAt: Optional[str] = None


class APLine(BaseModel):
    sku: Optional[str] = None
    qty: Optional[float] = None
    unitCost: Optional[float] = None


class APCreate(BaseModel):
    supplierId: str
    total: float
    currency: str = "TRY"
    lines: List[APLine] = []


@app.on_event("startup")
def startup():
    init_db()


@app.post("/api/procurement/po")
def create_po(payload: POCreate):
    if not payload.lines:
        raise HTTPException(status_code=400, detail="No lines")

    now = datetime.utcnow().isoformat()
    total = sum(l.qty * l.unitCost for l in payload.lines)

    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            "INSERT INTO purchase_orders(po_code, supplier_id, received_at, total, created_at) VALUES(?,?,?,?,?)",
            (None, payload.supplierId, payload.receivedAt or now, total, now),
        )
        po_id = cur.lastrowid
        po_code = f"PO-{po_id:06d}"
        conn.execute("UPDATE purchase_orders SET po_code=? WHERE id=?", (po_code, po_id))
        for line in payload.lines:
            conn.execute(
                "INSERT INTO po_lines(po_id, sku, qty, unit_cost) VALUES(?,?,?,?)",
                (po_id, line.sku, line.qty, line.unitCost),
            )
        conn.commit()

    if PROC_MODULE_ID:
        try:
            _manager.publish_event(
                source_module_id=PROC_MODULE_ID,
                event_type="procurement.po_received",
                event_data={
                    "poId": po_code,
                    "supplierId": payload.supplierId,
                    "receivedAt": payload.receivedAt or now,
                    "lines": [
                        {"sku": l.sku, "qty": l.qty, "unitCost": l.unitCost}
                        for l in payload.lines
                    ],
                },
                target_module_id=None,
            )
        except Exception as exc:
            logger.warning("Event publish failed (procurement.po_received): %s", exc)

    return {"poId": po_code, "total": total}


@app.post("/api/procurement/invoice")
def create_ap_invoice(payload: APCreate):
    now = datetime.utcnow().isoformat()

    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            "INSERT INTO ap_invoices(ap_code, supplier_id, total, currency, created_at) VALUES(?,?,?,?,?)",
            (None, payload.supplierId, payload.total, payload.currency, now),
        )
        ap_id = cur.lastrowid
        ap_code = f"AP-{ap_id:06d}"
        conn.execute("UPDATE ap_invoices SET ap_code=? WHERE id=?", (ap_code, ap_id))
        for line in payload.lines:
            conn.execute(
                "INSERT INTO ap_lines(ap_id, sku, qty, unit_cost) VALUES(?,?,?,?)",
                (ap_id, line.sku, line.qty, line.unitCost),
            )
        conn.commit()

    if PROC_MODULE_ID:
        try:
            _manager.publish_event(
                source_module_id=PROC_MODULE_ID,
                event_type="procurement.invoice_created",
                event_data={
                    "apInvoiceId": ap_code,
                    "supplierId": payload.supplierId,
                    "total": payload.total,
                    "currency": payload.currency,
                    "lines": [
                        {"sku": l.sku, "qty": l.qty, "unitCost": l.unitCost}
                        for l in payload.lines
                    ],
                },
                target_module_id=None,
            )
        except Exception as exc:
            logger.warning("Event publish failed (procurement.invoice_created): %s", exc)

    return {"apInvoiceId": ap_code, "total": payload.total}


@app.get("/api/procurement/po")
def list_po():
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT po_code as poId, supplier_id as supplierId, total, received_at as receivedAt, created_at as createdAt FROM purchase_orders ORDER BY id DESC"
        ).fetchall()
    return [dict(r) for r in rows]


@app.get("/api/procurement/invoice")
def list_ap():
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT ap_code as apInvoiceId, supplier_id as supplierId, total, currency, created_at as createdAt FROM ap_invoices ORDER BY id DESC"
        ).fetchall()
    return [dict(r) for r in rows]


@app.get("/")
def root():
    return {"status": "ok"}
