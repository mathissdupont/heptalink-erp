import db from "./connection";

export function getAllProducts() {
  return db
    .prepare(
      `
      SELECT id, sku, name, min_stock, is_active
      FROM products
      ORDER BY id ASC
    `
    )
    .all();
}

export function getStockPerWarehouse() {
  return db
    .prepare(
      `
      SELECT 
        p.id as product_id,
        p.sku,
        p.name as product_name,
        w.code as warehouse_code,
        w.name as warehouse_name,
        SUM(
          CASE
            WHEN m.movement_type = 'IN' THEN m.quantity
            WHEN m.movement_type = 'OUT' THEN -m.quantity
            ELSE m.quantity
          END
        ) as stock_quantity
      FROM products p
      JOIN inventory_movements m ON m.product_id = p.id
      JOIN warehouses w ON w.id = m.warehouse_id
      GROUP BY p.id, p.sku, p.name, w.code, w.name
      ORDER BY p.id, w.code
    `
    )
    .all();
}
