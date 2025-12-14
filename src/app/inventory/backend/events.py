from typing import List, Dict, Any
import sqlite3
from pathlib import Path
from fastapi import APIRouter

from backend.core.module_manager import get_module_manager

router = APIRouter(prefix="/events", tags=["events"])

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "db" / "heptalink_inventory.db"

_manager = get_module_manager()
_inventory = _manager.get_module_by_name("inventory") if _manager else None
INVENTORY_MODULE_ID = _inventory["id"] if _inventory else None


def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def _apply_delta(lines: List[Dict[str, Any]], sign: int = 1) -> None:
    with get_conn() as conn:
        cur = conn.cursor()
        for line in lines:
            sku = line.get("sku")
            qty = float(line.get("qty") or 0) * sign
            if not sku or qty == 0:
                continue
            row = cur.execute("SELECT id, quantity FROM products WHERE sku = ?", (sku,)).fetchone()
            if not row:
                continue
            new_qty = row["quantity"] + qty
            cur.execute("UPDATE products SET quantity = ? WHERE id = ?", (new_qty, row["id"]))
        conn.commit()


def _process_po_received(event: Dict[str, Any]) -> None:
    data = event.get("eventData") or {}
    _apply_delta(data.get("lines", []), sign=1)


def _process_nonconformance(event: Dict[str, Any]) -> None:
    data = event.get("eventData") or {}
    _apply_delta([
        {
            "sku": data.get("sku"),
            "qty": data.get("qty"),
        }
    ], sign=-1)


def _process_workorder_closed(event: Dict[str, Any]) -> None:
    data = event.get("eventData") or {}
    _apply_delta(data.get("parts", []), sign=-1)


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
