"use client";

import { BrandMark } from "@/components/layout/BrandMark";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { User, Lock, Loader2 } from "lucide-react";

export default function SignInForm({ callbackUrl = "/" }: { callbackUrl?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await signIn("credentials", { email, password, redirect: false });
      if (result?.error) {
        setError("Email hoặc mật khẩu không đúng.");
      } else {
        router.push(callbackUrl);
        router.refresh();
      }
    } catch {
      setError("Có lỗi xảy ra. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }

  const inputStyle: React.CSSProperties = {
    width: "100%",
    background: "#F8FAFC",
    border: "1px solid #E2E8F0",
    borderRadius: "12px",
    padding: "9px 12px 9px 36px",
    fontSize: "14px",
    color: "#0F172A",
    outline: "none",
    fontFamily: "inherit",
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div
        style={{
          background: "rgba(255,255,255,0.88)",
          backdropFilter: "blur(20px)",
          border: "1px solid rgba(226,232,240,0.8)",
          borderRadius: "24px",
          padding: "40px 36px",
          width: "100%",
          maxWidth: "400px",
          boxShadow: "0 24px 64px rgba(15,23,42,0.08), 0 4px 16px rgba(15,23,42,0.05)",
        }}
      >
        {/* Logo */}
        <div className="flex flex-col items-center" style={{ marginBottom: "32px" }}>
          <div className="mb-3 flex items-center gap-2.5">
            <BrandMark size={44} />
            <span className="text-2xl font-bold text-foreground">MyClass</span>
          </div>
          <p style={{ fontSize: "13px", color: "#64748B", marginTop: "2px" }}>
            Quản lý dạy học thông minh
          </p>
        </div>

        {/* Fields */}
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "14px", marginBottom: "20px" }}>
          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: 500, color: "#475569", marginBottom: "6px" }}>
              Email / Số điện thoại
            </label>
            <div className="relative">
              <User size={15} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: "#64748B" }} />
              <input
                type="email"
                placeholder="example@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={inputStyle}
                onFocus={(e) => { e.target.style.borderColor = "#2563EB"; e.target.style.boxShadow = "0 0 0 2px rgba(37,99,235,0.15)"; }}
                onBlur={(e) => { e.target.style.borderColor = "#E2E8F0"; e.target.style.boxShadow = "none"; }}
              />
            </div>
          </div>

          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: 500, color: "#475569", marginBottom: "6px" }}>
              Mật khẩu
            </label>
            <div className="relative">
              <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: "#64748B" }} />
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={inputStyle}
                onFocus={(e) => { e.target.style.borderColor = "#2563EB"; e.target.style.boxShadow = "0 0 0 2px rgba(37,99,235,0.15)"; }}
                onBlur={(e) => { e.target.style.borderColor = "#E2E8F0"; e.target.style.boxShadow = "none"; }}
              />
            </div>
          </div>

          {error && (
            <p style={{ fontSize: "13px", color: "#2563EB", textAlign: "center" }}>{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: "100%",
              background: "#2563EB",
              color: "white",
              border: "none",
              borderRadius: "12px",
              padding: "10px 0",
              fontSize: "14px",
              fontWeight: 600,
              cursor: loading ? "not-allowed" : "pointer",
              opacity: loading ? 0.7 : 1,
              boxShadow: "0 4px 16px rgba(37,99,235,0.40)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              letterSpacing: "-0.2px",
              transition: "transform 120ms ease, box-shadow 120ms ease",
            }}
          >
            {loading && <Loader2 size={16} className="animate-spin" />}
            Đăng nhập
          </button>
        </form>

        <div style={{ textAlign: "center", fontSize: "12px", color: "#64748B" }}>
          Quên mật khẩu?{" "}
          <a
            href="https://www.facebook.com/yuumiiiiiiii/"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: "#2563EB", fontWeight: 600, cursor: "pointer", textDecoration: "none" }}
          >
            Liên hệ hỗ trợ
          </a>
        </div>
      </div>
    </div>
  );
}
