<<<<<<< HEAD
<<<<<<< HEAD
<<<<<<< HEAD
<<<<<<< HEAD
export const runtime = "nodejs";

import { NextResponse } from "next/server";
import {
  listProducts,
  createProduct,
  type NewProductInput,
} from "@/app/inventory/backend/service";

export async function GET() {
  try {
    const data = listProducts();
    return NextResponse.json(data);
  } catch (err: any) {
    console.error("Inventory Products Error (GET):", err);
    return NextResponse.json(
      { error: err?.message ?? "Unknown error" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as NewProductInput;

    if (!body.name || typeof body.name !== "string") {
      return NextResponse.json(
        { error: "name is required" },
        { status: 400 }
      );
    }

    const created = createProduct(body);

    return NextResponse.json(created, { status: 201 });
  } catch (err: any) {
    console.error("Inventory Products Error (POST):", err);
    return NextResponse.json(
      { error: err?.message ?? "Unknown error" },
      { status: 500 }
    );
  }
=======
=======
export const runtime = "nodejs";

>>>>>>> 5fa3131 (Envanter modülü SQLite ile entegre edildi ve ürün ekleme API’si tamamlandı)
import { NextResponse } from "next/server";
import {
  listProducts,
  createProduct,
  type NewProductInput,
} from "@/app/inventory/backend/service";

export async function GET() {
<<<<<<< HEAD
  const data = stockReport();
  return NextResponse.json(data);
>>>>>>> cfa7343 (envantör modülü sqlite veritabanına bağlandı)
=======
  try {
    const data = listProducts();
    return NextResponse.json(data);
  } catch (err: any) {
    console.error("Inventory Products Error (GET):", err);
    return NextResponse.json(
      { error: err?.message ?? "Unknown error" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as NewProductInput;

    if (!body.name || typeof body.name !== "string") {
      return NextResponse.json(
        { error: "name is required" },
        { status: 400 }
      );
    }

    const created = createProduct(body);

    return NextResponse.json(created, { status: 201 });
  } catch (err: any) {
    console.error("Inventory Products Error (POST):", err);
    return NextResponse.json(
      { error: err?.message ?? "Unknown error" },
      { status: 500 }
    );
  }
>>>>>>> 5fa3131 (Envanter modülü SQLite ile entegre edildi ve ürün ekleme API’si tamamlandı)
=======
=======
export const runtime = "nodejs";

>>>>>>> 5fa3131 (Envanter modülü SQLite ile entegre edildi ve ürün ekleme API’si tamamlandı)
import { NextResponse } from "next/server";
import {
  listProducts,
  createProduct,
  type NewProductInput,
} from "@/app/inventory/backend/service";

export async function GET() {
<<<<<<< HEAD
  const data = stockReport();
  return NextResponse.json(data);
>>>>>>> cfa7343 (envantör modülü sqlite veritabanına bağlandı)
=======
  try {
    const data = listProducts();
    return NextResponse.json(data);
  } catch (err: any) {
    console.error("Inventory Products Error (GET):", err);
    return NextResponse.json(
      { error: err?.message ?? "Unknown error" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as NewProductInput;

    if (!body.name || typeof body.name !== "string") {
      return NextResponse.json(
        { error: "name is required" },
        { status: 400 }
      );
    }

    const created = createProduct(body);

    return NextResponse.json(created, { status: 201 });
  } catch (err: any) {
    console.error("Inventory Products Error (POST):", err);
    return NextResponse.json(
      { error: err?.message ?? "Unknown error" },
      { status: 500 }
    );
  }
>>>>>>> 5fa3131 (Envanter modülü SQLite ile entegre edildi ve ürün ekleme API’si tamamlandı)
}
