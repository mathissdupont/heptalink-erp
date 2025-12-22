# src/app/quality/backend/main.py
from datetime import datetime
from pathlib import Path
from typing import Optional, List, Literal
import sqlite3
import logging
import os
from fastapi import Header
import re
import shutil
from fastapi import UploadFile, File
from fastapi.responses import FileResponse
from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import json

import httpx

INVENTORY_SERVICE_URL = os.getenv("INVENTORY_SERVICE_URL", "http://localhost:5002")

from auth_helper import require_role


logger = logging.getLogger(__name__)


def _is_running_in_docker() -> bool:
    return Path("/.dockerenv").exists() or os.getenv("RUNNING_IN_DOCKER") == "1"


BASE_DIR = Path(__file__).resolve().parent

# Docker-for-Windows bind-mount üzerinde SQLite disk I/O error çıkarabildiği için
# container içinde varsayılan olarak volume path kullanıyoruz.
_default_db = "/app/data/quality.db" if _is_running_in_docker() else str(BASE_DIR / "quality.db")
DB_PATH = Path(os.getenv("QUALITY_DB_PATH", _default_db))

_default_upload_dir = "/app/data/quality_uploads" if _is_running_in_docker() else str(BASE_DIR / "uploads")
UPLOAD_DIR = Path(os.getenv("QUALITY_UPLOAD_DIR", _default_upload_dir))
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


app = FastAPI(title="Quality API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# =============== DB ===============
def get_conn():
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    with get_conn() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS inspections (
                id TEXT PRIMARY KEY,
                product_name TEXT NOT NULL,
                supplier TEXT NOT NULL,
                type TEXT NOT NULL,
                date TEXT NOT NULL,
                inspector TEXT NOT NULL,
                status TEXT NOT NULL,
                batch_no TEXT NOT NULL,
                checklist_json TEXT DEFAULT '{}',
                notes TEXT DEFAULT ''
            )
            """
        )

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

        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS inspection_attachments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                inspection_id TEXT NOT NULL,
                file_name TEXT NOT NULL,
                mime_type TEXT,
                size_bytes INTEGER,
                stored_path TEXT NOT NULL,
                uploaded_at TEXT NOT NULL,
                uploaded_by TEXT,
                FOREIGN KEY (inspection_id) REFERENCES inspections(id)
            )
            """
        )
        conn.execute("CREATE INDEX IF NOT EXISTS idx_attach_insp ON inspection_attachments(inspection_id)")


        # init_db() en altına ekle
        ensure_column(conn, "inspections", "sku", "TEXT", "DEFAULT ''")
        ensure_column(conn, "inspections", "qty", "INTEGER", "DEFAULT 0")
        ensure_column(conn, "inspections", "stock_posted", "INTEGER", "DEFAULT 0")


def ensure_column(conn: sqlite3.Connection, table: str, col: str, coltype: str, default_sql: str = ""):
    cols = [r["name"] for r in conn.execute(f"PRAGMA table_info({table})").fetchall()]
    if col not in cols:
        conn.execute(f"ALTER TABLE {table} ADD COLUMN {col} {coltype} {default_sql}".strip())



@app.on_event("startup")
def startup():
    init_db()


# =============== MODELS ===============
QCStatus = Literal["Bekliyor", "İnceleniyor", "Onaylandı", "Reddedildi"]
InspectionType = Literal["Giriş Kontrol", "Üretim Kontrol"]

class InspectionOut(BaseModel):
    id: str
    productName: str
    supplier: str
    type: InspectionType
    date: str
    inspector: str
    status: QCStatus
    batchNo: str
    sku: Optional[str] = ""
    qty: Optional[int] = 0
class ChecklistIn(BaseModel):
    visual: Optional[str] = "Uygun"
    thickness: Optional[str] = "5.00"
    hardness: Optional[str] = "45"
    packaging: Optional[str] = "Uygun"

class InspectionUpdateIn(BaseModel):
    status: QCStatus
    checklist: Optional[ChecklistIn] = None
    notes: Optional[str] = None

class InspectionCreateIn(BaseModel):
    id: str
    productName: str
    supplier: str
    type: InspectionType
    date: str
    inspector: str
    status: QCStatus
    batchNo: str
    sku: Optional[str] = ""
    qty: Optional[int] = 0
# NC endpointlerin (sende vardı)
class NCIn(BaseModel):
    sku: str
    qty: float
    action: str  # scrap|rework
    cost: Optional[float] = 0

# =============== HELPERS ===============
def row_to_inspection_out(r: sqlite3.Row) -> dict:
    return {
        "id": r["id"],
        "productName": r["product_name"],
        "supplier": r["supplier"],
        "type": r["type"],
        "date": r["date"],
        "inspector": r["inspector"],
        "status": r["status"],
        "batchNo": r["batch_no"],
        "sku": r["sku"] if "sku" in r.keys() else "",
        "qty": r["qty"] if "qty" in r.keys() else 0,
    }

