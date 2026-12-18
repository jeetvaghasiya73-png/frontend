"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Activity,
  RefreshCw,
  Zap,
  Mail,
  Bot,
  MessageSquare,
  Server,
  Database,
  Inbox,
  CheckCircle2,
  AlertCircle,
  Clock,
  ShieldCheck,
  ShieldAlert,
  Send,
  Cpu,
  Layers,
  Plus,
  Trash2,
  Users,
  Check,
  Eye,
  EyeOff,
  Lock,
  X,
  KeyRound,
  Languages
} from "lucide-react";
import { authFetch, API } from "@/lib/authFetch";
import { useAuthStore } from "@/lib/authStore";

interface ServiceTestResult {
  testing: boolean;
  result: {
    success: boolean;
    message: string;
    latency_ms?: number;
    details?: any;
    [key: string]: any;
  } | null;
}

interface SystemOverview {
  timestamp: string;
  server_environment: {
    os: string;
    project_name: string;
    website_url: string;
    autonomous_mode: {
      batch_size: number;
      interval_hours: number;
      delay_range: string;
    };
  };
  services: {
    database: {
      configured: boolean;
      connected: boolean;
      type: string;
      counts: { leads: number; contacts: number; users: number };
    };
    smtp: {
      configured: boolean;
      host: string;
      port: number;
      use_tls: boolean;
      use_ssl: boolean;
      sender_email: string;
      account: string;
      test_mode: boolean;
    };
    ai: {
      configured: boolean;
      provider: string;
      model: string;
      has_key: boolean;
    };
    whatsapp: {
      configured: boolean;
      api_url: string;
      instance_name: string;
      has_api_key: boolean;
      test_mode: boolean;
      test_number: string;
      daily_limit: number;
    };
    imap: {
      configured: boolean;
      host: string;
      port: number;
      account: string;
    };
  };
}

