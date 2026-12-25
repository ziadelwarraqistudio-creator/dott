import { createHash, randomUUID } from "node:crypto";
import { normalizePhone, products, validateConfiguration, type Configuration } from "../../components/project-terminal/configuration";

type Entry = { fingerprint: string; reference: string; submittedAt: string; expires: number; pending?: Promise<boolean>; accepted?: boolean };
// Process-local retry protection. The receiving integration must also honor Idempotency-Key
// across instances and restarts.
const inquiries = new Map<string, Entry>();
const lifetime = 24 * 60 * 60 * 1000;
const reply = (error: string, status: number) => Response.json({ error }, { status });

async function readBody(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 16000) { await reader.cancel(); throw new Error("too large"); }
    chunks.push(value);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
}

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return reply("Please send a JSON request.", 415);
  }
  const key = request.headers.get("idempotency-key") ?? "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(key)) {
    return reply("A valid request identifier is required.", 400);
  }
  let body: unknown;
  try { body = await readBody(request); } catch { return reply("The request could not be read.", 400); }
  if (!body || typeof body !== "object") return reply("Invalid project configuration.", 400);
  const input = body as Record<string, unknown>;
  if (typeof input.name !== "string" || typeof input.phone !== "string" ||
      typeof input.description !== "string" || !Array.isArray(input.products) ||
      !input.products.every((id) => typeof id === "string" && products.some((product) => product.id === id))) {
    return reply("Invalid project configuration.", 400);
  }
  const configuration: Configuration = {
    name: input.name.trim(), phone: input.phone, description: input.description.trim(),
    products: products.filter((product) => (input.products as string[]).includes(product.id)).map((product) => product.id),
  };
  if (Object.keys(validateConfiguration(configuration)).length) return reply("Please check your project details.", 422);
  configuration.phone = normalizePhone(configuration.phone)!;

  const endpoint = process.env.PROJECT_INQUIRY_WEBHOOK_URL;
  if (!endpoint) return reply("Online submission is currently unavailable.", 503);
  try {
    const url = new URL(endpoint);
    if (url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))) {
      return reply("Online submission is currently unavailable.", 503);
    }
  } catch { return reply("Online submission is currently unavailable.", 503); }

  const now = Date.now();
  for (const [id, entry] of inquiries) if (entry.expires < now && !entry.pending) inquiries.delete(id);
  const fingerprint = createHash("sha256").update(JSON.stringify(configuration)).digest("hex");
  let entry = inquiries.get(key);
  if (entry && entry.fingerprint !== fingerprint) return reply("This request identifier was already used.", 409);
  if (!entry) {
    if (inquiries.size >= 1000) return reply("Please try again later.", 503);
    entry = { fingerprint, reference: randomUUID(), submittedAt: new Date().toISOString(), expires: now + lifetime };
    inquiries.set(key, entry);
  }
  const record = entry;
  if (!record.accepted && !record.pending) {
    record.pending = (async () => {
      try {
        const token = process.env.PROJECT_INQUIRY_WEBHOOK_TOKEN;
        const response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Idempotency-Key": record.reference,
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ ...configuration, submittedAt: record.submittedAt, reference: record.reference }),
          signal: AbortSignal.timeout(10000),
          cache: "no-store",
          redirect: "error",
        });
        return response.ok;
      } catch { return false; }
    })();
    record.accepted = await record.pending;
    record.pending = undefined;
  } else if (record.pending) {
    await record.pending;
  }
  if (!record.accepted) return reply("We couldn’t confirm your request. Please try again.", 502);
  return Response.json({ reference: record.reference, submittedAt: record.submittedAt });
}
