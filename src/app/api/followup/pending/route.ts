import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const apiKey =
      new URL(req.url).searchParams.get("apiKey");

    if (apiKey !== process.env.MAKE_API_KEY) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const test = await prisma.organization.findFirst();

    return NextResponse.json({
      success: true,
      organization: test,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}