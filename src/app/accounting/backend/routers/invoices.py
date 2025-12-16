# backend/routers/invoices.py
from typing import List
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import SessionLocal
import models, schemas

router = APIRouter(
    prefix="/invoices",
    tags=["invoices"],
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ---- TÜM FATURALARI GETİR ----
@router.get("/", response_model=List[schemas.InvoiceOut])
def list_invoices(db: Session = Depends(get_db)):
    return (
        db.query(models.Invoice)
        .order_by(models.Invoice.id.desc())
        .all()
    )


# ---- TEK FATURA GETİR ----
@router.get("/{invoice_id}", response_model=schemas.InvoiceOut)
def get_invoice(invoice_id: int, db: Session = Depends(get_db)):
    invoice = (
        db.query(models.Invoice)
        .filter(models.Invoice.id == invoice_id)
        .first()
    )
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return invoice


# ---- YENİ FATURA OLUŞTUR ----
@router.post("/", response_model=schemas.InvoiceOut)
def create_invoice(
    payload: schemas.InvoiceCreate,
    db: Session = Depends(get_db),
):
    # Totalleri backend'de hesaplayalım
    subtotal = 0.0
    for item in payload.items:
        subtotal += item.quantity * item.unitPrice

    tax = subtotal * 0.18
    total = subtotal + tax

    today_str = datetime.utcnow().date().isoformat()

    # basit fatura numarası
    count = db.query(models.Invoice).count() + 1
    invoice_no = f"INV-{count:05d}"

    invoice = models.Invoice(
        invoiceNo=invoice_no,
        date=today_str,
        dueDate=payload.dueDate,
        customerName=payload.customerName,
        customerTax=payload.customerTax,
        subtotal=subtotal,
        tax=tax,
        total=total,
        status="Beklemede",
        notes=payload.notes,
    )

    db.add(invoice)
    db.commit()
    db.refresh(invoice)

    # satırları ekle
    for item in payload.items:
        total_line = item.quantity * item.unitPrice
        row = models.InvoiceItem(
            invoice_id=invoice.id,
            description=item.description,
            quantity=item.quantity,
            unitPrice=item.unitPrice,
            total=total_line,
        )
        db.add(row)

    db.commit()
    db.refresh(invoice)

    # --- MUHASEBE ENTEGRASYONU ---
    # Fatura tipi: gelir (satış) veya gider (alım) olarak belirle
    invoice_type = "Income" if payload.isSales else "Expense"
    category = "Sales" if payload.isSales else "Procurement"
    desc = f"Fatura: {invoice_no} - {payload.customerName}"
    db_trans = models.Transaction(
        date=today_str,
        type=invoice_type,
        category=category,
        desc=desc,
        method="invoice",
        amount=total,
    )
    db.add(db_trans)
    db.commit()

    return invoice


# ---- FATURA STATUS GÜNCELLE ----
@router.patch("/{invoice_id}/status", response_model=schemas.InvoiceOut)
def update_invoice_status(
    invoice_id: int,
    body: schemas.InvoiceStatusUpdate,
    db: Session = Depends(get_db),
):
    invoice = (
        db.query(models.Invoice)
        .filter(models.Invoice.id == invoice_id)
        .first()
    )
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")

    invoice.status = body.status
    db.commit()
    db.refresh(invoice)
    return invoice


# ---- FATURA SİL ----
@router.delete("/{invoice_id}")
def delete_invoice(invoice_id: int, db: Session = Depends(get_db)):
    invoice = (
        db.query(models.Invoice)
        .filter(models.Invoice.id == invoice_id)
        .first()
    )
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")

    db.delete(invoice)
    db.commit()
    return {"ok": True}
