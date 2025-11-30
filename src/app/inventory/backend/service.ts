<<<<<<< HEAD
<<<<<<< HEAD
<<<<<<< HEAD
<<<<<<< HEAD
<<<<<<< HEAD
<<<<<<< HEAD
// src/app/inventory/backend/service.ts
import db from "./database"; // better-sqlite3 bağlantısı

export type Product = {
  id: number;
  sku: string;
  name: string;
  category_id: number | null;
  supplier_id: number | null;
  unit: string;
  barcode: string | null;
  min_stock: number;
  is_active: number;
  created_at: string;
};

// Yeni ürün eklerken kullanılacak input tipi
=======
=======
// src/app/inventory/backend/service.ts
>>>>>>> bc05bdb (modül backend'e bağlandı)
import db from "./database"; // better-sqlite3 bağlantısı

export type Product = {
  id: number;
  sku: string;
  name: string;
  category_id: number | null;
  supplier_id: number | null;
  unit: string;
  barcode: string | null;
  min_stock: number;
  is_active: number;
  created_at: string;
};

<<<<<<< HEAD
>>>>>>> 5fa3131 (Envanter modülü SQLite ile entegre edildi ve ürün ekleme API’si tamamlandı)
=======
// Yeni ürün eklerken kullanılacak input tipi
>>>>>>> bc05bdb (modül backend'e bağlandı)
=======
=======
// src/app/inventory/backend/service.ts
>>>>>>> bc05bdb (modül backend'e bağlandı)
import db from "./database"; // better-sqlite3 bağlantısı

export type Product = {
  id: number;
  sku: string;
  name: string;
  category_id: number | null;
  supplier_id: number | null;
  unit: string;
  barcode: string | null;
  min_stock: number;
  is_active: number;
  created_at: string;
};

<<<<<<< HEAD
>>>>>>> 5fa3131 (Envanter modülü SQLite ile entegre edildi ve ürün ekleme API’si tamamlandı)
=======
// Yeni ürün eklerken kullanılacak input tipi
>>>>>>> bc05bdb (modül backend'e bağlandı)
export type NewProductInput = {
  sku: string;
  name: string;
  category_id?: number | null;
  supplier_id?: number | null;
<<<<<<< HEAD
<<<<<<< HEAD
<<<<<<< HEAD
<<<<<<< HEAD
  unit?: string;
  barcode?: string | null;
  min_stock?: number;
  is_active?: number | boolean;
};

// PATCH için izin verdiğimiz alanlar
export type UpdateProductPayload = Partial<{
  name: string;
  unit: string;
  min_stock: number;
  is_active: number;
  barcode: string | null;
  category_id: number | null;
  supplier_id: number | null;
}>;

// Tüm ürünleri listele
export function listProducts(): Product[] {
  const stmt = db.prepare("SELECT * FROM products ORDER BY id DESC");
  return stmt.all() as Product[];
}


// Tek ürün getir
export function getProductById(id: number): Product | undefined {
  const stmt = db.prepare("SELECT * FROM products WHERE id = ?");
  const row = stmt.get(id) as Product | undefined;
  return row;
}


// Yeni ürün oluştur
export function createProduct(input: NewProductInput): Product {
  if (!input.sku || !input.name) {
    throw new Error("sku and name are required");
  }

  // NOT NULL olmayan ama default’lu kolonlar için backend tarafında
  // mantıklı default’lar basıyoruz:
  const categoryId = input.category_id ?? null; // nullable
  const supplierId = input.supplier_id ?? null; // nullable

  const unit =
    input.unit && input.unit.trim() !== "" ? input.unit.trim() : "adet";

  const barcode = input.barcode ?? null; // UNIQUE ama nullable
  const minStock = input.min_stock ?? 0; // DEFAULT 0

  let isActive: number;
  const rawIsActive = input.is_active ?? 1; // DEFAULT 1
  if (rawIsActive === true) isActive = 1;
  else if (rawIsActive === false) isActive = 0;
  else isActive = Number(rawIsActive) === 0 ? 0 : 1;

  const stmt = db.prepare(
    `
    INSERT INTO products
      (sku, name, category_id, supplier_id, unit, barcode, min_stock, is_active)
    VALUES
      (?,   ?,    ?,           ?,           ?,    ?,       ?,         ?)
  `,
  );

  const info = stmt.run(
    input.sku,
    input.name,
    categoryId,
    supplierId,
    unit,
    barcode,
    minStock,
    isActive,
  );

  const selectStmt = db.prepare("SELECT * FROM products WHERE id = ?");
  const row = selectStmt.get(info.lastInsertRowid) as Product | undefined;
  if (!row) {
    throw new Error("INSERT_FAILED");
  }

  return row;

}

// Ürün güncelle (partial update)
export function updateProduct(
  id: number,
  payload: UpdateProductPayload,
): Product {
  // Hiç field gelmediyse
  if (
    payload.name === undefined &&
    payload.unit === undefined &&
    payload.min_stock === undefined &&
    payload.is_active === undefined &&
    payload.barcode === undefined &&
    payload.category_id === undefined &&
    payload.supplier_id === undefined
  ) {
    throw new Error("NO_FIELDS");
  }

  const stmt = db.prepare(
    `
    UPDATE products
    SET
      name        = COALESCE(@name,        name),
      unit        = COALESCE(@unit,        unit),
      min_stock   = COALESCE(@min_stock,   min_stock),
      is_active   = COALESCE(@is_active,   is_active),
      barcode     = COALESCE(@barcode,     barcode),
      category_id = COALESCE(@category_id, category_id),
      supplier_id = COALESCE(@supplier_id, supplier_id)
    WHERE id = @id
  `,
  );

  const result = stmt.run({
    id,
    name: payload.name ?? null,
    unit: payload.unit ?? null,
    min_stock: payload.min_stock ?? null,
    is_active: payload.is_active ?? null,
    barcode: payload.barcode ?? null,
    category_id: payload.category_id ?? null,
    supplier_id: payload.supplier_id ?? null,
  });

  if (result.changes === 0) {
    throw new Error("NOT_FOUND");
  }

  const updated = getProductById(id);
  if (!updated) {
    throw new Error("NOT_FOUND");
  }

  return updated;
}

// Ürün sil
export function deleteProduct(id: number): void {
  const stmt = db.prepare("DELETE FROM products WHERE id = ?");
  const result = stmt.run(id);

  if (result.changes === 0) {
    throw new Error("NOT_FOUND");
  }
=======
import { getAllProducts, getStockPerWarehouse } from "./repository";
=======
  unit?: string | null;
=======
  unit?: string;
>>>>>>> bc05bdb (modül backend'e bağlandı)
  barcode?: string | null;
  min_stock?: number;
  is_active?: number | boolean;
};
>>>>>>> 5fa3131 (Envanter modülü SQLite ile entegre edildi ve ürün ekleme API’si tamamlandı)

// PATCH için izin verdiğimiz alanlar
export type UpdateProductPayload = Partial<{
  name: string;
  unit: string;
  min_stock: number;
  is_active: number;
  barcode: string | null;
  category_id: number | null;
  supplier_id: number | null;
}>;

// Tüm ürünleri listele
export function listProducts(): Product[] {
  const stmt = db.prepare("SELECT * FROM products ORDER BY id DESC");
  return stmt.all() as Product[];
}

<<<<<<< HEAD
<<<<<<< HEAD
export function stockReport() {
  return getStockPerWarehouse();
>>>>>>> cfa7343 (envantör modülü sqlite veritabanına bağlandı)
=======
export function createProduct(input: NewProductInput) {
=======

// Tek ürün getir
export function getProductById(id: number): Product | undefined {
  const stmt = db.prepare("SELECT * FROM products WHERE id = ?");
  const row = stmt.get(id) as Product | undefined;
  return row;
}


// Yeni ürün oluştur
export function createProduct(input: NewProductInput): Product {
>>>>>>> bc05bdb (modül backend'e bağlandı)
  if (!input.sku || !input.name) {
    throw new Error("sku and name are required");
  }

  // NOT NULL olmayan ama default’lu kolonlar için backend tarafında
  // mantıklı default’lar basıyoruz:
  const categoryId = input.category_id ?? null; // nullable
  const supplierId = input.supplier_id ?? null; // nullable

  const unit =
    input.unit && input.unit.trim() !== "" ? input.unit.trim() : "adet";

  const barcode = input.barcode ?? null; // UNIQUE ama nullable
  const minStock = input.min_stock ?? 0; // DEFAULT 0

  let isActive: number;
  const rawIsActive = input.is_active ?? 1; // DEFAULT 1
  if (rawIsActive === true) isActive = 1;
  else if (rawIsActive === false) isActive = 0;
  else isActive = Number(rawIsActive) === 0 ? 0 : 1;

  const stmt = db.prepare(
    `
    INSERT INTO products
      (sku, name, category_id, supplier_id, unit, barcode, min_stock, is_active)
    VALUES
      (?,   ?,    ?,           ?,           ?,    ?,       ?,         ?)
  `,
  );

  const info = stmt.run(
    input.sku,
    input.name,
    categoryId,
    supplierId,
    unit,
    barcode,
    minStock,
    isActive,
  );

  const selectStmt = db.prepare("SELECT * FROM products WHERE id = ?");
  const row = selectStmt.get(info.lastInsertRowid) as Product | undefined;
  if (!row) {
    throw new Error("INSERT_FAILED");
  }

  return row;
<<<<<<< HEAD
>>>>>>> 5fa3131 (Envanter modülü SQLite ile entegre edildi ve ürün ekleme API’si tamamlandı)
=======

}

// Ürün güncelle (partial update)
export function updateProduct(
  id: number,
  payload: UpdateProductPayload,
): Product {
  // Hiç field gelmediyse
  if (
    payload.name === undefined &&
    payload.unit === undefined &&
    payload.min_stock === undefined &&
    payload.is_active === undefined &&
    payload.barcode === undefined &&
    payload.category_id === undefined &&
    payload.supplier_id === undefined
  ) {
    throw new Error("NO_FIELDS");
  }

  const stmt = db.prepare(
    `
    UPDATE products
    SET
      name        = COALESCE(@name,        name),
      unit        = COALESCE(@unit,        unit),
      min_stock   = COALESCE(@min_stock,   min_stock),
      is_active   = COALESCE(@is_active,   is_active),
      barcode     = COALESCE(@barcode,     barcode),
      category_id = COALESCE(@category_id, category_id),
      supplier_id = COALESCE(@supplier_id, supplier_id)
    WHERE id = @id
  `,
  );

  const result = stmt.run({
    id,
    name: payload.name ?? null,
    unit: payload.unit ?? null,
    min_stock: payload.min_stock ?? null,
    is_active: payload.is_active ?? null,
    barcode: payload.barcode ?? null,
    category_id: payload.category_id ?? null,
    supplier_id: payload.supplier_id ?? null,
  });

  if (result.changes === 0) {
    throw new Error("NOT_FOUND");
  }

  const updated = getProductById(id);
  if (!updated) {
    throw new Error("NOT_FOUND");
  }

  return updated;
}

// Ürün sil
export function deleteProduct(id: number): void {
  const stmt = db.prepare("DELETE FROM products WHERE id = ?");
  const result = stmt.run(id);

  if (result.changes === 0) {
    throw new Error("NOT_FOUND");
  }
>>>>>>> bc05bdb (modül backend'e bağlandı)
=======
import { getAllProducts, getStockPerWarehouse } from "./repository";
=======
  unit?: string | null;
=======
  unit?: string;
>>>>>>> bc05bdb (modül backend'e bağlandı)
  barcode?: string | null;
  min_stock?: number;
  is_active?: number | boolean;
};
>>>>>>> 5fa3131 (Envanter modülü SQLite ile entegre edildi ve ürün ekleme API’si tamamlandı)

// PATCH için izin verdiğimiz alanlar
export type UpdateProductPayload = Partial<{
  name: string;
  unit: string;
  min_stock: number;
  is_active: number;
  barcode: string | null;
  category_id: number | null;
  supplier_id: number | null;
}>;

// Tüm ürünleri listele
export function listProducts(): Product[] {
  const stmt = db.prepare("SELECT * FROM products ORDER BY id DESC");
  return stmt.all() as Product[];
}

<<<<<<< HEAD
<<<<<<< HEAD
export function stockReport() {
  return getStockPerWarehouse();
>>>>>>> cfa7343 (envantör modülü sqlite veritabanına bağlandı)
=======
export function createProduct(input: NewProductInput) {
=======

// Tek ürün getir
export function getProductById(id: number): Product | undefined {
  const stmt = db.prepare("SELECT * FROM products WHERE id = ?");
  const row = stmt.get(id) as Product | undefined;
  return row;
}


// Yeni ürün oluştur
export function createProduct(input: NewProductInput): Product {
>>>>>>> bc05bdb (modül backend'e bağlandı)
  if (!input.sku || !input.name) {
    throw new Error("sku and name are required");
  }

  // NOT NULL olmayan ama default’lu kolonlar için backend tarafında
  // mantıklı default’lar basıyoruz:
  const categoryId = input.category_id ?? null; // nullable
  const supplierId = input.supplier_id ?? null; // nullable

  const unit =
    input.unit && input.unit.trim() !== "" ? input.unit.trim() : "adet";

  const barcode = input.barcode ?? null; // UNIQUE ama nullable
  const minStock = input.min_stock ?? 0; // DEFAULT 0

  let isActive: number;
  const rawIsActive = input.is_active ?? 1; // DEFAULT 1
  if (rawIsActive === true) isActive = 1;
  else if (rawIsActive === false) isActive = 0;
  else isActive = Number(rawIsActive) === 0 ? 0 : 1;

  const stmt = db.prepare(
    `
    INSERT INTO products
      (sku, name, category_id, supplier_id, unit, barcode, min_stock, is_active)
    VALUES
      (?,   ?,    ?,           ?,           ?,    ?,       ?,         ?)
  `,
  );

  const info = stmt.run(
    input.sku,
    input.name,
    categoryId,
    supplierId,
    unit,
    barcode,
    minStock,
    isActive,
  );

  const selectStmt = db.prepare("SELECT * FROM products WHERE id = ?");
  const row = selectStmt.get(info.lastInsertRowid) as Product | undefined;
  if (!row) {
    throw new Error("INSERT_FAILED");
  }

  return row;
<<<<<<< HEAD
>>>>>>> 5fa3131 (Envanter modülü SQLite ile entegre edildi ve ürün ekleme API’si tamamlandı)
=======

}

// Ürün güncelle (partial update)
export function updateProduct(
  id: number,
  payload: UpdateProductPayload,
): Product {
  // Hiç field gelmediyse
  if (
    payload.name === undefined &&
    payload.unit === undefined &&
    payload.min_stock === undefined &&
    payload.is_active === undefined &&
    payload.barcode === undefined &&
    payload.category_id === undefined &&
    payload.supplier_id === undefined
  ) {
    throw new Error("NO_FIELDS");
  }

  const stmt = db.prepare(
    `
    UPDATE products
    SET
      name        = COALESCE(@name,        name),
      unit        = COALESCE(@unit,        unit),
      min_stock   = COALESCE(@min_stock,   min_stock),
      is_active   = COALESCE(@is_active,   is_active),
      barcode     = COALESCE(@barcode,     barcode),
      category_id = COALESCE(@category_id, category_id),
      supplier_id = COALESCE(@supplier_id, supplier_id)
    WHERE id = @id
  `,
  );

  const result = stmt.run({
    id,
    name: payload.name ?? null,
    unit: payload.unit ?? null,
    min_stock: payload.min_stock ?? null,
    is_active: payload.is_active ?? null,
    barcode: payload.barcode ?? null,
    category_id: payload.category_id ?? null,
    supplier_id: payload.supplier_id ?? null,
  });

  if (result.changes === 0) {
    throw new Error("NOT_FOUND");
  }

  const updated = getProductById(id);
  if (!updated) {
    throw new Error("NOT_FOUND");
  }

  return updated;
}

// Ürün sil
export function deleteProduct(id: number): void {
  const stmt = db.prepare("DELETE FROM products WHERE id = ?");
  const result = stmt.run(id);

  if (result.changes === 0) {
    throw new Error("NOT_FOUND");
  }
>>>>>>> bc05bdb (modül backend'e bağlandı)
}
