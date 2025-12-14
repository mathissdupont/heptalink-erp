from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import sqlite3
from pathlib import Path


app = FastAPI(title="Heptalink Inventory API")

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

        # Ürün var mı kontrol et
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

        # Quantity güncelle
        cur.execute(
            "UPDATE products SET quantity = ? WHERE id = ?",
            (new_qty, product_id),
        )
        conn.commit()

        # Güncel halini tekrar oku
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



@app.get("/")
def root():
    return {"status": "ok", "db_path": str(DB_PATH)}
