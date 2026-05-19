import { NextResponse } from "next/server";

/** MVP: public intake endpoints accept cross-origin browser POSTs (forms, embeds). */
export const PUBLIC_INTAKE_CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, X-FlowCore-Organization-Slug, X-FlowCore-Webhook-Secret",
  "Access-Control-Max-Age": "86400",
};

export function corsPreflightResponse(): NextResponse {
  return new NextResponse(null, {
    status: 204,
    headers: PUBLIC_INTAKE_CORS_HEADERS,
  });
}

export function corsJsonResponse(
  body: unknown,
  init?: { status?: number; headers?: HeadersInit },
): NextResponse {
  return NextResponse.json(body, {
    status: init?.status,
    headers: {
      ...PUBLIC_INTAKE_CORS_HEADERS,
      ...(init?.headers ?? {}),
    },
  });
}
