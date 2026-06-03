"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  AccountConfig,
  loadAccounts,
  addAccount,
  removeAccount,
  getAccount,
} from "@/src/lib/store";

interface EmailItem {
  id: string;
  subject: string;
  from: { emailAddress: { name: string; address: string } };
  receivedDateTime: string;
  isRead: boolean;
  bodyPreview: string;
  hasAttachments: boolean;
}

interface EmailDetail {
  id: string;
  subject: string;
  from: { emailAddress: { name: string; address: string } };
  toRecipients: { emailAddress: { name: string; address: string } }[];
  receivedDateTime: string;
  isRead: boolean;
  body: { content: string; contentType: string };
  hasAttachments: boolean;
}

type Folder = "inbox" | "sentitems" | "drafts";

const FOLDER_LABELS: Record<Folder, string> = {
  inbox: "收件箱",
  sentitems: "已发送邮件",
  drafts: "草稿",
};

const FOLDER_ICONS: Record<Folder, string> = {
  inbox: "\u{1F4E5}",
  sentitems: "\u{1F4E4}",
  drafts: "\u{1F4DD}",
};

/** 解析一行文本为 AccountConfig，格式: email----password----client_id----refresh_token */
function parseLine(line: string): AccountConfig | null {
  const parts = line.split("----").map((s) => s.trim());
  if (parts.length < 3) return null;
  const [email, password, client_id, refresh_token] = parts;
  if (!email || !client_id) return null;
  return {
    email,
    password: password || "",
    client_id,
    refresh_token: refresh_token || "",
  };
}

