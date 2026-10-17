"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Mail,
  CheckCircle2,
  AlertTriangle,
  LogOut,
  Send,
  Eye,
  EyeOff,
  ChevronDown,
  ChevronUp,
  Loader2,
  RefreshCw,
  ExternalLink,
  Sliders,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface IntegrationData {
  id: string;
  provider: string;
  email: string;
  updatedAt: string | Date;
  lastVerifiedAt?: string | Date | null;
  tokenExpiresAt?: string | Date | null;
  smtpHost?: string | null;
  smtpPort?: number | null;
}

interface EmailIntegrationManagerProps {
  initialIntegration: IntegrationData | null;
}

export function EmailIntegrationManager({ initialIntegration }: EmailIntegrationManagerProps) {
  const router = useRouter();
  const [integration, setIntegration] = useState<IntegrationData | null>(initialIntegration);
  const [isReconnecting, setIsReconnecting] = useState(false);

  // Universal form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [customHost, setCustomHost] = useState("");
  const [customPort, setCustomPort] = useState<number | string>(587);
  const [customSecure, setCustomSecure] = useState(false);
  const [customUser, setCustomUser] = useState("");

  // Detection & status state
  const [detectedProvider, setDetectedProvider] = useState<{
    providerId: string;
    providerName: string;
    smtpHost: string;
    smtpPort: number;
    smtpSecure: boolean;
    requiresAppPassword: boolean;
    guidanceText: string;
    appPasswordGuideUrl?: string;
  } | null>(null);

  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [testEmailStatus, setTestEmailStatus] = useState<{
    loading: boolean;
    success?: boolean;
    message?: string;
  }>({ loading: false });

  const [isPending, startTransition] = useTransition();
  const [isConnecting, setIsConnecting] = useState(false);
  const [isDisconnecting, setIsDisconnecting] = useState(false);

  // Detect provider on email blur or change
  async function handleEmailChange(value: string) {
    setEmail(value);
    setFormError(null);

    const trimmed = value.trim();
    if (!trimmed.includes("@") || trimmed.length < 5) {
      setDetectedProvider(null);
      return;
    }

    try {
      const res = await fetch("/api/email-integration/detect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.detection) {
          setDetectedProvider(data.detection);
          if (!customHost || customHost === "") {
            setCustomHost(data.detection.smtpHost);
            setCustomPort(data.detection.smtpPort);
            setCustomSecure(data.detection.smtpSecure);
          }
        }
      }
    } catch {
      // Non-blocking detection failure
    }
  }

  // Connect SMTP form submission
  async function handleConnectSmtp(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    if (!email.trim() || !password) {
      setFormError("Please provide both an email address and a password or app password.");
      return;
    }

    setIsConnecting(true);

    try {
      const payload: Record<string, unknown> = {
        email: email.trim(),
        password,
      };

      if (showAdvanced) {
        if (customHost.trim()) payload.smtpHost = customHost.trim();
        if (customPort) payload.smtpPort = Number(customPort);
        payload.smtpSecure = customSecure;
        if (customUser.trim()) payload.smtpUser = customUser.trim();
      }

      const res = await fetch("/api/email-integration/smtp/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setFormError(data.error || "Failed to verify connection. Please check your credentials.");
        setIsConnecting(false);
        return;
      }

      // Success
      setFormSuccess(`Successfully verified and connected ${data.email}! A test message was sent.`);
      setIntegration({
        id: "active",
        provider: data.provider,
        email: data.email,
        updatedAt: new Date(),
        lastVerifiedAt: data.lastVerifiedAt,
      });
      setIsReconnecting(false);
      setPassword("");

      startTransition(() => {
        router.refresh();
      });
    } catch {
      setFormError("An unexpected network error occurred while testing the connection.");
    } finally {
      setIsConnecting(false);
    }
  }

  // Disconnect handler
  async function handleDisconnect() {
    if (!confirm("Are you sure you want to disconnect this email integration? Automated emails will pause until reconnected.")) {
      return;
    }

    setIsDisconnecting(true);

    try {
      if (integration?.provider === "gmail") {
        const form = document.createElement("form");
        form.method = "POST";
        form.action = "/api/oauth/google/disconnect";
        document.body.appendChild(form);
        form.submit();
        return;
      }

      if (integration?.provider === "microsoft") {
        const form = document.createElement("form");
        form.method = "POST";
        form.action = "/api/oauth/microsoft/disconnect";
        document.body.appendChild(form);
        form.submit();
        return;
      }

      const res = await fetch("/api/email-integration/smtp/disconnect", {
        method: "POST",
      });

      if (res.ok) {
        setIntegration(null);
        setIsReconnecting(false);
        setFormSuccess("Email account disconnected successfully.");
        startTransition(() => {
          router.refresh();
        });
      } else {
        alert("Failed to disconnect email account. Please try again.");
      }
    } catch {
      alert("An unexpected error occurred while disconnecting.");
    } finally {
      setIsDisconnecting(false);
    }
  }

  // Test email handler
  async function handleSendTestEmail() {
    setTestEmailStatus({ loading: true });

    try {
      const res = await fetch("/api/email-integration/test", {
        method: "POST",
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setTestEmailStatus({
          loading: false,
          success: true,
          message: data.message || "Test email sent successfully! Please check your inbox.",
        });
        setIntegration((prev) =>
          prev ? { ...prev, lastVerifiedAt: new Date() } : prev
        );
      } else {
        setTestEmailStatus({
          loading: false,
          success: false,
          message: data.error || "Failed to send test email.",
        });
      }
    } catch {
      setTestEmailStatus({
        loading: false,
        success: false,
        message: "Network error occurred while sending test email.",
      });
    }
  }

  // Provider display badge helper
  function getProviderLabel(provider: string) {
    switch (provider.toLowerCase()) {
      case "gmail":
        return "Google Workspace / Gmail";
      case "microsoft":
      case "outlook":
        return "Microsoft 365 / Outlook";
      case "yahoo":
        return "Yahoo Mail";
      case "icloud":
        return "Apple iCloud Mail";
      case "zoho":
        return "Zoho Mail";
      case "fastmail":
        return "Fastmail";
      case "sendgrid":
        return "SendGrid";
      default:
        return "Business Email (SMTP)";
    }
  }

  return (
    <div className="space-y-6 w-full">
      {/* ── Active Connected State ── */}
      {integration && !isReconnecting ? (
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.03] p-5 space-y-5 w-full">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 w-full">
            <div className="flex items-center gap-2">
              <span className="relative flex size-2.5">
                <span
                  className={cn(
                    "animate-ping absolute inline-flex h-full w-full rounded-full opacity-75",
                    integration.lastVerifiedAt ? "bg-emerald-400" : "bg-amber-400"
                  )}
                ></span>
                <span
                  className={cn(
                    "relative inline-flex rounded-full size-2.5",
                    integration.lastVerifiedAt ? "bg-emerald-500" : "bg-amber-500"
                  )}
                ></span>
              </span>
              <span
                className={cn(
                  "text-xs font-semibold uppercase tracking-wider",
                  integration.lastVerifiedAt
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-amber-600 dark:text-amber-400"
                )}
              >
                {integration.lastVerifiedAt ? "Active Connection" : "Connected (Verification Pending)"}
              </span>
              <span className="text-xs rounded-md bg-muted px-2 py-0.5 font-medium text-muted-foreground border border-border/50">
                {getProviderLabel(integration.provider)}
              </span>
            </div>
            {integration.lastVerifiedAt ? (
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Check className="size-3 text-emerald-500" />
                Verified: {new Date(integration.lastVerifiedAt).toLocaleString()}
              </span>
            ) : (
              <span className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1 font-medium">
                <AlertTriangle className="size-3 text-amber-500" />
                Action Required: Send test email to confirm sending capability
              </span>
            )}
          </div>

          <div className="flex items-center gap-3.5 p-3.5 rounded-lg bg-background border border-border/60 w-full min-w-0 shadow-xs">
            <div className="rounded-lg bg-primary/10 p-2 text-primary shrink-0">
              <Mail className="size-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-medium text-muted-foreground">Sending Emails As</div>
              <div className="text-sm font-semibold text-foreground break-all select-all">
                {integration.email}
              </div>
            </div>
          </div>

          {/* Test Email Status Message */}
          {testEmailStatus.message && (
            <div
              className={cn(
                "p-3 rounded-lg text-xs flex items-center gap-2 border",
                testEmailStatus.success
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                  : "bg-destructive/10 text-destructive border-destructive/20"
              )}
            >
              {testEmailStatus.success ? (
                <CheckCircle2 className="size-4 shrink-0 text-emerald-500" />
              ) : (
                <AlertTriangle className="size-4 shrink-0 text-destructive" />
              )}
              <span>{testEmailStatus.message}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 pt-1 w-full">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={testEmailStatus.loading}
              onClick={handleSendTestEmail}
              className="flex items-center justify-center gap-1.5 cursor-pointer text-xs w-full sm:w-auto"
              id="test-email-btn"
            >
              {testEmailStatus.loading ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Send className="size-3.5" />
              )}
              Send Test Email
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsReconnecting(true)}
              className="flex items-center justify-center gap-1.5 cursor-pointer text-xs w-full sm:w-auto"
              id="reconnect-email-btn"
            >
              <RefreshCw className="size-3.5" />
              Reconnect / Switch Account
            </Button>

            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={isDisconnecting || isPending}
              onClick={handleDisconnect}
              className="flex items-center justify-center gap-1.5 cursor-pointer text-xs w-full sm:w-auto sm:ml-auto"
              id="disconnect-email-btn"
            >
              {isDisconnecting ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <LogOut className="size-3.5" />
              )}
              Disconnect
            </Button>
          </div>
        </div>
      ) : (
        /* ── Disconnected / Connect State ── */
        <div className="space-y-6 w-full">
          {isReconnecting && (
            <div className="flex items-center justify-between p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs text-amber-700 dark:text-amber-400">
              <span>You are reconnecting. Your existing configuration remains active until the new connection verifies.</span>
              <button
                type="button"
                onClick={() => setIsReconnecting(false)}
                className="underline hover:no-underline font-medium ml-2 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}

          {formSuccess && (
            <div className="p-3.5 rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-2">
              <CheckCircle2 className="size-4 shrink-0 text-emerald-500" />
              <span>{formSuccess}</span>
            </div>
          )}

          {formError && (
            <div className="p-3.5 rounded-xl border border-destructive/20 bg-destructive/10 text-destructive text-xs flex items-start gap-2">
              <AlertTriangle className="size-4 shrink-0 mt-0.5" />
              <div className="flex-1 leading-relaxed">{formError}</div>
            </div>
          )}

          {/* Option A: Connect Gmail (1-Click OAuth) */}
          <div className="rounded-xl border border-border/70 bg-background/50 p-4 sm:p-5 space-y-3.5 transition-colors hover:border-border">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="rounded-md border border-border/70 bg-background p-2 shrink-0">
                  <svg className="size-4.5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/>
                  </svg>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-foreground">Option A: Connect with Google / Gmail</h3>
                  <p className="text-xs text-muted-foreground">
                    Recommended for Google Workspace or personal @gmail.com accounts via OAuth 2.0.
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20 self-start sm:self-auto">
                1-Click Secure
              </span>
            </div>

            <Link href="/api/oauth/google/connect" prefetch={false} className="block w-full">
              <Button
                type="button"
                variant="outline"
                className="w-full flex items-center justify-center gap-2 cursor-pointer shadow-xs hover:bg-muted/40 transition-colors"
                id="connect-gmail-oauth-btn"
              >
                <svg className="size-4 shrink-0" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/>
                </svg>
                Authorize Gmail Account
              </Button>
            </Link>
          </div>

          <div className="relative flex items-center justify-center">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border/60" />
            </div>
            <span className="relative bg-card/60 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground backdrop-blur-md">
              OR
            </span>
          </div>

          {/* Option B: Connect Microsoft (1-Click OAuth) */}
          <div className="rounded-xl border border-border/70 bg-background/50 p-4 sm:p-5 space-y-3.5 transition-colors hover:border-border">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="rounded-md border border-border/70 bg-background p-2 shrink-0">
                  <svg className="size-4.5" viewBox="0 0 23 23" xmlns="http://www.w3.org/2000/svg">
                    <path fill="#f35325" d="M1 1h10v10H1z"/>
                    <path fill="#81bc06" d="M12 1h10v10H12z"/>
                    <path fill="#05a6f0" d="M1 12h10v10H1z"/>
                    <path fill="#ffba08" d="M12 12h10v10H12z"/>
                  </svg>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-foreground">Option B: Connect with Microsoft</h3>
                  <p className="text-xs text-muted-foreground">
                    Recommended for personal Outlook.com, Microsoft 365 Business, School, and custom domains on M365 via OAuth 2.0.
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20 self-start sm:self-auto">
                1-Click Secure
              </span>
            </div>

            <Link href="/api/oauth/microsoft/connect" prefetch={false} className="block w-full">
              <Button
                type="button"
                variant="outline"
                className="w-full flex items-center justify-center gap-2 cursor-pointer shadow-xs hover:bg-muted/40 transition-colors"
                id="connect-microsoft-oauth-btn"
              >
                <svg className="size-4 shrink-0" viewBox="0 0 23 23" xmlns="http://www.w3.org/2000/svg">
                  <path fill="#f35325" d="M1 1h10v10H1z"/>
                  <path fill="#81bc06" d="M12 1h10v10H12z"/>
                  <path fill="#05a6f0" d="M1 12h10v10H1z"/>
                  <path fill="#ffba08" d="M12 12h10v10H12z"/>
                </svg>
                Authorize Microsoft Account
              </Button>
            </Link>
          </div>

          <div className="relative flex items-center justify-center">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border/60" />
            </div>
            <span className="relative bg-card/60 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground backdrop-blur-md">
              OR
            </span>
          </div>

          {/* Option C: Universal Provider Connection Form */}
          <div className="rounded-xl border border-border/70 bg-background/50 p-4 sm:p-5 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Option C: Connect another email provider</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Universal setup for Yahoo, Apple iCloud, Zoho, Fastmail, or custom SMTP servers.
              </p>
            </div>

            <form onSubmit={handleConnectSmtp} className="space-y-4" id="universal-smtp-form">
              {/* Email Address */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground flex items-center justify-between" htmlFor="smtp-email">
                  <span>Business Email Address</span>
                  {detectedProvider && (
                    <span className="text-[11px] font-medium text-primary bg-primary/10 px-2 py-0.5 rounded-md border border-primary/20">
                      Detected: {detectedProvider.providerName}
                    </span>
                  )}
                </label>
                <Input
                  id="smtp-email"
                  type="email"
                  required
                  placeholder="e.g. contact@yourbusiness.com"
                  value={email}
                  onChange={(e) => handleEmailChange(e.target.value)}
                  className="text-sm"
                  autoComplete="email"
                />
              </div>

              {/* Provider Requirement / Guidance Notice */}
              {detectedProvider && (
                <div className="p-3 rounded-lg bg-muted/40 border border-border/60 space-y-1.5 text-xs">
                  <div className="font-semibold text-foreground flex items-center gap-1.5">
                    <span>Authentication Requirement</span>
                  </div>
                  <p className="text-muted-foreground leading-relaxed">
                    {detectedProvider.guidanceText}
                  </p>
                  {detectedProvider.appPasswordGuideUrl && (
                    <a
                      href={detectedProvider.appPasswordGuideUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline font-medium pt-1"
                    >
                      How to generate an App Password for {detectedProvider.providerName}
                      <ExternalLink className="size-3" />
                    </a>
                  )}
                </div>
              )}

              {/* Password / App Password */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground flex items-center justify-between" htmlFor="smtp-password">
                  <span>Password or App Password</span>
                  <span className="text-[11px] text-muted-foreground font-normal">
                    {detectedProvider?.requiresAppPassword ? "App Password recommended" : "Encrypted at rest"}
                  </span>
                </label>
                <div className="relative">
                  <Input
                    id="smtp-password"
                    type={showPassword ? "text" : "password"}
                    required
                    placeholder="Enter email account password or app password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="text-sm pr-10"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1 cursor-pointer"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Your credentials are encrypted using AES-256-GCM and never shared or logged.
                </p>
              </div>

              {/* Advanced SMTP Settings Toggle */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowAdvanced(!showAdvanced)}
                  className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  <Sliders className="size-3.5" />
                  <span>Advanced SMTP Settings (Optional for Custom Domains)</span>
                  {showAdvanced ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
                </button>

                {showAdvanced && (
                  <div className="mt-3 p-3.5 rounded-lg border border-border/60 bg-muted/20 space-y-3.5 text-xs">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <label className="font-semibold text-foreground" htmlFor="smtp-host">
                          SMTP Server Host
                        </label>
                        <Input
                          id="smtp-host"
                          placeholder="e.g. smtp.yourdomain.com"
                          value={customHost}
                          onChange={(e) => setCustomHost(e.target.value)}
                          className="text-xs h-8"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="font-semibold text-foreground" htmlFor="smtp-port">
                          Port (587 or 465)
                        </label>
                        <Input
                          id="smtp-port"
                          type="number"
                          placeholder="587"
                          value={customPort}
                          onChange={(e) => setCustomPort(e.target.value)}
                          className="text-xs h-8"
                        />
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <label className="font-semibold text-foreground" htmlFor="smtp-user">
                          Custom Username (if different from email)
                        </label>
                        <Input
                          id="smtp-user"
                          placeholder="Leave blank to use email"
                          value={customUser}
                          onChange={(e) => setCustomUser(e.target.value)}
                          className="text-xs h-8"
                        />
                      </div>

                      <div className="flex items-center gap-2 pt-5">
                        <input
                          id="smtp-secure"
                          type="checkbox"
                          checked={customSecure}
                          onChange={(e) => setCustomSecure(e.target.checked)}
                          className="rounded border-border size-4 accent-primary"
                        />
                        <label htmlFor="smtp-secure" className="text-xs text-foreground cursor-pointer">
                          Use SSL/TLS (Implicit, port 465)
                        </label>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Submit Button */}
              <Button
                type="submit"
                disabled={isConnecting}
                className="w-full flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-primary/10"
                id="verify-connect-email-btn"
              >
                {isConnecting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Verifying & Sending Test Email...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="size-4" />
                    Verify & Connect Email
                  </>
                )}
              </Button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
