import { NextResponse } from "next/server";
import { isAuthorized } from "@/server/auth";
import { createGrant } from "@/server/grant";

/** Mint a short-lived browser grant. Master token only. */
export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const created = createGrant();
  if (!created) {
    return NextResponse.json(
      { error: "API token is not configured" },
      { status: 503 },
    );
  }
  return NextResponse.json(created);
}
