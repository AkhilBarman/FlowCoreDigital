import {
  encryptSmtpCredential,
  decryptSmtpCredential,
  generateSecureSmtpKey,
} from "../email-crypto";

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion Failed: ${message}`);
  }
}

export function runEmailCryptoTests() {
  console.log("Running Email Cryptography System Tests (AES-256-GCM)...");

  // Ensure key is available for tests
  const originalKey = process.env.SMTP_ENCRYPTION_KEY;
  const testKey = generateSecureSmtpKey();
  process.env.SMTP_ENCRYPTION_KEY = testKey;

  try {
    // 1. Encryption and decryption round trip
    {
      const plaintext = "SuperSecretAppPassword123!@#";
      const encrypted = encryptSmtpCredential(plaintext);

      assert(typeof encrypted.ciphertext === "string", "Ciphertext must be string");
      assert(typeof encrypted.iv === "string", "IV must be string");
      assert(typeof encrypted.tag === "string", "Tag must be string");
      assert(encrypted.ciphertext !== plaintext, "Ciphertext must not be plaintext");

      const decrypted = decryptSmtpCredential(encrypted);
      assert(decrypted === plaintext, "Decrypted text must match original plaintext");
      console.log("✓ Round trip encryption and decryption passed");
    }

    // 2. Encryption produces fresh nonce / different ciphertext for identical input
    {
      const plaintext = "RepeatedPasswordTest";
      const enc1 = encryptSmtpCredential(plaintext);
      const enc2 = encryptSmtpCredential(plaintext);

      assert(enc1.iv !== enc2.iv, "Each encryption must generate a unique IV");
      assert(enc1.ciphertext !== enc2.ciphertext, "Different IVs must yield different ciphertexts");
      assert(enc1.tag !== enc2.tag, "Different encryptions must have different auth tags");

      assert(decryptSmtpCredential(enc1) === plaintext, "enc1 decrypts correctly");
      assert(decryptSmtpCredential(enc2) === plaintext, "enc2 decrypts correctly");
      console.log("✓ Fresh nonce / randomized IV test passed");
    }

    // 3. Authentication tag tampering is detected and rejected
    {
      const plaintext = "TamperDetectionPassword";
      const encrypted = encryptSmtpCredential(plaintext);

      // Flip last character of tag
      const tamperedTag =
        encrypted.tag.slice(0, -1) + (encrypted.tag.slice(-1) === "0" ? "1" : "0");

      let caught = false;
      try {
        decryptSmtpCredential({
          ciphertext: encrypted.ciphertext,
          iv: encrypted.iv,
          tag: tamperedTag,
        });
      } catch {
        caught = true;
      }

      assert(caught === true, "Tampered auth tag must throw an error");
      console.log("✓ Tampered authentication tag rejection passed");
    }

    // 4. Corrupted ciphertext is detected and rejected
    {
      const plaintext = "CorruptedCiphertextPassword";
      const encrypted = encryptSmtpCredential(plaintext);

      // Flip first byte of ciphertext
      const tamperedCiphertext =
        (encrypted.ciphertext.slice(0, 2) === "aa" ? "bb" : "aa") +
        encrypted.ciphertext.slice(2);

      let caught = false;
      try {
        decryptSmtpCredential({
          ciphertext: tamperedCiphertext,
          iv: encrypted.iv,
          tag: encrypted.tag,
        });
      } catch {
        caught = true;
      }

      assert(caught === true, "Corrupted ciphertext must throw an error");
      console.log("✓ Corrupted ciphertext rejection passed");
    }

    // 5. Missing or invalid encryption key is rejected cleanly
    {
      process.env.SMTP_ENCRYPTION_KEY = "";
      let caughtMissing = false;
      try {
        encryptSmtpCredential("test");
      } catch (err) {
        caughtMissing = true;
        assert(
          err instanceof Error && err.message.includes("Missing required environment variable"),
          "Error message describes missing key"
        );
      }
      assert(caughtMissing === true, "Missing key throws error");

      // Invalid length key
      process.env.SMTP_ENCRYPTION_KEY = "too-short-key";
      let caughtShort = false;
      try {
        encryptSmtpCredential("test");
      } catch (err) {
        caughtShort = true;
        assert(
          err instanceof Error && err.message.includes("Invalid SMTP_ENCRYPTION_KEY length"),
          "Error message describes invalid length"
        );
      }
      assert(caughtShort === true, "Short key throws error");
      console.log("✓ Missing/invalid encryption key rejection passed");
    }

    // 6. Empty credential input is rejected
    {
      process.env.SMTP_ENCRYPTION_KEY = testKey;
      let caughtEmpty = false;
      try {
        encryptSmtpCredential("");
      } catch {
        caughtEmpty = true;
      }
      assert(caughtEmpty === true, "Empty plaintext string is rejected");
      console.log("✓ Empty credential rejection passed");
    }
  } finally {
    process.env.SMTP_ENCRYPTION_KEY = originalKey;
  }

  console.log("ALL EMAIL CRYPTO TESTS PASSED SUCCESSFULLY! 🎉\n");
}

if (require.main === module) {
  runEmailCryptoTests();
}
