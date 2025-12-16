# backend/schemas.py

from typing import List, Optional
from pydantic import BaseModel, ConfigDict


# ---------- TRANSACTIONS ----------

class TransactionBase(BaseModel):
    date: str
    type: str          # "Gelir" | "Gider"
    category: str
    desc: str
    method: str
    amount: float


class TransactionCreate(TransactionBase):
    pass


class TransactionUpdate(TransactionBase):
    pass


class TransactionOut(TransactionBase):
    id: int

    model_config = ConfigDict(from_attributes=True)


# ---------- INVOICES ----------

class InvoiceItemCreate(BaseModel):
    description: str
    quantity: int
    unitPrice: float


class InvoiceItemOut(InvoiceItemCreate):
    id: int
    total: float
    invoice_id: int

    model_config = ConfigDict(from_attributes=True)


class InvoiceCreate(BaseModel):
    customerName: str
    customerTax: str
    dueDate: str
    notes: Optional[str] = None
    items: List[InvoiceItemCreate]
    isSales: bool = True

class InvoiceStatusUpdate(BaseModel):
    status: str  # "Ödendi" | "Beklemede" | "Gecikmiş" vs.
    


class InvoiceOut(BaseModel):
    id: int
    invoiceNo: str
    date: str
    dueDate: str
    customerName: str
    customerTax: str
    subtotal: float
    tax: float
    total: float
    status: str
    notes: Optional[str] = None
    items: List[InvoiceItemOut]

    model_config = ConfigDict(from_attributes=True)
