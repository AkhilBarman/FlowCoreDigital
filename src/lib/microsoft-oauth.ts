import crypto from "crypto";

export const MICROSOFT_SCOPES = ["offline_access", "Mail.Send", "User.Read"] as const;

export interface MicrosoftTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  ext_expires_in?: number;
  refresh_token: string;
  scope: string;
  id_token?: string;
}

export interface MicrosoftUserProfile {
  id: string;
  email: string;
  displayName?: string;
  userPrincipalName?: string;
}

export interface PkcePair {
  codeVerifier: string;
  codeChallenge: string;
  codeChallengeMethod: "S256";
}

/**
 * Generates a cryptographically random PKCE code verifier and code challenge (RFC 7636).
 */
export function generatePkcePair(): PkcePair {
  // 32 cryptographically random bytes base64url-encoded produces 43 chars
  const codeVerifier = crypto.randomBytes(32).toString("base64url");
  const codeChallenge = crypto
    .createHash("sha256")
    .update(codeVerifier)
    .digest("base64url");

  return {
    codeVerifier,
    codeChallenge,
    codeChallengeMethod: "S256",
  };
}

/**
 * Resolves the Microsoft Entra ID tenant authority.
 * Defaults to 'common' which supports both personal accounts and M365 work/school tenants.
 */
export function getMicrosoftTenant(): string {
  const envTenant = process.env.MICROSOFT_TENANT_ID?.trim();
  return envTenant && envTenant.length > 0 ? envTenant : "common";
}

/**
 * Resolves the registered redirect URI for the Microsoft OAuth flow.
 */
export function getMicrosoftRedirectUri(appUrlOverride?: string): string {
  if (process.env.MICROSOFT_REDIRECT_URI && process.env.MICROSOFT_REDIRECT_URI.trim() !== "") {
    return process.env.MICROSOFT_REDIRECT_URI.trim();
  }

  const appUrl = appUrlOverride || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return `${appUrl.replace(/\/+$/, "")}/api/oauth/microsoft/callback`;
}

/**
 * Builds the Microsoft Entra ID authorization URL for authorization code flow with PKCE.
 */
export function buildMicrosoftAuthUrl(params: {
  state: string;
  codeChallenge: string;
  redirectUri?: string;
}): string {
  const { state, codeChallenge, redirectUri } = params;
  const clientId = process.env.MICROSOFT_CLIENT_ID;

  if (!clientId || clientId.trim() === "") {
    throw new Error("Missing required environment variable: MICROSOFT_CLIENT_ID");
  }

  const tenant = getMicrosoftTenant();
  const resolvedRedirectUri = redirectUri || getMicrosoftRedirectUri();

  const authUrl = new URL(`https://login.microsoftonline.com/${tenant}/oauth2/v2.0/authorize`);
  authUrl.searchParams.set("client_id", clientId.trim());
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("redirect_uri", resolvedRedirectUri);
  authUrl.searchParams.set("response_mode", "query");
  authUrl.searchParams.set("scope", MICROSOFT_SCOPES.join(" "));
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("code_challenge", codeChallenge);
  authUrl.searchParams.set("code_challenge_method", "S256");
  authUrl.searchParams.set("prompt", "select_account");

  return authUrl.toString();
}

/**
 * Exchanges the authorization code and PKCE code verifier for tokens on the server.
 */
