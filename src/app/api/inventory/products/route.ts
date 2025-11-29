export const runtime = "nodejs";

import { NextResponse } from "next/server";
<<<<<<< HEAD
<<<<<<< HEAD
<<<<<<< HEAD
<<<<<<< HEAD
=======
>>>>>>> 5fa3131 (Envanter modülü SQLite ile entegre edildi ve ürün ekleme API’si tamamlandı)
=======
>>>>>>> 5fa3131 (Envanter modülü SQLite ile entegre edildi ve ürün ekleme API’si tamamlandı)
import {
  listProducts,
  createProduct,
  type NewProductInput,
} from "@/app/inventory/backend/service";
<<<<<<< HEAD
<<<<<<< HEAD
=======
import { listProducts } from "@/app/inventory/backend/service";
>>>>>>> cfa7343 (envantör modülü sqlite veritabanına bağlandı)
=======
>>>>>>> 5fa3131 (Envanter modülü SQLite ile entegre edildi ve ürün ekleme API’si tamamlandı)
=======
import { listProducts } from "@/app/inventory/backend/service";
>>>>>>> cfa7343 (envantör modülü sqlite veritabanına bağlandı)
=======
>>>>>>> 5fa3131 (Envanter modülü SQLite ile entegre edildi ve ürün ekleme API’si tamamlandı)

export async function GET() {
  try {
    const data = listProducts();
    return NextResponse.json(data);
  } catch (err: any) {
<<<<<<< HEAD
<<<<<<< HEAD
<<<<<<< HEAD
<<<<<<< HEAD
=======
>>>>>>> 5fa3131 (Envanter modülü SQLite ile entegre edildi ve ürün ekleme API’si tamamlandı)
=======
>>>>>>> 5fa3131 (Envanter modülü SQLite ile entegre edildi ve ürün ekleme API’si tamamlandı)
    console.error("Inventory Products Error (GET):", err);
    return NextResponse.json(
      { error: err?.message ?? "Unknown error" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as any;

    const sku = body?.sku as string | undefined;
    const name = body?.name as string | undefined;

    if (!sku || typeof sku !== "string") {
      return NextResponse.json(
        { error: "sku is required" },
        { status: 400 }
      );
    }

    if (!name || typeof name !== "string") {
      return NextResponse.json(
        { error: "name is required" },
        { status: 400 }
      );
    }

    const payload: NewProductInput = {
      sku,
      name,
      category_id:
        body.category_id !== undefined ? Number(body.category_id) : null,
      supplier_id:
        body.supplier_id !== undefined ? Number(body.supplier_id) : null,
      unit: body.unit ?? undefined,
      barcode: body.barcode ?? undefined,
      min_stock:
        body.min_stock !== undefined ? Number(body.min_stock) : undefined,
      is_active: body.is_active ?? undefined,
    };

    const product = createProduct(payload);

    return NextResponse.json(product, { status: 201 });
  } catch (err: any) {
    console.error("Inventory Products Error (POST):", err);
    return NextResponse.json(
      { error: err?.message ?? "Unknown error" },
      { status: 500 }
    );
<<<<<<< HEAD
<<<<<<< HEAD
=======
    console.error("Inventory Products Error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
>>>>>>> cfa7343 (envantör modülü sqlite veritabanına bağlandı)
=======
>>>>>>> 5fa3131 (Envanter modülü SQLite ile entegre edildi ve ürün ekleme API’si tamamlandı)
=======
    console.error("Inventory Products Error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
>>>>>>> cfa7343 (envantör modülü sqlite veritabanına bağlandı)
=======
>>>>>>> 5fa3131 (Envanter modülü SQLite ile entegre edildi ve ürün ekleme API’si tamamlandı)
  }
}