def post_stock_receipt(doc_id: str, sku: str, qty: int, token: str | None):
    url = f"{INVENTORY_SERVICE_URL}/inventory/receipts"
    headers = {}
    if token:
        headers["Authorization"] = token  # token zaten "Bearer xxx" formatında gelecek

    with httpx.Client(timeout=5.0) as client:
        r = client.post(url, json={"docId": doc_id, "sku": sku, "qty": qty, "unitCost": 0.0}, headers=headers)
        if r.status_code >= 400:
            raise HTTPException(status_code=502, detail=f"Inventory receipt failed: {r.status_code} {r.text}")
        return r.json()

# =============== ROUTES ===============
@app.get("/")
def root():
    return {"status": "ok", "module": "quality"}

@app.get("/api/quality/inspections", response_model=List[InspectionOut])
def list_inspections(user=Depends(require_role(["Çalışan", "Manager", "Yönetici", "Admin"]))):
    with get_conn() as conn:
        rows = conn.execute(
            """
            SELECT id, product_name, supplier, type, date, inspector, status, batch_no, sku, qty
            FROM inspections
            ORDER BY date DESC, id DESC
            """
        ).fetchall()
    return [row_to_inspection_out(r) for r in rows]

@app.get("/api/quality/inspections/{inspection_id}")
def get_inspection_detail(inspection_id: str, user=Depends(require_role(["Çalışan", "Manager", "Yönetici", "Admin"]))):
    with get_conn() as conn:
        r = conn.execute(
            """
            SELECT id, product_name, supplier, type, date, inspector, status, batch_no, sku, qty, checklist_json, notes
            FROM inspections
            WHERE id=?
            """,
            (inspection_id,),
        ).fetchone()

        if not r:
            raise HTTPException(status_code=404, detail="Inspection not found")

        attachments = conn.execute(
            """
            SELECT id, file_name as name, mime_type as mimeType, size_bytes as size, uploaded_at as uploadedAt
            FROM inspection_attachments
            WHERE inspection_id=?
            ORDER BY id DESC
            """,
            (inspection_id,),
        ).fetchall()

    return {
        **row_to_inspection_out(r),
        "checklist": json.loads(r["checklist_json"] or "{}"),
        "notes": r["notes"] or "",
        "attachments": [dict(a) for a in attachments],
    }


@app.post("/api/quality/inspections", response_model=InspectionOut)
def create_inspection(payload: InspectionCreateIn, user=Depends(require_role(["Çalışan", "Manager", "Yönetici", "Admin"]))):
    with get_conn() as conn:
        try:
# create_inspection içinde
            conn.execute(
                """
                INSERT INTO inspections
                (id, product_name, supplier, type, date, inspector, status, batch_no, sku, qty)
                VALUES (?,?,?,?,?,?,?,?,?,?)
                """,
                (
                    payload.id,
                    payload.productName,
                    payload.supplier,
                    payload.type,
                    payload.date,
                    payload.inspector,
                    payload.status,
                    payload.batchNo,
                    payload.sku or "",
                    int(payload.qty or 0),
                ),
            )

            conn.commit()
        except sqlite3.IntegrityError:
            raise HTTPException(status_code=409, detail="Inspection id already exists")
    return payload.model_dump()

def _safe_filename(name: str) -> str:
    name = name.strip().replace("\\", "_").replace("/", "_")
    name = re.sub(r"[^a-zA-Z0-9._ -]", "_", name)
    return name[:120] if len(name) > 120 else name

