import { NextRequest, NextResponse } from "next/server";

type ProxyOptions = {
  baseUrl: string;
  prefix?: string;
};

const needsBody = (method: string) => {
  const m = method.toUpperCase();
  return m !== "GET" && m !== "HEAD";
};

const joinPath = (parts: (string | undefined)[]) =>
  parts.filter(Boolean).map((p) => p!.replace(/^\/+|\/+$/g, "")).join("/");

export async function proxyToService(
  request: NextRequest,
  path: string[] | undefined,
  { baseUrl, prefix }: ProxyOptions
) {
  const url = new URL(request.url);
  const targetPath = joinPath([prefix, ...(path ?? [])]);
  const target = `${baseUrl.replace(/\/$/, "")}/${targetPath}${url.search}`;

  const headers = new Headers();
  request.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (lower === "host" || lower === "content-length") return;
    headers.set(key, value);
  });

  const init: RequestInit = {
    method: request.method,
    headers,
    redirect: "manual",
  };

  if (needsBody(request.method)) {
    const body = await request.arrayBuffer();
    init.body = body;
  }

  try {
    const response = await fetch(target, init);
    const respHeaders = new Headers();
    response.headers.forEach((value, key) => {
      if (key.toLowerCase() === "content-encoding") return;
      respHeaders.set(key, value);
    });

    return new NextResponse(response.body, {
      status: response.status,
      headers: respHeaders,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message ?? "Proxy request failed" },
      { status: 502 }
    );
  }
}
