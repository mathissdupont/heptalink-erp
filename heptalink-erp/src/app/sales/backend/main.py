from datetime import datetime
from typing import List

from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import Base, engine, get_db
import models
from io import BytesIO
from fastapi.responses import StreamingResponse
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas



# --------- FastAPI app + CORS ---------

app = FastAPI(title="Sales Module API")

@app.get("/api/sales/{sale_id}/invoice")
def download_invoice(sale_id: int, db: Session = Depends(get_db)):
    # Satış + kalemleri çek
    sale = (
        db.query(models.Sale)
        .filter(models.Sale.id == sale_id)
        .first()
    )
    if not sale:
        raise HTTPException(status_code=404, detail="Satış bulunamadı")

    items = sale.items  # relationship zaten var 

    # PDF buffer
    buffer = BytesIO()
    p = canvas.Canvas(buffer, pagesize=A4)
    width, height = A4

    y = height - 50

    # --- HEADER ---
    p.setFont("Helvetica-Bold", 20)
    p.drawString(50, y, "INVOICE")
    y -= 30

    p.setFont("Helvetica", 10)
    p.drawString(50, y, f"Invoice No: {sale.sale_code}")
    y -= 15
    p.drawString(50, y, f"Date: {sale.date_time}")
    y -= 15
    p.drawString(50, y, f"Cashier: {sale.cashier}")
    y -= 30

    # --- TABLE HEADER ---
    p.setFont("Helvetica-Bold", 10)
    p.drawString(50, y, "ITEM")
    p.drawString(250, y, "PRICE")
    p.drawString(320, y, "QTY")
    p.drawString(370, y, "TOTAL")
    y -= 15
    p.line(50, y, 500, y)
    y -= 15

    # --- ITEMS ---
    p.setFont("Helvetica", 10)
    for it in items:
        if y < 80:  # yeni sayfa
            p.showPage()
            y = height - 50

        p.drawString(50, y, f"Product #{it.product_id}")
        p.drawRightString(300, y, f"{it.unit_price:.2f}")
        p.drawRightString(350, y, str(it.quantity))
        p.drawRightString(430, y, f"{it.line_total:.2f}")
        y -= 15

    y -= 20
    p.line(50, y, 500, y)
    y -= 20

    # --- TOTAL ---
    p.setFont("Helvetica-Bold", 12)
    p.drawRightString(430, y, f"TOTAL: {sale.total_amount:.2f}")

    y -= 40
    p.setFont("Helvetica", 10)
    p.drawString(50, y, "Thank you!")

    p.showPage()
    p.save()

    buffer.seek(0)
    filename = f"invoice-{sale.sale_code}.pdf"

    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"'
        },
    )

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Tablo yoksa oluştursun (varsa dokunmaz)
Base.metadata.create_all(bind=engine)


# ---------- Pydantic şemalar ----------

class SaleItemIn(BaseModel):
    product_id: int
    quantity: int
    unit_price: float


class CreateSaleRequest(BaseModel):
    items: List[SaleItemIn]
    payment_method: str
    discount_amount: float = 0.0
    cashier: str = "Demo User"


class CreateSaleResponse(BaseModel):
    sale_id: int
    sale_code: str
    total_amount: float


class SaleOut(BaseModel):
    id: int
    sale_code: str
    date_time: str
    cashier: str
    total_amount: float
    payment_method: str
    status: str

    class Config:
        from_attributes = True   # (FastAPI 0.115+ için) orm_mode yerine


class SaleItemOut(BaseModel):
    product_id: int
    quantity: int
    unit_price: float
    line_total: float

    class Config:
        from_attributes = True


class SaleDetailOut(SaleOut):
    items: List[SaleItemOut]

class InvoiceOut(BaseModel):
    id: int
    invoice_code: str
    sale_id: int
    sale_code: str
    date_time: str
    customer: str
    amount: float
    invoice_type: str
    status: str

    class Config:
        from_attributes = True



# ---------- ENDPOINTLER ----------



@app.post("/api/sales/{sale_id}/refund", response_model=SaleOut)
def refund_sale(sale_id: int, db: Session = Depends(get_db)):
    # Satışı bul
    sale = db.query(models.Sale).filter(models.Sale.id == sale_id).first()
    if not sale:
        raise HTTPException(status_code=404, detail="Satış bulunamadı")

    # Zaten iade / iptal edilmişse engelle
    if sale.status == "İade Edildi":
        raise HTTPException(status_code=400, detail="Bu satış zaten iade edilmiş")
    if sale.status == "İptal":
        raise HTTPException(status_code=400, detail="İptal edilmiş satış iade edilemez")

    # Şimdilik sadece statüyü değiştir (stok işi sonra)
    sale.status = "İade Edildi"

    db.commit()
    db.refresh(sale)

    return sale

@app.get("/api/sales", response_model=List[SaleOut])
def list_sales(limit: int = 50, db: Session = Depends(get_db)):
    sales = (
        db.query(models.Sale)
        .order_by(models.Sale.id.desc())
        .limit(limit)
        .all()
    )
    return sales


@app.get("/api/sales/{sale_id}", response_model=SaleDetailOut)
def get_sale_detail(sale_id: int, db: Session = Depends(get_db)):
    sale = db.query(models.Sale).filter(models.Sale.id == sale_id).first()
    if not sale:
        raise HTTPException(status_code=404, detail="Satış bulunamadı")
    return sale


@app.post("/api/sales", response_model=CreateSaleResponse)
def create_sale(payload: CreateSaleRequest, db: Session = Depends(get_db)):
    if not payload.items:
        raise HTTPException(status_code=400, detail="Sepet boş")

    # Ara toplam hesapla
    subtotal = 0.0
    for item in payload.items:
        if item.quantity <= 0:
            raise HTTPException(status_code=400, detail="Adet 0 olamaz")
        subtotal += item.quantity * item.unit_price

    total = max(0.0, subtotal - payload.discount_amount)

    # Satış kaydı
    now_str = datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")

    sale = models.Sale(
        sale_code="",
        date_time=now_str,
        cashier=payload.cashier,
        total_amount=total,
        payment_method=payload.payment_method,
        status="Tamamlandı",
    )
    db.add(sale)
    db.flush()  # sale.id üretildi

    # S000123 formatında kod
    sale.sale_code = f"S{sale.id:06d}"

        # Satıştan sonra fatura kaydı oluştur
    invoice = models.Invoice(
        invoice_code=f"INV-{sale.id:06d}",
        sale_id=sale.id,
        date_time=now_str,             # yukarıda zaten now_str üretiyorsun
        customer="Bireysel Müşteri",   # şimdilik sabit, sonra müşteri sistemine bağlarız
        amount=total,
        invoice_type="Normal",
        status="Kesildi",
    )
    db.add(invoice)

    # Kalemleri ekle
    for item in payload.items:
        line_total = item.quantity * item.unit_price
        si = models.SaleItem(
            sale_id=sale.id,
            product_id=item.product_id,
            quantity=item.quantity,
            unit_price=item.unit_price,
            line_total=line_total,
        )
        db.add(si)

    db.commit()
    db.refresh(sale)

    return CreateSaleResponse(
        sale_id=sale.id,
        sale_code=sale.sale_code,
        total_amount=float(sale.total_amount),
    )

@app.get("/api/invoices", response_model=List[InvoiceOut])
def list_invoices(db: Session = Depends(get_db)):
    invoices = (
        db.query(models.Invoice)
        .order_by(models.Invoice.id.desc())
        .all()
    )
    return invoices