import { NextResponse } from "next/server";

const CORS_BASE = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
} as const;

/** Public `/api/intake` — JSON body only, no custom auth headers. */
export const PUBLIC_INTAKE_CORS_HEADERS: Record<string, string> = {
  ...CORS_BASE,
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

/** Protected `/api/webhook/leads` — server or browser with webhook headers. */
export const WEBHOOK_CORS_HEADERS: Record<string, string> = {
  ...CORS_BASE,
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, X-FlowCore-Organization-Slug, X-FlowCore-Webhook-Secret",
};

export function corsPreflightResponse(
  headers: Record<string, string> = PUBLIC_INTAKE_CORS_HEADERS,
): NextResponse {
  return new NextResponse(null, { status: 204, headers });
}

export function corsJsonResponse(
  body: unknown,
  init?: { status?: number; headers?: HeadersInit; cors?: Record<string, string> },
): NextResponse {
  const corsHeaders = init?.cors ?? PUBLIC_INTAKE_CORS_HEADERS;
  return NextResponse.json(body, {
    status: init?.status,
    headers: {
      ...corsHeaders,
      ...(init?.headers ?? {}),
    },
  });
}

export function webhookCorsJsonResponse(
  body: unknown,
  init?: { status?: number; headers?: HeadersInit },
): NextResponse {
  return corsJsonResponse(body, { ...init, cors: WEBHOOK_CORS_HEADERS });
}
