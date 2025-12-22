# NOTE: All endpoints are now protected by JWT authentication and role-based access control.
from fastapi import FastAPI, HTTPException, Depends, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import sqlite3
from pathlib import Path
import logging
from datetime import datetime, timedelta

# --- JWT Auth Utilities (imported from auth-backend, can be refactored to shared package) ---
import jwt
import requests
import os

AUTH_SECRET_KEY = os.getenv("JWT_SECRET", "super-secret-jwt-key-change-this-in-production")
AUTH_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")

# Local dev: auth servis 5006
AUTH_SERVICE_URL = os.getenv("AUTH_SERVICE_URL", "http://backend:5006")



def decode_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, AUTH_SECRET_KEY, algorithms=[AUTH_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

def get_current_user(authorization: str = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = authorization.replace("Bearer ", "")
    payload = decode_token(token)
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token payload")
    # Optionally fetch user info from auth-backend (for role)
    try:
        resp = requests.get(f"{AUTH_SERVICE_URL}/auth/me", headers={"Authorization": f"Bearer {token}"}, timeout=3)
        if resp.status_code != 200:
            raise HTTPException(status_code=401, detail="User not found or inactive")
        user = resp.json()
        return user
    except Exception:
        raise HTTPException(status_code=401, detail="Auth service unreachable")

def require_role(required_roles):
    def role_checker(user=Depends(get_current_user)):
        if isinstance(required_roles, str):
            roles = [required_roles]
        else:
            roles = required_roles
        # Accept both 'role' and 'is_admin' for backward compatibility
        user_role = user.get("role")
        is_admin = user.get("is_admin", False)
        if user_role in roles or (is_admin and "Admin" in roles):
            return user
        raise HTTPException(status_code=403, detail="Insufficient role")
    return role_checker

from backend.core.module_manager import get_module_manager
import sys
from pathlib import Path


# Add parent dir to path for absolute imports
sys.path.insert(0, str(Path(__file__).resolve().parent))
import events

def _is_running_in_docker() -> bool:
    return Path("/.dockerenv").exists() or os.getenv("RUNNING_IN_DOCKER") == "1"


# --- Her modülün kendi veritabanı ---
BASE_DIR = Path(__file__).resolve().parent

# Docker-for-Windows bind-mount üzerinde SQLite disk I/O error çıkarabildiği için
# container içinde varsayılan olarak volume path kullanıyoruz.
_default_db = "/app/data/inventory.db" if _is_running_in_docker() else str(BASE_DIR / "db" / "heptalink_inventory.db")
DB_PATH = os.getenv("INVENTORY_DB_PATH", _default_db)


def _maybe_copy_legacy_db() -> None:
    # If running in Docker and using the default volume path, copy legacy DB (bind-mounted) if present.
    if not _is_running_in_docker():
        return
    if os.getenv("INVENTORY_DB_PATH"):
        return
    new_path = Path(DB_PATH)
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

        new_exists = new_path.exists()
        new_count = _count_products(new_path) if new_exists else 0

        # If new DB is missing OR empty, replace it with legacy.
        if (not new_exists) or (new_count == 0 and legacy_count > 0):
            new_path.parent.mkdir(parents=True, exist_ok=True)
            import shutil

            if new_exists:
                ts = datetime.utcnow().strftime("%Y%m%d%H%M%S")
                backup = new_path.with_suffix(new_path.suffix + f".bak-{ts}")
                shutil.copy2(str(new_path), str(backup))

            shutil.copy2(str(legacy_path), str(new_path))
    except Exception as exc:
        logger.warning("Inventory DB migration copy skipped: %s", exc)

app = FastAPI(title="Heptalink Inventory API")
logger = logging.getLogger(__name__)

# Ensure DB exists before serving requests
_maybe_copy_legacy_db()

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


@app.on_event("startup")
def startup() -> None:
    # Ensure all required tables exist (products, receipts, movements, assets)
    init_db()
    init_asset_table()

def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn
def init_db():
    with get_conn() as conn:
        conn.execute('''
            CREATE TABLE IF NOT EXISTS products (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                sku TEXT UNIQUE NOT NULL,
                name TEXT NOT NULL,
                category_id INTEGER,
                supplier_id INTEGER,
                unit TEXT NOT NULL,
                barcode TEXT,
                min_stock INTEGER DEFAULT 0,
                is_active INTEGER DEFAULT 1,
                is_sellable INTEGER DEFAULT 1,
                created_at TEXT NOT NULL,
                quantity INTEGER DEFAULT 0,
                unit_price REAL DEFAULT 0.0,
                unitCost REAL DEFAULT 0.0
            )
        ''')
        
        # init_db() içine ekle
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS inventory_receipts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                doc_id TEXT UNIQUE NOT NULL,     -- örn: QC-2025-123
                sku TEXT NOT NULL,
                qty INTEGER NOT NULL,
                unit_cost REAL DEFAULT 0,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.execute("CREATE INDEX IF NOT EXISTS idx_inventory_receipts_doc ON inventory_receipts(doc_id)")

        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS inventory_movements (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                product_id INTEGER NOT NULL,
                sku TEXT NOT NULL,
                movement_type TEXT NOT NULL, -- IN | OUT | ADJUST
                delta_qty INTEGER NOT NULL,
                new_qty INTEGER NOT NULL,
                reason TEXT,
                doc_type TEXT,
                doc_id TEXT,
                unit_cost REAL DEFAULT 0,
                created_at TEXT NOT NULL,
                created_by TEXT,
                FOREIGN KEY (product_id) REFERENCES products(id)
            )
            """
        )

        # Optional legacy schema support (some DBs have warehouse_id NOT NULL)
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
        ensure_column(conn, "warehouses", "created_at", "TEXT")

        now = datetime.utcnow().isoformat()
        wh_cols = {r["name"] for r in conn.execute("PRAGMA table_info(warehouses)").fetchall()}
        if "created_at" in wh_cols:
            conn.execute(
                "INSERT OR IGNORE INTO warehouses(code, name, created_at) VALUES(?,?,?)",
                ("MAIN", "Main Warehouse", now),
            )
        else:
            conn.execute(
                "INSERT OR IGNORE INTO warehouses(code, name) VALUES(?,?)",
                ("MAIN", "Main Warehouse"),
            )

        # Backward-compatible migrations for older schemas
        ensure_column(conn, "inventory_movements", "sku", "TEXT")
        ensure_column(conn, "inventory_movements", "delta_qty", "INTEGER")
        ensure_column(conn, "inventory_movements", "new_qty", "INTEGER")
        ensure_column(conn, "inventory_movements", "reason", "TEXT")
        ensure_column(conn, "inventory_movements", "doc_type", "TEXT")
        ensure_column(conn, "inventory_movements", "doc_id", "TEXT")
        ensure_column(conn, "inventory_movements", "unit_cost", "REAL", "DEFAULT 0")
        ensure_column(conn, "inventory_movements", "created_at", "TEXT")
        ensure_column(conn, "inventory_movements", "created_by", "TEXT")

        conn.execute("CREATE INDEX IF NOT EXISTS idx_inventory_movements_sku ON inventory_movements(sku)")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_inventory_movements_created_at ON inventory_movements(created_at)")

        conn.commit()


def _get_default_warehouse_id(conn: sqlite3.Connection) -> int | None:
    try:
        # Ensure warehouses exists and MAIN is present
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
        ensure_column(conn, "warehouses", "created_at", "TEXT")
        conn.execute("INSERT OR IGNORE INTO warehouses(code, name) VALUES(?,?)", ("MAIN", "Main Warehouse"))

        r = conn.execute("SELECT id FROM warehouses WHERE code='MAIN'").fetchone()
        if r:
            return int(r["id"])
        r2 = conn.execute("SELECT id FROM warehouses ORDER BY id ASC LIMIT 1").fetchone()
        return int(r2["id"]) if r2 else None
    except Exception:
        return None


def _movements_columns(conn: sqlite3.Connection) -> set[str]:
    return {r["name"] for r in conn.execute("PRAGMA table_info(inventory_movements)").fetchall()}


def ensure_column(conn: sqlite3.Connection, table: str, col: str, coltype: str, default_sql: str = "") -> None:
    cols = [r["name"] for r in conn.execute(f"PRAGMA table_info({table})").fetchall()]
    if col not in cols:
        conn.execute(f"ALTER TABLE {table} ADD COLUMN {col} {coltype} {default_sql}".strip())


def _movement_type_from_delta(delta: int) -> str:
    if delta > 0:
        return "IN"
    if delta < 0:
        return "OUT"
    return "ADJUST"


def _user_label(user: dict | None) -> str:
    if not isinstance(user, dict):
        return "system"
    return user.get("email") or user.get("username") or user.get("name") or "user"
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
# NOTE: tables are ensured on startup()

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
def list_assets(user=Depends(require_role(["Çalışan", "Manager", "Yönetici", "Admin"]))):
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM assets ORDER BY id ASC").fetchall()
    return [Asset(**dict(row)) for row in rows]

@app.post("/inventory/assets", response_model=Asset)
def create_asset(payload: AssetCreate, user=Depends(require_role(["Manager", "Yönetici", "Admin"]))):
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
def get_asset(asset_id: int, user=Depends(require_role(["Çalışan", "Manager", "Yönetici", "Admin"]))):
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM assets WHERE id = ?", (asset_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Asset not found")
    return Asset(**dict(row))

@app.put("/inventory/assets/{asset_id}", response_model=Asset)
def update_asset(asset_id: int, payload: AssetUpdate, user=Depends(require_role(["Manager", "Yönetici", "Admin"]))):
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
def delete_asset(asset_id: int, user=Depends(require_role(["Yönetici", "Admin"]))):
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
    unitCost: float = 0.0
    

class QuantityUpdate(BaseModel):
    quantity: int
    reason: Optional[str] = None
    docType: Optional[str] = None
    docId: Optional[str] = None
    unitCost: Optional[float] = None


class StockMovementOut(BaseModel):
    id: int
    itemName: str
    type: str
    quantity: int
    date: str
    user: str
    sku: str
    deltaQty: int
    reason: Optional[str] = None
    docType: Optional[str] = None
    docId: Optional[str] = None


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
    unitCost: float = 0.0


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
    unitCost: Optional[float] = None


@app.get("/inventory/products", response_model=List[Product])
def list_products(sellable_only: bool = False, user=Depends(require_role(["Çalışan", "Manager", "Yönetici", "Admin"]))):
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
                unit_price,
                unitCost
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
            unit_cost=row["unitCost"] if "unitCost" in row.keys() else 0.0,
        )
        for row in rows
    ]
    return products


@app.post("/inventory/products", response_model=Product)
def create_product(payload: ProductCreate, user=Depends(require_role(["Manager", "Yönetici", "Admin"]))):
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
            INSERT INTO products(
                sku, name, category_id, supplier_id, unit, barcode,
                min_stock, is_active, is_sellable, created_at,
                quantity, unit_price, unitCost
            )
            VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)
            """,
            (
                payload.sku, payload.name, payload.category_id, payload.supplier_id,
                payload.unit, payload.barcode, payload.min_stock,
                1, 1 if payload.is_sellable else 0, now,
                payload.quantity,
                payload.unit_price,
                payload.unitCost
            ),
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
        unit_cost=row["unitCost"] if "unitCost" in row.keys() else 0.0,
    )


@app.put("/inventory/products/{product_id}", response_model=Product)
def update_product(product_id: int, payload: ProductUpdate, user=Depends(require_role(["Manager", "Yönetici", "Admin"]))):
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
        if payload.unit_cost is not None:
            updates.append("unitCost = ?")
            params.append(payload.unit_cost)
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
        unit_cost=row["unitCost"] if "unitCost" in row.keys() else 0.0,
    )


