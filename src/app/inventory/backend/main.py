from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import sqlite3
from pathlib import Path
import logging
from datetime import datetime

from backend.core.module_manager import get_module_manager
import sys
from pathlib import Path

# Add parent dir to path for absolute imports
sys.path.insert(0, str(Path(__file__).resolve().parent))
import events

app = FastAPI(title="Heptalink Inventory API")
logger = logging.getLogger(__name__)

_manager = get_module_manager()
_inventory = _manager.get_module_by_name("inventory") if _manager else None
_accounting = _manager.get_module_by_name("accounting") if _manager else None
INVENTORY_MODULE_ID = _inventory["id"] if _inventory else None
ACCOUNTING_MODULE_ID = _accounting["id"] if _accounting else None


# --- CORS Ayarları ---
origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Event consumer for inventory adjustments from other modules
app.include_router(events.router)

# --- DB YOLU ---
# main.py'nin yanındaki db klasörünü baz alıyoruz
BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "db" / "heptalink_inventory.db"


def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


# --- SCHEMA (frontend'in göreceği alanlar) ---
class Product(BaseModel):
    id: int
    sku: str
    name: str
    category_id: Optional[int] = None
    supplier_id: Optional[int] = None
    unit: str
    barcode: Optional[str] = None
    min_stock: int
    is_active: bool
    created_at: str    # DB'de TEXT, şimdilik string olarak alıyoruz
    quantity: int
    

class QuantityUpdate(BaseModel):
    quantity: int
    reason: Optional[str] = None
    docType: Optional[str] = None
    docId: Optional[str] = None
    unitCost: Optional[float] = None


class ProductCreate(BaseModel):
    sku: str
    name: str
    category_id: Optional[int] = None
    supplier_id: Optional[int] = None
    unit: str = "pcs"
    barcode: Optional[str] = None
    min_stock: int = 0
    quantity: int = 0


class ProductUpdate(BaseModel):
    sku: Optional[str] = None
    name: Optional[str] = None
    category_id: Optional[int] = None
    supplier_id: Optional[int] = None
    unit: Optional[str] = None
    barcode: Optional[str] = None
    min_stock: Optional[int] = None
    is_active: Optional[bool] = None



@app.get("/inventory/products", response_model=List[Product])
def list_products():
    """
    products tablosundan kayıt çekip JSON döner.
    """
    with get_conn() as conn:
        rows = conn.execute(
            """
            SELECT
                id,
                sku,
                name,
                category_id,
                supplier_id,
                unit,
                barcode,
                min_stock,
                is_active,
                created_at,
                quantity
            FROM products
            ORDER BY id ASC
            """
        ).fetchall()

    products = [
        Product(
            id=row["id"],
            sku=row["sku"],
            name=row["name"],
            category_id=row["category_id"],
            supplier_id=row["supplier_id"],
            unit=row["unit"],
            barcode=row["barcode"],
            min_stock=row["min_stock"],
            is_active=bool(row["is_active"]),
            created_at=row["created_at"],
            quantity=row["quantity"],
        )
        for row in rows
    ]
    return products


@app.post("/inventory/products", response_model=Product)
def create_product(payload: ProductCreate):
    """Create new product"""
    now = datetime.utcnow().isoformat()
    
    with get_conn() as conn:
        cur = conn.cursor()
        
        # Check if SKU already exists
        existing = cur.execute("SELECT id FROM products WHERE sku = ?", (payload.sku,)).fetchone()
        if existing:
            raise HTTPException(status_code=400, detail="SKU already exists")
        
        cur.execute(
            """
            INSERT INTO products(sku, name, category_id, supplier_id, unit, barcode, min_stock, is_active, created_at, quantity)
            VALUES(?,?,?,?,?,?,?,?,?,?)
            """,
            (payload.sku, payload.name, payload.category_id, payload.supplier_id, payload.unit, 
             payload.barcode, payload.min_stock, 1, now, payload.quantity),
        )
        product_id = cur.lastrowid
        conn.commit()
        
        row = cur.execute(
            """
            SELECT id, sku, name, category_id, supplier_id, unit, barcode, min_stock, is_active, created_at, quantity
            FROM products WHERE id = ?
            """,
            (product_id,),
        ).fetchone()
    
    return Product(
        id=row["id"],
        sku=row["sku"],
        name=row["name"],
        category_id=row["category_id"],
        supplier_id=row["supplier_id"],
        unit=row["unit"],
        barcode=row["barcode"],
        min_stock=row["min_stock"],
        is_active=bool(row["is_active"]),
        created_at=row["created_at"],
        quantity=row["quantity"],
    )


