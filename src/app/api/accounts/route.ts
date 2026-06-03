import { NextResponse } from "next/server";

export const runtime = "edge";

/**
 * GET /api/accounts — 返回空列表（账号现在由前端 localStorage 管理）
 */
export async function GET() {
  return NextResponse.json({ accounts: [] });
}
