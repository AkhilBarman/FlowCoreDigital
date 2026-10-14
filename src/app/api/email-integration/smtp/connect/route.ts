import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOrgUser } from "@/lib/user-sync";
import { normalizeEmail, detectProviderFromEmailAsync } from "@/lib/email-providers";
import { encryptSmtpCredential } from "@/lib/email-crypto";
import { verifyAndSendTestEmail } from "@/lib/smtp-client";
import { checkRateLimit, getClientIp, rateLimitExceededResponse } from "@/lib/security";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const clientIp = getClientIp(req);
    const rateCheck = checkRateLimit(`smtp-connect:${clientIp}`, 8, 60 * 1000);
    if (!rateCheck.allowed) {
      return rateLimitExceededResponse(rateCheck.resetMs);
    }

    // 1. Authenticate user and resolve organization
    const user = await requireOrgUser();
    const organizationId = user.organizationId;

    const org = await prisma.organization.findUnique({
      where: { id: organizationId },
      select: { id: true, name: true },
    });

    if (!org) {
      return NextResponse.json({ error: "Organization not found" }, { status: 404 });
    }

    // 2. Parse and validate payload
    let body: {
      email?: unknown;
      password?: unknown;
      smtpHost?: unknown;
      smtpPort?: unknown;
      smtpSecure?: unknown;
      smtpUser?: unknown;
    };

    try {
      body = (await req.json()) as typeof body;
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const { email, password, smtpHost, smtpPort, smtpSecure, smtpUser } = body;

    if (!email || typeof email !== "string") {
      return NextResponse.json({ error: "Email address is required" }, { status: 400 });
    }

    if (!password || typeof password !== "string" || password.trim().length === 0) {
      return NextResponse.json(
        { error: "Password or app password is required" },
        { status: 400 }
      );
    }

    if (password.length > 256) {
      return NextResponse.json(
        { error: "Password exceeds maximum allowable length" },
        { status: 400 }
      );
    }

    // 3. Normalize email address
    let normalizedEmail: string;
    try {
      normalizedEmail = normalizeEmail(email);
    } catch (valErr) {
      return NextResponse.json(
        { error: valErr instanceof Error ? valErr.message : "Invalid email address" },
        { status: 400 }
      );
    }

    // 4. Resolve provider settings
    const detection = await detectProviderFromEmailAsync(normalizedEmail);

    const resolvedHost =
      typeof smtpHost === "string" && smtpHost.trim() !== ""
        ? smtpHost.trim()
        : detection.smtpHost;

    const resolvedPort =
      typeof smtpPort === "number" && !isNaN(smtpPort)
        ? smtpPort
        : typeof smtpPort === "string" && !isNaN(parseInt(smtpPort, 10))
          ? parseInt(smtpPort, 10)
          : detection.smtpPort;

    const resolvedSecure =
      typeof smtpSecure === "boolean"
        ? smtpSecure
        : resolvedPort === 465
          ? true
          : detection.smtpSecure;

    const resolvedUser =
      typeof smtpUser === "string" && smtpUser.trim() !== ""
        ? smtpUser.trim()
        : normalizedEmail;

    // 5. Test connection and send safe test email BEFORE saving to database
    // This verifies credentials, SSL/TLS, and recipient submission
    const testResult = await verifyAndSendTestEmail({
      config: {
        host: resolvedHost,
        port: resolvedPort,
        secure: resolvedSecure,
        user: resolvedUser,
        password,
      },
      recipientEmail: normalizedEmail,
      orgName: org.name,
    });

    if (!testResult.success) {
      // Reconnection safety: do not overwrite existing active integration if test fails
      return NextResponse.json(
        {
          success: false,
          errorCode: testResult.errorCode || "VERIFICATION_FAILED",
          error: testResult.error || "Connection or credential verification failed",
          details: testResult.details,
        },
        { status: 422 }
      );
    }

    // 6. Encrypt credentials at rest using AES-256-GCM
    const encrypted = encryptSmtpCredential(password);
    const now = new Date();

    // 7. Atomically save integration
    const savedIntegration = await prisma.emailIntegration.upsert({
      where: { organizationId },
      create: {
        organizationId,
        provider: detection.isKnown ? detection.providerId : "custom_smtp",
        email: normalizedEmail,
        smtpHost: resolvedHost,
        smtpPort: resolvedPort,
        smtpSecure: resolvedSecure,
        smtpUser: resolvedUser,
        encryptedPassword: encrypted.ciphertext,
        passwordIv: encrypted.iv,
        passwordTag: encrypted.tag,
        lastVerifiedAt: now,
        accessToken: null,
        refreshToken: null,
      },
      update: {
        provider: detection.isKnown ? detection.providerId : "custom_smtp",
        email: normalizedEmail,
        smtpHost: resolvedHost,
        smtpPort: resolvedPort,
        smtpSecure: resolvedSecure,
        smtpUser: resolvedUser,
        encryptedPassword: encrypted.ciphertext,
        passwordIv: encrypted.iv,
        passwordTag: encrypted.tag,
        lastVerifiedAt: now,
        accessToken: null,
        refreshToken: null,
      },
    });

    console.info(`[smtp:connected] orgId=${organizationId} email=${normalizedEmail} provider=${savedIntegration.provider}`);

    return NextResponse.json({
      success: true,
      provider: savedIntegration.provider,
      email: savedIntegration.email,
      lastVerifiedAt: now.toISOString(),
      messageId: testResult.messageId,
    });
  } catch (err) {
    if (err instanceof Error && (err.message === "Unauthorized" || err.message === "No organization")) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    console.error("[api:email-integration:smtp:connect] Unexpected error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
