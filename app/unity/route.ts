import { NextResponse } from "next/server";

// Short, easy-to-say alias for the hidden church lesson page. The QR code and share link use /unity.
export const dynamic = "force-dynamic";

export function GET(req: Request) {
  return NextResponse.redirect(new URL("/l/pzdimczip3bd", req.url), 307);
}