@app.delete("/inventory/products/{product_id}")
def delete_product(product_id: int, user=Depends(require_role(["Yönetici", "Admin"]))):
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
def update_product_quantity(product_id: int, payload: QuantityUpdate, user=Depends(require_role(["Manager", "Yönetici", "Admin"]))):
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

        if delta != 0:
            now = datetime.utcnow().isoformat()
            cols = _movements_columns(conn)
            has_qty_col = "quantity" in cols
            if "warehouse_id" in cols:
                wh_id = _get_default_warehouse_id(conn)
                if has_qty_col:
                    legacy_qty = abs(int(delta))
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
                            row["sku"],
                            _movement_type_from_delta(delta),
                            legacy_qty,
                            int(delta),
                            int(new_qty),
                            payload.reason or "manual_adjustment",
                            payload.docType or "INVENTORY_ADJUSTMENT",
                            payload.docId or str(row["id"]),
                            float(payload.unitCost or 0),
                            now,
                            _user_label(user),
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
                            row["sku"],
                            _movement_type_from_delta(delta),
                            int(delta),
                            int(new_qty),
                            payload.reason or "manual_adjustment",
                            payload.docType or "INVENTORY_ADJUSTMENT",
                            payload.docId or str(row["id"]),
                            float(payload.unitCost or 0),
                            now,
                            _user_label(user),
                        ),
                    )
            else:
                if has_qty_col:
                    legacy_qty = abs(int(delta))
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
                            row["sku"],
                            _movement_type_from_delta(delta),
                            legacy_qty,
                            int(delta),
                            int(new_qty),
                            payload.reason or "manual_adjustment",
                            payload.docType or "INVENTORY_ADJUSTMENT",
                            payload.docId or str(row["id"]),
                            float(payload.unitCost or 0),
                            now,
                            _user_label(user),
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
                            row["sku"],
                            _movement_type_from_delta(delta),
                            int(delta),
                            int(new_qty),
                            payload.reason or "manual_adjustment",
                            payload.docType or "INVENTORY_ADJUSTMENT",
                            payload.docId or str(row["id"]),
                            float(payload.unitCost or 0),
                            now,
                            _user_label(user),
                        ),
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

