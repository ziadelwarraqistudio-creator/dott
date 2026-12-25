import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { once } from "node:events";
import { test, after } from "node:test";

const deliveries = [];
const webhook = createServer(async (request, response) => {
  let body = "";
  for await (const chunk of request) body += chunk;
  const payload = JSON.parse(body);
  deliveries.push({ payload, key: request.headers["idempotency-key"] });
  const failed = payload.name === "Retry Test" && deliveries.filter((item) => item.payload.name === "Retry Test").length === 1;
  response.writeHead(failed ? 503 : 204).end();
});
webhook.listen(0, "127.0.0.1");
await once(webhook, "listening");
const probe = createServer();
probe.listen(0, "127.0.0.1");
await once(probe, "listening");
const port = probe.address().port;
await new Promise((resolve) => probe.close(resolve));
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--port", String(port)], {
  env: { ...process.env, PROJECT_INQUIRY_WEBHOOK_URL: `http://127.0.0.1:${webhook.address().port}`, PROJECT_INQUIRY_WEBHOOK_TOKEN: "" },
  stdio: "ignore",
});
after(() => { server.kill(); webhook.close(); });
const base = `http://127.0.0.1:${port}`;
let ready = false;
for (let i=0;i<100;i++) {
  try { const response = await fetch(base); if (response.ok) { ready = true; break; } } catch { /* Starting. */ }
  await new Promise((resolve) => setTimeout(resolve,150));
}
assert.ok(ready, "Production server started. Run npm run build first.");

const example = { name: "Test Visitor", phone: "+20 10 1234 5678", products: ["website","design"], description: "Test project" };
function post(body, key = randomUUID()) {
  return fetch(`${base}/api/project-inquiries`, {
    method: "POST", headers: { "Content-Type": "application/json", "Idempotency-Key": key }, body: JSON.stringify(body),
  });
}
test("validates, forwards and deduplicates a request", async () => {
  assert.equal((await post({ ...example, phone: "123" })).status, 422);
  const key = randomUUID();
  const first = await post(example,key);
  assert.equal(first.status,200);
  const receipt = await first.json();
  assert.ok(receipt.reference);
  assert.equal(deliveries.length,1);
  assert.equal(deliveries[0].payload.phone,"01012345678");
  assert.equal(deliveries[0].key,receipt.reference);
  assert.equal(deliveries[0].payload.submittedAt,receipt.submittedAt);
  assert.deepEqual(await (await post(example,key)).json(),receipt);
  assert.equal(deliveries.length,1);
  assert.equal((await post({ ...example, name: "Changed Name" },key)).status,409);
});
test("retries a failed delivery with the same reference", async () => {
  const key = randomUUID(), body = { ...example, name: "Retry Test" };
  assert.equal((await post(body,key)).status,502);
  const response = await post(body,key);
  assert.equal(response.status,200);
  const receipt = await response.json();
  assert.equal(deliveries[1].key,deliveries[2].key);
  assert.equal(receipt.reference,deliveries[1].key);
});