/* ── 自定义确认弹窗 ── */
function ConfirmDialog({
  open,
  message,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1100,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "rgba(0,0,0,0.4)",
        backdropFilter: "blur(3px)",
      }}
      onClick={onCancel}
    >
      <div
        style={{
          width: 380,
          background: "#fff",
          borderRadius: 14,
          boxShadow: "0 12px 40px rgba(0,0,0,0.2)",
          overflow: "hidden",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ padding: "24px 24px 20px" }}>
          <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 8, color: "#1e1e2e" }}>确认操作</div>
          <div style={{ fontSize: 13, color: "#555", lineHeight: 1.6 }}>{message}</div>
        </div>
        <div
          style={{
            padding: "14px 24px",
            borderTop: "1px solid #eee",
            display: "flex",
            justifyContent: "flex-end",
            gap: 10,
            background: "#fafafa",
          }}
        >
          <button
            onClick={onCancel}
            style={{
              padding: "8px 20px",
              background: "#fff",
              border: "1px solid #d0d5dd",
              borderRadius: 8,
              fontSize: 13,
              cursor: "pointer",
              color: "#555",
            }}
          >
            取消
          </button>
          <button
            onClick={onConfirm}
            style={{
              padding: "8px 20px",
              background: "#dc3545",
              border: "none",
              borderRadius: 8,
              color: "#fff",
              fontSize: 13,
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            确认删除
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── 添加账号弹窗（单文本框，一行一个） ── */
function AccountModal({
  open,
  onClose,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (accounts: AccountConfig[]) => void;
}) {
  const [text, setText] = useState("");
  const [parseError, setParseError] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (open) {
      setText("");
      setParseError("");
      setTimeout(() => {
        textareaRef.current?.focus();
        textareaRef.current?.setSelectionRange(0, 0);
      }, 50);
    }
  }, [open]);

  if (!open) return null;

  const handleSave = () => {
    const lines = text.split("\n").filter((l) => l.trim());
    if (lines.length === 0) return;
    const parsed: AccountConfig[] = [];
    const badLines: number[] = [];
    lines.forEach((line, i) => {
      const acc = parseLine(line);
      if (acc) {
        parsed.push(acc);
      } else {
        badLines.push(i + 1);
      }
    });
    if (badLines.length > 0) {
      setParseError(`第 ${badLines.join(", ")} 行格式有误，请检查`);
      return;
    }
    onSave(parsed);
  };

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "10px 12px",
    background: "#f8f9fa",
    border: "1px solid #d0d5dd",
    borderRadius: 8,
    fontSize: 12,
    fontFamily: "monospace",
    lineHeight: 1.6,
    outline: "none",
    color: "#1e1e2e",
    resize: "vertical" as const,
    transition: "border-color 0.15s",
    whiteSpace: "nowrap",
    overflowWrap: "off" as any,
    overflowX: "auto",
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "rgba(0,0,0,0.45)",
        backdropFilter: "blur(4px)",
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: "min(80vw, 900px)",
          maxHeight: "90vh",
          background: "#fff",
          borderRadius: 16,
          boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
          overflow: "auto",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* 标题栏 */}
        <div
          style={{
            padding: "20px 24px 16px",
            borderBottom: "1px solid #e8e8e8",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <h2 style={{ fontSize: 17, fontWeight: 600 }}>添加 Outlook 账号</h2>
          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              fontSize: 20,
              cursor: "pointer",
              color: "#999",
              lineHeight: 1,
              padding: "4px 8px",
            }}
          >
            &times;
          </button>
        </div>

        {/* 表单 */}
        <div style={{ padding: "20px 24px" }}>
          <label style={{ fontSize: 12, fontWeight: 500, color: "#555", marginBottom: 8, display: "block" }}>
            每行一个账号，使用 <code style={{ background: "#f0f0f0", padding: "1px 5px", borderRadius: 3 }}>----</code> 分隔
          </label>
          <div
            style={{
              padding: "10px 12px",
              background: "#f8f9fa",
              borderRadius: 6,
              fontSize: 11,
              color: "#888",
              marginBottom: 10,
              fontFamily: "monospace",
              lineHeight: 1.6,
              wordBreak: "break-all",
            }}
          >
            email----password----client_id----refresh_token
          </div>
          <textarea
            ref={textareaRef}
            placeholder={"user@outlook.com----pass----xxxx-xxxx----M.C532_BAY..."}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setParseError("");
            }}
            rows={8}
            wrap="off"
            style={inputStyle}
            onFocus={(e) => (e.target.style.borderColor = "#0078d4")}
            onBlur={(e) => (e.target.style.borderColor = "#d0d5dd")}
          />
          {parseError && (
            <div style={{ marginTop: 8, fontSize: 12, color: "#dc2626" }}>{parseError}</div>
          )}
        </div>

        {/* 底部按钮 */}
        <div
          style={{
            padding: "16px 24px 20px",
            borderTop: "1px solid #e8e8e8",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span style={{ fontSize: 12, color: "#999" }}>
            {text.split("\n").filter((l) => l.trim()).length} 行
          </span>
          <div style={{ display: "flex", gap: 10 }}>
            <button
              onClick={onClose}
              style={{
                padding: "9px 20px",
                background: "#f0f0f0",
                border: "none",
                borderRadius: 8,
                fontSize: 13,
                cursor: "pointer",
                color: "#555",
              }}
            >
              取消
            </button>
            <button
              onClick={handleSave}
              disabled={!text.trim()}
              style={{
                padding: "9px 24px",
                background: "#0078d4",
                border: "none",
                borderRadius: 8,
                color: "#fff",
                fontSize: 13,
                fontWeight: 500,
                cursor: "pointer",
                opacity: !text.trim() ? 0.5 : 1,
              }}
            >
              导入
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── 主页面 ── */
export default function Home() {
  const [accounts, setAccounts] = useState<AccountConfig[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<string>("");
  const [selectedFolder, setSelectedFolder] = useState<Folder>("inbox");
  const [emails, setEmails] = useState<EmailItem[]>([]);
  const [selectedEmail, setSelectedEmail] = useState<EmailDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState<string>("");
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);

  // 弹窗状态
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // 自动刷新状态
  const [autoRefreshInterval, setAutoRefreshInterval] = useState<number>(0); // 秒，0=关闭
  const [lastRefreshTime, setLastRefreshTime] = useState<string>("");

  const PAGE_SIZE = 50;

  // 初始化：从 localStorage 加载账号
  useEffect(() => {
    const saved = loadAccounts();
    setAccounts(saved);
    if (saved.length > 0) {
      setSelectedAccount(saved[0].email);
    }
  }, []);

  // 获取当前选中账号的完整凭证
  const getCurrentAccount = (): AccountConfig | undefined => {
    return getAccount(selectedAccount);
  };

  // 批量保存账号
  const handleSaveAccounts = (newAccounts: AccountConfig[]) => {
    newAccounts.forEach((acc) => addAccount(acc));
    const updated = loadAccounts();
    setAccounts(updated);
    if (!selectedAccount || updated.length === newAccounts.length) {
      setSelectedAccount(updated[0]?.email || "");
    }
    setModalOpen(false);
  };

  // 删除账号
  const handleDeleteAccount = (email: string) => {
    removeAccount(email);
    const updated = loadAccounts();
    setAccounts(updated);
    if (selectedAccount === email) {
      setSelectedAccount(updated.length > 0 ? updated[0].email : "");
      setSelectedEmail(null);
      setEmails([]);
    }
  };

  // 加载邮件列表
  const loadEmails = useCallback(
    async (accountEmail: string, folder: Folder, skip: number = 0, append: boolean = false) => {
      if (!accountEmail) return;
      const account = getAccount(accountEmail);
      if (!account) {
        setError("请先添加账号");
        return;
      }
      setLoading(true);
      setError("");
      try {
        const res = await fetch("/api/emails", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ account, folder, top: PAGE_SIZE, skip }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "获取邮件失败");
        if (append) {
          setEmails((prev) => [...prev, ...(data.emails || [])]);
        } else {
          setEmails(data.emails || []);
        }
        setHasMore(!!data.nextLink);
        setPage(Math.floor(skip / PAGE_SIZE));
        // 记录刷新时间
        setLastRefreshTime(new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
      } catch (e: any) {
        if (!append) setEmails([]);
        setError(e.message);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // 自动刷新定时器
  useEffect(() => {
    if (autoRefreshInterval <= 0 || !selectedAccount) return;

    const timer = setInterval(() => {
      loadEmails(selectedAccount, selectedFolder);
    }, autoRefreshInterval * 1000);

    return () => clearInterval(timer);
  }, [autoRefreshInterval, selectedAccount, selectedFolder, loadEmails]);

  // 账号或文件夹变化时重新加载
  useEffect(() => {
    if (selectedAccount) {
      setSelectedEmail(null);
      loadEmails(selectedAccount, selectedFolder);
    }
  }, [selectedAccount, selectedFolder, loadEmails]);

  // 查看邮件详情
  const viewEmail = async (id: string) => {
    const account = getCurrentAccount();
    if (!account) return;
    setDetailLoading(true);
    setError("");
    try {
      const res = await fetch("/api/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ account, id, folder: selectedFolder }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "获取邮件详情失败");
      setSelectedEmail(data.email);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setDetailLoading(false);
    }
  };

  const formatTime = (dateStr: string) => {
    const d = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays === 0) {
      return d.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" });
    } else if (diffDays === 1) {
      return "昨天";
    } else if (diffDays < 7) {
      return d.toLocaleDateString("zh-CN", { weekday: "short" });
    }
    return d.toLocaleDateString("zh-CN", { month: "short", day: "numeric" });
  };

  const loadMore = () => {
    loadEmails(selectedAccount, selectedFolder, (page + 1) * PAGE_SIZE, true);
  };

  return (
    <div style={{ display: "flex", height: "100vh" }}>
      {/* ── 左侧边栏 ── */}
      <div
        style={{
          width: 260,
          background: "var(--sidebar-bg)",
          color: "var(--sidebar-text)",
          display: "flex",
          flexDirection: "column",
          flexShrink: 0,
          borderRight: "1px solid var(--sidebar-border)",
        }}
      >
        <div style={{ padding: "20px 16px", borderBottom: "1px solid var(--sidebar-border)" }}>
          <h1 style={{ fontSize: 16, fontWeight: 700, color: "var(--text-primary)" }}>Outlook Mail</h1>
          <p style={{ fontSize: 11, color: "var(--sidebar-text-secondary)", marginTop: 4 }}>邮件查看器</p>
        </div>

        {/* 账号选择 + 添加按钮 */}
        <div style={{ padding: "12px 16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <label style={{ fontSize: 11, color: "var(--sidebar-text-secondary)", textTransform: "uppercase", letterSpacing: 1, fontWeight: 500 }}>
              账号
            </label>
            <button
              onClick={() => setModalOpen(true)}
              title="添加账号"
              style={{
                background: "var(--sidebar-active-bg)",
                border: "none",
                borderRadius: 6,
                color: "var(--sidebar-active)",
                fontSize: 16,
                fontWeight: 600,
                width: 24,
                height: 24,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                lineHeight: 1,
              }}
            >
              +
            </button>
          </div>
          <select
            value={selectedAccount}
            onChange={(e) => setSelectedAccount(e.target.value)}
            style={{
              width: "100%",
              padding: "8px 10px",
              background: "#f9fafb",
              border: "1px solid var(--sidebar-border)",
              borderRadius: 8,
              color: "var(--text-primary)",
              fontSize: 13,
              outline: "none",
              cursor: "pointer",
            }}
          >
            {accounts.length === 0 && <option value="">未添加账号</option>}
            {accounts.map((a) => (
              <option key={a.email} value={a.email}>
                {a.email}
              </option>
            ))}
          </select>

          {/* 账号操作按钮 */}
          {selectedAccount && (
            <div style={{ marginTop: 8 }}>
              <button
                onClick={() => setConfirmDelete(true)}
                style={{
                  width: "100%",
                  padding: "6px 0",
                  background: "var(--danger-bg)",
                  border: "1px solid var(--danger-border)",
                  borderRadius: 8,
                  color: "var(--danger)",
                  fontSize: 11,
                  fontWeight: 500,
                  cursor: "pointer",
                }}
              >
                删除
              </button>
            </div>
          )}
        </div>

        {/* 文件夹 */}
        <div style={{ padding: "8px 12px", flex: 1 }}>
          <label style={{ fontSize: 11, color: "var(--sidebar-text-secondary)", textTransform: "uppercase", letterSpacing: 1, padding: "0 4px", fontWeight: 500 }}>
            文件夹
          </label>
          <div style={{ marginTop: 8 }}>
            {(Object.keys(FOLDER_LABELS) as Folder[]).map((folder) => (
              <button
                key={folder}
                onClick={() => setSelectedFolder(folder)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  width: "100%",
                  padding: "10px 12px",
                  marginBottom: 2,
                  background: selectedFolder === folder ? "var(--sidebar-active-bg)" : "transparent",
                  border: "none",
                  borderRadius: 8,
                  color: selectedFolder === folder ? "var(--sidebar-active)" : "var(--sidebar-text)",
                  fontSize: 14,
                  fontWeight: selectedFolder === folder ? 600 : 400,
                  cursor: "pointer",
                  textAlign: "left",
                  transition: "all 0.15s",
                }}
              >
                <span style={{ fontSize: 16 }}>{FOLDER_ICONS[folder]}</span>
                {FOLDER_LABELS[folder]}
              </button>
            ))}
          </div>
        </div>

        {/* 底部区域 */}
        <div style={{ padding: "12px 16px", borderTop: "1px solid var(--sidebar-border)" }}>
          <a
            href="/oauth"
            style={{
              display: "block",
              textAlign: "center",
              padding: "8px",
              fontSize: 11,
              color: "var(--sidebar-text-secondary)",
              textDecoration: "none",
              borderRadius: 6,
              transition: "background 0.15s",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "var(--sidebar-hover)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
          >
            OAuth 授权助手
          </a>
        </div>
      </div>

      {/* ── 中间列 - 邮件列表 ── */}
      <div
        style={{
          width: 380,
          borderRight: "1px solid var(--card-border)",
          display: "flex",
          flexDirection: "column",
          background: "#fff",
          flexShrink: 0,
        }}
      >
        <div
          style={{
            padding: "12px 20px",
            borderBottom: "1px solid var(--card-border)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div style={{ fontWeight: 600, fontSize: 15, whiteSpace: "nowrap" }}>
            {selectedAccount ? FOLDER_LABELS[selectedFolder] : "未选择账号"}
            <span style={{ fontSize: 12, color: "var(--text-secondary)", marginLeft: 8, fontWeight: 400 }}>
              {emails.length} 封
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
            {lastRefreshTime && (
              <span style={{ fontSize: 10, color: "var(--text-secondary)", whiteSpace: "nowrap" }}>
                {lastRefreshTime}
              </span>
            )}
            <select
              value={autoRefreshInterval}
              onChange={(e) => setAutoRefreshInterval(Number(e.target.value))}
              style={{
                padding: "4px 8px",
                background: "#f9fafb",
                border: "1px solid var(--card-border)",
                borderRadius: 6,
                fontSize: 11,
                color: "var(--text-primary)",
                outline: "none",
                cursor: "pointer",
              }}
            >
              <option value={0}>不自动刷新</option>
              <option value={30}>30 秒</option>
              <option value={60}>1 分钟</option>
              <option value={180}>3 分钟</option>
              <option value={300}>5 分钟</option>
              <option value={600}>10 分钟</option>
            </select>
            <button
              onClick={() => loadEmails(selectedAccount, selectedFolder)}
              disabled={loading || !selectedAccount}
              style={{
                padding: "5px 14px",
                background: "var(--accent)",
                border: "none",
                borderRadius: 6,
                color: "#fff",
                fontSize: 11,
                fontWeight: 500,
                cursor: loading || !selectedAccount ? "not-allowed" : "pointer",
                opacity: loading || !selectedAccount ? 0.5 : 1,
                whiteSpace: "nowrap",
              }}
            >
              {loading ? "刷新中..." : "刷新"}
            </button>
          </div>
        </div>

        <div style={{ flex: 1, overflowY: "auto" }}>
          {error && (
            <div
              style={{
                margin: 16,
                padding: 12,
                background: "#fef2f2",
                border: "1px solid #fecaca",
                borderRadius: 8,
                color: "#dc2626",
                fontSize: 13,
                wordBreak: "break-all",
              }}
            >
              {error}
            </div>
          )}

          {!selectedAccount && !loading && (
            <div style={{ padding: 40, textAlign: "center", color: "var(--text-secondary)", fontSize: 14 }}>
              <div style={{ fontSize: 36, marginBottom: 12 }}>{"\u{1F4E7}"}</div>
              <div>请先添加 Outlook 账号</div>
              <button
                onClick={() => setModalOpen(true)}
                style={{
                  marginTop: 16,
                  padding: "10px 24px",
                  background: "var(--accent)",
                  border: "none",
                  borderRadius: 8,
                  color: "#fff",
                  fontSize: 13,
                  fontWeight: 500,
                  cursor: "pointer",
                }}
              >
                + 添加账号
              </button>
            </div>
          )}

          {selectedAccount && !loading && emails.length === 0 && !error && (
            <div style={{ padding: 40, textAlign: "center", color: "var(--text-secondary)", fontSize: 14 }}>
              暂无邮件
            </div>
          )}

          {emails.map((email) => (
            <div
              key={email.id}
              onClick={() => viewEmail(email.id)}
              style={{
                padding: "14px 20px",
                borderBottom: "1px solid #f0f0f0",
                cursor: "pointer",
                background: selectedEmail?.id === email.id ? "#e8f0fe" : "#fff",
                position: "relative",
                transition: "background 0.1s",
              }}
              onMouseEnter={(e) => {
                if (selectedEmail?.id !== email.id) e.currentTarget.style.background = "#f8f9fa";
              }}
              onMouseLeave={(e) => {
                if (selectedEmail?.id !== email.id) e.currentTarget.style.background = "#fff";
              }}
            >
              {!email.isRead && (
                <div
                  style={{
                    position: "absolute",
                    left: 8,
                    top: 22,
                    width: 6,
                    height: 6,
                    borderRadius: "50%",
                    background: "var(--unread-dot)",
                  }}
                />
              )}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                <span
                  style={{
                    fontSize: 13,
                    fontWeight: email.isRead ? 400 : 600,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                    maxWidth: 260,
                  }}
                >
                  {email.from?.emailAddress?.name || email.from?.emailAddress?.address || "(未知)"}
                </span>
                <span style={{ fontSize: 11, color: "var(--text-secondary)", flexShrink: 0, marginLeft: 8 }}>
                  {formatTime(email.receivedDateTime)}
                </span>
              </div>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: email.isRead ? 400 : 500,
                  color: "var(--text-primary)",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  marginBottom: 4,
                }}
              >
                {email.hasAttachments && "\u{1F4CE} "}
                {email.subject || "(无主题)"}
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: "var(--text-secondary)",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {email.bodyPreview?.slice(0, 80) || ""}
              </div>
            </div>
          ))}

          {hasMore && (
            <button
              onClick={loadMore}
              disabled={loading}
              style={{
                width: "100%",
                padding: 12,
                background: "none",
                border: "none",
                color: "var(--accent)",
                fontSize: 13,
                cursor: "pointer",
                fontWeight: 500,
              }}
            >
              {loading ? "加载中..." : "加载更多"}
            </button>
          )}
        </div>
      </div>

      {/* ── 右侧 - 邮件详情 ── */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", background: "#fff", minWidth: 0 }}>
        {detailLoading ? (
          <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-secondary)" }}>
            加载中...
          </div>
        ) : selectedEmail ? (
          <>
            <div style={{ padding: "20px 28px", borderBottom: "1px solid var(--card-border)" }}>
              <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 12, lineHeight: 1.4 }}>
                {selectedEmail.hasAttachments && "\u{1F4CE} "}
                {selectedEmail.subject || "(无主题)"}
              </h2>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: "50%",
                    background: "var(--accent)",
                    color: "#fff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 14,
                    fontWeight: 600,
                    flexShrink: 0,
                  }}
                >
                  {(selectedEmail.from?.emailAddress?.name || "?")[0].toUpperCase()}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 500 }}>
                    {selectedEmail.from?.emailAddress?.name}
                    <span style={{ color: "var(--text-secondary)", fontWeight: 400, marginLeft: 6, fontSize: 12 }}>
                      &lt;{selectedEmail.from?.emailAddress?.address}&gt;
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                    收件人：
                    {selectedEmail.toRecipients
                      ?.map((r) => `${r.emailAddress.name} <${r.emailAddress.address}>`)
                      .join(", ") || "(无)"}
                  </div>
                </div>
                <div style={{ fontSize: 12, color: "var(--text-secondary)", flexShrink: 0 }}>
                  {new Date(selectedEmail.receivedDateTime).toLocaleString("zh-CN")}
                </div>
              </div>
            </div>
            <div style={{ flex: 1, overflowY: "auto", padding: "24px 28px" }}>
              <div
                className="email-body"
                dangerouslySetInnerHTML={{
                  __html: selectedEmail.body?.content || "<p>无内容</p>",
                }}
                style={{ fontSize: 14, lineHeight: 1.7, color: "#333" }}
              />
            </div>
          </>
        ) : (
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--text-secondary)",
              gap: 8,
            }}
          >
            <span style={{ fontSize: 48 }}>{"\u{1F4E7}"}</span>
            <span style={{ fontSize: 15 }}>选择一封邮件查看详情</span>
          </div>
        )}
      </div>

      {/* ── 添加账号弹窗 ── */}
      <AccountModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveAccounts}
      />

      {/* ── 删除确认弹窗 ── */}
      <ConfirmDialog
        open={confirmDelete}
        message={`确定要删除账号 ${selectedAccount} 吗？此操作不可撤销。`}
        onConfirm={() => {
          handleDeleteAccount(selectedAccount);
          setConfirmDelete(false);
        }}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
