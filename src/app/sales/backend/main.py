from datetime import datetime
from typing import List, Optional
import httpx
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.orm import Session

from backend.core.module_manager import get_module_manager
from database import Base, engine, get_db
import models
import logging
from io import BytesIO
from fastapi.responses import StreamingResponse
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
import os
import json
from urllib.request import urlopen, Request
from urllib.error import URLError, HTTPError


# --------- FastAPI app + CORS ---------

app = FastAPI(title="Sales Module API")

# Module metadata for event publishing
_manager = get_module_manager()
_sales = _manager.get_module_by_name("sales") if _manager else None
_accounting = _manager.get_module_by_name("accounting") if _manager else None
SALES_MODULE_ID: Optional[int] = _sales["id"] if _sales else None
ACCOUNTING_MODULE_ID: Optional[int] = _accounting["id"] if _accounting else None
logger = logging.getLogger(__name__)

# Inventory service base URL (configurable via env)
# Default points to Next.js proxy so calls stay within the boundary.
INVENTORY_URL = os.getenv(
    "INVENTORY_SERVICE_URL",
    "http://backend:5002"
)



@app.get("/")
def root():
    """Root endpoint - Sales API info"""
    return {
        "service": "sales-backend",
        "version": "1.0.0",
        "status": "running",
        "endpoints": {
            "sales": "/api/sales",
            "invoices": "/api/invoices",
            "products": "/api/products",
            "docs": "/docs"
        }
    }


def _fetch_inventory_products() -> list:
    """Fetch products from Inventory service."""
    url = f"{INVENTORY_URL.rstrip('/')}/inventory/products"
    try:
        req = Request(url, headers={"Accept": "application/json"})
        with urlopen(req, timeout=5) as resp:
            data = resp.read().decode("utf-8")
            return json.loads(data)
    except HTTPError as e:
        logger.error("Inventory HTTP error %s: %s", e.code, e.reason)
        raise HTTPException(status_code=502, detail="Inventory service unavailable")
    except URLError as e:
        logger.error("Inventory URL error: %s", e.reason)
        raise HTTPException(status_code=502, detail="Inventory service unavailable")
    except Exception as e:
        logger.error("Inventory fetch failed: %s", e)
        raise HTTPException(status_code=502, detail="Inventory service unavailable")


@app.get("/api/products")
def list_products(sellable_only: bool = True):
    """Proxy endpoint: returns products from Inventory module.
    
    sellable_only=true (default): Sadece satılabilir ve stokta olan ürünleri döner (POS için)
    sellable_only=false: Tüm ürünleri döner
    """
    products = _fetch_inventory_products()
    
    if sellable_only:
        # Filtreleme: sadece satılabilir ve aktif ürünler
        products = [p for p in products if p.get('is_sellable', True) and p.get('is_active', True) and p.get('quantity', 0) > 0]
    
    return products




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
    
    # Publish refund event to accounting (negative transaction)
    try:
        if SALES_MODULE_ID:
            now_str = datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")
            _manager.publish_event(
                source_module_id=SALES_MODULE_ID,
                event_type="sales.invoice_refunded",
                event_data={
                    "saleId": sale.id,
                    "saleCode": sale.sale_code,
                    "total": -float(sale.total_amount),  # Negative for refund
                    "currency": "TRY",
                    "refundedAt": now_str,
                },
                target_module_id=ACCOUNTING_MODULE_ID,
            )
        else:
            logger.warning("Sales module id missing; refund event not published")
    except Exception as exc:
        logger.warning("Event publish failed (sales.invoice_refunded): %s", exc)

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
def get_sale_detail(sale_id: str, db: Session = Depends(get_db)):
    # Eğer sale_id tamamen rakamsa id ile, değilse sale_code ile arama yap
    if sale_id.isdigit():
        sale = db.query(models.Sale).filter(models.Sale.id == int(sale_id)).first()
    else:
        sale = db.query(models.Sale).filter(models.Sale.sale_code == sale_id).first()
    if not sale:
        raise HTTPException(status_code=404, detail="Satış bulunamadı")
    return sale


@app.post("/api/sales", response_model=CreateSaleResponse)
async def create_sale(payload: CreateSaleRequest, db: Session = Depends(get_db)):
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
    # Inventory stoklarını 1 kez çek
    inv_products = _fetch_inventory_products()  # GET /inventory/products
    inv_qty_by_id = {int(p["id"]): int(p.get("quantity", 0)) for p in inv_products}
    # S000123 formatında kod
    sale.sale_code = f"S{sale.id:06d}"

    # Satıştan sonra fatura kaydı oluştur
    invoice = models.Invoice(
        invoice_code=f"INV-{sale.id:06d}",
        sale_id=sale.id,
        date_time=now_str,
        customer="Bireysel Müşteri",
        amount=total,
        invoice_type="Normal",
        status="Kesildi",
    )
    db.add(invoice)

    # Kalemleri ekle ve stok düşür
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

        # Inventory'den stok düşür (liste üzerinden qty bulup yeni qty yaz)
        current_qty = inv_qty_by_id.get(int(item.product_id))
        if current_qty is None:
            raise HTTPException(status_code=400, detail=f"Ürün bulunamadı (inventory): {item.product_id}")

        new_qty = current_qty - int(item.quantity)
        if new_qty < 0:
            raise HTTPException(status_code=400, detail=f"Yetersiz stok (Ürün {item.product_id})")

        try:
            url = f"{INVENTORY_URL.rstrip('/')}/inventory/products/{item.product_id}/quantity"
            body = json.dumps({
                "quantity": new_qty,
                "reason": f"Sales - Invoice {sale.sale_code}",
                "docType": "SALE",
                "docId": str(sale.id)
            }).encode("utf-8")

            req = Request(
                url,
                data=body,
                headers={"Content-Type": "application/json", "Accept": "application/json"},
                method="PUT"
            )
            with urlopen(req, timeout=5) as resp:
                resp.read()

            # aynı satışta aynı üründen tekrar düşerse doğru hesaplasın
            inv_qty_by_id[int(item.product_id)] = new_qty

            logger.info(f"✅ Stok güncellendi: Ürün {item.product_id}, {current_qty} → {new_qty}")
        except HTTPError as e:
            logger.error("Inventory HTTP error %s: %s", e.code, e.reason)
            raise HTTPException(status_code=502, detail="Inventory service unavailable")
        except URLError as e:
            logger.error("Inventory URL error: %s", e.reason)
            raise HTTPException(status_code=502, detail="Inventory service unavailable")


        logger.info(
            f"✅ Stok güncellendi: Ürün {item.product_id}, {current_qty} → {new_qty}"
        )


    db.commit()
    db.refresh(sale)
    try:
        if SALES_MODULE_ID:
            _manager.publish_event(
                source_module_id=SALES_MODULE_ID,
                event_type="sales.invoice_created",
                event_data={
                    "invoiceId": invoice.id,
                    "invoiceCode": invoice.invoice_code,
                    "saleId": sale.id,
                    "saleCode": sale.sale_code,
                    "customerId": None,
                    "total": float(sale.total_amount),
                    "currency": "TRY",
                    "issuedAt": now_str,
                    "lines": [
                        {
                            "sku": str(item.product_id),
                            "qty": item.quantity,
                            "unitPrice": item.unit_price,
                            "lineTotal": item.quantity * item.unit_price,
                        }
                        for item in payload.items
                    ],
                },
                target_module_id=ACCOUNTING_MODULE_ID,
            )
        else:
            logger.warning("Sales module id missing; event not published")
    except Exception as exc:
        logger.warning("Event publish failed (sales.invoice_created): %s", exc)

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
