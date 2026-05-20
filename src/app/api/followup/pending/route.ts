import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const apiKey = req.headers.get("x-api-key");

  return NextResponse.json({
    receivedApiKey: apiKey,
    expectedApiKey: process.env.MAKE_API_KEY,
    matched: apiKey === process.env.MAKE_API_KEY,
  });
}