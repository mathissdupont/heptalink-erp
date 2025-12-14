import { NextRequest } from "next/server";
import { proxyToService } from "../../_lib/proxy";

const AUTH_BASE = process.env.AUTH_SERVICE_URL ?? "http://127.0.0.1:5000";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path?: string[] }> }
) {
  const resolved = await params;
  return proxyToService(request, resolved.path, {
    baseUrl: AUTH_BASE,
    prefix: "auth",
  });
}

export const POST = GET;
export const PUT = GET;
export const PATCH = GET;
export const DELETE = GET;
