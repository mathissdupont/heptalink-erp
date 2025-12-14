import { NextRequest } from "next/server";
import { proxyToService } from "../../_lib/proxy";

const SALES_BASE = process.env.SALES_SERVICE_URL ?? "http://127.0.0.1:5003";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path?: string[] }> }
) {
  const resolved = await params;
  return proxyToService(request, resolved.path, {
    baseUrl: SALES_BASE,
    prefix: "api",
  });
}

export const POST = GET;
export const PUT = GET;
export const PATCH = GET;
export const DELETE = GET;
