// Edge-compatible HMAC signing (Web Crypto) — works in middleware (Edge runtime)
// and in route handlers alike. Node's `crypto.createHmac` is NOT available on
// the Edge runtime, which is what caused the login error.

function toHex(buf: ArrayBuffer) {
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function hmacHex(secret: string, value: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return toHex(sig);
}

export async function sign(value: string, secret: string) {
  const sig = await hmacHex(secret, value);
  return `${value}.${sig}`;
}

export async function verifySigned(signed: string | undefined, secret: string) {
  if (!signed) return false;
  const dot = signed.lastIndexOf(".");
  if (dot === -1) return false;
  const value = signed.slice(0, dot);
  const sig = signed.slice(dot + 1);
  if (!value || !sig) return false;
  const expected = await hmacHex(secret, value);
  // constant-time-ish compare
  if (expected.length !== sig.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0;
}
