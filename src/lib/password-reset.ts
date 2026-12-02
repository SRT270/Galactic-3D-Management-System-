import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const TOKEN_TTL_MS = 15 * 60 * 1000; // 15 minutes

interface ResetTokenPayload {
  email: string;
  jti: string;
  exp: number;
}

const globalForReset = globalThis as unknown as {
  __g3dResetSecret?: string;
  __g3dUsedResetTokens?: Map<string, number>;
};

function getResetSecret(): string {
  const configured =
    process.env.PASSWORD_RESET_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (configured) return configured;

  if (!globalForReset.__g3dResetSecret) {
    globalForReset.__g3dResetSecret = randomBytes(32).toString("hex");
  }
  return globalForReset.__g3dResetSecret;
}

function getUsedTokensMap(): Map<string, number> {
  if (!globalForReset.__g3dUsedResetTokens) {
    globalForReset.__g3dUsedResetTokens = new Map<string, number>();
  }
  const now = Date.now();
  for (const [jti, exp] of globalForReset.__g3dUsedResetTokens.entries()) {
    if (exp < now) {
      globalForReset.__g3dUsedResetTokens.delete(jti);
    }
  }
  return globalForReset.__g3dUsedResetTokens;
}

function signPayload(encodedPayload: string): string {
  return createHmac("sha256", getResetSecret())
    .update(encodedPayload)
    .digest("base64url");
}

export function createResetToken(email: string): {
  token: string;
  expiresAt: number;
} {
  const expiresAt = Date.now() + TOKEN_TTL_MS;
  const payload: ResetTokenPayload = {
    email: email.trim().toLowerCase(),
    jti: randomBytes(16).toString("hex"),
    exp: expiresAt,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = signPayload(encodedPayload);
  return {
    token: `${encodedPayload}.${signature}`,
    expiresAt,
  };
}

export function verifyResetToken(token: string):
  | { valid: true; email: string; jti: string; exp: number }
  | { valid: false; error: string } {
  if (!token || typeof token !== "string" || !token.includes(".")) {
    return { valid: false, error: "Invalid reset link." };
  }

  const parts = token.split(".");
  if (parts.length !== 2) {
    return { valid: false, error: "Malformed reset token." };
  }

  const [encodedPayload, providedSig] = parts;
  const expectedSig = signPayload(encodedPayload);

  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (
    providedBuf.length !== expectedBuf.length ||
    !timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return { valid: false, error: "Invalid or tampered password reset link." };
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8")
    ) as ResetTokenPayload;

    if (!parsed.email || !parsed.jti || !parsed.exp) {
      return { valid: false, error: "Incomplete reset token." };
    }

    if (Date.now() > parsed.exp) {
      return {
        valid: false,
        error: "This password reset link has expired. Please request a new one.",
      };
    }

    const usedTokens = getUsedTokensMap();
    if (usedTokens.has(parsed.jti)) {
      return {
        valid: false,
        error: "This password reset link has already been used. Please request a new one.",
      };
    }

    return {
      valid: true,
      email: parsed.email.toLowerCase(),
      jti: parsed.jti,
      exp: parsed.exp,
    };
  } catch {
    return { valid: false, error: "Invalid reset token payload." };
  }
}

export function consumeResetToken(token: string):
  | { valid: true; email: string }
  | { valid: false; error: string } {
  const result = verifyResetToken(token);
  if (!result.valid) {
    return result;
  }

  const usedTokens = getUsedTokensMap();
  usedTokens.set(result.jti, result.exp);
  return { valid: true, email: result.email };
}
