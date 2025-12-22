from typing import List, Dict, Any
import sqlite3
from pathlib import Path
from fastapi import APIRouter
import os

from backend.core.module_manager import get_module_manager

router = APIRouter(prefix="/events", tags=["events"])

BASE_DIR = Path(__file__).resolve().parent


def _is_running_in_docker() -> bool:
    return Path("/.dockerenv").exists() or os.getenv("RUNNING_IN_DOCKER") == "1"


_default_db = "/app/data/inventory.db" if _is_running_in_docker() else str(BASE_DIR / "db" / "heptalink_inventory.db")
DB_PATH = Path(os.getenv("INVENTORY_DB_PATH", _default_db))


def _maybe_copy_legacy_db() -> None:
    if not _is_running_in_docker():
        return
    if os.getenv("INVENTORY_DB_PATH"):
        return
    legacy_path = BASE_DIR / "db" / "heptalink_inventory.db"
    try:
        if not legacy_path.exists() or legacy_path.stat().st_size == 0:
            return

        def _count_products(path: Path) -> int:
            try:
                conn = sqlite3.connect(str(path))
                cur = conn.cursor()
                cur.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='products'")
                if not cur.fetchone():
                    conn.close()
                    return 0
                cur.execute("SELECT COUNT(1) FROM products")
                n = int(cur.fetchone()[0] or 0)
                conn.close()
                return n
            except Exception:
                return 0

        legacy_count = _count_products(legacy_path)
        if legacy_count <= 0:
            return

        new_exists = DB_PATH.exists()
        new_count = _count_products(DB_PATH) if new_exists else 0

        if (not new_exists) or (new_count == 0 and legacy_count > 0):
            DB_PATH.parent.mkdir(parents=True, exist_ok=True)
            import shutil
            if new_exists:
                ts = __import__("datetime").datetime.utcnow().strftime("%Y%m%d%H%M%S")
                backup = DB_PATH.with_suffix(DB_PATH.suffix + f".bak-{ts}")
                shutil.copy2(str(DB_PATH), str(backup))
            shutil.copy2(str(legacy_path), str(DB_PATH))
    except Exception:
        # best-effort
        return

_manager = get_module_manager()
_inventory = _manager.get_module_by_name("inventory") if _manager else None
INVENTORY_MODULE_ID = _inventory["id"] if _inventory else None


def get_conn():
    _maybe_copy_legacy_db()
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    return conn


