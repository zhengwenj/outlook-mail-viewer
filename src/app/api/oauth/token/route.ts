import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

/**
 * POST /api/oauth/token
 * 用 authorization code 换取 access_token + refresh_token（Graph API 权限）
 */
export async function POST(req: NextRequest) {
  const body = await req.json();
  const { code, client_id, redirect_uri } = body;

  if (!code || !client_id || !redirect_uri) {
    return NextResponse.json(
      { error: "缺少 code、client_id 或 redirect_uri" },
      { status: 400 }
    );
  }

  const res = await fetch(
    "https://login.microsoftonline.com/common/oauth2/v2.0/token",
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id,
        grant_type: "authorization_code",
        code,
        redirect_uri,
        scope: "offline_access Mail.Read Mail.ReadWrite User.Read openid profile",
      }),
    }
  );

  const data = await res.json();

  if (!res.ok) {
    return NextResponse.json(
      { error: data.error_description || data.error || "获取 Token 失败" },
      { status: res.status }
    );
  }

  return NextResponse.json({
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_in: data.expires_in,
  });
}
