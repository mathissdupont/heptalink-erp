from datetime import datetime
from typing import List, Dict, Any

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sympy import pretty

from database import get_db
import models

from backend.core.module_manager import get_module_manager
try:
    from src.app.inventory.backend.main import apply_po_receipt
except Exception:
    apply_po_receipt = None

router = APIRouter(prefix="/events", tags=["events"])

_manager = get_module_manager()
_accounting = _manager.get_module_by_name("accounting") if _manager else None
ACCOUNTING_MODULE_ID = _accounting["id"] if _accounting else None


def _pretty_reason(r: str) -> str:
    m = {
        "manual_adjustment": "Manuel düzeltme",
        "sale": "Satış",
        "refund": "İade",
        "purchase": "Satın alma",
    }
    return m.get(r, r.replace("_", " ").title())


def _process_sales_invoice_created(event: Dict[str, Any], db: Session) -> None:
    data = event.get("eventData") or {}
    amount = float(data.get("total", 0))
    sale_code = data.get("saleCode") or data.get("invoiceCode")
    desc = f"Sales invoice {sale_code}" if sale_code else "Sales invoice"
    # Create income transaction
    db_trans = models.Transaction(
        date=datetime.utcnow().date().isoformat(),
        type="income",
        category="Sales",
        desc=desc,
        method="sale",
        amount=amount,
    )
    db.add(db_trans)
    db.commit()


def _process_sales_invoice_refunded(event: Dict[str, Any], db: Session) -> None:
    data = event.get("eventData") or {}
    amount = abs(float(data.get("total", 0)))  # Make positive
    sale_code = data.get("saleCode") or ""
    desc = f"Sales refund {sale_code}".strip()
    # Create expense transaction (refund reduces income)
    db_trans = models.Transaction(
        date=datetime.utcnow().date().isoformat(),
        type="expense",
        category="Sales",
        desc=desc,
        method="refund",
        amount=amount,
    )
    db.add(db_trans)
    db.commit()


def _process_inventory_stock_adjusted(event: Dict[str, Any], db: Session) -> None:
    data = event.get("eventData") or {}
    # ✅ Satış / iade kaynaklı stok hareketlerini muhasebeye "Inventory" olarak yazma.
    # Çünkü gelir/gider zaten Sales event'inden geliyor.
    doc_type = (data.get("docType") or "").upper()
    reason = (data.get("reason") or "").lower()

    if doc_type in {"SALE", "SALES", "REFUND"} or reason.startswith("sales"):
        return
    delta = float(data.get("deltaQty", 0))
    unit_cost = float(data.get("unitCost", 0) or 0)
    amount = abs(delta) * unit_cost
    reason = data.get("reason") or "inventory_adjustment"
    doc = data.get("docId") or ""
    sku = data.get("sku") or ""
    pretty = _pretty_reason(reason)
    desc = f"Stok hareketi: {pretty} • SKU: {sku} • Belge: {doc}"
    tx_type = "expense" if delta < 0 else "income"

    db_trans = models.Transaction(
        date=datetime.utcnow().date().isoformat(),
        type=tx_type,
        category="Inventory",
        desc=desc,
        method="inventory",
        amount=amount,
    )
    db.add(db_trans)
    db.commit()


def _process_procurement_po_received(event: Dict[str, Any], db: Session) -> None:
    data = event.get("eventData") or {}
    total = sum((line.get("qty") or 0) * (line.get("unitCost") or 0) for line in data.get("lines", []))
    desc = f"PO received {data.get('poId', '')}".strip()
    db_trans = models.Transaction(
        date=datetime.utcnow().date().isoformat(),
        type="expense",
        category="Procurement",
        desc=desc,
        method="po",
        amount=total,
    )
    db.add(db_trans)
    db.commit()

    # Update inventory quantities based on PO receipt (best-effort)
    if apply_po_receipt:
        try:
            apply_po_receipt(data.get("lines", []))
        except Exception:
            pass


def _process_procurement_invoice_created(event: Dict[str, Any], db: Session) -> None:
    data = event.get("eventData") or {}
    amount = float(data.get("total", 0))
    desc = f"AP invoice {data.get('apInvoiceId', '')}".strip()
    db_trans = models.Transaction(
        date=datetime.utcnow().date().isoformat(),
        type="expense",
        category="Procurement",
        desc=desc,
        method="ap_invoice",
        amount=amount,
    )
    db.add(db_trans)
    db.commit()