from pydantic import BaseModel

class ReceiptIn(BaseModel):
    docId: str          # QC inspection id
    sku: str
    qty: int
    unitCost: float = 0.0

@app.post("/inventory/receipts")
def create_receipt(payload: ReceiptIn, user=Depends(require_role(["Manager", "Yönetici", "Admin"]))):
    """
    QC Onaylandı -> stok giriş (idempotent).
    Aynı docId tekrar gelirse 200 dönüp 'alreadyApplied' true döner.
    """
    if payload.qty <= 0:
        raise HTTPException(status_code=400, detail="qty must be positive")

    now = datetime.utcnow().isoformat()

    with get_conn() as conn:
        cur = conn.cursor()

        # idempotency: docId daha önce işlendi mi?
        exists = cur.execute(
            "SELECT id FROM inventory_receipts WHERE doc_id = ?",
            (payload.docId,),
        ).fetchone()
        if exists:
            return {"ok": True, "alreadyApplied": True}

        # ürün bul
        prod = cur.execute(
            "SELECT id, quantity FROM products WHERE sku = ?",
            (payload.sku,),
        ).fetchone()
        if not prod:
            raise HTTPException(status_code=404, detail=f"Product not found for sku={payload.sku}")

        product_id = prod["id"]
        old_qty = prod["quantity"]
        new_qty = old_qty + int(payload.qty)

        # receipt kaydı
        cur.execute(
            "INSERT INTO inventory_receipts(doc_id, sku, qty, unit_cost, created_at) VALUES(?,?,?,?,?)",
            (payload.docId, payload.sku, int(payload.qty), float(payload.unitCost or 0), now),
        )

        # stok güncelle
        cur.execute("UPDATE products SET quantity = ? WHERE id = ?", (new_qty, product_id))

        # hareket kaydı
        cols = _movements_columns(conn)
        has_qty_col = "quantity" in cols
        if "warehouse_id" in cols:
            wh_id = _get_default_warehouse_id(conn)
            if has_qty_col:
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
                        product_id,
                        payload.sku,
                        "IN",
                        int(payload.qty),
                        int(payload.qty),
                        int(new_qty),
                        "qc_receipt",
                        "QUALITY_APPROVAL",
                        payload.docId,
                        float(payload.unitCost or 0),
                        now,
                        _user_label(user),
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
                        product_id,
                        payload.sku,
                        "IN",
                        int(payload.qty),
                        int(new_qty),
                        "qc_receipt",
                        "QUALITY_APPROVAL",
                        payload.docId,
                        float(payload.unitCost or 0),
                        now,
                        _user_label(user),
                    ),
                )
        else:
            if has_qty_col:
                cur.execute(
                    """
                    INSERT INTO inventory_movements(
                        product_id, sku, movement_type, quantity, delta_qty, new_qty,
                        reason, doc_type, doc_id, unit_cost, created_at, created_by
                    )
                    VALUES(?,?,?,?,?,?,?,?,?,?,?,?)
                    """,
                    (
                        product_id,
                        payload.sku,
                        "IN",
                        int(payload.qty),
                        int(payload.qty),
                        int(new_qty),
                        "qc_receipt",
                        "QUALITY_APPROVAL",
                        payload.docId,
                        float(payload.unitCost or 0),
                        now,
                        _user_label(user),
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
                        product_id,
                        payload.sku,
                        "IN",
                        int(payload.qty),
                        int(new_qty),
                        "qc_receipt",
                        "QUALITY_APPROVAL",
                        payload.docId,
                        float(payload.unitCost or 0),
                        now,
                        _user_label(user),
                    ),
                )
        conn.commit()

    # İstersen event publish de edebilirsin:
    # inventory.stock_adjusted event'ini update_product_quantity gibi publish edebilirsin.
    # Şimdilik minimal tuttum.

    return {"ok": True, "alreadyApplied": False, "sku": payload.sku, "deltaQty": int(payload.qty), "newQty": new_qty}


