/**
 * 客户端账号存储工具
 * 使用 localStorage 管理 Outlook 账号凭证
 */

export interface AccountConfig {
  email: string;
  password: string;
  client_id: string;
  refresh_token: string;
}

const STORAGE_KEY = "outlook_accounts";

export function loadAccounts(): AccountConfig[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function saveAccounts(accounts: AccountConfig[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(accounts));
}

export function addAccount(account: AccountConfig): void {
  const accounts = loadAccounts();
  // 如果邮箱已存在则替换
  const idx = accounts.findIndex((a) => a.email === account.email);
  if (idx >= 0) {
    accounts[idx] = account;
  } else {
    accounts.push(account);
  }
  saveAccounts(accounts);
}

export function removeAccount(email: string): void {
  const accounts = loadAccounts().filter((a) => a.email !== email);
  saveAccounts(accounts);
}

export function getAccount(email: string): AccountConfig | undefined {
  return loadAccounts().find((a) => a.email === email);
}
