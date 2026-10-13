import crypto from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH_BYTES = 12; // 96-bit nonce recommended for AES-GCM
const KEY_LENGTH_BYTES = 32; // 256 bits

export interface EncryptedPayload {
  ciphertext: string;
  iv: string;
  tag: string;
}

/**
 * Retrieves and strictly validates the SMTP_ENCRYPTION_KEY from environment variables.
 * Key must be 32 bytes (either 64 hex characters, or 44 base64 characters, or raw 32 bytes).
 * Throws a descriptive error if missing or invalid. Never falls back to a default key.
 */
export function getEncryptionKey(): Buffer {
  const rawKey = process.env.TOKEN_ENCRYPTION_KEY || process.env.SMTP_ENCRYPTION_KEY;

  if (!rawKey || typeof rawKey !== "string" || rawKey.trim() === "") {
    throw new Error(
      "Missing required environment variable: SMTP_ENCRYPTION_KEY (or TOKEN_ENCRYPTION_KEY). " +
      "Must be a 256-bit (32-byte) key formatted as 64 hex characters or 44 base64 characters."
    );
  }

  const trimmed = rawKey.trim();

  // Try hex decoding (64 hex characters)
  if (/^[0-9a-fA-F]{64}$/.test(trimmed)) {
    return Buffer.from(trimmed, "hex");
  }

  // Try base64 decoding (32 bytes base64 encoded is 44 characters)
  try {
    const base64Buf = Buffer.from(trimmed, "base64");
    if (base64Buf.length === KEY_LENGTH_BYTES) {
      return base64Buf;
    }
  } catch {
    // Not valid base64
  }

  // Check UTF-8 byte length directly if exactly 32 bytes
  const utf8Buf = Buffer.from(trimmed, "utf8");
  if (utf8Buf.length === KEY_LENGTH_BYTES) {
    return utf8Buf;
  }

  throw new Error(
    `Invalid SMTP_ENCRYPTION_KEY length: got ${utf8Buf.length} bytes, expected exactly ${KEY_LENGTH_BYTES} bytes (32 bytes). ` +
    "Generate a secure key using: node -e \"console.log(require('crypto').randomBytes(32).toString('hex'))\""
  );
}

/**
 * Encrypts a plaintext secret (such as an SMTP password or app password) using AES-256-GCM.
 * Generates a fresh, cryptographically secure 12-byte IV for every encryption.
 */
export function encryptSmtpCredential(plaintext: string): EncryptedPayload {
  if (typeof plaintext !== "string" || plaintext.length === 0) {
    throw new Error("Cannot encrypt empty or non-string credential");
  }

  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH_BYTES);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  let encrypted = cipher.update(plaintext, "utf8", "hex");
  encrypted += cipher.final("hex");

  const tag = cipher.getAuthTag();

  return {
    ciphertext: encrypted,
    iv: iv.toString("hex"),
    tag: tag.toString("hex"),
  };
}

/**
 * Decrypts an AES-256-GCM encrypted payload.
 * Verifies authenticity with the auth tag before returning the decrypted plaintext.
 * Throws if the ciphertext has been tampered with or corrupted.
 */
export function decryptSmtpCredential(payload: {
  ciphertext: string | null | undefined;
  iv: string | null | undefined;
  tag: string | null | undefined;
}): string {
  if (!payload.ciphertext || !payload.iv || !payload.tag) {
    throw new Error("Incomplete encrypted payload: ciphertext, iv, and tag are all required");
  }

  const key = getEncryptionKey();
  const iv = Buffer.from(payload.iv, "hex");
  const tag = Buffer.from(payload.tag, "hex");

  if (iv.length !== IV_LENGTH_BYTES) {
    throw new Error(`Invalid IV length: expected ${IV_LENGTH_BYTES} bytes`);
  }

  if (tag.length !== 16) {
    throw new Error("Invalid authentication tag length: expected 16 bytes for GCM");
  }

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);

  let decrypted = decipher.update(payload.ciphertext, "hex", "utf8");
  decrypted += decipher.final("utf8");

  return decrypted;
}

const TOKEN_PREFIX = "enc:v1:";

/**
 * Checks if a stored token value is encrypted with the authenticated envelope.
 */
export function isEncryptedToken(value: string | null | undefined): boolean {
  return typeof value === "string" && value.startsWith(TOKEN_PREFIX);
}

/**
 * Encrypts an OAuth access or refresh token using AES-256-GCM authenticated encryption.
 * Encodes into a compact envelope string: "enc:v1:<iv>:<tag>:<ciphertext>".
 */
export function encryptToken(plaintext: string): string {
  if (typeof plaintext !== "string" || plaintext.length === 0) {
    throw new Error("Cannot encrypt empty or non-string token");
  }

  const payload = encryptSmtpCredential(plaintext);
  return `${TOKEN_PREFIX}${payload.iv}:${payload.tag}:${payload.ciphertext}`;
}

/**
 * Decrypts an OAuth token. If the value does not have the "enc:v1:" envelope prefix,
 * it is treated as a legacy raw token and returned unchanged for seamless backward compatibility.
 * Throws if the ciphertext has been tampered with or corrupted.
 */
export function decryptToken(storedValue: string | null | undefined): string {
  if (!storedValue || typeof storedValue !== "string") {
    return "";
  }

  // Backward compatibility: unencrypted/legacy tokens are returned directly
  if (!storedValue.startsWith(TOKEN_PREFIX)) {
    return storedValue;
  }

  const parts = storedValue.slice(TOKEN_PREFIX.length).split(":");
  if (parts.length !== 3) {
    throw new Error("Malformed encrypted token envelope: expected iv:tag:ciphertext format");
  }

  const [iv, tag, ciphertext] = parts;
  return decryptSmtpCredential({ ciphertext, iv, tag });
}

/**
 * Helper to generate a new cryptographically secure 32-byte encryption key (hex format).
 */
export function generateSecureSmtpKey(): string {
  return crypto.randomBytes(KEY_LENGTH_BYTES).toString("hex");
}

