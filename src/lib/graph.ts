/**
 * Microsoft Graph API 令牌管理
 * 参考 outlook_service.py 的逻辑实现
 */

// 使用 /common 端点，兼容个人和组织账号（Python 版用的也是 /common）
const TOKEN_URL = "https://login.microsoftonline.com/common/oauth2/v2.0/token";
const GRAPH_BASE = "https://graph.microsoft.com/v1.0";

// 令牌缓存
const tokenCache = new Map<string, { token: string; expiresAt: number }>();

export interface AccountConfig {
  email: string;
  password: string;
  client_id: string;
  refresh_token: string;
}

/**
 * 通过 refresh_token 获取 access_token
 * 对应 Python: OutlookService.get_access_token
 */
export async function getAccessToken(account: AccountConfig): Promise<string> {
  const cached = tokenCache.get(account.email);
  if (cached && cached.expiresAt > Date.now() + 60000) {
    return cached.token;
  }

  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: account.client_id,
      grant_type: "refresh_token",
      refresh_token: account.refresh_token,
      scope: "https://graph.microsoft.com/.default",
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    let errMsg = errText;
    try {
      const errJson = JSON.parse(errText);
      errMsg = errJson.error_description || errJson.error || errText;
    } catch {}
    throw new Error(`获取 access_token 失败: ${errMsg}`);
  }

  const data = await res.json();
  const token = data.access_token;
  const expiresIn = data.expires_in || 3600;

  tokenCache.set(account.email, {
    token,
    expiresAt: Date.now() + expiresIn * 1000,
  });

  if (data.refresh_token) {
    account.refresh_token = data.refresh_token;
  }

  return token;
}

/**
 * 获取指定文件夹的邮件列表
 * 对应 Python: OutlookService.get_inbox_messages
 */
export async function getFolderMessages(
  token: string,
  folder: string,
  top: number = 20,
  skip: number = 0
) {
  // 映射文件夹名称到 Graph API 路径
  let folderPath: string;
  let orderBy = "receivedDateTime DESC";
  switch (folder) {
    case "inbox":
      folderPath = "me/mailFolders/inbox/messages";
      break;
    case "sentitems":
      folderPath = "me/mailFolders/sentitems/messages";
      break;
    case "drafts":
      folderPath = "me/mailFolders/drafts/messages";
      orderBy = "createdDateTime DESC";
      break;
    default:
      folderPath = "me/mailFolders/inbox/messages";
  }

  const params = new URLSearchParams({
    $top: String(top),
    $skip: String(skip),
    $orderby: orderBy,
    $select:
      "id,subject,from,receivedDateTime,bodyPreview,body,isRead,toRecipients,hasAttachments",
  });

  const res = await fetch(`${GRAPH_BASE}/${folderPath}?${params}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    const errText = await res.text();
    let errMsg = errText;
    try {
      const errJson = JSON.parse(errText);
      errMsg = errJson.error?.message || errText;
    } catch {}
    throw new Error(`获取邮件列表失败: ${errMsg}`);
  }

  return res.json();
}

/**
 * 获取单封邮件详情
 */
export async function getMessageDetail(token: string, messageId: string) {
  const res = await fetch(`${GRAPH_BASE}/me/messages/${messageId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    const errText = await res.text();
    let errMsg = errText;
    try {
      const errJson = JSON.parse(errText);
      errMsg = errJson.error?.message || errText;
    } catch {}
    throw new Error(`获取邮件详情失败: ${errMsg}`);
  }

  return res.json();
}
