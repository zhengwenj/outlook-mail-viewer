"use client";

import { useState } from "react";

export default function OAuthPage() {
  const [clientId, setClientId] = useState("9e5f94bc-e8a4-4e73-b8be-63364c29d753");
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [authCode, setAuthCode] = useState("");
  const [result, setResult] = useState<{
    refresh_token?: string;
    access_token?: string;
    error?: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState("");

  const redirectUri =
    typeof window !== "undefined"
      ? `${window.location.origin}/oauth-callback`
      : "http://localhost:3000/oauth-callback";

  const authUrl = `https://login.microsoftonline.com/common/oauth2/v2.0/authorize?client_id=${clientId}&response_type=code&redirect_uri=${encodeURIComponent(redirectUri)}&scope=${encodeURIComponent("offline_access Mail.Read Mail.ReadWrite User.Read openid profile")}&response_mode=query`;

  const exchangeToken = async () => {
    if (!authCode.trim()) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/oauth/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: authCode.trim(),
          client_id: clientId.trim(),
          redirect_uri: redirectUri,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResult({ error: data.error || "获取 Token 失败" });
      } else {
        setResult(data);
        setStep(3);
      }
    } catch (e: any) {
      setResult({ error: e.message });
    } finally {
      setLoading(false);
    }
  };

  const copy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(""), 2000);
  };

  const btnPrimary: React.CSSProperties = {
    padding: "10px 24px",
    background: "#2563eb",
    border: "none",
    borderRadius: 8,
    color: "#fff",
    fontSize: 14,
    fontWeight: 500,
    cursor: "pointer",
    transition: "background 0.15s",
  };

  const btnSecondary: React.CSSProperties = {
    padding: "8px 16px",
    background: "#f3f4f6",
    border: "1px solid #e5e7eb",
    borderRadius: 8,
    color: "#374151",
    fontSize: 13,
    cursor: "pointer",
  };

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "10px 14px",
    background: "#f9fafb",
    border: "1px solid #e5e7eb",
    borderRadius: 8,
    fontSize: 13,
    outline: "none",
    color: "#111827",
    transition: "border-color 0.15s",
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#f8f9fb",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 600,
          background: "#fff",
          borderRadius: 16,
          boxShadow: "0 4px 24px rgba(0,0,0,0.08)",
          overflow: "hidden",
        }}
      >
        {/* 头部 */}
        <div
          style={{
            padding: "24px 28px",
            borderBottom: "1px solid #e5e7eb",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <h1 style={{ fontSize: 18, fontWeight: 700, color: "#111827" }}>OAuth 授权助手</h1>
            <p style={{ fontSize: 12, color: "#6b7280", marginTop: 4 }}>
              一键获取 Outlook Refresh Token
            </p>
          </div>
          <a
            href="/"
            style={{
              fontSize: 13,
              color: "#2563eb",
              textDecoration: "none",
            }}
          >
            返回主页
          </a>
        </div>

        {/* 步骤指示器 */}
        <div
          style={{
            display: "flex",
            padding: "16px 28px",
            gap: 8,
            borderBottom: "1px solid #f3f4f6",
          }}
        >
          {["授权登录", "获取 Code", "拿到 Token"].map((label, i) => (
            <div
              key={label}
              style={{
                flex: 1,
                textAlign: "center",
                padding: "8px 0",
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 500,
                background: step > i ? "#eff6ff" : step === i + 1 ? "#2563eb" : "#f9fafb",
                color: step > i ? "#2563eb" : step === i + 1 ? "#fff" : "#9ca3af",
              }}
            >
              {i + 1}. {label}
            </div>
          ))}
        </div>

        {/* 内容区 */}
        <div style={{ padding: "24px 28px" }}>
          {/* Client ID 输入 */}
          <div style={{ marginBottom: 20 }}>
            <label
              style={{
                fontSize: 12,
                fontWeight: 500,
                color: "#374151",
                marginBottom: 6,
                display: "block",
              }}
            >
              Client ID
            </label>
            <input
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              style={inputStyle}
              onFocus={(e) => (e.target.style.borderColor = "#2563eb")}
              onBlur={(e) => (e.target.style.borderColor = "#e5e7eb")}
            />
          </div>

          {/* Step 1: 打开授权页 */}
          {step === 1 && (
            <div>
              <p style={{ fontSize: 13, color: "#6b7280", marginBottom: 16, lineHeight: 1.6 }}>
                点击下方按钮，在新窗口中登录你的 Microsoft 账号并授权。授权后浏览器会跳转到一个空白页，从地址栏复制 <code style={{ background: "#f3f4f6", padding: "2px 6px", borderRadius: 4 }}>code=</code> 后面的参数值。
              </p>
              <div style={{ display: "flex", gap: 10 }}>
                <button
                  onClick={() => {
                    window.open(authUrl, "_blank", "width=500,height=700");
                    setStep(2);
                  }}
                  style={btnPrimary}
                >
                  打开微软登录页
                </button>
              </div>
            </div>
          )}

          {/* Step 2: 粘贴 code */}
          {step === 2 && (
            <div>
              <label
                style={{
                  fontSize: 12,
                  fontWeight: 500,
                  color: "#374151",
                  marginBottom: 6,
                  display: "block",
                }}
              >
                粘贴 Authorization Code
              </label>
              <textarea
                value={authCode}
                onChange={(e) => setAuthCode(e.target.value)}
                placeholder="从跳转 URL 中复制 code= 后面的值"
                rows={4}
                wrap="off"
                style={{
                  ...inputStyle,
                  resize: "vertical",
                  fontFamily: "monospace",
                  fontSize: 12,
                }}
                onFocus={(e) => (e.target.style.borderColor = "#2563eb")}
                onBlur={(e) => (e.target.style.borderColor = "#e5e7eb")}
              />
              <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
                <button onClick={() => setStep(1)} style={btnSecondary}>
                  上一步
                </button>
                <button
                  onClick={exchangeToken}
                  disabled={loading || !authCode.trim()}
                  style={{
                    ...btnPrimary,
                    opacity: loading || !authCode.trim() ? 0.5 : 1,
                  }}
                >
                  {loading ? "换取中..." : "换取 Token"}
                </button>
              </div>
            </div>
          )}

          {/* Step 3: 结果 */}
          {step === 3 && result && !result.error && (
            <div>
              <div
                style={{
                  padding: 16,
                  background: "#f0fdf4",
                  border: "1px solid #bbf7d0",
                  borderRadius: 10,
                  marginBottom: 16,
                }}
              >
                <div style={{ fontSize: 14, fontWeight: 600, color: "#166534", marginBottom: 4 }}>
                  获取成功
                </div>
                <div style={{ fontSize: 12, color: "#15803d" }}>
                  Refresh Token 已生成，复制后粘贴到主页的添加账号弹窗中即可。
                </div>
              </div>

              <label
                style={{
                  fontSize: 12,
                  fontWeight: 500,
                  color: "#374151",
                  marginBottom: 6,
                  display: "block",
                }}
              >
                Refresh Token
              </label>
              <div style={{ position: "relative", marginBottom: 16 }}>
                <textarea
                  readOnly
                  value={result.refresh_token || ""}
                  rows={4}
                  wrap="off"
                  style={{
                    ...inputStyle,
                    fontFamily: "monospace",
                    fontSize: 11,
                    resize: "none",
                    background: "#f9fafb",
                    paddingRight: 70,
                  }}
                />
                <button
                  onClick={() => copy(result.refresh_token || "", "refresh")}
                  style={{
                    position: "absolute",
                    right: 8,
                    top: 8,
                    padding: "4px 12px",
                    background: copied === "refresh" ? "#22c55e" : "#2563eb",
                    border: "none",
                    borderRadius: 6,
                    color: "#fff",
                    fontSize: 11,
                    cursor: "pointer",
                  }}
                >
                  {copied === "refresh" ? "已复制" : "复制"}
                </button>
              </div>

              <label
                style={{
                  fontSize: 12,
                  fontWeight: 500,
                  color: "#374151",
                  marginBottom: 6,
                  display: "block",
                }}
              >
                Access Token（临时，约 1 小时有效）
              </label>
              <div style={{ position: "relative", marginBottom: 16 }}>
                <textarea
                  readOnly
                  value={result.access_token || ""}
                  rows={3}
                  wrap="off"
                  style={{
                    ...inputStyle,
                    fontFamily: "monospace",
                    fontSize: 11,
                    resize: "none",
                    background: "#f9fafb",
                    paddingRight: 70,
                  }}
                />
                <button
                  onClick={() => copy(result.access_token || "", "access")}
                  style={{
                    position: "absolute",
                    right: 8,
                    top: 8,
                    padding: "4px 12px",
                    background: copied === "access" ? "#22c55e" : "#2563eb",
                    border: "none",
                    borderRadius: 6,
                    color: "#fff",
                    fontSize: 11,
                    cursor: "pointer",
                  }}
                >
                  {copied === "access" ? "已复制" : "复制"}
                </button>
              </div>

              <div style={{ display: "flex", gap: 10 }}>
                <button
                  onClick={() => {
                    setStep(1);
                    setAuthCode("");
                    setResult(null);
                  }}
                  style={btnSecondary}
                >
                  重新获取
                </button>
                <a href="/" style={btnPrimary as any}>
                  返回主页添加账号
                </a>
              </div>
            </div>
          )}

          {/* 错误 */}
          {result?.error && (
            <div
              style={{
                padding: 16,
                background: "#fef2f2",
                border: "1px solid #fecaca",
                borderRadius: 10,
                marginBottom: 16,
              }}
            >
              <div style={{ fontSize: 13, color: "#dc2626", wordBreak: "break-all" }}>
                {result.error}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