@app.post("/api/quality/inspections/{inspection_id}/attachments")
def upload_attachment(
    inspection_id: str,
    file: UploadFile = File(...),
    user=Depends(require_role(["Çalışan", "Manager", "Yönetici", "Admin"])),
):
    # inspection var mı?
    with get_conn() as conn:
        r = conn.execute("SELECT id FROM inspections WHERE id=?", (inspection_id,)).fetchone()
        if not r:
            raise HTTPException(status_code=404, detail="Inspection not found")

    if not file.filename:
        raise HTTPException(status_code=400, detail="File name missing")

    safe = _safe_filename(file.filename)
    insp_dir = UPLOAD_DIR / inspection_id
    insp_dir.mkdir(parents=True, exist_ok=True)

    stored_path = insp_dir / f"{int(datetime.utcnow().timestamp())}_{safe}"

    # dosyayı diske yaz
    with stored_path.open("wb") as out:
        shutil.copyfileobj(file.file, out)

    size_bytes = stored_path.stat().st_size
    now = datetime.utcnow().isoformat()

    uploaded_by = None
    if isinstance(user, dict):
        uploaded_by = user.get("email") or user.get("username") or user.get("name") or user.get("role")

    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO inspection_attachments
            (inspection_id, file_name, mime_type, size_bytes, stored_path, uploaded_at, uploaded_by)
            VALUES (?,?,?,?,?,?,?)
            """,
            (
                inspection_id,
                safe,
                file.content_type,
                int(size_bytes),
                str(stored_path),
                now,
                uploaded_by,
            ),
        )
        conn.commit()

    return {"success": True, "name": safe, "size": int(size_bytes)}


@app.get("/api/quality/inspections/{inspection_id}/attachments/{attachment_id}")
def download_attachment(
    inspection_id: str,
    attachment_id: int,
    user=Depends(require_role(["Çalışan", "Manager", "Yönetici", "Admin"])),
):
    with get_conn() as conn:
        a = conn.execute(
            """
            SELECT file_name, stored_path, mime_type
            FROM inspection_attachments
            WHERE id=? AND inspection_id=?
            """,
            (attachment_id, inspection_id),
        ).fetchone()

    if not a:
        raise HTTPException(status_code=404, detail="Attachment not found")

    path = Path(a["stored_path"])
    if not path.exists():
        raise HTTPException(status_code=404, detail="File missing on disk")

    return FileResponse(
        str(path),
        media_type=a["mime_type"] or "application/octet-stream",
        filename=a["file_name"],
    )



@app.put("/api/quality/inspections/{inspection_id}")


def update_inspection(
    inspection_id: str,
    payload: InspectionUpdateIn,
    authorization: str | None = Header(default=None),
    user=Depends(require_role(["Çalışan", "Manager", "Yönetici", "Admin"])),
):

    # Final karar (Onaylandı/Reddedildi) sadece Manager/Admin
    final_statuses = {"Onaylandı", "Reddedildi"}
    user_role = None
    if isinstance(user, dict):
        user_role = user.get("role")

    if payload.status in final_statuses and user_role not in {"Manager", "Yönetici", "Admin"}:
        raise HTTPException(status_code=403, detail="Only Manager/Admin can approve/reject")

    with get_conn() as conn:
        r = conn.execute(
            "SELECT id, status, type, sku, qty, stock_posted FROM inspections WHERE id=?",
            (inspection_id,),
        ).fetchone()
        if not r:
            raise HTTPException(status_code=404, detail="Inspection not found")

        conn.execute(
            """
            UPDATE inspections
            SET status=?,
                checklist_json=COALESCE(?, checklist_json),
                notes=COALESCE(?, notes)
            WHERE id=?
            """,
            (
                payload.status,
                payload.checklist.model_dump_json() if payload.checklist else None,
                payload.notes,
                inspection_id,
            ),
        )
        conn.commit()

        # entegrasyon: Onaylandı => stok giriş (best-effort)
        if payload.status == "Onaylandı":
            sku = (r["sku"] or "").strip()
            qty = int(r["qty"] or 0)
            posted = int(r["stock_posted"] or 0)

            # sadece giriş kontrol için stok basmak mantıklı
            if r["type"] == "Giriş Kontrol" and posted == 0 and sku and qty > 0:
                try:
                    post_stock_receipt(inspection_id, sku, qty, authorization)
                except HTTPException as e:
                    logger.warning("Inventory receipt skipped for %s: %s", inspection_id, getattr(e, "detail", str(e)))
                else:
                    conn.execute("UPDATE inspections SET stock_posted=1 WHERE id=?", (inspection_id,))
                    conn.commit()

    return {"success": True}


@app.post("/api/quality/nonconformance")
def create_nc(nc: NCIn, user=Depends(require_role(["Manager", "Yönetici", "Admin"]))):
    if nc.qty <= 0:
        raise HTTPException(status_code=400, detail="qty must be positive")

    now = datetime.utcnow().isoformat()
    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            "INSERT INTO nonconformance(nc_code, sku, qty, action, cost, created_at) VALUES(?,?,?,?,?,?)",
            (None, nc.sku, nc.qty, nc.action, nc.cost or 0, now),
        )
        nc_id = cur.lastrowid
        nc_code = f"NC-{nc_id:06d}"
        conn.execute("UPDATE nonconformance SET nc_code=? WHERE id=?", (nc_code, nc_id))
        conn.commit()

    return {"ncId": nc_code}

@app.get("/api/quality/nonconformance")
def list_nc(user=Depends(require_role(["Çalışan", "Manager", "Yönetici", "Admin"]))):
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT nc_code as ncId, sku, qty, action, cost, created_at as createdAt FROM nonconformance ORDER BY id DESC"
        ).fetchall()
    return [dict(r) for r in rows]
