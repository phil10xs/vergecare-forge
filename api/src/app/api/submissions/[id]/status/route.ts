import { NextResponse } from "next/server";
import { hasApiAccess } from "@/server/auth";
import { getInspection } from "@/server/reporting";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!hasApiAccess(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  if (!UUID.test(id)) {
    return NextResponse.json({ error: "Invalid inspection id" }, { status: 400 });
  }
  const row = await getInspection(id);
  if (!row) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({
    id: row.id,
    status: row.status,
    title: row.title,
    trade: row.tradesmanTrade,
    severity: row.severity,
    costBand: row.costBand,
    priority: row.priority,
    propertyAddress: row.propertyAddress,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}
