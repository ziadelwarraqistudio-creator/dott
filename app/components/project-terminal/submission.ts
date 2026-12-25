import type { Configuration } from "./configuration";

export async function submitProject(configuration: Configuration, key: string) {
  try {
    const response = await fetch("/api/project-inquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": key },
      body: JSON.stringify(configuration),
      signal: AbortSignal.timeout(15000),
    });
    const result = await response.json() as { reference?: string; error?: string };
    if (!response.ok || !result.reference) {
      return { ok: false as const, message: result.error || "We couldn’t confirm your request. Please try again." };
    }
    return { ok: true as const, reference: result.reference };
  } catch {
    return { ok: false as const, message: "We couldn’t confirm your request. Check your connection and try again." };
  }
}

export function createRequestKey() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2,"0")).join("");
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
}