export default function SettingsPage() {
  const { user } = useAuthStore();
  const isSuperAdmin = Boolean(
    user?.is_superadmin ||
    user?.is_main_admin ||
    user?.role === "superadmin" ||
    user?.permissions?.includes("all")
  );
  const canManageSettings = Boolean(
    isSuperAdmin ||
    user?.permissions?.includes("manage_settings") ||
    !user?.permissions ||
    user.permissions.length === 0
  );

  const [overview, setOverview] = useState<SystemOverview | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [runningAll, setRunningAll] = useState(false);
  const [overallHealth, setOverallHealth] = useState<number | null>(null);

  // Individual test states
  const [dbStatus, setDbStatus] = useState<ServiceTestResult>({ testing: false, result: null });
  const [smtpStatus, setSmtpStatus] = useState<ServiceTestResult>({ testing: false, result: null });
  const [aiStatus, setAiStatus] = useState<ServiceTestResult>({ testing: false, result: null });
  const [waStatus, setWaStatus] = useState<ServiceTestResult>({ testing: false, result: null });
  const [imapStatus, setImapStatus] = useState<ServiceTestResult>({ testing: false, result: null });

  // Custom test email address input
  const [customTestEmail, setCustomTestEmail] = useState("");

  // Toast Notifications
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const showToast = (type: "success" | "error", message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  // Test Mode Toggle Password Modal State
  const [toggleModalOpen, setToggleModalOpen] = useState(false);
  const [targetTestMode, setTargetTestMode] = useState<boolean>(true);
  const [targetService, setTargetService] = useState<"whatsapp" | "email" | "all">("all");
  const [adminPassword, setAdminPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [toggleError, setToggleError] = useState<string | null>(null);

  const handleConfirmToggleTestMode = async () => {
    if (!canManageSettings) {
      setToggleError("Unauthorized: You do not have permission to modify settings.");
      return;
    }
    if (!adminPassword.trim()) {
      setToggleError("Super Admin password is required.");
      return;
    }
    setToggling(true);
    setToggleError(null);
    try {
      const res = await authFetch(`${API}/api/v1/settings/toggle-test-mode`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service: targetService,
          enabled: targetTestMode,
          admin_password: adminPassword,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast("success", data.message || `Test mode successfully ${targetTestMode ? "enabled" : "disabled"}.`);
        setToggleModalOpen(false);
        setAdminPassword("");
        fetchOverview();
      } else {
        setToggleError(data.detail || data.message || "Invalid Super Admin password.");
      }
    } catch (err: any) {
      setToggleError(err?.message || "Connection error verifying password.");
    } finally {
      setToggling(false);
    }
  };

  // Fetch read-only system overview
  const fetchOverview = useCallback(async () => {
    setLoadingOverview(true);
    try {
      const res = await authFetch(`${API}/api/v1/settings/overview`);
      if (res.ok) {
        const data = await res.json();
        setOverview(data);
      }
    } catch (err: any) {
      console.warn("Failed to load system overview:", err?.message || err);
    } finally {
      setLoadingOverview(false);
    }
  }, []);

  // Admin Notification Email Recipients (Multi-Admin Alert Broadcast)
  const [adminEmails, setAdminEmails] = useState<string[]>(["meetvaghasiya166@gmail.com"]);
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [addingEmail, setAddingEmail] = useState(false);
  const [removingEmail, setRemovingEmail] = useState<string | null>(null);

  // WhatsApp Bot Language Configuration
  const [waDefaultLang, setWaDefaultLang] = useState<string>("English");
  const [waPresetLangs, setWaPresetLangs] = useState<string[]>(["English", "Hindi", "Hinglish", "Gujarati", "Gujlish"]);
  const [waCustomLangs, setWaCustomLangs] = useState<string[]>([]);
  const [newWaLang, setNewWaLang] = useState("");
  const [savingWaLang, setSavingWaLang] = useState(false);

  const fetchWaLanguages = useCallback(async () => {
    try {
      const res = await authFetch(`${API}/api/v1/settings/whatsapp-languages`);
      if (res.ok) {
        const data = await res.json();
        setWaDefaultLang(data.default_language || "English");
        setWaPresetLangs(data.preset_languages || ["English", "Hindi", "Hinglish", "Gujarati", "Gujlish"]);
        setWaCustomLangs(data.custom_languages || []);
      }
    } catch (e) {
      console.error("Failed to load WhatsApp languages:", e);
    }
  }, []);

  const fetchAdminEmails = useCallback(async () => {
    try {
      const res = await authFetch(`${API}/api/v1/settings/admin-emails`);
      if (res.ok) {
        const data = await res.json();
        setAdminEmails(data.emails || ["meetvaghasiya166@gmail.com"]);
      }
    } catch (e) {
      console.error("Failed to load admin emails:", e);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
    fetchAdminEmails();
    fetchWaLanguages();
  }, [fetchOverview, fetchAdminEmails, fetchWaLanguages]);

  const handleSelectWaLanguage = async (lang: string) => {
    if (!canManageSettings || savingWaLang) return;
    setSavingWaLang(true);
    try {
      const res = await authFetch(`${API}/api/v1/settings/whatsapp-languages/select`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: lang }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setWaDefaultLang(data.default_language || lang);
        setWaPresetLangs(data.preset_languages || waPresetLangs);
        setWaCustomLangs(data.custom_languages || waCustomLangs);
        showToast("success", `WhatsApp bot language set to ${data.default_language || lang}!`);
      } else {
        showToast("error", data.detail || "Failed to update WhatsApp language.");
      }
    } catch (err) {
      showToast("error", "Network error updating WhatsApp language.");
    } finally {
      setSavingWaLang(false);
    }
  };

  const handleAddWaLanguage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageSettings || !newWaLang.trim() || savingWaLang) return;
    setSavingWaLang(true);
    try {
      const res = await authFetch(`${API}/api/v1/settings/whatsapp-languages/add`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: newWaLang.trim(), select_immediately: true }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setWaDefaultLang(data.default_language || newWaLang.trim());
        setWaPresetLangs(data.preset_languages || waPresetLangs);
        setWaCustomLangs(data.custom_languages || []);
        setNewWaLang("");
        showToast("success", `Added & activated '${data.default_language}' for WhatsApp bot!`);
      } else {
        showToast("error", data.detail || "Failed to add custom language.");
      }
    } catch (err) {
      showToast("error", "Network error adding custom language.");
    } finally {
      setSavingWaLang(false);
    }
  };

  const handleDeleteWaLanguage = async (lang: string) => {
    if (!canManageSettings || savingWaLang) return;
    setSavingWaLang(true);
    try {
      const res = await authFetch(`${API}/api/v1/settings/whatsapp-languages/${encodeURIComponent(lang)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setWaDefaultLang(data.default_language || "English");
        setWaCustomLangs(data.custom_languages || []);
        showToast("success", `Removed custom language '${lang}'.`);
      } else {
        showToast("error", data.detail || "Failed to remove custom language.");
      }
    } catch (err) {
      showToast("error", "Network error removing custom language.");
    } finally {
      setSavingWaLang(false);
    }
  };

  const handleAddAdminEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageSettings) {
      showToast("error", "Unauthorized: You do not have permission to manage admin emails.");
      return;
    }
    if (!newAdminEmail.trim() || !newAdminEmail.includes("@")) return;
    setAddingEmail(true);
    try {
      const res = await authFetch(`${API}/api/v1/settings/admin-emails`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emails: [...adminEmails, newAdminEmail.trim()] }),
      });
      if (res.ok) {
        const data = await res.json();
        setAdminEmails(data.emails || []);
        setNewAdminEmail("");
        showToast("success", `Added ${newAdminEmail.trim()} to admin alert recipients!`);
      } else {
        const err = await res.json().catch(() => ({}));
        showToast("error", err.detail || "Failed to add admin email.");
      }
    } catch (err) {
      console.error(err);
      showToast("error", "Network error adding admin email.");
    } finally {
      setAddingEmail(false);
    }
  };

  const handleRemoveAdminEmail = async (emailToRemove: string) => {
    if (!canManageSettings) {
      showToast("error", "Unauthorized: You do not have permission to remove admin emails.");
      return;
    }
    if (emailToRemove === "meetvaghasiya166@gmail.com") {
      showToast("error", "Primary admin email cannot be removed.");
      return;
    }
    setRemovingEmail(emailToRemove);
    try {
      const updatedEmails = adminEmails.filter(e => e !== emailToRemove);
      const res = await authFetch(`${API}/api/v1/settings/admin-emails`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emails: updatedEmails }),
      });
      if (res.ok) {
        const data = await res.json();
        setAdminEmails(data.emails || []);
        showToast("success", `Removed ${emailToRemove} from admin notifications.`);
      } else {
        const err = await res.json().catch(() => ({}));
        showToast("error", err.detail || "Failed to remove admin email.");
      }
    } catch (err) {
      console.error(err);
      showToast("error", "Network error removing admin email.");
    } finally {
      setRemovingEmail(null);
    }
  };

  // Run Database Test
  const handleTestDatabase = async () => {
    setDbStatus({ testing: true, result: null });
    try {
      const res = await authFetch(`${API}/api/v1/settings/test-database`, { method: "POST" });
      const data = await res.json();
      setDbStatus({ testing: false, result: data });
      if (data.success) {
        showToast("success", `Database active (${data.latency_ms}ms roundtrip)`);
      } else {
        showToast("error", data.message || "Database connection test failed");
      }
      return data.success;
    } catch (err: any) {
      const fail = { success: false, message: err.message || "Database request failed" };
      setDbStatus({ testing: false, result: fail });
      showToast("error", fail.message);
      return false;
    }
  };

  // Run SMTP Test
  const handleTestSmtp = async () => {
    setSmtpStatus({ testing: true, result: null });
    try {
      const payload = customTestEmail.trim() ? { test_recipient: customTestEmail.trim() } : {};
      const res = await authFetch(`${API}/api/v1/settings/test-smtp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      setSmtpStatus({ testing: false, result: data });
      if (data.success) {
        showToast("success", data.message || "SMTP connected successfully!");
      } else {
        showToast("error", data.message || "SMTP check failed");
      }
      return data.success;
    } catch (err: any) {
      const fail = { success: false, message: err.message || "SMTP check failed" };
      setSmtpStatus({ testing: false, result: fail });
      showToast("error", fail.message);
      return false;
    }
  };

  // Run AI / OpenRouter Test
  const handleTestAi = async () => {
    setAiStatus({ testing: true, result: null });
    try {
      const res = await authFetch(`${API}/api/v1/settings/test-ai`, { method: "POST" });
      const data = await res.json();
      setAiStatus({ testing: false, result: data });
      if (data.success) {
        showToast("success", `AI Model responded in ${data.latency_ms}ms`);
      } else {
        showToast("error", data.message || "AI check failed");
      }
      return data.success;
    } catch (err: any) {
      const fail = { success: false, message: err.message || "AI probe failed" };
      setAiStatus({ testing: false, result: fail });
      showToast("error", fail.message);
      return false;
    }
  };

  // Run WhatsApp Evolution API Test
  const handleTestWhatsApp = async () => {
    setWaStatus({ testing: true, result: null });
    try {
      const res = await authFetch(`${API}/api/v1/settings/test-whatsapp`, { method: "POST" });
      const data = await res.json();
      setWaStatus({ testing: false, result: data });
      if (data.success) {
        showToast("success", data.message || "Evolution API bridge operational!");
      } else {
        showToast("error", data.message || "WhatsApp connection check failed");
      }
      return data.success;
    } catch (err: any) {
      const fail = { success: false, message: err.message || "WhatsApp check failed" };
      setWaStatus({ testing: false, result: fail });
      showToast("error", fail.message);
      return false;
    }
  };

  // Run IMAP Test
  const handleTestImap = async () => {
    setImapStatus({ testing: true, result: null });
    try {
      const res = await authFetch(`${API}/api/v1/settings/test-imap`, { method: "POST" });
      const data = await res.json();
      setImapStatus({ testing: false, result: data });
      if (data.success) {
        showToast("success", data.message || "IMAP mailbox verified!");
      } else {
        showToast("error", data.message || "IMAP check failed");
      }
      return data.success;
    } catch (err: any) {
      const fail = { success: false, message: err.message || "IMAP connection failed" };
      setImapStatus({ testing: false, result: fail });
      showToast("error", fail.message);
      return false;
    }
  };

  // Run Master Suite (All 5 Services Simultaneously)
  const handleRunAllTests = async () => {
    setRunningAll(true);
    showToast("success", "Running complete infrastructure health test suite...");
    try {
      const [dbOk, smtpOk, aiOk, waOk, imapOk] = await Promise.all([
        handleTestDatabase(),
        handleTestSmtp(),
        handleTestAi(),
        handleTestWhatsApp(),
        handleTestImap()
      ]);

      const passed = [dbOk, smtpOk, aiOk, waOk, imapOk].filter(Boolean).length;
      const score = Math.round((passed / 5) * 100);
      setOverallHealth(score);
      fetchOverview();
    } catch (err) {
      console.error(err);
    } finally {
      setRunningAll(false);
    }
  };

  return (
    <div className="space-y-6 pb-20 animate-fadeIn max-w-7xl mx-auto">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-5 right-5 z-50 px-4 py-3 rounded-lg shadow-xl text-xs font-semibold flex items-center gap-2 border transition-all animate-bounce ${
            toast.type === "success"
              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
              : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30"
          }`}
          style={{ background: "var(--dash-surface)" }}
        >
          {toast.type === "success" ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : <AlertCircle className="w-4 h-4 text-rose-500" />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          PAGE HEADER
      ───────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between flex-wrap gap-4 border-b border-[var(--dash-border)] pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-indigo-500/10 text-indigo-500 flex items-center justify-center border border-indigo-500/20">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-lg sm:text-xl tracking-tight" style={{ color: "var(--dash-text)" }}>
                System Diagnostics &amp; Connectivity Tests
              </h1>
              <p className="text-xs mt-0.5" style={{ color: "var(--dash-text-muted)" }}>
                Real-time health telemetry, API latencies, and service connectivity diagnostics across your infrastructure.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchOverview}
            disabled={loadingOverview}
            className="crm-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs"
            title="Refresh system overview"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingOverview ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>

          <button
            onClick={handleRunAllTests}
            disabled={runningAll}
            className="crm-btn-primary inline-flex items-center gap-2 px-4 py-2 text-xs font-bold shadow-md cursor-pointer"
          >
            {runningAll ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Running Suite...</span>
              </>
            ) : (
              <>
                <Zap className="w-4 h-4 text-amber-300" />
                <span>Run Master Health Check</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          MASTER TEST MODE SAFETY CONTROL CARD
      ───────────────────────────────────────────────────────────── */}
      <div className="crm-card p-5 rounded-xl border border-[var(--dash-border)] bg-gradient-to-r from-[var(--dash-surface-alt)] to-[var(--dash-surface)] shadow-md space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center border shrink-0 ${
              overview?.services?.whatsapp?.test_mode || overview?.services?.smtp?.test_mode
                ? "bg-emerald-500/15 text-emerald-500 border-emerald-500/30"
                : "bg-amber-500/15 text-amber-500 border-amber-500/30"
            }`}>
              {overview?.services?.whatsapp?.test_mode || overview?.services?.smtp?.test_mode ? (
                <ShieldCheck className="w-6 h-6" />
              ) : (
                <ShieldAlert className="w-6 h-6" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold" style={{ color: "var(--dash-text)" }}>
                  Global Outreach Test Mode Shield
                </h3>
                <span className={`px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider rounded-full border ${
                  overview?.services?.whatsapp?.test_mode || overview?.services?.smtp?.test_mode
                    ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-emerald-500/40"
                    : "bg-amber-500/20 text-amber-600 dark:text-amber-400 border-amber-500/40"
                }`}>
                  {overview?.services?.whatsapp?.test_mode || overview?.services?.smtp?.test_mode
                    ? "SAFE TEST MODE ACTIVE"
                    : "LIVE PRODUCTION ACTIVE"}
                </span>
              </div>
              <p className="text-xs mt-1 leading-relaxed max-w-2xl" style={{ color: "var(--dash-text-muted)" }}>
                When <strong>Test Mode is ON</strong>, 100% of outgoing WhatsApp messages and Emails across all lead conditions are strictly redirected to your test targets (<strong>WhatsApp: +{overview?.services?.whatsapp?.test_number || '919173739080'}</strong> | <strong>Email: {overview?.services?.smtp?.account || 'test recipient'}</strong>). Requires Super Admin password authorization to toggle.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right hidden sm:block">
              <div className="text-[11px] font-bold" style={{ color: "var(--dash-text-muted)" }}>
                Outreach Sandbox
              </div>
              <div className="text-xs font-mono font-bold" style={{ color: "var(--dash-text)" }}>
                {overview?.services?.whatsapp?.test_mode ? "100% Protected" : "Live Client Dispatch"}
              </div>
            </div>

            {/* Toggle Button for All Services */}
            <button
              onClick={() => {
                if (!canManageSettings) return;
                const currentStatus = !!(overview?.services?.whatsapp?.test_mode || overview?.services?.smtp?.test_mode);
                setTargetTestMode(!currentStatus);
                setTargetService("all");
                setAdminPassword("");
                setToggleError(null);
                setToggleModalOpen(true);
              }}
              disabled={!canManageSettings}
              title={canManageSettings ? "Toggle Master Test Mode" : "Read-only: Super Admin permission required"}
              className={`relative inline-flex h-8 w-16 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                !canManageSettings ? "opacity-60 cursor-not-allowed" : "cursor-pointer"
              } ${
                overview?.services?.whatsapp?.test_mode || overview?.services?.smtp?.test_mode
                  ? "bg-emerald-500"
                  : "bg-amber-600"
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-7 w-7 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                  overview?.services?.whatsapp?.test_mode || overview?.services?.smtp?.test_mode
                    ? "translate-x-8"
                    : "translate-x-0"
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          SYSTEM OVERVIEW SUMMARY BAR
      ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Overall Health Score Card */}
        <div className="crm-card p-4 rounded-lg border border-[var(--dash-border)] flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center border border-emerald-500/20 shrink-0">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold" style={{ color: "var(--dash-text-muted)" }}>
              Infrastructure Health
            </div>
            <div className="text-base font-bold flex items-center gap-2" style={{ color: "var(--dash-text)" }}>
              {overallHealth !== null ? `${overallHealth}% Operational` : "Ready to Test"}
              {overallHealth !== null && (
                <span className={`w-2 h-2 rounded-full ${overallHealth >= 80 ? "bg-emerald-500" : "bg-amber-500"}`} />
              )}
            </div>
          </div>
        </div>

        {/* Database Stats Card */}
        <div className="crm-card p-4 rounded-lg border border-[var(--dash-border)] flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center border border-blue-500/20 shrink-0">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold" style={{ color: "var(--dash-text-muted)" }}>
              Database Storage
            </div>
            <div className="text-xs font-bold" style={{ color: "var(--dash-text)" }}>
              {overview?.services?.database ? (
                <span>
                  {overview.services.database.type} • {overview.services.database.counts.leads} Leads / {overview.services.database.counts.contacts} Inquiries
                </span>
              ) : (
                "Connecting..."
              )}
            </div>
          </div>
        </div>

        {/* WhatsApp Routing Card */}
        <div className="crm-card p-4 rounded-lg border border-[var(--dash-border)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center border border-emerald-500/20 shrink-0">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold" style={{ color: "var(--dash-text-muted)" }}>
                WhatsApp Safety Shield
              </div>
              <div className="text-xs font-bold flex items-center gap-1.5" style={{ color: "var(--dash-text)" }}>
                {overview?.services?.whatsapp?.test_mode ? (
                  <span className="text-emerald-500 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> Test Sandbox ({overview.services.whatsapp.test_number})
                  </span>
                ) : (
                  <span className="text-amber-500 flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5" /> Live Recipients Active
                  </span>
                )}
              </div>
            </div>
          </div>
          {canManageSettings && (
            <button
              onClick={() => {
                setTargetTestMode(!overview?.services?.whatsapp?.test_mode);
                setTargetService("whatsapp");
                setAdminPassword("");
                setToggleError(null);
                setToggleModalOpen(true);
              }}
              className="crm-btn-secondary text-[11px] py-1 px-2.5 font-bold cursor-pointer"
            >
              Toggle
            </button>
          )}
        </div>

        {/* Email Outreach Status Card */}
        <div className="crm-card p-4 rounded-lg border border-[var(--dash-border)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-purple-500/10 text-purple-500 flex items-center justify-center border border-purple-500/20 shrink-0">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold" style={{ color: "var(--dash-text-muted)" }}>
                Email Routing Mode
              </div>
              <div className="text-xs font-bold flex items-center gap-1.5" style={{ color: "var(--dash-text)" }}>
                {overview?.services?.smtp?.test_mode ? (
                  <span className="text-purple-500 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> Test Sandbox Active
                  </span>
                ) : (
                  <span className="text-blue-500 flex items-center gap-1">
                    <Send className="w-3.5 h-3.5" /> Live Client Dispatch
                  </span>
                )}
              </div>
            </div>
          </div>
          {canManageSettings && (
            <button
              onClick={() => {
                setTargetTestMode(!overview?.services?.smtp?.test_mode);
                setTargetService("email");
                setAdminPassword("");
                setToggleError(null);
                setToggleModalOpen(true);
              }}
              className="crm-btn-secondary text-[11px] py-1 px-2.5 font-bold cursor-pointer"
            >
              Toggle
            </button>
          )}
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          SERVICE DIAGNOSTICS CARDS (GRID OF 5 SERVICES)
      ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {/* 1. DATABASE SERVICE CARD */}
        <div className="crm-card p-5 border border-[var(--dash-border)] rounded-lg space-y-4 flex flex-col justify-between shadow-xs">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm flex items-center gap-2" style={{ color: "var(--dash-text)" }}>
                <Database className="w-4 h-4 text-blue-500" />
                Database Engine
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[var(--dash-surface-alt)] border border-[var(--dash-border)]">
                {overview?.services?.database?.type || "SQLAlchemy"}
              </span>
            </div>

            <p className="text-xs leading-relaxed" style={{ color: "var(--dash-text-muted)" }}>
              Executes a live query (`SELECT 1`) to measure engine roundtrip response latency and verify database integrity.
            </p>

            {dbStatus.result && (
              <div
                className={`p-3 rounded-md text-xs leading-relaxed font-mono ${
                  dbStatus.result.success
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                    : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/30"
                }`}
              >
                <div className="font-bold">{dbStatus.result.success ? "✓ Query Succeeded" : "✕ Database Error"}</div>
                <div className="mt-1 text-[11px]">{dbStatus.result.message}</div>
                {dbStatus.result.latency_ms !== undefined && (
                  <div className="mt-1 text-[10px] opacity-80">Latency: {dbStatus.result.latency_ms}ms</div>
                )}
              </div>
            )}
          </div>

          <button
            onClick={handleTestDatabase}
            disabled={dbStatus.testing}
            className="crm-btn-secondary w-full py-2 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {dbStatus.testing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5 text-blue-500" />}
            <span>{dbStatus.testing ? "Executing Query..." : "Test Database Connection"}</span>
          </button>
        </div>

        {/* 2. SMTP EMAIL SERVICE CARD */}
        <div className="crm-card p-5 border border-[var(--dash-border)] rounded-lg space-y-4 flex flex-col justify-between shadow-xs">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm flex items-center gap-2" style={{ color: "var(--dash-text)" }}>
                <Mail className="w-4 h-4 text-purple-500" />
                SMTP Email Gateway
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[var(--dash-surface-alt)] border border-[var(--dash-border)]">
                {overview?.services?.smtp?.host || "smtp.gmail.com"}
              </span>
            </div>

            <p className="text-xs leading-relaxed" style={{ color: "var(--dash-text-muted)" }}>
              Tests TLS handshake and credential authentication with the outbound SMTP relay server.
            </p>

            <div className="space-y-1.5">
              <label className="text-[11px] font-medium" style={{ color: "var(--dash-text-muted)" }}>
                Optional: Send test ping to email
              </label>
              <input
                type="email"
                placeholder="test@example.com"
                value={customTestEmail}
                onChange={(e) => setCustomTestEmail(e.target.value)}
                className="crm-input w-full text-xs font-mono py-1.5 px-2.5"
              />
            </div>

            {smtpStatus.result && (
              <div
                className={`p-3 rounded-md text-xs leading-relaxed font-mono ${
                  smtpStatus.result.success
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                    : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/30"
                }`}
              >
                <div className="font-bold">{smtpStatus.result.success ? "✓ SMTP Handshake Passed" : "✕ SMTP Failed"}</div>
                <div className="mt-1 text-[11px]">{smtpStatus.result.message}</div>
                {smtpStatus.result.latency_ms !== undefined && (
                  <div className="mt-1 text-[10px] opacity-80">Latency: {smtpStatus.result.latency_ms}ms</div>
                )}
              </div>
            )}
          </div>

          <button
            onClick={handleTestSmtp}
            disabled={smtpStatus.testing}
            className="crm-btn-secondary w-full py-2 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {smtpStatus.testing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5 text-purple-500" />}
            <span>{smtpStatus.testing ? "Testing SMTP Relay..." : "Test SMTP Gateway"}</span>
          </button>
        </div>

        {/* 3. OPENROUTER AI SERVICE CARD */}
        <div className="crm-card p-5 border border-[var(--dash-border)] rounded-lg space-y-4 flex flex-col justify-between shadow-xs">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm flex items-center gap-2" style={{ color: "var(--dash-text)" }}>
                <Bot className="w-4 h-4 text-indigo-500" />
                AI Model (OpenRouter)
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[var(--dash-surface-alt)] border border-[var(--dash-border)]">
                {overview?.services?.ai?.model?.split("/")[1] || "deepseek-v4"}
              </span>
            </div>

            <p className="text-xs leading-relaxed" style={{ color: "var(--dash-text-muted)" }}>
              Sends a fast probe message to verify API key validity, token limits, and LLM inference latency.
            </p>

            {aiStatus.result && (
              <div
                className={`p-3 rounded-md text-xs leading-relaxed font-mono ${
                  aiStatus.result.success
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                    : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/30"
                }`}
              >
                <div className="font-bold">{aiStatus.result.success ? "✓ AI Model Ready" : "✕ AI Key Rejected"}</div>
                <div className="mt-1 text-[11px]">{aiStatus.result.message}</div>
                {aiStatus.result.latency_ms !== undefined && (
                  <div className="mt-1 text-[10px] opacity-80">Latency: {aiStatus.result.latency_ms}ms</div>
                )}
              </div>
            )}
          </div>

          <button
            onClick={handleTestAi}
            disabled={aiStatus.testing}
            className="crm-btn-secondary w-full py-2 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {aiStatus.testing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5 text-indigo-500" />}
            <span>{aiStatus.testing ? "Pinging OpenRouter..." : "Test AI Model Inference"}</span>
          </button>
        </div>

        {/* 4. EVOLUTION WHATSAPP API CARD */}
        <div className="crm-card p-5 border border-[var(--dash-border)] rounded-lg space-y-4 flex flex-col justify-between shadow-xs">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm flex items-center gap-2" style={{ color: "var(--dash-text)" }}>
                <MessageSquare className="w-4 h-4 text-emerald-500" />
                Evolution WhatsApp API
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[var(--dash-surface-alt)] border border-[var(--dash-border)]">
                {overview?.services?.whatsapp?.instance_name || "7990738939"}
              </span>
            </div>

            <p className="text-xs leading-relaxed" style={{ color: "var(--dash-text-muted)" }}>
              Connects to Evolution API server and checks whether your paired WhatsApp instance is in an OPEN / CONNECTED state.
            </p>

            {waStatus.result && (
              <div
                className={`p-3 rounded-md text-xs leading-relaxed font-mono ${
                  waStatus.result.success
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                    : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/30"
                }`}
              >
                <div className="font-bold">{waStatus.result.success ? "✓ Evolution API Reachable" : "✕ Bridge Disconnected"}</div>
                <div className="mt-1 text-[11px]">{waStatus.result.message}</div>
                {waStatus.result.connection_state && (
                  <div className="mt-1 text-[10px] opacity-80 font-bold">State: {waStatus.result.connection_state}</div>
                )}
              </div>
            )}
          </div>

          <button
            onClick={handleTestWhatsApp}
            disabled={waStatus.testing}
            className="crm-btn-secondary w-full py-2 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {waStatus.testing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5 text-emerald-500" />}
            <span>{waStatus.testing ? "Connecting to Bridge..." : "Test WhatsApp Bridge"}</span>
          </button>
        </div>

        {/* 5. IMAP INBOX LISTENER CARD */}
        <div className="crm-card p-5 border border-[var(--dash-border)] rounded-lg space-y-4 flex flex-col justify-between shadow-xs">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm flex items-center gap-2" style={{ color: "var(--dash-text)" }}>
                <Inbox className="w-4 h-4 text-amber-500" />
                IMAP Mailbox Listener
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[var(--dash-surface-alt)] border border-[var(--dash-border)]">
                {overview?.services?.imap?.host || "imap.gmail.com"}
              </span>
            </div>

            <p className="text-xs leading-relaxed" style={{ color: "var(--dash-text-muted)" }}>
              Logs into the inbound IMAP inbox to verify incoming reply polling and sentiment digestion.
            </p>

            {imapStatus.result && (
              <div
                className={`p-3 rounded-md text-xs leading-relaxed font-mono ${
                  imapStatus.result.success
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                    : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/30"
                }`}
              >
                <div className="font-bold">{imapStatus.result.success ? "✓ Mailbox Connected" : "✕ IMAP Error"}</div>
                <div className="mt-1 text-[11px]">{imapStatus.result.message}</div>
                {imapStatus.result.inbox_messages !== undefined && (
                  <div className="mt-1 text-[10px] opacity-80">Total Unread/Recent: {imapStatus.result.inbox_messages}</div>
                )}
              </div>
            )}
          </div>

          <button
            onClick={handleTestImap}
            disabled={imapStatus.testing}
            className="crm-btn-secondary w-full py-2 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {imapStatus.testing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5 text-amber-500" />}
            <span>{imapStatus.testing ? "Connecting to Mailbox..." : "Test IMAP Listener"}</span>
          </button>
        </div>

        {/* 6. SYSTEM ARCHITECTURE & AUTONOMOUS ENGINE CARD */}
        <div className="crm-card p-5 border border-[var(--dash-border)] rounded-lg space-y-4 flex flex-col justify-between shadow-xs">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm flex items-center gap-2" style={{ color: "var(--dash-text)" }}>
                <Server className="w-4 h-4 text-cyan-500" />
                Autonomous Engine
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                ACTIVE
              </span>
            </div>

            <p className="text-xs leading-relaxed" style={{ color: "var(--dash-text-muted)" }}>
              Background scheduling parameters for automated batch outreach, randomized human delay windows, and ban protection.
            </p>

            <div className="p-3 rounded-md bg-[var(--dash-surface-alt)] border border-[var(--dash-border)] text-xs font-mono space-y-1 text-[var(--dash-text-secondary)]">
              <div>Batch Size: {overview?.server_environment?.autonomous_mode?.batch_size || 100} leads/cycle</div>
              <div>Interval: Every {overview?.server_environment?.autonomous_mode?.interval_hours || 3} hours</div>
              <div>Delay: {overview?.server_environment?.autonomous_mode?.delay_range || "2s - 5s"} per message</div>
            </div>
          </div>

          <div className="text-[11px] text-[var(--dash-text-muted)] flex items-center justify-between pt-2 border-t border-[var(--dash-border)]">
            <span>Server OS: {overview?.server_environment?.os || "Windows/Linux"}</span>
            <span>API: FastAPI 0.115+</span>
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          WHATSAPP BOT LANGUAGE & CUSTOM DIALECTS
      ───────────────────────────────────────────────────────────── */}
      <div className="crm-card p-6 border border-[var(--dash-border)] rounded-lg space-y-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--dash-border)] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center border border-emerald-500/20 shrink-0">
              <Languages className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--dash-text)] flex items-center gap-2">
                <span>WhatsApp Bot Language</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  Active: {waDefaultLang}
                </span>
              </h2>
              <p className="text-xs text-[var(--dash-text-muted)] mt-0.5">
                All WhatsApp bot replies use the selected language below until a user explicitly asks to switch languages in chat.
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          <label className="text-xs font-bold text-[var(--dash-text)] block">
            Select Default Bot Language:
          </label>
          <div className="flex flex-wrap gap-2">
            {waPresetLangs.map((lang) => {
              const isActive = waDefaultLang.toLowerCase() === lang.toLowerCase();
              return (
                <button
                  key={lang}
                  type="button"
                  disabled={!canManageSettings || savingWaLang}
                  onClick={() => handleSelectWaLanguage(lang)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition cursor-pointer inline-flex items-center gap-1.5 ${
                    isActive
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/40 shadow-xs"
                      : "bg-[var(--dash-surface-alt)] text-[var(--dash-text)] border-[var(--dash-border)] hover:border-emerald-500/30"
                  }`}
                >
                  {isActive && <Check className="w-3.5 h-3.5" />}
                  <span>{lang}</span>
                </button>
              );
            })}

            {waCustomLangs.map((lang) => {
              const isActive = waDefaultLang.toLowerCase() === lang.toLowerCase();
              return (
                <div
                  key={lang}
                  className={`inline-flex items-center rounded-lg border text-xs font-bold transition ${
                    isActive
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/40 shadow-xs"
                      : "bg-[var(--dash-surface-alt)] text-[var(--dash-text)] border-[var(--dash-border)]"
                  }`}
                >
                  <button
                    type="button"
                    disabled={!canManageSettings || savingWaLang}
                    onClick={() => handleSelectWaLanguage(lang)}
                    className="px-3 py-2 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {isActive && <Check className="w-3.5 h-3.5" />}
                    <span>{lang}</span>
                  </button>
                  {canManageSettings && (
                    <button
                      type="button"
                      disabled={savingWaLang}
                      onClick={() => handleDeleteWaLanguage(lang)}
                      className="pr-2.5 pl-1 py-2 text-rose-500 hover:text-rose-400 cursor-pointer"
                      title={`Remove custom language ${lang}`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {canManageSettings && (
          <form onSubmit={handleAddWaLanguage} className="pt-2 border-t border-[var(--dash-border)] flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="flex-1">
              <input
                type="text"
                required
                placeholder="Add custom language (e.g. Marathi, Tamil, Spanish, Formal Hindi)..."
                value={newWaLang}
                onChange={(e) => setNewWaLang(e.target.value)}
                className="crm-input w-full text-xs font-mono py-2 px-3"
              />
            </div>
            <button
              type="submit"
              disabled={savingWaLang || !newWaLang.trim()}
              className="crm-btn-primary px-4 py-2 text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
            >
              {savingWaLang ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{savingWaLang ? "Saving..." : "Add & Activate Language"}</span>
            </button>
          </form>
        )}
      </div>

      {/* ─────────────────────────────────────────────────────────────
          7. DEDICATED ADMIN NOTIFICATION EMAIL RECIPIENTS (MULTI-ADMIN)
      ───────────────────────────────────────────────────────────── */}
      <div className="crm-card p-6 border border-[var(--dash-border)] rounded-lg space-y-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--dash-border)] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-500/10 text-indigo-500 flex items-center justify-center border border-indigo-500/20 shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--dash-text)] flex items-center gap-2">
                <span>Admin Alert Email Broadcast Network</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  {adminEmails.length} Active {adminEmails.length === 1 ? "Recipient" : "Recipients"}
                </span>
              </h2>
              <p className="text-xs text-[var(--dash-text-muted)] mt-0.5">
                Whenever a client submits an inbound inquiry or clicks &quot;Interested&quot; on WhatsApp, instant alert notifications are dispatched to all emails below via Google Email Service (<code>thechinfinix1@gmail.com</code>).
              </p>
            </div>
          </div>
        </div>

        {/* Dual Email Flow Explanation Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3.5 rounded-lg bg-emerald-500/5 border border-emerald-500/20 space-y-1.5">
            <div className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
              <Check className="w-4 h-4 shrink-0" />
              <span>User / Client Emails (Brevo API)</span>
            </div>
            <p className="text-[11px] text-[var(--dash-text-muted)] leading-relaxed">
              All website subscriber welcome briefings, contact thank-you confirmations, and proposals go directly to the client via <strong>Brevo API</strong> (Sender: <code>contact@techinfinix.com</code>).
            </p>
          </div>

          <div className="p-3.5 rounded-lg bg-indigo-500/5 border border-indigo-500/20 space-y-1.5">
            <div className="font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Admin Alerts (Google Email Service)</span>
            </div>
            <p className="text-[11px] text-[var(--dash-text-muted)] leading-relaxed">
              All internal alerts (Hot WhatsApp leads, Inbound website leads, Newsletter alerts) are sent from <strong>thechinfinix1@gmail.com</strong> concurrently to every admin listed below.
            </p>
          </div>
        </div>

        {/* Registered Admin Emails List */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-[var(--dash-text)] block">
            Registered Admin Email Addresses:
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {adminEmails.map((email) => {
              const isPrimary = email.toLowerCase() === "meetvaghasiya166@gmail.com";
              return (
                <div
                  key={email}
                  className="flex items-center justify-between p-3 rounded-md bg-[var(--dash-surface-alt)] border border-[var(--dash-border)] text-xs font-mono"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Mail className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                    <span className="truncate text-[var(--dash-text)] font-semibold">{email}</span>
                  </div>
                  {isPrimary ? (
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 shrink-0">
                      Primary
                    </span>
                  ) : canManageSettings ? (
                    <button
                      type="button"
                      onClick={() => handleRemoveAdminEmail(email)}
                      disabled={removingEmail === email}
                      className="p-1 rounded text-rose-500 hover:bg-rose-500/10 transition cursor-pointer shrink-0"
                      title={`Remove ${email}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>

        {/* Add New Admin Email Form */}
        {canManageSettings ? (
          <form onSubmit={handleAddAdminEmail} className="pt-2 border-t border-[var(--dash-border)] flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="flex-1">
              <input
                type="email"
                required
                placeholder="Add another admin email (e.g. partner@techinfinix.com)..."
                value={newAdminEmail}
                onChange={(e) => setNewAdminEmail(e.target.value)}
                className="crm-input w-full text-xs font-mono py-2 px-3"
              />
            </div>
            <button
              type="submit"
              disabled={addingEmail || !newAdminEmail.trim()}
              className="crm-btn-primary px-4 py-2 text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
            >
              {addingEmail ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
              <span>{addingEmail ? "Adding Admin..." : "Add Admin Email"}</span>
            </button>
          </form>
        ) : (
          <div className="pt-2 border-t border-[var(--dash-border)] text-xs text-[var(--dash-text-muted)] font-mono">
            Notice: Managing alert recipient addresses requires Super Admin authorization.
          </div>
        )}
      </div>

      {/* ─────────────────────────────────────────────────────────────
          SUPER ADMIN PASSWORD AUTHENTICATION MODAL
      ───────────────────────────────────────────────────────────── */}
      {toggleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="crm-card w-full max-w-md p-6 rounded-2xl border border-[var(--dash-border)] bg-[var(--dash-surface)] shadow-2xl space-y-5 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--dash-border)]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-indigo-500/10 text-indigo-500 flex items-center justify-center border border-indigo-500/20">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[var(--dash-text)]">
                    Admin Authorization Required
                  </h3>
                  <p className="text-[11px] text-[var(--dash-text-muted)]">
                    Confirm Super Admin Password to toggle Test Mode
                  </p>
                </div>
              </div>
              <button
                onClick={() => setToggleModalOpen(false)}
                className="text-gray-400 hover:text-gray-200 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs leading-relaxed text-amber-700 dark:text-amber-300 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
                <span>
                  Switching to: {targetTestMode ? "🛡️ SAFE TEST MODE (Sandbox Protection)" : "⚠️ LIVE PRODUCTION MODE (Real Clients)"}
                </span>
              </div>
              <p className="text-[11px] opacity-90 pl-5">
                {targetTestMode
                  ? "100% of WhatsApp messages and Emails will be strictly routed to test sandbox targets."
                  : "All WhatsApp messages and Emails will be dispatched to REAL client numbers and emails."}
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-[var(--dash-text)] block">
                Super Admin Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter Super Admin password..."
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleConfirmToggleTestMode();
                  }}
                  className="crm-input w-full text-sm py-2.5 px-3 pr-10 font-mono"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-200 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {toggleError && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2 font-medium">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{toggleError}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-[var(--dash-border)]">
              <button
                type="button"
                onClick={() => setToggleModalOpen(false)}
                className="crm-btn-secondary px-4 py-2 text-xs font-semibold cursor-pointer"
                disabled={toggling}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmToggleTestMode}
                disabled={toggling || !adminPassword.trim()}
                className="crm-btn-primary px-5 py-2 text-xs font-bold inline-flex items-center gap-2 shadow-md cursor-pointer disabled:opacity-50"
              >
                {toggling ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Authorizing...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Confirm & Toggle Mode</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
