import { NextResponse } from "next/server";

export async function GET(req: Request) {
  try {
    const apiKey = req.headers.get("x-api-key");

    console.log("API KEY:", apiKey);
    console.log("EXPECTED:", process.env.MAKE_API_KEY);

    if (apiKey !== process.env.MAKE_API_KEY) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Route working perfectly",
    });
  } catch (error) {
    console.error("DEBUG ERROR:", error);

    return NextResponse.json(
      {
        error: "Debug failed",
        details:
          error instanceof Error
            ? error.message
            : "Unknown error",
      },
      { status: 500 }
    );
  }
}