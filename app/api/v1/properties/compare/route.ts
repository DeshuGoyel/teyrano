import { NextRequest, NextResponse } from "next/server";
import { buildComparison } from "@/lib/metrics";

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400 }
    );
  }

  const ids = (body as { ids?: unknown })?.ids;
  if (
    !Array.isArray(ids) ||
    ids.length < 2 ||
    ids.length > 3 ||
    ids.some((id) => typeof id !== "string")
  ) {
    return NextResponse.json(
      { error: "Send ids: string[] with 2-3 listing ids" },
      { status: 400 }
    );
  }

  const result = buildComparison(ids as string[]);
  if (result.properties.length < 2) {
    return NextResponse.json(
      { error: "At least 2 valid listing ids are required" },
      { status: 404 }
    );
  }

  return NextResponse.json(result);
}
