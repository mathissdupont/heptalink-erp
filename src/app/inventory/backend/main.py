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

# --- Her modülün kendi veritabanı ---
BASE_DIR = Path(__file__).resolve().parent
DB_PATH = str(BASE_DIR / "db" / "heptalink_inventory.db")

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

def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

# --- DEMİRBAŞ (ASSET) TABLOSU OLUŞTURMA ---
def init_asset_table():
    with get_conn() as conn:
        conn.execute('''
            CREATE TABLE IF NOT EXISTS assets (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                serial TEXT,
                category TEXT,
                assigned_to TEXT,
                status TEXT,
                purchase_date TEXT,
                value REAL
            )
        ''')
        conn.commit()
init_asset_table()

# --- ASSET (DEMİRBAŞ) SCHEMA ---
from pydantic import Field
class Asset(BaseModel):
    id: int
    name: str
    serial: str = ""
    category: str = ""
    assigned_to: str = ""
    status: str = "Boşta"
    purchase_date: str = ""
    value: float = 0.0

class AssetCreate(BaseModel):
    name: str
    serial: str = ""
    category: str = ""
    assigned_to: str = ""
    status: str = "Boşta"
    purchase_date: str = ""
    value: float = 0.0

class AssetUpdate(BaseModel):
    name: str = None
    serial: str = None
    category: str = None
    assigned_to: str = None
    status: str = None
    purchase_date: str = None
    value: float = None

# --- ASSET CRUD ENDPOINTS ---
@app.get("/inventory/assets", response_model=List[Asset])
def list_assets():
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM assets ORDER BY id ASC").fetchall()
    return [Asset(**dict(row)) for row in rows]

@app.post("/inventory/assets", response_model=Asset)
def create_asset(payload: AssetCreate):
    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            """
            INSERT INTO assets (name, serial, category, assigned_to, status, purchase_date, value)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (payload.name, payload.serial, payload.category, payload.assigned_to, payload.status, payload.purchase_date, payload.value)
        )
        asset_id = cur.lastrowid
        conn.commit()
        row = cur.execute("SELECT * FROM assets WHERE id = ?", (asset_id,)).fetchone()
    return Asset(**dict(row))

@app.get("/inventory/assets/{asset_id}", response_model=Asset)
def get_asset(asset_id: int):
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM assets WHERE id = ?", (asset_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Asset not found")
    return Asset(**dict(row))

@app.put("/inventory/assets/{asset_id}", response_model=Asset)
def update_asset(asset_id: int, payload: AssetUpdate):
    with get_conn() as conn:
        cur = conn.cursor()
        # Build update query dynamically
        updates = []
        params = []
        for field, value in payload.dict(exclude_unset=True).items():
            updates.append(f"{field} = ?")
            params.append(value)
        if not updates:
            raise HTTPException(status_code=400, detail="No fields to update")
        params.append(asset_id)
        query = f"UPDATE assets SET {', '.join(updates)} WHERE id = ?"
        cur.execute(query, params)
        conn.commit()
        row = cur.execute("SELECT * FROM assets WHERE id = ?", (asset_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Asset not found")
    return Asset(**dict(row))

@app.delete("/inventory/assets/{asset_id}")
def delete_asset(asset_id: int):
    with get_conn() as conn:
        cur = conn.cursor()
        row = cur.execute("SELECT id FROM assets WHERE id = ?", (asset_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Asset not found")
        cur.execute("DELETE FROM assets WHERE id = ?", (asset_id,))
        conn.commit()
    return {"ok": True, "message": "Asset deleted"}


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
    is_sellable: bool = True
    created_at: str    # DB'de TEXT, şimdilik string olarak alıyoruz
    quantity: int
    unit_price: float = 0.0
    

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
    is_sellable: bool = True
    quantity: int = 0
    unit_price: float = 0.0


class ProductUpdate(BaseModel):
    sku: Optional[str] = None
    name: Optional[str] = None
    category_id: Optional[int] = None
    supplier_id: Optional[int] = None
    unit: Optional[str] = None
    barcode: Optional[str] = None
    min_stock: Optional[int] = None
    is_active: Optional[bool] = None
    is_sellable: Optional[bool] = None
    unit_price: Optional[float] = None



@app.get("/inventory/products", response_model=List[Product])
def list_products(sellable_only: bool = False):
    """
    products tablosundan kayıt çekip JSON döner.
    sellable_only=true ile sadece satılabilir ürünleri döner (POS için)
    """
    with get_conn() as conn:
        query = """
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
                is_sellable,
                created_at,
                quantity,
                unit_price
            FROM products
        """
        
        if sellable_only:
            query += " WHERE is_sellable = 1 AND is_active = 1"
        
        query += " ORDER BY id ASC"
        
        rows = conn.execute(query).fetchall()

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
            is_sellable=bool(row["is_sellable"]),
            created_at=row["created_at"],
            quantity=row["quantity"],
            unit_price=row["unit_price"] if "unit_price" in row.keys() else 0.0,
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
            INSERT INTO products(sku, name, category_id, supplier_id, unit, barcode, min_stock, is_active, is_sellable, created_at, quantity, unit_price)
            VALUES(?,?,?,?,?,?,?,?,?,?,?,?)
            """,
            (payload.sku, payload.name, payload.category_id, payload.supplier_id, payload.unit, 
             payload.barcode, payload.min_stock, 1, 1 if payload.is_sellable else 0, now, payload.quantity, payload.unit_price),
        )
        product_id = cur.lastrowid
        conn.commit()
        row = cur.execute(
            """
            SELECT id, sku, name, category_id, supplier_id, unit, barcode, min_stock, is_active, is_sellable, created_at, quantity, unit_price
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
        is_sellable=bool(row["is_sellable"]),
        created_at=row["created_at"],
        quantity=row["quantity"],
        unit_price=row["unit_price"] if "unit_price" in row.keys() else 0.0,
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
        if payload.is_sellable is not None:
            updates.append("is_sellable = ?")
            params.append(int(payload.is_sellable))
        if payload.unit_price is not None:
            updates.append("unit_price = ?")
            params.append(payload.unit_price)
        if not updates:
            raise HTTPException(status_code=400, detail="No fields to update")
        params.append(product_id)
        query = f"UPDATE products SET {', '.join(updates)} WHERE id = ?"
        cur.execute(query, params)
        conn.commit()
        updated = cur.execute(
            """
            SELECT id, sku, name, category_id, supplier_id, unit, barcode, min_stock, is_active, is_sellable, created_at, quantity, unit_price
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
        is_sellable=bool(updated["is_sellable"]),
        created_at=updated["created_at"],
        quantity=updated["quantity"],
        unit_price=updated["unit_price"] if "unit_price" in updated.keys() else 0.0,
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
                barcode, min_stock, is_active, is_sellable, created_at, quantity, unit_price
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
                barcode, min_stock, is_active, is_sellable, created_at, quantity, unit_price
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
        is_sellable=bool(updated["is_sellable"]),
        created_at=updated["created_at"],
        quantity=updated["quantity"],
        unit_price=updated["unit_price"] if "unit_price" in updated.keys() else 0.0,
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