@app.get("/inventory/movements", response_model=List[StockMovementOut])
def list_stock_movements(
    days: int = 30,
    sku: Optional[str] = None,
    limit: int = 200,
    user=Depends(require_role(["Çalışan", "Manager", "Yönetici", "Admin"])),
):
    if days <= 0 or days > 3650:
        raise HTTPException(status_code=400, detail="days must be between 1 and 3650")
    if limit <= 0 or limit > 2000:
        raise HTTPException(status_code=400, detail="limit must be between 1 and 2000")

    since = (datetime.utcnow() - timedelta(days=days)).isoformat()
    params = [since]
    sku_filter = ""
    if sku:
        sku_filter = " AND m.sku = ?"
        params.append(sku)
    params.append(limit)

    with get_conn() as conn:
        rows = conn.execute(
            f"""
            SELECT
                m.id,
                p.name as product_name,
                COALESCE(NULLIF(m.sku, ''), p.sku) as sku,
                m.movement_type,
                COALESCE(
                    m.delta_qty,
                    CASE
                        WHEN m.movement_type = 'IN' THEN m.quantity
                        WHEN m.movement_type = 'OUT' THEN -m.quantity
                        ELSE m.quantity
                    END
                ) as delta_qty,
                COALESCE(m.created_at, '') as created_at,
                COALESCE(m.created_by, 'system') as created_by,
                m.reason,
                m.doc_type,
                m.doc_id
            FROM inventory_movements m
            JOIN products p ON p.id = m.product_id
            WHERE COALESCE(m.created_at, '') >= ?
            {sku_filter}
            ORDER BY m.created_at DESC, m.id DESC
            LIMIT ?
            """,
            params,
        ).fetchall()

    out: list[StockMovementOut] = []
    for r in rows:
        delta_qty = int(r["delta_qty"])
        movement_type = (r["movement_type"] or "").upper()
        if movement_type == "IN":
            ui_type = "Giriş"
        elif movement_type == "OUT":
            ui_type = "Çıkış"
        else:
            ui_type = "Düzeltme"

        out.append(
            StockMovementOut(
                id=int(r["id"]),
                itemName=r["product_name"],
                type=ui_type,
                quantity=abs(delta_qty),
                date=(r["created_at"] or "").split("T")[0] or "",
                user=r["created_by"],
                sku=r["sku"],
                deltaQty=delta_qty,
                reason=r["reason"],
                docType=r["doc_type"],
                docId=r["doc_id"],
            )
        )
    return out


@app.get("/")
def root():
    return {"status": "ok", "db_path": str(DB_PATH)}
