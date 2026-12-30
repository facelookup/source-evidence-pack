import assert from "node:assert/strict";
import { buildEvidencePack, sanitizePublicUrl } from "./builder.mjs";

const clean = sanitizePublicUrl("https://EXAMPLE.net/a?utm_source=1&keep=2#sec");
assert.equal(clean.url, "https://example.net/a?keep=2");
assert.equal(clean.host, "example.net");

const pack = buildEvidencePack({
  caseTitle: "Test Reuse Case",
  reporterName: "Tester",
  originalUrl: "https://example.org/original",
  unauthorizedUrls: "https://example.net/copy?utm_medium=social\nhttps://example.net/copy\nhttps://example.com/mirror",
  timestampIso: "2026-12-30T02:00:00Z",
});

assert.equal(pack.entries.length, 2);
assert.deepEqual(pack.domains, ["example.com", "example.net"]);
assert.ok(pack.markdown.includes("Test Reuse Case"));
assert.ok(pack.markdown.includes("https://example.net/copy"));

assert.throws(() => sanitizePublicUrl("javascript:void(0)"), /scheme/i);
assert.throws(() => sanitizePublicUrl("http://192.168.1.5/img"), /private|local/i);
assert.throws(() => buildEvidencePack({ caseTitle: "", unauthorizedUrls: "https://example.com" }), /title/i);

console.log("ALL EVIDENCE PACK BUILDER TESTS PASSED");