def _process_personnel_payroll_posted(event: Dict[str, Any], db: Session) -> None:
    data = event.get("eventData") or {}
    total = float(data.get("totalCost") or 0)
    period = data.get("period") or ""
    desc = f"Payroll {period}".strip()
    db_trans = models.Transaction(
        date=datetime.utcnow().date().isoformat(),
        type="expense",
        category="Payroll",
        desc=desc,
        method="payroll",
        amount=total,
    )
    db.add(db_trans)
    db.commit()


def _process_maintenance_workorder(event: Dict[str, Any], db: Session) -> None:
    data = event.get("eventData") or {}
    parts = data.get("parts", [])
    parts_cost = sum((p.get("qty") or 0) * (p.get("unitCost") or 0) for p in parts)
    labor_minutes = float(data.get("laborMinutes") or 0)
    total = float(data.get("totalCost") or parts_cost)
    desc = f"Maintenance WO {data.get('woId', '')}".strip()
    db_trans = models.Transaction(
        date=datetime.utcnow().date().isoformat(),
        type="expense",
        category="Maintenance",
        desc=desc,
        method="maintenance",
        amount=total,
    )
    db.add(db_trans)
    db.commit()

    # inventory reduction best-effort if helper available
    if apply_po_receipt:
        try:
            # reuse helper with negative sign by flipping qty
            neg_parts = []
            for p in parts:
                neg_parts.append({"sku": p.get("sku"), "qty": -(p.get("qty") or 0)})
            apply_po_receipt(neg_parts)
        except Exception:
            pass


def _process_quality_nonconformance(event: Dict[str, Any], db: Session) -> None:
    data = event.get("eventData") or {}
    qty = float(data.get("qty") or 0)
    cost = float(data.get("cost") or 0)
    amount = cost if cost else 0
    desc = f"Quality NC {data.get('ncId', '')}".strip()
    db_trans = models.Transaction(
        date=datetime.utcnow().date().isoformat(),
        type="expense",
        category="Quality",
        desc=desc,
        method="quality",
        amount=amount,
    )
    db.add(db_trans)
    db.commit()

    if apply_po_receipt and qty:
        try:
            apply_po_receipt([{"sku": data.get("sku"), "qty": -abs(qty)}])
        except Exception:
            pass


def _process_project_cost(event: Dict[str, Any], db: Session) -> None:
    data = event.get("eventData") or {}
    amount = float(data.get("amount") or 0)
    desc = f"Project cost {data.get('projectId', '')}".strip()
    db_trans = models.Transaction(
        date=datetime.utcnow().date().isoformat(),
        type="expense",
        category="Projects",
        desc=desc,
        method="projects",
        amount=amount,
    )
    db.add(db_trans)
    db.commit()



def _process_personnel_salary_paid(event: Dict[str, Any], db: Session) -> None:
    data = event.get("eventData") or {}
    amount = float(data.get("amount", 0))
    emp_name = data.get("employeeName") or "Personel"
    desc = f"Maaş ödemesi: {emp_name}"
    db_trans = models.Transaction(
        date=datetime.utcnow().date().isoformat(),
        type="expense",
        category="Payroll",
        desc=desc,
        method="salary_paid",
        amount=amount,
    )
    db.add(db_trans)
    db.commit()

PROCESSORS = {
    "sales.invoice_created": _process_sales_invoice_created,
    "sales.invoice_refunded": _process_sales_invoice_refunded,
    "inventory.stock_adjusted": _process_inventory_stock_adjusted,
    "procurement.po_received": _process_procurement_po_received,
    "procurement.invoice_created": _process_procurement_invoice_created,
    "personnel.payroll_posted": _process_personnel_payroll_posted,
    "personnel.salary_paid": _process_personnel_salary_paid,
    "maintenance.workorder_closed": _process_maintenance_workorder,
    "quality.nonconformance": _process_quality_nonconformance,
    "projects.cost_recorded": _process_project_cost,
}


@router.post("/consume")
def consume_events(db: Session = Depends(get_db)):
    if not ACCOUNTING_MODULE_ID:
        return {"processed": 0, "reason": "accounting module id missing"}

    pending = _manager.get_pending_events(ACCOUNTING_MODULE_ID)
    processed_ids: List[int] = []
    errors: List[Dict[str, Any]] = []

    for ev in pending:
        etype = ev.get("eventType")
        processor = PROCESSORS.get(etype)
        if not processor:
            errors.append({"id": ev.get("id"), "error": f"no processor for {etype}"})
            continue
        try:
            processor(ev, db)
            _manager.mark_event_processed(ev["id"])
            processed_ids.append(ev["id"])
        except Exception as exc:  # pragma: no cover - best-effort
            errors.append({"id": ev.get("id"), "error": str(exc)})
            continue

    return {"processed": len(processed_ids), "processedIds": processed_ids, "errors": errors}
