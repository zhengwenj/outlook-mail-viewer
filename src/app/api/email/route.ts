import { NextRequest, NextResponse } from "next/server";
import { getAccessToken, getMessageDetail, AccountConfig } from "@/src/lib/graph";

export const runtime = "edge";

/**
 * POST /api/email
 * Body: { account, id }
 * 通过 Graph API 获取单封邮件详情
 */
export async function POST(req: NextRequest) {
  const body = await req.json();
  const { account, id } = body as {
    account: AccountConfig;
    id: string;
  };

  if (!account || !account.client_id || !account.refresh_token) {
    return NextResponse.json({ error: "缺少账号凭证信息" }, { status: 400 });
  }

  if (!id) {
    return NextResponse.json({ error: "缺少邮件 id" }, { status: 400 });
  }

  try {
    const token = await getAccessToken(account);
    const data = await getMessageDetail(token, id);
    return NextResponse.json({ email: data });
  } catch (e: any) {
    console.error("获取邮件详情失败:", e);
    return NextResponse.json(
      { error: e.message || "获取邮件详情失败" },
      { status: 500 }
    );
  }
}
