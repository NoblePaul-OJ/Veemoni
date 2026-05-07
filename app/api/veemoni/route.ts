import { NextResponse } from "next/server";
import { getAppState, processMessage } from "@/lib/data";

export async function GET() {
  const state = await getAppState();
  return NextResponse.json({ state });
}

export async function POST(request: Request) {
  const payload = (await request.json().catch(() => ({}))) as { message?: string };
  const result = await processMessage(payload.message ?? "");

  return NextResponse.json(result, {
    status: result.error ? 400 : 200
  });
}