@app.put("/inventory/products/{product_id}", response_model=Product)
def update_product(product_id: int, payload: ProductUpdate):
    """Update product details (not quantity)"""
    with get_conn() as conn:
        cur = conn.cursor()
        
        # Check if product exists
        row = cur.execute("SELECT id FROM products WHERE id = ?", (product_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Product not found")
        
        # Build update query dynamically
        updates = []
        params = []
        
        if payload.sku is not None:
            updates.append("sku = ?")
            params.append(payload.sku)
        if payload.name is not None:
            updates.append("name = ?")
            params.append(payload.name)
        if payload.category_id is not None:
            updates.append("category_id = ?")
            params.append(payload.category_id)
        if payload.supplier_id is not None:
            updates.append("supplier_id = ?")
            params.append(payload.supplier_id)
        if payload.unit is not None:
            updates.append("unit = ?")
            params.append(payload.unit)
        if payload.barcode is not None:
            updates.append("barcode = ?")
            params.append(payload.barcode)
        if payload.min_stock is not None:
            updates.append("min_stock = ?")
            params.append(payload.min_stock)
        if payload.is_active is not None:
            updates.append("is_active = ?")
            params.append(int(payload.is_active))
        
        if not updates:
            raise HTTPException(status_code=400, detail="No fields to update")
        
        params.append(product_id)
        query = f"UPDATE products SET {', '.join(updates)} WHERE id = ?"
        cur.execute(query, params)
        conn.commit()
        
        updated = cur.execute(
            """
            SELECT id, sku, name, category_id, supplier_id, unit, barcode, min_stock, is_active, created_at, quantity
            FROM products WHERE id = ?
            """,
            (product_id,),
        ).fetchone()
    
    return Product(
        id=updated["id"],
        sku=updated["sku"],
        name=updated["name"],
        category_id=updated["category_id"],
        supplier_id=updated["supplier_id"],
        unit=updated["unit"],
        barcode=updated["barcode"],
        min_stock=updated["min_stock"],
        is_active=bool(updated["is_active"]),
        created_at=updated["created_at"],
        quantity=updated["quantity"],
    )


@app.delete("/inventory/products/{product_id}")
def delete_product(product_id: int):
    """Delete product"""
    with get_conn() as conn:
        cur = conn.cursor()
        
        # Check if product exists
        row = cur.execute("SELECT id FROM products WHERE id = ?", (product_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Product not found")
        
        cur.execute("DELETE FROM products WHERE id = ?", (product_id,))
        conn.commit()
    
    return {"ok": True, "message": "Product deleted"}


@app.put("/inventory/products/{product_id}/quantity", response_model=Product)
def update_product_quantity(product_id: int, payload: QuantityUpdate):
    """
    Belirli ürünün quantity alanını günceller ve güncel ürünü döner.
    """
    new_qty = payload.quantity
    if new_qty < 0:
        raise HTTPException(status_code=400, detail="Quantity cannot be negative")

    with get_conn() as conn:
        cur = conn.cursor()

        row = cur.execute(
            """
            SELECT
                id, sku, name, category_id, supplier_id, unit,
                barcode, min_stock, is_active, created_at, quantity
            FROM products
            WHERE id = ?
            """,
            (product_id,),
        ).fetchone()

        if row is None:
            raise HTTPException(status_code=404, detail="Product not found")

        old_qty = row["quantity"]
        delta = new_qty - old_qty

        cur.execute(
            "UPDATE products SET quantity = ? WHERE id = ?",
            (new_qty, product_id),
        )
        conn.commit()

        updated = cur.execute(
            """
            SELECT
                id, sku, name, category_id, supplier_id, unit,
                barcode, min_stock, is_active, created_at, quantity
            FROM products
            WHERE id = ?
            """,
            (product_id,),
        ).fetchone()

    product = Product(
        id=updated["id"],
        sku=updated["sku"],
        name=updated["name"],
        category_id=updated["category_id"],
        supplier_id=updated["supplier_id"],
        unit=updated["unit"],
        barcode=updated["barcode"],
        min_stock=updated["min_stock"],
        is_active=bool(updated["is_active"]),
        created_at=updated["created_at"],
        quantity=updated["quantity"],
    )

    # Publish inventory.stock_adjusted for accounting if a change occurred
    if delta != 0 and INVENTORY_MODULE_ID:
        try:
            _manager.publish_event(
                source_module_id=INVENTORY_MODULE_ID,
                event_type="inventory.stock_adjusted",
                event_data={
                    "sku": product.sku,
                    "deltaQty": delta,
                    "reason": payload.reason or "manual_adjustment",
                    "docType": payload.docType or "inventory_adjustment",
                    "docId": payload.docId or str(product.id),
                    "unitCost": payload.unitCost or 0,
                },
                target_module_id=ACCOUNTING_MODULE_ID,
            )
        except Exception as exc:
            logger.warning("Event publish failed (inventory.stock_adjusted): %s", exc)

    return product



@app.get("/")
def root():
    return {"status": "ok", "db_path": str(DB_PATH)}
