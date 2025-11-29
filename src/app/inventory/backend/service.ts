import db from "./database"; // better-sqlite3 bağlantısı


export type NewProductInput = {
  sku: string;
  name: string;
  category_id?: number | null;
  supplier_id?: number | null;
  unit?: string | null;
  barcode?: string | null;
  min_stock?: number | null;
  is_active?: boolean | number | null;
};

export function listProducts() {
  const stmt = db.prepare(
    "SELECT * FROM products ORDER BY id DESC"
  );
  return stmt.all();
}

export function createProduct(input: NewProductInput) {
  if (!input.sku || !input.name) {
    throw new Error("sku and name are required");
  }

  // NOT NULL olmayan ama default’lu kolonlar için backend tarafında
  // mantıklı default’lar basıyoruz:
  const categoryId = input.category_id ?? null;           // nullable
  const supplierId = input.supplier_id ?? null;           // nullable
  const unit =
    input.unit && input.unit.trim() !== "" ? input.unit : "adet";
  const barcode = input.barcode ?? null;                  // UNIQUE ama nullable
  const minStock = input.min_stock ?? 0;                  // DEFAULT 0
  let isActive = input.is_active ?? 1;                    // DEFAULT 1

  if (isActive === true) isActive = 1;
  if (isActive === false) isActive = 0;

  const stmt = db.prepare(
    "INSERT INTO products (sku, name, category_id, supplier_id, unit, barcode, min_stock, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  );

  const info = stmt.run(
    input.sku,
    input.name,
    categoryId,
    supplierId,
    unit,
    barcode,
    minStock,
    isActive
  );

  const selectStmt = db.prepare("SELECT * FROM products WHERE id = ?");
  const row = selectStmt.get(info.lastInsertRowid);

  return row;
}