export async function exchangeMicrosoftCode(params: {
  code: string;
  codeVerifier: string;
  redirectUri?: string;
}): Promise<MicrosoftTokenResponse> {
  const { code, codeVerifier, redirectUri } = params;

  const clientId = process.env.MICROSOFT_CLIENT_ID?.trim();
  const clientSecret = process.env.MICROSOFT_CLIENT_SECRET?.trim();

  if (!clientId || !clientSecret) {
    throw new Error("Missing required Microsoft credentials: MICROSOFT_CLIENT_ID and MICROSOFT_CLIENT_SECRET must be configured");
  }

  const tenant = getMicrosoftTenant();
  const resolvedRedirectUri = redirectUri || getMicrosoftRedirectUri();
  const tokenUrl = `https://login.microsoftonline.com/${tenant}/oauth2/v2.0/token`;

  const bodyParams = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    code,
    grant_type: "authorization_code",
    redirect_uri: resolvedRedirectUri,
    code_verifier: codeVerifier,
    scope: MICROSOFT_SCOPES.join(" "),
  });

  const response = await fetch(tokenUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: bodyParams.toString(),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    let parsed: { error?: string; error_description?: string } = {};
    try {
      parsed = JSON.parse(errorBody);
    } catch {
      // Non-JSON error body
    }

    const errorCode = parsed.error || `HTTP_${response.status}`;
    const safeErrorDesc = parsed.error_description || "Token exchange failed";
    console.error(`[oauth:microsoft:token] Exchange failed: status=${response.status} error=${errorCode}`);
    throw new Error(`Microsoft token exchange failed: ${errorCode} - ${safeErrorDesc}`);
  }

  const tokenData = (await response.json()) as MicrosoftTokenResponse;

  if (!tokenData.access_token) {
    throw new Error("Missing access_token in Microsoft token response");
  }

  if (!tokenData.refresh_token) {
    throw new Error("Missing refresh_token in Microsoft token response. Ensure offline_access scope was requested.");
  }

  return tokenData;
}

/**
 * Checks whether the granted scopes include the required email sending permission (Mail.Send).
 */
export function hasMailSendScope(scopeString: string | null | undefined): boolean {
  if (!scopeString || typeof scopeString !== "string") {
    return false;
  }
  const scopes = scopeString.toLowerCase().split(/\s+/);
  return scopes.includes("mail.send");
}

/**
 * Fetches the user profile from Microsoft Graph (/v1.0/me) using the access token.
 */
export async function fetchMicrosoftUserProfile(accessToken: string): Promise<MicrosoftUserProfile> {
  const profileUrl = "https://graph.microsoft.com/v1.0/me";

  const response = await fetch(profileUrl, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    const errorBody = await response.text();
    console.error(`[oauth:microsoft:profile] Fetch failed: status=${response.status}`);
    throw new Error(`Failed to fetch Microsoft user profile (status ${response.status}): ${errorBody}`);
  }

  const data = await response.json();
  const rawEmail = data.mail || data.userPrincipalName;

  if (!rawEmail || typeof rawEmail !== "string") {
    throw new Error("No valid email address found in Microsoft user profile");
  }

  return {
    id: data.id,
    email: rawEmail.toLowerCase().trim(),
    displayName: data.displayName,
    userPrincipalName: data.userPrincipalName,
  };
}

/**
 * Refreshes an expired Microsoft OAuth access token using the refresh token.
 * Supports refresh token rotation if Microsoft returns an updated refresh token.
 */
export async function refreshMicrosoftTokenRequest(refreshToken: string): Promise<{
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}> {
  const clientId = process.env.MICROSOFT_CLIENT_ID?.trim();
  const clientSecret = process.env.MICROSOFT_CLIENT_SECRET?.trim();

  if (!clientId || !clientSecret) {
    throw new Error("Missing required Microsoft credentials: MICROSOFT_CLIENT_ID and MICROSOFT_CLIENT_SECRET");
  }

  const tenant = getMicrosoftTenant();
  const tokenUrl = `https://login.microsoftonline.com/${tenant}/oauth2/v2.0/token`;

  const bodyParams = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: "refresh_token",
    refresh_token: refreshToken,
    scope: MICROSOFT_SCOPES.join(" "),
  });

  const response = await fetch(tokenUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: bodyParams.toString(),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    let parsed: { error?: string; error_description?: string } = {};
    try {
      parsed = JSON.parse(errorBody);
    } catch {
      // Non-JSON
    }

    const errorCode = parsed.error || `HTTP_${response.status}`;
    console.error(`[oauth:microsoft:refresh] Refresh failed: status=${response.status} error=${errorCode}`);
    throw new Error(`Microsoft token refresh failed: ${errorCode} - ${parsed.error_description || "Invalid refresh token"}`);
  }

  const data = (await response.json()) as MicrosoftTokenResponse;

  if (!data.access_token) {
    throw new Error("No access_token returned in Microsoft refresh response");
  }

  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token || refreshToken,
    expiresIn: data.expires_in || 3600,
  };
}
