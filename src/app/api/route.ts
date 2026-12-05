import { NextResponse } from "next/server";

// Required for `output: "export"` APK builds; dev behavior unchanged.
export const dynamic = "force-static";

export async function GET() {
  return NextResponse.json({ message: "Hello, world!" });
}