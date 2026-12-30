/**
 * Pure offline Image Reuse Evidence & Takedown Pack Builder (zero dependencies).
 * Validates public URLs, builds UTC-timestamped Markdown & JSON abuse-report packs,
 * and separates confirmed public source appearances from unverified items.
 */

const TRACKING = new Set([
  "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "fbclid", "gclid", "ref",
]);

export function sanitizePublicUrl(raw) {
  const s = String(raw || "").trim();
  if (!s) throw new Error("URL cannot be empty.");
  let u;
  try { u = new URL(s); } catch { throw new Error(`Invalid URL: ${s}`); }
  if (u.protocol !== "http:" && u.protocol !== "https:") {
    throw new Error(`Unsupported scheme '${u.protocol}'. Only http/https URLs are accepted.`);
  }
  const h = u.hostname.toLowerCase();
  if (!h || h === "localhost" || h.startsWith("127.") || h.startsWith("192.168.") || h.startsWith("10.") || !h.includes(".")) {
    throw new Error(`Host '${h}' is private or local; use public web URLs only.`);
  }
  const kept = [];
  for (const [k, v] of u.searchParams.entries()) {
    if (!TRACKING.has(k.toLowerCase())) kept.push([k, v]);
  }
  u.search = "";
  for (const [k, v] of kept) u.searchParams.append(k, v);
  u.hash = "";
  u.hostname = h;
  return { url: u.toString(), host: h };
}

export function buildEvidencePack({ caseTitle, reporterName, originalUrl, unauthorizedUrls, timestampIso }) {
  const title = String(caseTitle || "").trim();
  if (!title) throw new Error("Case title is required.");
  const reporter = String(reporterName || "").trim() || "Authorized Rights Holder";
  const ts = timestampIso || new Date().toISOString();

  let cleanOriginal = null;
  if (originalUrl && String(originalUrl).trim()) {
    cleanOriginal = sanitizePublicUrl(originalUrl).url;
  }

  const lines = Array.isArray(unauthorizedUrls)
    ? unauthorizedUrls
    : String(unauthorizedUrls || "").split(/\r?\n/);

  const cleaned = [];
  const seen = new Set();
  for (const raw of lines) {
    const trimmed = String(raw || "").trim();
    if (!trimmed) continue;
    const item = sanitizePublicUrl(trimmed);
    if (!seen.has(item.url)) {
      seen.add(item.url);
      cleaned.push(item);
    }
  }
  if (cleaned.length === 0) {
    throw new Error("Provide at least one public destination URL to document.");
  }

  const domains = Array.from(new Set(cleaned.map((c) => c.host))).sort();
  const mdLines = [
    `# Unauthorized Portrait Reuse Evidence Pack`,
    ``,
    `- **Case Title**: ${title}`,
    `- **Prepared By**: ${reporter}`,
    `- **Recorded At (UTC)**: ${ts}`,
    `- **Authorized Reference URL**: ${cleanOriginal || "Not provided (local reference image retained offline)"}`,
    `- **Distinct Destination Domains**: ${domains.join(", ")}`,
    ``,
    `## Documented Public URLs (${cleaned.length})`,
    ``,
    ...cleaned.map((c, idx) => `${idx + 1}. \`${c.url}\` (host: \`${c.host}\`)`),
    ``,
    `## Pre-Submission Verification Checklist`,
    ``,
    `- [ ] Each public URL above was opened directly in a browser (not relying on thumbnails alone).`,
    `- [ ] Full-page timestamped screenshots or Web Archive captures were saved locally.`,
    `- [ ] Visual similarity was manually confirmed by human review (automated scores do not prove identity).`,
    `- [ ] Takedown notice sent to the hosting platform's designated privacy/impersonation or DMCA channel.`,
    ``,
  ];

  return {
    title,
    reporter,
    timestampUtc: ts,
    originalUrl: cleanOriginal,
    domains,
    entries: cleaned,
    markdown: mdLines.join("\n"),
  };
}
