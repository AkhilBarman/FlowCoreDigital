# FlowCore Digital — Microsoft OAuth & Microsoft Graph Email Integration Guide

This guide details the production architecture, Microsoft Entra ID (Azure AD) registration, permission scoping, security considerations, and operational workflows for FlowCore Digital's Microsoft email integration.

---

## 1. Provider Architecture Overview

FlowCore Digital supports three primary outbound email connection mechanisms:

1. **Google / Gmail OAuth 2.0**: 1-click authorization via Google Identity with Gmail REST API sending (`https://gmail.googleapis.com/gmail/v1/users/me/messages/send`).
2. **Microsoft OAuth 2.0 (Microsoft Entra ID)**: 1-click authorization code flow with PKCE (`RFC 7636`) and token encryption at rest via AES-256-GCM. Email sending operates through Microsoft Graph REST API (`POST https://graph.microsoft.com/v1.0/me/sendMail`).
3. **Universal SMTP**: Credential-based sending with AES-256-GCM encryption at rest and SSRF private-network guards for Yahoo, Apple iCloud, Zoho, Fastmail, and custom private mail servers.

---

## 2. Microsoft Entra ID App Registration Steps

To enable Microsoft authorization in development or production:

1. Sign in to the **Microsoft Entra Admin Center** ([entra.microsoft.com](https://entra.microsoft.com)) or **Azure Portal** ([portal.azure.com](https://portal.azure.com)).
2. Navigate to **Identity** &rarr; **Applications** &rarr; **App registrations**.
3. Click **New registration**:
   - **Name**: `FlowCore Digital`
   - **Supported account types**: Select **"Accounts in any organizational directory (Any Microsoft Entra ID tenant - Multitenant) and personal Microsoft accounts (e.g. Skype, Xbox, Outlook.com)"**.
     > **Why:** This setting is required to support both personal `@outlook.com` / `@hotmail.com` accounts and Microsoft 365 enterprise/education tenants.
   - **Redirect URI**:
     - Platform: **Web**
     - Redirect URI: `https://your-domain.com/api/oauth/microsoft/callback` (for local development: `http://localhost:3000/api/oauth/microsoft/callback`).
4. Click **Register**.
5. Note the **Application (client) ID** on the Overview blade.
6. Under **Certificates & secrets**:
   - Click **New client secret**.
   - Add description (e.g., `FlowCore Production Web Secret`).
   - Choose expiry (e.g., 24 months).
   - Copy the secret **Value** immediately (this value is never displayed again).
7. Under **API permissions**:
   - By default, delegated `User.Read` is granted.
   - Click **Add a permission** &rarr; **Microsoft Graph** &rarr; **Delegated permissions**.
   - Search for and select `Mail.Send`.
   - Ensure the permission list contains:
     - `offline_access` (Delegated): Enables long-term token refresh without re-prompting.
     - `Mail.Send` (Delegated): Sends mail as the signed-in user without granting permission to read or delete mailbox messages.
     - `User.Read` (Delegated): Retrieves user identity and sender email address.

---

## 3. Least-Privilege Scopes & Admin Consent

### Requested Scopes

| Scope | Type | Purpose |
|---|---|---|
| `offline_access` | Delegated | Issues a refresh token to maintain integration across user sessions. |
| `Mail.Send` | Delegated | Least-privilege permission to queue and send emails via `/me/sendMail`. Mailbox reading is NOT requested. |
| `User.Read` | Delegated | Reads the user's primary email address (`mail` or `userPrincipalName`) to verify the sender address. |

### Enterprise Admin Consent Considerations

- **Personal Outlook.com Accounts**: Do not require admin approval; end users directly consent to `Mail.Send`.
- **Microsoft 365 Business / Enterprise Tenants**: Some organizations configure *User consent settings* to restrict users from consenting to apps requesting `Mail.Send`. If an organization restricts third-party integrations:
  - The user will see a Microsoft screen stating *"Need admin approval"*.
  - An IT administrator of that tenant must grant tenant-wide admin consent or approve the request via Entra Enterprise Applications.
  - FlowCore safely catches this condition and displays a clear explanation to the user: *"Your Microsoft 365 organization requires IT administrator approval for third-party email dispatch."*

---

## 4. Environment Variables

Add the following to your local `.env` and Vercel Project Settings:

```env
# Microsoft OAuth
MICROSOFT_CLIENT_ID="<your-entra-application-client-id>"
MICROSOFT_CLIENT_SECRET="<your-entra-client-secret-value>"
MICROSOFT_TENANT_ID="common" # Optional, defaults to 'common' for personal + business accounts
MICROSOFT_REDIRECT_URI=""    # Optional, defaults to ${NEXT_PUBLIC_APP_URL}/api/oauth/microsoft/callback

# Token and SMTP Credential Encryption Key
# 32 bytes (64 hex characters) used for AES-256-GCM authenticated encryption at rest
SMTP_ENCRYPTION_KEY="<64-hex-character-key>"
```

Generate a secure encryption key:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## 5. Security & Token Lifecycle

### Cryptographic Controls

- **PKCE (Proof Key for Code Exchange)**: Every authorization request generates a cryptographically random 32-byte code verifier and SHA-256 code challenge (`S256`), stored in a secure, `httpOnly`, `sameSite: "lax"` cookie.
- **CSRF Protection**: A high-entropy state UUID is generated, saved in a signed cookie, and validated using constant-time comparison upon callback. Cookies are deleted immediately upon inspection to prevent replay attacks.
- **Token Storage at Rest**: Both `accessToken` and `refreshToken` are encrypted using AES-256-GCM with a fresh 12-byte IV for every encryption. Stored tokens use the authenticated format: `enc:v1:<iv>:<tag>:<ciphertext>`.
- **Tenant Isolation**: Callback, connect, and disconnect routes resolve user identity via Clerk server-side (`requireOrgUser()`). No user or client can read, update, or disconnect credentials belonging to another organization.
- **Redacted Diagnostics**: Access tokens, refresh tokens, PKCE verifiers, client secrets, and authorization codes are strictly redacted and never logged.

### Expiry and Refresh Strategy

- Microsoft Graph access tokens typically expire in 60 minutes.
- Before sending via Microsoft Graph:
  1. The engine checks `tokenExpiresAt`. If the token is already expired or near expiration, it proactively refreshes the token using the stored refresh token.
  2. If Microsoft Graph returns HTTP 401 Unauthorized during a send, the engine refreshes the token and transparently retries the request once.
  3. If Microsoft rotates the refresh token during refresh, the new refresh token is encrypted and persisted atomically.

---

## 6. Database Migration Safety

### Schema Change

The `EmailIntegration` model was extended with a single nullable field:
```prisma
model EmailIntegration {
  ...
  tokenExpiresAt DateTime?
  ...
}
```

### Migration Execution

To apply the migration:
```bash
npx prisma migrate deploy
```
Rollback limitations: The added column is nullable and backwards-compatible. To rollback, remove the column:
```sql
ALTER TABLE "EmailIntegration" DROP COLUMN IF EXISTS "tokenExpiresAt";
```

---

## 7. Local Testing & Verification

Run the test suite:
```bash
npm test
```

### Personal Outlook.com Account Test
1. Set `MICROSOFT_CLIENT_ID` and `MICROSOFT_CLIENT_SECRET` in `.env`.
2. Start the development server: `npm run dev`.
3. Open `http://localhost:3000/dashboard/settings`.
4. Click **Authorize Microsoft Account** under Option B.
5. Sign in with a personal `@outlook.com` or `@hotmail.com` account.
6. Return to Settings &rarr; Click **Send Test Email**. Verify delivery in Outlook web.

### Microsoft 365 Organizational Account Test
1. Follow the same flow, signing in with a work/school account (e.g. `@yourbusiness.com` hosted on M365).
2. If admin consent is required by the tenant, ensure admin consent is granted in Entra ID.
3. Test welcome email and follow-up email dispatch via Make.com webhook or automated triggers.