def _ensure_movements_table(conn: sqlite3.Connection) -> None:
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS inventory_movements (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            product_id INTEGER NOT NULL,
            sku TEXT,
            movement_type TEXT NOT NULL,
            delta_qty INTEGER,
            new_qty INTEGER,
            reason TEXT,
            doc_type TEXT,
            doc_id TEXT,
            unit_cost REAL DEFAULT 0,
            created_at TEXT,
            created_by TEXT
        )
        """
    )

    cols = [r["name"] for r in conn.execute("PRAGMA table_info(inventory_movements)").fetchall()]
    def _ensure(col: str, coltype: str, default_sql: str = ""):
        if col not in cols:
            conn.execute(f"ALTER TABLE inventory_movements ADD COLUMN {col} {coltype} {default_sql}".strip())

    _ensure("sku", "TEXT")
    _ensure("delta_qty", "INTEGER")
    _ensure("new_qty", "INTEGER")
    _ensure("reason", "TEXT")
    _ensure("doc_type", "TEXT")
    _ensure("doc_id", "TEXT")
    _ensure("unit_cost", "REAL", "DEFAULT 0")
    _ensure("created_at", "TEXT")
    _ensure("created_by", "TEXT")


def _movement_type_from_delta(delta: int) -> str:
    if delta > 0:
        return "IN"
    if delta < 0:
        return "OUT"
    return "ADJUST"


def _apply_delta(lines: List[Dict[str, Any]], sign: int = 1, *, doc_type: str | None = None, doc_id: str | None = None) -> None:
    with get_conn() as conn:
        _ensure_movements_table(conn)
        cur = conn.cursor()
        cols = {r["name"] for r in conn.execute("PRAGMA table_info(inventory_movements)").fetchall()}
        has_qty_col = "quantity" in cols
        wh_id = None
        if "warehouse_id" in cols:
            try:
                conn.execute(
                    """
                    CREATE TABLE IF NOT EXISTS warehouses (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        code TEXT UNIQUE NOT NULL,
                        name TEXT NOT NULL,
                        created_at TEXT
                    )
                    """
                )
                wh_cols = {r["name"] for r in conn.execute("PRAGMA table_info(warehouses)").fetchall()}
                if "created_at" not in wh_cols:
                    conn.execute("ALTER TABLE warehouses ADD COLUMN created_at TEXT")
                now0 = __import__("datetime").datetime.utcnow().isoformat()
                wh_cols2 = {r["name"] for r in conn.execute("PRAGMA table_info(warehouses)").fetchall()}
                if "created_at" in wh_cols2:
                    conn.execute(
                        "INSERT OR IGNORE INTO warehouses(code, name, created_at) VALUES(?,?,?)",
                        ("MAIN", "Main Warehouse", now0),
                    )
                else:
                    conn.execute(
                        "INSERT OR IGNORE INTO warehouses(code, name) VALUES(?,?)",
                        ("MAIN", "Main Warehouse"),
                    )
                rwh = conn.execute("SELECT id FROM warehouses WHERE code='MAIN'").fetchone()
                wh_id = int(rwh["id"]) if rwh else None
            except Exception:
                wh_id = None
        for line in lines:
            sku = line.get("sku")
            qty = float(line.get("qty") or 0) * sign
            if not sku or qty == 0:
                continue
            row = cur.execute("SELECT id, quantity FROM products WHERE sku = ?", (sku,)).fetchone()
            if not row:
                continue
            old_qty = float(row["quantity"] or 0)
            new_qty = old_qty + qty
            cur.execute("UPDATE products SET quantity = ? WHERE id = ?", (new_qty, row["id"]))

            now = __import__("datetime").datetime.utcnow().isoformat()
            if "warehouse_id" in cols:
                if has_qty_col:
                    legacy_qty = abs(int(qty))
                    cur.execute(
                        """
                        INSERT INTO inventory_movements(
                            warehouse_id,
                            product_id, sku, movement_type, quantity, delta_qty, new_qty,
                            reason, doc_type, doc_id, unit_cost, created_at, created_by
                        )
                        VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)
                        """,
                        (
                            wh_id,
                            row["id"],
                            sku,
                            _movement_type_from_delta(int(qty)),
                            legacy_qty,
                            int(qty),
                            int(new_qty),
                            "event_adjustment",
                            doc_type or "EVENT",
                            doc_id,
                            0.0,
                            now,
                            "system",
                        ),
                    )
                else:
                    cur.execute(
                        """
                        INSERT INTO inventory_movements(
                            warehouse_id,
                            product_id, sku, movement_type, delta_qty, new_qty,
                            reason, doc_type, doc_id, unit_cost, created_at, created_by
                        )
                        VALUES(?,?,?,?,?,?,?,?,?,?,?,?)
                        """,
                        (
                            wh_id,
                            row["id"],
                            sku,
                            _movement_type_from_delta(int(qty)),
                            int(qty),
                            int(new_qty),
                            "event_adjustment",
                            doc_type or "EVENT",
                            doc_id,
                            0.0,
                            now,
                            "system",
                        ),
                    )
            else:
                if has_qty_col:
                    legacy_qty = abs(int(qty))
                    cur.execute(
                        """
                        INSERT INTO inventory_movements(
                            product_id, sku, movement_type, quantity, delta_qty, new_qty,
                            reason, doc_type, doc_id, unit_cost, created_at, created_by
                        )
                        VALUES(?,?,?,?,?,?,?,?,?,?,?,?)
                        """,
                        (
                            row["id"],
                            sku,
                            _movement_type_from_delta(int(qty)),
                            legacy_qty,
                            int(qty),
                            int(new_qty),
                            "event_adjustment",
                            doc_type or "EVENT",
                            doc_id,
                            0.0,
                            now,
                            "system",
                        ),
                    )
                else:
                    cur.execute(
                        """
                        INSERT INTO inventory_movements(
                            product_id, sku, movement_type, delta_qty, new_qty,
                            reason, doc_type, doc_id, unit_cost, created_at, created_by
                        )
                        VALUES(?,?,?,?,?,?,?,?,?,?,?)
                        """,
                        (
                            row["id"],
                            sku,
                            _movement_type_from_delta(int(qty)),
                            int(qty),
                            int(new_qty),
                            "event_adjustment",
                            doc_type or "EVENT",
                            doc_id,
                            0.0,
                            now,
                            "system",
                        ),
                    )
        conn.commit()


def _process_po_received(event: Dict[str, Any]) -> None:
    data = event.get("eventData") or {}
    _apply_delta(data.get("lines", []), sign=1, doc_type=event.get("eventType"), doc_id=str(event.get("id")))


def _process_nonconformance(event: Dict[str, Any]) -> None:
    data = event.get("eventData") or {}
    _apply_delta([
        {
            "sku": data.get("sku"),
            "qty": data.get("qty"),
        }
    ], sign=-1, doc_type=event.get("eventType"), doc_id=str(event.get("id")))


def _process_workorder_closed(event: Dict[str, Any]) -> None:
    data = event.get("eventData") or {}
    _apply_delta(data.get("parts", []), sign=-1, doc_type=event.get("eventType"), doc_id=str(event.get("id")))


PROCESSORS = {
    "procurement.po_received": _process_po_received,
    "quality.nonconformance": _process_nonconformance,
    "maintenance.workorder_closed": _process_workorder_closed,
}


@router.post("/consume")
def consume_events():
    if not INVENTORY_MODULE_ID:
        return {"processed": 0, "reason": "inventory module id missing"}

    pending = _manager.get_pending_events(INVENTORY_MODULE_ID)
    processed = []
    errors = []

    for ev in pending:
        etype = ev.get("eventType")
        fn = PROCESSORS.get(etype)
        if not fn:
            errors.append({"id": ev.get("id"), "error": f"no processor for {etype}"})
            continue
        try:
            fn(ev)
            _manager.mark_event_processed(ev["id"])
            processed.append(ev["id"])
        except Exception as exc:
            errors.append({"id": ev.get("id"), "error": str(exc)})

    return {"processed": len(processed), "processedIds": processed, "errors": errors}
