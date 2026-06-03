import { NextRequest, NextResponse } from "next/server";
import { getAccessToken, getFolderMessages, AccountConfig } from "@/src/lib/graph";

export const runtime = "edge";

/**
 * POST /api/emails
 * Body: { account, folder, top, skip }
 * 通过 Graph API 获取邮件列表
 */
export async function POST(req: NextRequest) {
  const body = await req.json();
  const { account, folder = "inbox", top = 50, skip = 0 } = body as {
    account: AccountConfig;
    folder: string;
    top: number;
    skip: number;
  };

  if (!account || !account.client_id || !account.refresh_token) {
    return NextResponse.json({ error: "缺少账号凭证信息" }, { status: 400 });
  }

  try {
    const token = await getAccessToken(account);
    const data = await getFolderMessages(token, folder, top, skip);

    return NextResponse.json({
      emails: data.value || [],
      nextLink: data["@odata.nextLink"] || null,
    });
  } catch (e: any) {
    console.error("获取邮件失败:", e);
    return NextResponse.json(
      { error: e.message || "获取邮件失败" },
      { status: 500 }
    );
  }
}
