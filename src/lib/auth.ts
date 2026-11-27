const TOKEN_SALT = "coco-downloader-auth-v1";

export const AUTH_COOKIE_NAME = "coco_auth_token";

export const AUTH_COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 天

export function getPassword(): string | undefined {
  const password = process.env.PASSWORD;
  return password && password.trim() ? password : undefined;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function generateAuthToken(password: string): Promise<string> {
  const data = new TextEncoder().encode(`${TOKEN_SALT}:${password}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return bytesToHex(new Uint8Array(digest));
}

/** 恒定时间字符串比较，避免时序攻击 */
export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function verifyPassword(input: string): Promise<boolean> {
  const expected = getPassword();
  if (!expected) return false;
  const [inputToken, expectedToken] = await Promise.all([
    generateAuthToken(input),
    generateAuthToken(expected),
  ]);
  return timingSafeEqual(inputToken, expectedToken);
}
