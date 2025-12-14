import { NextRequest } from "next/server";
import { proxyToService } from "../../_lib/proxy";

const INVENTORY_BASE =
  process.env.INVENTORY_SERVICE_URL ?? "http://127.0.0.1:5002";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path?: string[] }> }
) {
  const resolved = await params;
  return proxyToService(request, resolved.path, {
    baseUrl: INVENTORY_BASE,
    prefix: "inventory",
  });
}

export const POST = GET;
export const PUT = GET;
export const PATCH = GET;
export const DELETE = GET;
