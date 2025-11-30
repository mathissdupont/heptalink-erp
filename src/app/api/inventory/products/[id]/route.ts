// src/app/api/inventory/products/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import {
  getProductById,
  updateProduct,
  deleteProduct,
  UpdateProductPayload,
} from "@/app/inventory/backend/service";

// URL'den /api/inventory/products/123 içindeki 123'ü çek
function getIdFromRequest(req: NextRequest): number | null {
  const url = new URL(req.url);
  const segments = url.pathname.split("/").filter(Boolean); // ["api","inventory","products","123"]

  const last = segments[segments.length - 1];
  const id = Number(last);

  if (Number.isNaN(id)) return null;
  return id;
}

export async function GET(req: NextRequest) {
  const id = getIdFromRequest(req);
  if (id === null) {
    return NextResponse.json({ error: "Geçersiz id" }, { status: 400 });
  }

  const product = getProductById(id);
  if (!product) {
    return NextResponse.json({ error: "Ürün bulunamadı" }, { status: 404 });
  }

  return NextResponse.json(product);
}

export async function PATCH(req: NextRequest) {
  const id = getIdFromRequest(req);
  if (id === null) {
    return NextResponse.json({ error: "Geçersiz id" }, { status: 400 });
  }

  let body: UpdateProductPayload;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Geçersiz JSON" }, { status: 400 });
  }

  try {
    const updated = updateProduct(id, body);
    return NextResponse.json(updated);
  } catch (err: any) {
    if (err instanceof Error) {
      if (err.message === "NO_FIELDS") {
        return NextResponse.json(
          { error: "Güncellenecek alan gönderilmedi" },
          { status: 400 },
        );
      }
      if (err.message === "NOT_FOUND") {
        return NextResponse.json({ error: "Ürün bulunamadı" }, { status: 404 });
      }
    }

    console.error("PATCH /api/inventory/products/[id] error:", err);
    return NextResponse.json(
      { error: "Beklenmeyen bir hata oluştu" },
      { status: 500 },
    );
  }
}

export async function DELETE(req: NextRequest) {
  const id = getIdFromRequest(req);
  if (id === null) {
    return NextResponse.json({ error: "Geçersiz id" }, { status: 400 });
  }

  try {
    deleteProduct(id);
    return new NextResponse(null, { status: 204 });
  } catch (err: any) {
    if (err instanceof Error && err.message === "NOT_FOUND") {
      return NextResponse.json({ error: "Ürün bulunamadı" }, { status: 404 });
    }

    console.error("DELETE /api/inventory/products/[id] error:", err);
    return NextResponse.json(
      { error: "Beklenmeyen bir hata oluştu" },
      { status: 500 },
    );
  }
}
