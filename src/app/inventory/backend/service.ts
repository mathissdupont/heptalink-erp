import { getAllProducts, getStockPerWarehouse } from "./repository";

export function listProducts() {
  return getAllProducts();
}

export function stockReport() {
  return getStockPerWarehouse();
}
