import { NextResponse } from "next/server";
import { getAppState, processMessage, updateProfile } from "@/lib/data";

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

export async function PATCH(request: Request) {
  const payload = (await request.json().catch(() => ({}))) as { ownerName?: string; handle?: string };
  const state = await updateProfile({
    ownerName: payload.ownerName ?? "",
    handle: payload.handle ?? ""
  });

  return NextResponse.json({
    state,
    notice: "Profile updated."
  });
}
