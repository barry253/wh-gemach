import assert from "node:assert/strict";
globalThis.__WHG_TEST__ = {};
const { default: worker } = await import("../src/index.js");
const SOON = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);

const A = { id: "recWnYrL9z2mnhs2u", slug: "wh-medical" };
const B = { id: "recBBBBBBBBBBBBBB", slug: "other-gemach" };
const C = { id: "recDIRECTORY00001", slug: "dir-only" };
const rec = (id, fields) => ({ id, createdTime: "2026-01-01T00:00:00.000Z", fields });

const DB = {
  "Gemachs": [
    rec(A.id, { Name: "West Hempstead Medical Gemach", Slug: A.slug, Active: true, Email: "wh@example.com", Phone: "(718) 986-7345", "Pickup Address": "SECRET ADDR", "Pickup Instructions": "SECRET INSTR", "Pickup Message": "SECRET TPL {first_name}", Tagline: "Mobility equipment", "Display Order": 10, Mode: "Full", Community: ["recCCCCCCCCCCCCC1"] }),
    rec(B.id, { Name: "Other Gemach", Slug: B.slug, Active: true, Email: "b@example.com" }),
    rec(C.id, { Name: "Aardvark Directory Gemach", Slug: C.slug, Active: true, Phone: "516-555-0000", Mode: "Directory", "Display Order": 20 }),
  ],
  "Communities": [rec("recCCCCCCCCCCCCC1", { Name: "West Hempstead" })],
  "Gemach Types": [],
  "Product Categories": [
    rec("recCAT0000000000B", { Name: "Walkers", Icon: "🚶", Keywords: "rollator, walking frame,", "Display Order": 20, Active: true }),
    rec("recCAT0000000000A", { Name: "Wheelchairs", Icon: "🦽", Keywords: "wheel chair,transport chair", "Display Order": 10, Active: true, "Item Types": ["recTYPEA000000001"] }),
    rec("recCAT0000000000C", { Name: "Zebra", Active: true }),
    rec("recCAT0000000000D", { Name: "Hidden", Active: false, "Display Order": 1 }),
  ],
  "Admins": [rec("recADMIN000000001", { Name: "Bárry ✡", Email: "barry@example.com", Active: true, Role: "Owner", Gemachs: [A.id] }),
             rec("recADMINNX0000001", { Name: "N", Email: "n@x", Active: true, Role: "Network Admin", Gemachs: [] }),
             // Gemach admins are re-checked live, so every test token's email has a row.
             rec("recADMINV00000001", { Name: "Vol", Email: "v@example.com", Active: true, Role: "Volunteer", Gemachs: [A.id] }),
             rec("recADMINB00000001", { Name: "Bee", Email: "b@example.com", Active: true, Role: "Manager", Gemachs: [B.id] }),
             rec("recADMINVB0000001", { Name: "V", Email: "v@b", Active: true, Role: "Volunteer", Gemachs: [B.id] }),
             rec("recADMINB20000001", { Name: "B2", Email: "b2@example.com", Active: true, Role: "Manager", Gemachs: [B.id] })],
  "Item Types": [
    rec("recTYPEA000000001", { Name: "Wheelchair", Active: true, "Product Category": ["recCAT0000000000A"], Items: ["recITEMA000000001", "recITEMA000000002"], Gemach: [A.id], "Gemach Slug": [A.slug] }),
    rec("recTYPEA000000002", { Name: "Walker", Active: true, Items: [], Gemach: [A.id], "Gemach Slug": [A.slug] }),
    rec("recTYPEA000000003", { Name: "Shower Chair", Active: true, Items: [], Gemach: [A.id], "Gemach Slug": [A.slug] }),
    rec("recTYPEB000000001", { Name: "Crib", Active: true, Items: ["recITEMB000000001"], Gemach: [B.id], "Gemach Slug": [B.slug] }),
  ],
  "Items": [
    rec("recITEMA000000001", { "Item ID": "WC-001", "Item Type": ["recTYPEA000000001"], Active: true, Status: "Available", Gemach: [A.id], "Gemach Slug": [A.slug] }),
    rec("recITEMA000000002", { "Item ID": "WC-002", "Item Type": ["recTYPEA000000001"], Active: true, Status: "On Loan", Gemach: [A.id], "Gemach Slug": [A.slug] }),
    rec("recITEMB000000001", { "Item ID": "CR-001", "Item Type": ["recTYPEB000000001"], Active: true, Status: "Available", Gemach: [B.id], "Gemach Slug": [B.slug] }),
  ],
  "Requests": [
    rec("recREQ00000000001", { "Request ID": "R-007", Gemach: [B.id], "Gemach Slug": [B.slug] }),
    rec("recREQA0000000002", { "Request ID": "R-004", Name: "Barry R", Phone: "+17189867345", Status: "New", "Items Requested": ["recTYPEA000000001", "recTYPEA000000002"], "Needed From": "2027-01-01", "Needed Until": "2027-02-01", Gemach: [A.id], "Gemach Slug": [A.slug] }),
    rec("recREQA0000000001", { "Request ID": "R-006", Name: "Sarah", Email: "sarah@example.com", Status: "New", "Items Requested": ["recTYPEA000000001"], Gemach: [A.id], "Gemach Slug": [A.slug] }),
  ],
  // WC-002 is out on loan (Items.Status is computed from loans in D1, so the loan has to exist).
  "Loans": [rec("recLOANWC0020000A", { "Loan ID": "L-001", Status: "Active", Item: ["recITEMA000000002"], "Date Borrowed": "2026-01-02", Gemach: [A.id], "Gemach Slug": [A.slug] })],
  "Borrowers": [], "tblC3PY7f5sXQDMJK": [], "tblpy91cyNSkKx1NL": [], "Push Subscriptions": [], "Site Events": [], "Sent Emails": [],
};

const calls = [];
// Fake Cloudflare analytics API (traffic.js): set cfAnswer to change what it says.
let cfAnswer = () => new Response("{}", { status: 500 });
// Web Push: messages "delivered" to push services, and what each endpoint answers (status code).
const pushes = [];
let pushStatusFor = () => 201;
let resendFail = false, dbFail = null; // dbFail(method, table, id): make that data-layer call fail


// Turnstile siteverify (tests replace this): token "good" passes, anything else fails.
let turnstileAnswer = init => {
  const p = new URLSearchParams(init.body);
  return new Response(JSON.stringify(p.get("response") === "good" ? { success: true, hostname: "whgemachs.org", action: "request" } : { success: false, "error-codes": ["invalid-input-response"] }));
};
globalThis.fetch = async (input, init = {}) => {
  const url = typeof input === "string" ? input : input.url;
  const method = init.method || "GET";
  calls.push({ url, method, body: init.body });
  if (url.startsWith("https://oauth2.googleapis.com/tokeninfo")) {
    return new Response(JSON.stringify({ email: "Barry@Example.com", email_verified: "true", aud: "802083328700-pa13f067g5lsf1uijm4nqp40ptivjbti.apps.googleusercontent.com" }));
  }
  if (url.startsWith("https://api.resend.com")) {
    const to = JSON.parse(init.body).to?.[0];
    if (resendFail && to !== "alerts@example.com") return new Response('{"message":"boom"}', { status: 500 });
    return new Response("{}");
  }
  if (/^https:\/\/(fcm\.googleapis\.com|web\.push\.apple\.com)\//.test(url)) {
    pushes.push({ url, headers: { ...init.headers }, body: new Uint8Array(init.body) });
    const status = pushStatusFor(url);
    return new Response(status >= 300 ? "nope" : "", { status });
  }
  if (url === "https://challenges.cloudflare.com/turnstile/v0/siteverify") return turnstileAnswer(init); // abuse.js
  if (url.startsWith("https://api.cloudflare.com/")) return cfAnswer(url, init);
  if (url.startsWith("https://api.airtable.com/")) throw new Error("Airtable called (the worker no longer uses it): " + method + " " + url);
  throw new Error("unexpected fetch " + url);
};

const R2 = [];
const env = { GEMACH_JWT: "test-secret", RESEND_API_KEY: "k", ALERT_EMAIL: "alerts@example.com", ASSETS_URL: "https://assets",
  ASSETS_BUCKET: { put: async (key, body, opts) => { R2.push({ key, size: body.byteLength, opts }); } } };
const waits = [];
const ctx = { waitUntil: p => waits.push(p) };
// Fake private R2 bucket for pickup photos (pickupphotos.js): put / get / list (prefix, cursor-less) / delete.
const PICKUP = new Map();
env.PICKUP_BUCKET = {
  put: async (key, body, opts = {}) => { PICKUP.set(key, { bytes: new Uint8Array(body), opts, uploaded: new Date() }); },
  get: async key => { const o = PICKUP.get(key); return o ? { body: o.bytes, arrayBuffer: async () => o.bytes.buffer.slice(0), httpMetadata: o.opts.httpMetadata } : null; },
  list: async ({ prefix = "" } = {}) => ({ truncated: false, objects: [...PICKUP.entries()].filter(([k]) => k.startsWith(prefix))
    .map(([key, o]) => ({ key, customMetadata: o.opts.customMetadata, uploaded: o.uploaded })) }),
  delete: async keys => { for (const k of [].concat(keys)) PICKUP.delete(k); },
};


// The data lives in a real SQLite database behind a fake D1 binding (see d1-harness.mjs).
let d1Queries = 0;
const d1Busiest = { n: 0, path: "" };
const { setupD1 } = await import("./d1-harness.mjs");
const d1 = setupD1({ DB, calls, getFail: () => dbFail, onQuery: () => { d1Queries++; } });
Object.assign(env, d1.env);
// Since Oct 15, 2026 the request form needs an email (the phone is optional). The many older tests
// below were written when it was the other way round: a request body with no "email" key at all
// gets a placeholder one here; tests about the email rule send "email" explicitly (even "").
const SUBMIT_DEFAULT_EMAIL = "borrower@example.com";
function withDefaultEmail(path, init) {
  if (!/\/submit-request$/.test(path.split("?")[0]) || init.method !== "POST" || typeof init.body !== "string") return init;
  let b; try { b = JSON.parse(init.body); } catch { return init; }
  if (!b || typeof b !== "object" || Array.isArray(b) || "email" in b) return init;
  return { ...init, body: JSON.stringify({ ...b, email: SUBMIT_DEFAULT_EMAIL }) };
}
const call = async (path, init = {}) => {
  init = withDefaultEmail(path, init);
  d1Queries = 0;
  const res = await worker.fetch(new Request("https://wh-gemach.example.workers.dev" + path, init), env, ctx);
  if (d1Queries > d1Busiest.n) { d1Busiest.n = d1Queries; d1Busiest.path = `${init.method || "GET"} ${path.split("?")[0]}`; }
  return res;
};


// Independent JWT signer (same algorithm) to prove compatibility with the worker's verifier
const b64u = bytes => Buffer.from(bytes).toString("base64url");
// Test tokens last an hour: Cloudflare's build machine can take over a minute to run this suite, and a
// 60-second token made the last tests fail with 401 there (Workers Builds blocked the deploy, Nov 22 – Dec 14 2026).
async function sign(payload) {
  const h = b64u(new TextEncoder().encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const b = b64u(new TextEncoder().encode(JSON.stringify({ iat: Date.now(), ...payload, exp: Date.now() + 3600000 })));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.GEMACH_JWT), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${h}.${b}`));
  return `${h}.${b}.${b64u(new Uint8Array(sig))}`;
}
const tokenA = await sign({ email: "barry@example.com", name: "Bárry ✡", role: "Owner", gemachs: [{ id: A.id, slug: A.slug, name: "WH" }] });
const auth = t => ({ Authorization: `Bearer ${t}` });

let pass = 0;
async function t(name, fn) {
  try { await fn(); pass++; console.log("PASS", name); } catch (e) { console.log("FAIL", name, "-", e.message); process.exitCode = 1; } }

await t("OPTIONS returns CORS (allowlisted origin echoed)", async () => {
  const r = await call("/api/admin/dashboard", { method: "OPTIONS", headers: { Origin: "https://whgemachs.org" } });
  assert.equal(r.status, 204);
  assert.equal(r.headers.get("Access-Control-Allow-Origin"), "https://whgemachs.org");
  assert.match(r.headers.get("Access-Control-Allow-Methods"), /PATCH/);
  assert.match(r.headers.get("Access-Control-Allow-Headers"), /X-Gemach/);
});

await t("OPTIONS from unknown origin on admin route gets no ACAO", async () => {
  const r = await call("/admin/dashboard", { method: "OPTIONS", headers: { Origin: "https://evil.example" } });
  assert.equal(r.headers.get("Access-Control-Allow-Origin"), null);
});

await t("/inventory legacy returns array (paged, scoped to wh-medical)", async () => {
  const r = await call("/inventory");
  assert.equal(r.status, 200);
  assert.equal(r.headers.get("Access-Control-Allow-Origin"), "*");
  const data = await r.json();
  assert.ok(Array.isArray(data));
  assert.equal(data.length, 3, "3 wh-medical types across 2 pages");
  assert.deepEqual(Object.keys(data[0]), ["id", "name", "description", "totalUnits", "availableCount", "hasPhoto", "photoUrl"]);
  assert.equal(data[0].totalUnits, 2);
  assert.equal(data[0].availableCount, 1);
});

await t("/api prefix stripping works", async () => {
  const r = await call("/api/inventory");
  assert.equal(r.status, 200);
  assert.ok(Array.isArray(await r.json()));
});

await t("admin JWT for gemach A requesting ?g=B -> 403 (only the Gemachs + live Admins lookups, no scoped data read)", async () => {
  const before = calls.length;
  const r = await call(`/api/admin/dashboard?g=${B.slug}`, { headers: auth(tokenA) });
  assert.equal(r.status, 403);
  assert.ok(calls.slice(before).every(c => c.url.includes("/Gemachs/") || c.url.includes("/Admins/")), "only gemach + admin lookups");
  const r2 = await call(`/admin/dashboard`, { headers: { ...auth(tokenA), "X-Gemach": B.slug } });
  assert.equal(r2.status, 403);
});

await t("admin without g defaults to single gemach; formulas scoped", async () => {
  const before = calls.length;
  const r = await call(`/admin/dashboard`, { headers: auth(tokenA) });
  assert.equal(r.status, 200);
  const lists = calls.slice(before).filter(c => c.url.endsWith("/listRecords") && !c.url.includes("Gemachs"));
  assert.ok(lists.length >= 3);
  for (const c of lists) assert.match(JSON.parse(c.body).filterByFormula, /ARRAYJOIN\(\{Gemach Slug\}\)="wh-medical"/);
});

await t("no token -> 401; tampered token -> 401", async () => {
  assert.equal((await call(`/admin/dashboard`)).status, 401);
  assert.equal((await call(`/admin/dashboard`, { headers: auth(tokenA.slice(0, -2) + "xx") })).status, 401);
});

await t("cross-tenant record id -> 404 (PATCH item of gemach B)", async () => {
  const r = await call(`/admin/catalog/items/recITEMB000000001`, { method: "PATCH", headers: { ...auth(tokenA), "Content-Type": "application/json" }, body: JSON.stringify({ notes: "hack" }) });
  assert.equal(r.status, 404);
  assert.equal(DB.Items[2].fields.Notes, undefined);
});

await t("cross-tenant request confirm -> 404", async () => {
  const r = await call(`/admin/requests/recREQ00000000001/confirm`, { method: "POST", headers: auth(tokenA), body: "{}" });
  assert.equal(r.status, 404);
});

await t("create item with foreign itemTypeId -> 404; own type -> stamps Gemach + scoped ID", async () => {
  const bad = await call(`/admin/catalog/items`, { method: "POST", headers: auth(tokenA), body: JSON.stringify({ itemTypeId: "recTYPEB000000001" }) });
  assert.equal(bad.status, 404);
  const ok = await call(`/admin/catalog/items`, { method: "POST", headers: auth(tokenA), body: JSON.stringify({ itemTypeId: "recTYPEA000000001" }) });
  assert.equal(ok.status, 200);
  const d = await ok.json();
  assert.equal(d.generatedId, "WC-003");
  assert.deepEqual(d.fields.Gemach, [A.id]);
});

await t("submit-request rejects item type from another gemach", async () => {
  const r = await call(`/submit-request`, { method: "POST", headers: { Origin: "https://barry253.github.io" }, body: JSON.stringify({ name: "X", phone: "5165551234", preferredContact: "SMS", neededFrom: SOON, itemsRequested: ["recTYPEB000000001"] }) });
  assert.equal(r.status, 400);
  assert.equal(r.headers.get("Access-Control-Allow-Origin"), "https://barry253.github.io");
});

await t("submit-request ok stamps Gemach and numbers globally (R-008)", async () => {
  const r = await call(`/submit-request`, { method: "POST", body: JSON.stringify({ name: "X", phone: "5165551234", preferredContact: "SMS", neededFrom: SOON, itemsRequested: ["recTYPEA000000002"] }) });
  assert.equal(r.status, 200);
  const d = await r.json();
  assert.equal(d.requestId, "R-008");
  const created = DB.Requests.at(-1);
  assert.deepEqual(created.fields.Gemach, [A.id]);
  await Promise.allSettled(waits);
  // The borrower's receipt goes out too now (every request has an email); pick the gemach's notice.
  const p = calls.filter(c => c.url.startsWith("https://api.resend.com")).map(c => JSON.parse(c.body)).filter(m => /^New request/.test(m.text || "")).at(-1);
  assert.deepEqual(p.to, ["wh@example.com"]);
  assert.match(p.from, /West Hempstead Medical Gemach/);
});

await t("public directory: no pickup address, items grouped per gemach", async () => {
  const r = await call(`/api/public/directory`);
  assert.equal(r.status, 200);
  const txt = await r.text();
  assert.ok(!txt.includes("SECRET ADDR"));
  const d = JSON.parse(txt);
  const a = d.gemachs.find(g => g.slug === A.slug);
  assert.equal(a.items.length, 3);
  assert.equal(a.communityName, "West Hempstead");
  assert.equal(a.items[0].categoryId, "recCAT0000000000A");
  assert.equal(a.items[1].categoryId, null);
  assert.ok(!("category" in a.items[0]));
  assert.equal(d.gemachs.find(g => g.slug === B.slug).items.length, 1);
});

await t("public gemach page + 404 for unknown", async () => {
  const r = await call(`/public/gemach/other-gemach`);
  assert.equal(r.status, 200);
  const d = await r.json();
  assert.equal(d.gemach.slug, B.slug);
  assert.equal(d.items.length, 1);
  assert.equal((await call(`/public/gemach/nope`)).status, 404);
});

await t("login flow issues working JWT with gemachs; unicode name", async () => {
  const r = await call(`/admin/login`, { method: "POST", body: JSON.stringify({ googleToken: "abc" }) });
  assert.equal(r.status, 200);
  const d = await r.json();
  assert.equal(d.role, "Owner");
  assert.deepEqual(d.gemachs.map(g => g.slug), [A.slug]);
  const me = await (await call(`/api/admin/me`, { headers: auth(d.token) })).json();
  assert.equal(me.name, "Bárry ✡");
  assert.equal(me.gemachs[0].id, A.id);
  const adminCall = calls.find(c => c.url.includes("/Admins/listRecords"));
  assert.match(JSON.parse(adminCall.body).filterByFormula, /LOWER\(\{Email\}\)="barry@example.com"/);
});

await t("Network Admin may access any real gemach; unknown slug 404", async () => {
  const tok = await sign({ email: "n@x", name: "N", role: "Network Admin", gemachs: [] });
  assert.equal((await call(`/admin/dashboard?g=${B.slug}`, { headers: auth(tok) })).status, 200);
  assert.equal((await call(`/admin/dashboard?g=ghost`, { headers: auth(tok) })).status, 404);
});


await t("sliding session: stale token refreshed with 14-day X-Session-Token", async () => {
  const old = await sign({ email: "barry@example.com", name: "Bárry ✡", role: "Owner", gemachs: [{ id: A.id, slug: A.slug, name: "WH" }], iat: Date.now() - 13 * 3600000 });
  const r = await call(`/admin/dashboard`, { headers: { ...auth(old), Origin: "https://whgemachs.org" } });
  assert.equal(r.status, 200);
  const fresh = r.headers.get("X-Session-Token");
  assert.ok(fresh, "no refreshed token");
  assert.match(r.headers.get("Access-Control-Expose-Headers") || "", /X-Session-Token/);
  const p = JSON.parse(Buffer.from(fresh.split(".")[1], "base64url").toString());
  const days = (p.exp - p.iat) / 86400000;
  assert.ok(Math.abs(days - 14) < 0.01, "ttl " + days);
  assert.equal((await call(`/admin/dashboard`, { headers: auth(fresh) })).status, 200);
});

await t("sliding session: recent token not refreshed", async () => {
  const r = await call(`/admin/dashboard`, { headers: auth(tokenA) });
  assert.equal(r.status, 200);
  assert.equal(r.headers.get("X-Session-Token"), null);
});

await t("sliding session: removed admin rejected at refresh", async () => {
  const old = await sign({ email: "gone@example.com", name: "Gone", role: "Owner", gemachs: [{ id: A.id, slug: A.slug, name: "WH" }], iat: Date.now() - 13 * 3600000 });
  assert.equal((await call(`/admin/dashboard`, { headers: auth(old) })).status, 401);
});

await t("confirm creates one reservation per item type, once", async () => {
  const before = DB["Loans"].length;
  const r = await call(`/admin/requests/recREQA0000000002/confirm`, { method: "POST", headers: auth(tokenA), body: JSON.stringify({ sendMessage: false }) });
  assert.equal(r.status, 200);
  const d = await r.json();
  assert.equal(d.reservations.length, 2);
  const made = DB["Loans"].slice(before);
  assert.equal(made.length, 2);
  for (const l of made) {
    assert.equal(l.fields.Status, "Reserved");
    assert.deepEqual(l.fields.Gemach, [A.id]);
    assert.deepEqual(l.fields["Source Request"], ["recREQA0000000002"]);
    assert.equal(l.fields["Reservation Start"], "2027-01-01");
    assert.equal(l.fields["Reservation End"], "2027-02-01");
    assert.ok(Array.isArray(l.fields.Borrower) && l.fields.Borrower.length === 1);
    assert.ok(!l.fields.Item);
  }
  assert.deepEqual(made.map(l => l.fields["Item to Reserve"][0]).sort(), ["recTYPEA000000001", "recTYPEA000000002"]);
  assert.notEqual(made[0].fields["Loan ID"], made[1].fields["Loan ID"]);
  const req = DB["Requests"].find(x => x.id === "recREQA0000000002");
  assert.equal(req.fields.Status, "Converted");
  const again = await call(`/admin/requests/recREQA0000000002/confirm`, { method: "POST", headers: auth(tokenA), body: "{}" });
  assert.equal(again.status, 409, "already confirmed");
  assert.match((await again.json()).error, /already confirmed/);
  assert.equal(DB["Loans"].length, before + 2, "no duplicate reservations");
  // declining a confirmed request is refused too (it would strand its reservations)
  assert.equal((await call(`/admin/requests/recREQA0000000002/decline`, { method: "POST", headers: auth(tokenA), body: "{}" })).status, 409);
  assert.equal(req.fields.Status, "Converted");
  // pickup needs a unit when none assigned
  const loanId = made[0].id;
  assert.equal((await call(`/admin/loans/${loanId}/pickup`, { method: "POST", headers: auth(tokenA), body: "{}" })).status, 400);
  assert.equal((await call(`/admin/loans/${loanId}/pickup`, { method: "POST", headers: auth(tokenA), body: JSON.stringify({ itemId: "recITEMB000000001" }) })).status, 404);
  assert.equal((await call(`/admin/loans/${loanId}/pickup`, { method: "POST", headers: auth(tokenA), body: JSON.stringify({ itemId: "recITEMA000000001" }) })).status, 200);
  const l = DB["Loans"].find(x => x.id === loanId);
  assert.equal(l.fields.Status, "Active");
  assert.deepEqual(l.fields.Item, ["recITEMA000000001"]);
});

await t("borrower reuse requires matching name (shared phone -> new borrower)", async () => {
  DB["Borrowers"].push(rec("recBORRSHARED0001", { Name: "Barry Test5", Phone: "(718) 555-0101", Gemach: [A.id], "Gemach Slug": [A.slug] }));
  DB["Requests"].push(rec("recREQSHARE000001", { "Request ID": "R-090", Name: "Binyamin", Phone: "718-555-0101", Status: "New", "Items Requested": ["recTYPEA000000002"], Gemach: [A.id], "Gemach Slug": [A.slug] }));
  DB["Requests"].push(rec("recREQSHARE000002", { "Request ID": "R-091", Name: "  barry  TEST5. ", Phone: "7185550101", Status: "New", "Items Requested": ["recTYPEA000000002"], Gemach: [A.id], "Gemach Slug": [A.slug] }));
  const before = DB["Borrowers"].length;
  assert.equal((await call(`/admin/requests/recREQSHARE000001/confirm`, { method: "POST", headers: auth(tokenA), body: "{}" })).status, 200);
  assert.equal(DB["Borrowers"].length, before + 1, "different name on shared phone creates a new borrower");
  const nb = DB["Borrowers"][DB["Borrowers"].length - 1];
  assert.equal(nb.fields.Name, "Binyamin");
  const loan1 = DB["Loans"].find(l => (l.fields["Source Request"] || [])[0] === "recREQSHARE000001");
  assert.deepEqual(loan1.fields.Borrower, [nb.id]);
  assert.equal((await call(`/admin/requests/recREQSHARE000002/confirm`, { method: "POST", headers: auth(tokenA), body: "{}" })).status, 200);
  assert.equal(DB["Borrowers"].length, before + 1, "same name (case/spacing/punctuation) reuses the existing borrower");
  const loan2 = DB["Loans"].find(l => (l.fields["Source Request"] || [])[0] === "recREQSHARE000002");
  assert.deepEqual(loan2.fields.Borrower, ["recBORRSHARED0001"]);
});

// ─── v2 contract tests ───────────────────────────────────────────────────────
const tokenVol = await sign({ email: "v@example.com", name: "Vol", role: "Volunteer", gemachs: [{ id: A.id, slug: A.slug, name: "WH" }] });
const jsonH = t => ({ ...auth(t), "Content-Type": "application/json", "X-Gemach": A.slug });

await t("v2 directory: categories (active, sorted, keywords), gemach order, mode, profile fields, no secrets", async () => {
  const r = await call(`/public/directory`);
  const txt = await r.text();
  for (const secret of ["SECRET ADDR", "SECRET INSTR", "SECRET TPL", "pickupAddress", "pickupInstructions", "templates"]) assert.ok(!txt.includes(secret), secret);
  const d = JSON.parse(txt);
  assert.deepEqual(d.categories.map(c => c.name), ["Walkers", "Wheelchairs", "Zebra"], "A–Z (Display Order ignored)");
  assert.deepEqual(d.categories[1], { id: "recCAT0000000000A", name: "Wheelchairs", icon: "🦽", keywords: ["wheel chair", "transport chair"] });
  assert.deepEqual(d.categories[0].keywords, ["rollator", "walking frame"]);
  assert.deepEqual(d.gemachs.map(g => g.slug), [A.slug, C.slug, B.slug], "displayOrder then blank last");
  const a = d.gemachs[0];
  assert.equal(a.mode, "Full"); assert.equal(a.tagline, "Mobility equipment"); assert.equal(a.displayOrder, 10);
  for (const k of ["website", "donationUrl", "hours", "logoUrl"]) assert.ok(k in a && a[k] === null, k);
  // contact details live only behind /public/contact/:slug (anti-scraping)
  for (const g of d.gemachs) for (const k of ["phone", "email", "whatsapp", "primaryContact", "secondaryContact"]) assert.ok(!(k in g), `${g.slug} ${k}`);
  for (const s of ["wh@example.com", "986-7345", "516-555-0000"]) assert.ok(!txt.includes(s), s);
  assert.equal(d.gemachs[1].mode, "Directory");
  assert.equal(d.gemachs[2].mode, "Full", "blank mode defaults to Full");
  assert.ok(d.generatedAt);
});

await t("v2 public gemach: includes categories, profile, no secrets", async () => {
  const r = await call(`/api/public/gemach/wh-medical`);
  const txt = await r.text();
  assert.ok(!txt.includes("SECRET"));
  const d = JSON.parse(txt);
  assert.equal(d.categories.length, 3);
  assert.equal(d.gemach.mode, "Full");
  assert.ok(!("items" in d.gemach));
  assert.equal(d.items[0].categoryId, "recCAT0000000000A");
});

await t("v2 submit-request to Directory gemach -> 400 friendly", async () => {
  const before = DB.Requests.length;
  const r = await call(`/submit-request`, { method: "POST", headers: { Origin: "https://random-site.example" }, body: JSON.stringify({ gemach: C.slug, name: "X", phone: "5165551234", preferredContact: "WhatsApp", itemsRequested: ["recTYPEA000000001"] }) });
  assert.equal(r.status, 400);
  assert.match((await r.json()).error, /doesn't take online requests.*516-555-0000/);
  assert.equal(DB.Requests.length, before);
  assert.equal(r.headers.get("Access-Control-Allow-Origin"), "*", "submit-request is CORS-public");
});

await t("v2 CORS: pages.dev + previews allowlisted; lookalikes not; submit-request preflight public", async () => {
  for (const o of ["https://whgemachs.pages.dev", "https://abc123.whgemachs.pages.dev", "https://feature-x.whgemachs.pages.dev"]) {
    const r = await call(`/admin/gemach`, { method: "OPTIONS", headers: { Origin: o } });
    assert.equal(r.headers.get("Access-Control-Allow-Origin"), o, o);
  }
  for (const o of ["https://whgemachs.pages.dev.evil.com", "https://evil.com/.whgemachs.pages.dev", "http://abc.whgemachs.pages.dev", "https://a.b.whgemachs.pages.dev"]) {
    const r = await call(`/admin/gemach`, { method: "OPTIONS", headers: { Origin: o } });
    assert.equal(r.headers.get("Access-Control-Allow-Origin"), null, o);
  }
  const p = await call(`/api/submit-request`, { method: "OPTIONS", headers: { Origin: "https://someone.example" } });
  assert.equal(p.headers.get("Access-Control-Allow-Origin"), "*");
  const adminFromEvil = await call(`/admin/gemach`, { headers: { ...auth(tokenA), Origin: "https://someone.example" } });
  assert.equal(adminFromEvil.headers.get("Access-Control-Allow-Origin"), null);
});

await t("v2 GET /admin/gemach: private fields, default templates, placeholders, canEdit", async () => {
  const r = await call(`/api/admin/gemach`, { headers: { ...auth(tokenA), "X-Gemach": A.slug } });
  assert.equal(r.status, 200);
  const d = await r.json();
  assert.equal(d.slug, A.slug); assert.equal(d.communityName, "West Hempstead");
  assert.equal(d.pickupAddress, "SECRET ADDR"); assert.equal(d.pickupInstructions, "SECRET INSTR");
  assert.match(d.templates.confirm, /^Hi \{first_name\}, great news/);
  assert.match(d.templates.confirm, /Pickup is at \{pickup_address\}\. \{pickup_instructions\}/);
  assert.equal(d.templates.pickup, "SECRET TPL {first_name}");
  assert.deepEqual(d.rawTemplates, { confirm: null, decline: null, pickup: "SECRET TPL {first_name}", appointment: null, returnReminder: null, returned: null });
  assert.deepEqual(d.placeholders, ["first_name", "items", "gemach", "pickup_address", "pickup_instructions", "hours", "phone", "email", "appointment_time", "deposit_info", "event_date", "manage_link", "borrowed_date", "due_back", "days_out", "donation_info", "donation_link", "policies"]);
  assert.match(d.templates.returnReminder, /^Hi \{first_name\}, a friendly reminder .*:\n\{items\}\n\nYour loan \{due_back\}\./);
  assert.equal(d.canEdit, true);
  const v = await (await call(`/admin/gemach`, { headers: { ...auth(tokenVol), "X-Gemach": A.slug } })).json();
  assert.equal(v.canEdit, false);
  assert.equal((await call(`/admin/gemach`, { headers: { ...auth(tokenA), "X-Gemach": B.slug } })).status, 403);
});

await t("v2 GET /admin/gemach: confirm default omits pickup sentence without address", async () => {
  const net = await sign({ email: "n@x", name: "N", role: "Network Admin", gemachs: [] });
  const d = await (await call(`/admin/gemach?g=${B.slug}`, { headers: auth(net) })).json();
  assert.ok(!d.templates.confirm.includes("Pickup is at"));
  assert.match(d.templates.confirm, /pickup details\.\n\nManage or cancel: \{manage_link\}\n\nThank you!$/);
  assert.ok(!d.templates.pickup.includes("{pickup_address}"));
  assert.match(d.templates.pickup, /ready for pickup:\n\{items\}\n\n\{pickup_instructions\}/);
  assert.equal(d.canEdit, true, "Network Admin can edit");
});

await t("v2 PATCH /admin/gemach: Volunteer 403, nothing written", async () => {
  const before = calls.length;
  const r = await call(`/admin/gemach`, { method: "PATCH", headers: jsonH(tokenVol), body: JSON.stringify({ tagline: "x" }) });
  assert.equal(r.status, 403);
  assert.ok(!calls.slice(before).some(c => c.method === "PATCH"));
});

await t("v2 PATCH /admin/gemach: validation", async () => {
  const bad = [
    { email: "not-an-email" }, { website: "javascript:alert(1)" }, { donationUrl: "ftp://x.com" }, { website: "example.com" }, { website: "https://user:pw@evil.example.com" }, { donationUrl: "https://user@x.com" },
    { tagline: "x".repeat(201) }, { confirmMessage: "x".repeat(2001) }, { phone: 5 }, {}, { name: "" }, { mode: "Directory" },
  ];
  for (const b of bad) {
    const r = await call(`/admin/gemach`, { method: "PATCH", headers: jsonH(tokenA), body: JSON.stringify(b) });
    assert.equal(r.status, 400, JSON.stringify(b).slice(0, 60));
    assert.ok((await r.json()).error);
  }
  assert.equal(DB.Gemachs[0].fields.Name, "West Hempstead Medical Gemach");
});

await t("v2 PATCH /admin/gemach: writes only own record, clears with '', purges caches", async () => {
  const deleted = [];
  globalThis.caches = { default: { match: async () => undefined, put: async () => {}, delete: async req => { deleted.push(req.url); return true; } } };
  try {
    const before = calls.length;
    const r = await call(`/api/admin/gemach`, { method: "PATCH", headers: jsonH(tokenA), body: JSON.stringify({
      tagline: "  New tagline\nline2 ", website: "HTTPS://WH.Example.org", email: "new@example.com", hours: "Sun–Thu\nevenings",
      pickupMessage: "", confirmMessage: "Hi {first_name}! {items} at {pickup_address}.", slug: "ignored", mode: "Directory",
    }) });
    assert.equal(r.status, 200);
    const d = await r.json();
    const patches = calls.slice(before).filter(c => c.method === "PATCH");
    assert.equal(patches.length, 1);
    assert.ok(patches[0].url.endsWith(`/Gemachs/${A.id}`));
    const f = JSON.parse(patches[0].body).fields;
    assert.deepEqual(Object.keys(f).sort(), ["Confirm Message", "Email", "Hours", "Pickup Message", "Tagline", "Website"]);
    assert.equal(f.Tagline, "New tagline line2");
    assert.equal(f.Website, "https://wh.example.org/", "URL normalized");
    assert.equal(f["Pickup Message"], null);
    assert.equal(d.tagline, "New tagline line2");
    assert.equal(d.hours, "Sun–Thu\nevenings");
    assert.equal(d.mode, "Full"); assert.equal(d.name, "West Hempstead Medical Gemach");
    assert.equal(d.rawTemplates.pickup, null);
    assert.match(d.templates.pickup, /^Hi \{first_name\}, the following is ready for pickup at \{pickup_address\}:\n\{items\}\n/);
    assert.equal(d.templates.confirm, "Hi {first_name}! {items} at {pickup_address}.");
    assert.equal(DB.Gemachs[1].fields.Tagline, undefined);
    await Promise.allSettled(waits);
    assert.ok(deleted.some(u => u.endsWith("/__cache/v1/directory")));
    assert.ok(deleted.some(u => u.endsWith("/__cache/v1/gemach/wh-medical")));
    // subsequent GET reflects the change (memo invalidated / fresh read)
    const g2 = await (await call(`/admin/gemach`, { headers: { ...auth(tokenA), "X-Gemach": A.slug } })).json();
    assert.equal(g2.email, "new@example.com");
  } finally { delete globalThis.caches; }
});

await t("v2 confirm email: signature footer appended, subject unchanged", async () => {
  const r = await call(`/admin/requests/recREQA0000000001/confirm`, { method: "POST", headers: jsonH(tokenA), body: JSON.stringify({ message: "Hi Sarah, yes.", sendMessage: true }) });
  assert.equal(r.status, 200);
  const p = JSON.parse(calls.filter(c => c.url.startsWith("https://api.resend.com")).at(-1).body);
  assert.deepEqual(p.to, ["sarah@example.com"]);
  assert.equal(p.subject, "Your West Hempstead Medical Gemach Request — Confirmed");
  assert.equal(p.text, "Hi Sarah, yes.\n\n—\nWest Hempstead Medical Gemach\n(718) 986-7345 · new@example.com");
});

// ─── v3 contract tests ───────────────────────────────────────────────────────
const X = globalThis.__WHG_TEST__;
const resendCalls = () => calls.filter(c => c.url.startsWith("https://api.resend.com")).map(c => JSON.parse(c.body));
const setG = (id, f) => { Object.assign(DB.Gemachs.find(r => r.id === id).fields, f); X.clearMemo(); };
const post = (path, body, headers = {}) => call(path, { method: "POST", headers, body: JSON.stringify(body) });
const ymd = d => d.toISOString().slice(0, 10);
const todayNy = X.nyToday();
const plusDays = n => { const [y, m, d] = todayNy.split("-").map(Number); return ymd(new Date(Date.UTC(y, m - 1, d + n))); };

await t("v3 unit: event-date rule — weekdays, Shabbos pickup→Fri, Shabbos return→Sun", async () => {
  const E = (d, o) => X.eventDates(d, o);
  // 2026-10-18 is a Sunday
  assert.deepEqual(E("2026-10-18", { pickupDaysBefore: 1, returnDaysAfter: 1, shabbosAdjust: false }), { pickup: "2026-10-17", return: "2026-10-19" });
  assert.deepEqual(E("2026-10-18", { pickupDaysBefore: 1, returnDaysAfter: 1, shabbosAdjust: true }), { pickup: "2026-10-16", return: "2026-10-19" }, "Sat pickup -> Fri");
  // Thursday event, return 2 days after = Saturday -> Sunday
  assert.deepEqual(E("2026-10-15", { pickupDaysBefore: 1, returnDaysAfter: 2, shabbosAdjust: true }), { pickup: "2026-10-14", return: "2026-10-18" }, "Sat return -> Sun");
  assert.deepEqual(E("2026-10-15", { pickupDaysBefore: 1, returnDaysAfter: 2, shabbosAdjust: false }), { pickup: "2026-10-14", return: "2026-10-17" });
  // plain weekday, 0 days
  assert.deepEqual(E("2026-10-14", { pickupDaysBefore: 0, returnDaysAfter: 0, shabbosAdjust: true }), { pickup: "2026-10-14", return: "2026-10-14" });
  // Saturday event itself with 0/0 + adjust -> Fri / Sun
  assert.deepEqual(E("2026-10-17", { pickupDaysBefore: 0, returnDaysAfter: 0, shabbosAdjust: true }), { pickup: "2026-10-16", return: "2026-10-18" });
});

await t("v3 unit: event-date rule — month/year boundaries, leap day, DST boundary, clamp, invalid", async () => {
  const E = (d, o) => X.eventDates(d, o);
  assert.deepEqual(E("2026-03-01", { pickupDaysBefore: 1, returnDaysAfter: 1 }), { pickup: "2026-02-28", return: "2026-03-02" });
  assert.deepEqual(E("2028-03-01", { pickupDaysBefore: 1, returnDaysAfter: 1 }), { pickup: "2028-02-29", return: "2028-03-02" }, "leap year");
  assert.deepEqual(E("2027-01-01", { pickupDaysBefore: 2, returnDaysAfter: 1, shabbosAdjust: true }), { pickup: "2026-12-30", return: "2027-01-03" }, "Sat Jan 2 return -> Sun Jan 3");
  assert.deepEqual(E("2026-12-31", { pickupDaysBefore: 1, returnDaysAfter: 3 }), { pickup: "2026-12-30", return: "2027-01-03" });
  // DST: US clocks change Sun 2026-03-08 and Sun 2026-11-01 — pure date math must not drift
  assert.deepEqual(E("2026-03-08", { pickupDaysBefore: 1, returnDaysAfter: 1, shabbosAdjust: true }), { pickup: "2026-03-06", return: "2026-03-09" });
  assert.deepEqual(E("2026-11-01", { pickupDaysBefore: 7, returnDaysAfter: 7 }), { pickup: "2026-10-25", return: "2026-11-08" });
  assert.deepEqual(E("2026-10-18", { pickupDaysBefore: 99, returnDaysAfter: -5 }), { pickup: "2026-10-04", return: "2026-10-18" }, "clamped 0..14");
  assert.equal(E("2026-02-30", {}), null);
  assert.equal(E("nope", {}), null);
});

await t("v3 unit: NY time conversion across DST + formatting", async () => {
  assert.equal(new Date(X.nyLocalToUtc("2026-10-12", "20:00")).toISOString(), "2026-10-13T00:00:00.000Z", "EDT -4");
  assert.equal(new Date(X.nyLocalToUtc("2026-12-01", "09:30")).toISOString(), "2026-12-01T14:30:00.000Z", "EST -5");
  assert.equal(new Date(X.nyLocalToUtc("2026-03-08", "12:00")).toISOString(), "2026-03-08T16:00:00.000Z", "DST start day");
  assert.equal(new Date(X.nyLocalToUtc("2026-11-01", "12:00")).toISOString(), "2026-11-01T17:00:00.000Z", "DST end day");
  assert.equal(X.formatNy(Date.parse("2026-10-13T00:00:00Z")), "Mon, Oct 12 at 8:00 PM");
  assert.equal(X.nyToday(Date.parse("2026-10-13T02:00:00Z")), "2026-10-12", "NY date lags UTC at night");
});

await t("v3 unit: ICS output (CRLF, UID, DTSTAMP, UTC times, escaping, folding)", async () => {
  const ics = X.buildIcs({ uid: "R-9-recX@whgemachs.org", startMs: Date.parse("2026-10-13T00:00:00Z"), durationMin: 60,
    title: "Kallah Gemach, Inc; appointment", description: "Line1\nLine2 \\ end", location: "12 Main St, West Hempstead",
    now: Date.parse("2026-09-28T12:34:56.789Z") });
  assert.ok(ics.endsWith("\r\n"));
  assert.ok(!/[^\r]\n/.test(ics), "only CRLF line endings");
  const lines = ics.split("\r\n");
  for (const l of lines) assert.ok(new TextEncoder().encode(l).length <= 75, "folded: " + l);
  const unfolded = ics.replace(/\r\n /g, "");
  for (const want of ["BEGIN:VCALENDAR", "VERSION:2.0", "BEGIN:VEVENT", "UID:R-9-recX@whgemachs.org", "DTSTAMP:20260928T123456Z",
    "DTSTART:20261013T000000Z", "DTEND:20261013T010000Z", "SUMMARY:Kallah Gemach\\, Inc\\; appointment",
    "DESCRIPTION:Line1\\nLine2 \\\\ end", "LOCATION:12 Main St\\, West Hempstead", "END:VEVENT", "END:VCALENDAR"]) {
    assert.ok(unfolded.split("\r\n").includes(want), "missing " + want);
  }
  const long = X.buildIcs({ uid: "u", startMs: 0, title: "é".repeat(80), now: 0 });
  for (const l of long.split("\r\n")) assert.ok(new TextEncoder().encode(l).length <= 75);
  assert.equal(long.replace(/\r\n /g, "").split("\r\n").find(l => l.startsWith("SUMMARY:")), "SUMMARY:" + "é".repeat(80));
});

await t("v3 unit: contrast-picked header text + HTML email escaping", async () => {
  assert.equal(X.textColorFor("#1B3A4B"), "#FFFFFF");
  assert.equal(X.textColorFor("#F5E6A8"), "#111111");
  assert.equal(X.textColorFor("#FFFFFF"), "#111111");
  assert.ok(X.contrastRatio("#000000", "#FFFFFF") > 20.9);
  const html = X.buildEmailHtml({ name: `A&B <script>`, themeColor: "#F5E6A8", logoUrl: `https://assets/x/logo/1.png"onerror=`, phone: "1", email: "e@x.co" }, `Hi <b>you</b>\nline2 & "q"`);
  assert.ok(!html.includes("<script>") && !html.includes("<b>you"));
  assert.ok(html.includes("Hi &lt;b&gt;you&lt;/b&gt;<br>line2 &amp; &quot;q&quot;"));
  assert.ok(html.includes("A&amp;B &lt;script&gt;"));
  assert.ok(html.includes('src="https://assets/x/logo/1.png&quot;onerror="'));
  assert.ok(html.includes("background:#F5E6A8;color:#111111"));
  assert.ok(html.includes('<a href="mailto:e@x.co" style="color:#1B3A4B;">e@x.co</a>') && !html.includes("tel:"), "unusable phone left out; email is a mailto link");
  assert.ok(!/<link|<style|https?:\/\/(?!assets|whgemachs\.org)/i.test(html.replace(/src="[^"]*"/g, "")), "no external css/links");
  const noLogo = X.buildEmailHtml({ name: "x", logoUrl: "javascript:alert(1)" }, "m");
  assert.ok(!noLogo.includes("javascript:") && (noLogo.match(/<img/g) || []).length === 1, "unsafe gemach logo dropped (only the network bar logo remains)");
});

await t("email footer: contact links follow the gemach's Primary/Secondary contact; network bar on every email", async () => {
  const L = (href, label) => `<a href="${href}" style="color:#1B3A4B;">${label}</a>`;
  const base = { name: "Scher Chair & Table Gemach", phone: "516-659-7136", email: "m@example.com" };
  const foot = g => X.buildEmailHtml(g, "Hi", { signature: true });
  // Scher: WhatsApp then Text, no separate WhatsApp number → both on the phone; the number is shown once
  let h = foot({ ...base, primaryContact: "WhatsApp", secondaryContact: "Text" });
  assert.ok(h.includes(L("https://wa.me/15166597136", "WhatsApp 516-659-7136") + " · " + L("https://whgemachs.org/text/15166597136", "Text")), h);
  assert.ok(!h.includes("tel:") && !h.includes("mailto:"), "only the chosen methods");
  // Its own WhatsApp number wins; Email shows the address
  h = foot({ ...base, whatsapp: "(718) 986-7345", primaryContact: "WhatsApp", secondaryContact: "Email" });
  assert.ok(h.includes(L("https://wa.me/17189867345", "WhatsApp (718) 986-7345") + " · " + L("mailto:m@example.com", "m@example.com")));
  // Call then WhatsApp on the same phone
  h = foot({ ...base, primaryContact: "Call", secondaryContact: "WhatsApp" });
  assert.ok(h.includes(L("tel:+15166597136", "Call 516-659-7136") + " · " + L("https://wa.me/15166597136", "WhatsApp")));
  // Primary only
  h = foot({ ...base, primaryContact: "Text", secondaryContact: null });
  assert.ok(h.includes(L("https://whgemachs.org/text/15166597136", "Text 516-659-7136")) && !h.includes(" · <a"));
  // Nothing chosen → same fallback as the site: WhatsApp only with its own number, else Call, then Email
  h = foot(base);
  assert.ok(h.includes(L("tel:+15166597136", "Call 516-659-7136") + " · " + L("mailto:m@example.com", "m@example.com")) && !h.includes("wa.me"));
  // Chosen method with nothing to reach it by is skipped; international numbers keep their code
  h = foot({ name: "X", email: "m@example.com", primaryContact: "Text", secondaryContact: "Email" });
  assert.ok(!h.includes("/text/") && h.includes(L("mailto:m@example.com", "m@example.com")));
  // Bare-digit numbers are shown formatted; Gmail drops sms: links, so none are used
  h = foot({ name: "T", phone: "7189867345", primaryContact: "WhatsApp", secondaryContact: "Text" });
  assert.ok(h.includes(L("https://wa.me/17189867345", "WhatsApp 718-986-7345") + " · " + L("https://whgemachs.org/text/17189867345", "Text")) && !h.includes("sms:"), h);
  assert.ok(foot({ ...base, phone: "+972 52 123 4567", primaryContact: "Call" }).includes('href="tel:+972521234567"'));
  assert.deepEqual(X.contactActions({ ...base, primaryContact: "WhatsApp", secondaryContact: "Text" }).map(a => a.type), ["WhatsApp", "Text"]);
  for (const g of [base, { name: "Y" }]) for (const signature of [true, false]) {
    const b = X.buildEmailHtml(g, "Hi", { signature });
    assert.ok(b.includes('src="https://whgemachs.org/assets/brand/wh-gemachs-icon-180.png"'), "network logo");
    assert.ok(b.includes('<a href="https://whgemachs.org" style="color:#ffffff;text-decoration:none;"><span style="font-size:14px;font-weight:bold;color:#ffffff;">West Hempstead Gemachs</span>'), "network bar links to the site");
  }
});

/** Same decoding as the site (site.js W.decodeContact): reversed base64 of UTF-8 JSON. */
const decodeC = c => JSON.parse(Buffer.from(String(c).split("").reverse().join(""), "base64").toString("utf8"));

await t("contact: /public/contact/:slug returns the encoded contact; no plain email/phone in the response", async () => {
  const r = await call(`/public/contact/${A.slug}`);
  assert.equal(r.status, 200);
  const txt = await r.text();
  assert.ok(!/@|986|7345|example/.test(txt), "nothing a harvester could match: " + txt);
  const a = decodeC(JSON.parse(txt).c);
  assert.deepEqual(Object.keys(a).sort(), ["email", "phone", "primaryContact", "secondaryContact", "whatsapp"]);
  assert.equal(a.phone, "(718) 986-7345"); assert.match(a.email, /@example\.com$/);
  assert.equal(a.email, DB.Gemachs.find(x => x.id === A.id).fields.Email);
  assert.equal(decodeC((await (await call(`/public/contact/${C.slug}`)).json()).c).phone, "516-555-0000", "listing-only gemachs too");
  assert.equal((await call(`/public/contact/hidden-one`)).status, 404, "hidden gemach");
  assert.equal((await call(`/public/contact/nope`)).status, 404);
  assert.equal((await call(`/public/contact/..%2Fx`)).status, 404, "bad slug");
  const u = await call(`/public/contact/${B.slug}`, { headers: { Origin: "https://whgemachs.org" } });
  assert.equal(u.headers.get("Access-Control-Allow-Origin"), "https://whgemachs.org", "CORS like the other public routes");
  // non-ASCII survives the encoding
  assert.deepEqual(decodeC(X.encodeContact ? X.encodeContact({ n: "Bárry ✡" }) : (await import("../src/public.js")).encodeContact({ n: "Bárry ✡" })), { n: "Bárry ✡" });
});

await t("meta: /public/meta/:slug gives name, short text and logo for link previews; no contact details", async () => {
  setG(A.id, { "Tagline": "", "Description": "Line one.\n\n" + "word ".repeat(80) });
  const r = await call(`/public/meta/${A.slug}`);
  assert.equal(r.status, 200);
  const txt = await r.text(), m = JSON.parse(txt);
  assert.deepEqual(Object.keys(m).sort(), ["comingSoon", "description", "logoUrl", "name", "tagline"]);
  assert.equal(m.name, DB.Gemachs.find(x => x.id === A.id).fields.Name);
  assert.ok(m.description.startsWith("Line one. word") && m.description.length <= 200 && m.description.endsWith("…"), "description squashed to one line and shortened: " + m.description);
  assert.ok(!/@|986|7345/.test(txt), "no contact details");
  setG(A.id, { "Tagline": "Wheelchairs and more" });
  assert.equal((await (await call(`/public/meta/${C.slug}`)).json()).name, DB.Gemachs.find(x => x.id === C.id).fields.Name, "listing-only gemachs too");
  assert.equal((await call(`/public/meta/hidden-one`)).status, 404, "hidden gemach");
  assert.equal((await call(`/public/meta/nope`)).status, 404);
  assert.equal((await call(`/public/meta/..%2Fx`)).status, 404, "bad slug");
  const P = await import("../src/public.js");
  assert.equal(P.publicMeta({ name: "N", tagline: "T", logoUrl: "http://x/y.png" }).logoUrl, null, "only https logos");
  assert.equal(P.publicMeta({ name: "N", tagline: " T ", logoUrl: "https://x/y.png" }).description, "T");
});

await t("meta: ?item= adds a shared item listed on that gemach's page; anything else gives item: null", async () => {
  const ty = id => DB["Item Types"].find(x => x.id === id);
  ty("recTYPEA000000001").fields["R2 Photo URL"] = "https://pub.example/wh-medical/photos/1.jpg";
  ty("recTYPEA000000001").fields.Description = "Standard 18\" folding wheelchair.\n\nRemovable footrests.";
  ty("recTYPEA000000003").fields.Active = false;
  const m = await (await call(`/public/meta/${A.slug}?item=recTYPEA000000001`)).json();
  assert.equal(m.name, DB.Gemachs.find(x => x.id === A.id).fields.Name, "gemach details still there");
  assert.deepEqual(m.item, { id: "recTYPEA000000001", name: "Wheelchair", description: 'Standard 18" folding wheelchair. Removable footrests.', photoUrl: "https://pub.example/wh-medical/photos/1.jpg" });
  assert.equal((await (await call(`/public/meta/${A.slug}?item=recTYPEA000000002`)).json()).item.photoUrl, null, "no photo: null");
  assert.equal((await (await call(`/public/meta/${A.slug}?item=recTYPEA000000003`)).json()).item, null, "inactive item");
  assert.equal((await (await call(`/public/meta/${A.slug}?item=recTYPEB000000001`)).json()).item, null, "another gemach's item");
  assert.equal((await (await call(`/public/meta/${A.slug}?item=recNOSUCHITEM0001`)).json()).item, null, "missing item");
  assert.ok(!("item" in await (await call(`/public/meta/${A.slug}?item=bad`)).json()), "not an id: plain gemach answer");
  assert.equal((await call(`/public/meta/hidden-one?item=recTYPEA000000001`)).status, 404, "hidden gemach");
  ty("recTYPEA000000003").fields.Active = true;
});

await t("v3 public profile: new fields with defaults; Logo URL preferred", async () => {
  const d = await (await call(`/public/directory`)).json();
  const b = d.gemachs.find(g => g.slug === B.slug);
  assert.deepEqual({ themeColor: b.themeColor, accentColor: b.accentColor,
    depositRequired: b.depositRequired, depositInfo: b.depositInfo, gemachInfo: b.gemachInfo, requestStyle: b.requestStyle, eventLabel: b.eventLabel,
    pickupDaysBefore: b.pickupDaysBefore, returnDaysAfter: b.returnDaysAfter, shabbosAdjust: b.shabbosAdjust, logoUrl: b.logoUrl },
    { themeColor: "#1B3A4B", accentColor: null, depositRequired: false, depositInfo: null, gemachInfo: null,
      requestStyle: "Dates", eventLabel: "Event date", pickupDaysBefore: 1, returnDaysAfter: 1, shabbosAdjust: false, logoUrl: null });
  setG(B.id, { "Theme Color": "#abcdef", "Accent Color": "bad", "Pickup Days Before": 40, "Return Days After": 0, "Request Style": "Event",
    "Primary Contact": "Email", Logo: [{ url: "https://att/1.png" }], "Logo URL": "https://assets/other-gemach/logo/1.png" });
  const g = (await (await call(`/public/gemach/${B.slug}`)).json()).gemach;
  assert.equal(g.themeColor, "#ABCDEF"); assert.equal(g.accentColor, null);
  assert.equal(g.pickupDaysBefore, 14); assert.equal(g.returnDaysAfter, 0);
  assert.equal(g.requestStyle, "Event"); assert.ok(!("primaryContact" in g) && !("email" in g), "contact not in the page payload");
  assert.equal(decodeC((await (await call(`/public/contact/${B.slug}`)).json()).c).primaryContact, "Email");
  assert.equal(g.logoUrl, "https://assets/other-gemach/logo/1.png");
  assert.ok(!("logoUrlField" in g) && !("rawTemplates" in g));
});

// Gemach B: Event style (pickup 1 before / return 1 after, Shabbos adjust), deposit required
const E_SLUG = B.slug;
await t("v3 submit Event: server computes dates (ignores client), stores Event Date/Type/deposit", async () => {
  setG(B.id, { "Request Style": "Event", "Pickup Days Before": 1, "Return Days After": 1, "Shabbos Adjust": true, "Deposit Required": true, "Deposit Info": "$50 check" });
  // find a Sunday at least 7 days out
  let n = 7; while (new Date(plusDays(n) + "T12:00:00Z").getUTCDay() !== 0) n++;
  const sunday = plusDays(n), friday = plusDays(n - 2), monday = plusDays(n + 1);
  const noAck = await post(`/submit-request`, { gemach: E_SLUG, name: "Kal", phone: "5165551234", preferredContact: "WhatsApp", itemsRequested: ["recTYPEB000000001"], eventDate: sunday });
  assert.equal(noAck.status, 400); assert.match((await noAck.json()).error, /deposit/i);
  const r = await post(`/submit-request`, { gemach: E_SLUG, name: "Kal", phone: "5165551234", preferredContact: "WhatsApp", itemsRequested: ["recTYPEB000000001"], eventDate: sunday, depositAck: true,
    neededFrom: "2020-01-01", neededUntil: "2020-01-02", openEnded: true });
  assert.equal(r.status, 200);
  const f = DB.Requests.at(-1).fields;
  assert.equal(f["Event Date"], sunday);
  assert.equal(f["Needed From"], friday, "Shabbos pickup -> Friday");
  assert.equal(f["Needed Until"], monday);
  assert.equal(f["Open-ended duration"], false);
  assert.equal(f["Request Type"], "Loan");
  assert.equal(f["Deposit Acknowledged"], true);
  const mail = resendCalls().at(-1);
  assert.match(mail.text, new RegExp(`Event date: ${new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric", year: "numeric" }).format(new Date(sunday + "T00:00:00Z"))}`));
  assert.match(mail.text, /Deposit acknowledged: yes/);
  assert.ok(mail.html && mail.html.includes("<table"));
});

await t("v3 submit Event: missing / past / >2y / invalid event date -> 400", async () => {
  const base = { gemach: E_SLUG, name: "K", phone: "5165551234", preferredContact: "WhatsApp", itemsRequested: ["recTYPEB000000001"], depositAck: true };
  const before = DB.Requests.length;
  for (const eventDate of [undefined, plusDays(-1), plusDays(800), "2026-02-30", "10/18/2026"]) {
    const r = await post(`/submit-request`, { ...base, eventDate });
    assert.equal(r.status, 400, String(eventDate));
  }
  assert.equal((await post(`/submit-request`, { ...base, eventDate: todayNy })).status, 200, "today (NY) allowed");
  assert.equal(DB.Requests.length, before + 1);
});

await t("v3 submit Appointment: items optional, preferred times required, party size 1..20", async () => {
  setG(B.id, { "Request Style": "Appointment", "Deposit Required": false });
  const base = { gemach: E_SLUG, name: "Chana Levi", phone: "5165551111", email: "chana@example.com", preferredContact: "Email" };
  assert.equal((await post(`/submit-request`, { ...base })).status, 400, "preferred times required");
  assert.equal((await post(`/submit-request`, { ...base, preferredTimes: "x".repeat(1001) })).status, 400);
  for (const partySize of [0, 21, 2.5, "abc"]) assert.equal((await post(`/submit-request`, { ...base, preferredTimes: "Sun eve", partySize })).status, 400, String(partySize));
  assert.equal((await post(`/submit-request`, { ...base, preferredTimes: "Sun eve", itemsRequested: ["recTYPEA000000001"] })).status, 400, "foreign item still validated");
  assert.equal((await post(`/submit-request`, { ...base, preferredTimes: "Sun eve", eventDate: plusDays(-3) })).status, 400, "optional event date validated");
  const r = await post(`/submit-request`, { ...base, preferredTimes: "  Sun or Mon evening ", partySize: 3, eventDate: plusDays(30), itemsRequested: [] });
  assert.equal(r.status, 200);
  const f = DB.Requests.at(-1).fields;
  assert.equal(f["Request Type"], "Appointment");
  assert.equal(f["Preferred Times"], "Sun or Mon evening");
  assert.equal(f["Party Size"], 3);
  assert.equal(f["Event Date"], plusDays(30));
  assert.ok(!("Items Requested" in f) && !("Needed From" in f) && !("Needed Until" in f));
  const mail = resendCalls().filter(x => x.to[0] !== "chana@example.com").at(-1); // the borrower also gets a receipt
  assert.match(mail.subject, /New appointment request/);
  assert.match(mail.text, /^New appointment request — R-/);
  assert.match(mail.text, /Preferred times: Sun or Mon evening/);
  assert.match(mail.text, /Party size: 3/);
  globalThis.__apptReq = DB.Requests.at(-1);
});

await t("v3 submit Dates style unchanged (Request Type Loan, client dates kept)", async () => {
  const r = await post(`/submit-request`, { gemach: A.slug, name: "D", phone: "5165551234", preferredContact: "WhatsApp", itemsRequested: ["recTYPEA000000002"], neededFrom: "2027-05-01", neededUntil: "2027-05-09" });
  assert.equal(r.status, 200);
  const f = DB.Requests.at(-1).fields;
  assert.equal(f["Request Type"], "Loan"); assert.equal(f["Needed From"], "2027-05-01"); assert.equal(f["Needed Until"], "2027-05-09");
  assert.ok(!("Deposit Acknowledged" in f));
});

const tokenB = await sign({ email: "b@example.com", name: "Bee", role: "Manager", gemachs: [{ id: B.id, slug: B.slug, name: "Other" }] });
const jsonB = { ...auth(tokenB), "Content-Type": "application/json", "X-Gemach": B.slug };

await t("v3 GET /admin/requests: requestType, eventDate, preferredTimes, partySize, depositAcknowledged, appointmentAt", async () => {
  const d = await (await call(`/admin/requests`, { headers: jsonB })).json();
  const appt = d.find(x => x.id === globalThis.__apptReq.id);
  assert.equal(appt.requestType, "Appointment"); assert.equal(appt.preferredTimes, "Sun or Mon evening");
  assert.equal(appt.partySize, 3); assert.equal(appt.depositAcknowledged, false); assert.equal(appt.appointmentAt, null);
  assert.deepEqual(appt.itemNames, []);
  const ev = d.find(x => x.eventDate && x.requestType === "Loan");
  assert.ok(ev && ev.depositAcknowledged === true);
});

await t("v3 appointment confirm: requires appointmentAt; stores UTC; no reservations; email html + .ics", async () => {
  const id = globalThis.__apptReq.id;
  setG(B.id, { "Pickup Address": "5 Elm St, Apt 2", Phone: "516-555-2222", "Theme Color": "#1B3A4B" });
  const loansBefore = DB.Loans.length;
  for (const appointmentAt of [undefined, "2026-10-12", "2026-10-12T25:00", "2026-02-30T10:00", "2026-10-12 20:00"]) {
    const r = await call(`/admin/requests/${id}/confirm`, { method: "POST", headers: jsonB, body: JSON.stringify({ appointmentAt, message: "m", sendMessage: true }) });
    assert.equal(r.status, 400, String(appointmentAt));
  }
  const at = plusDays(10) + "T20:00";
  const r = await call(`/admin/requests/${id}/confirm`, { method: "POST", headers: jsonB, body: JSON.stringify({ appointmentAt: at, message: "Hi Chana, see you then.", sendMessage: true }) });
  assert.equal(r.status, 200);
  const d = await r.json();
  const expected = new Date(X.nyLocalToUtc(plusDays(10), "20:00")).toISOString();
  assert.equal(d.appointmentAt, expected);
  assert.deepEqual(d.reservations, []);
  assert.equal(DB.Loans.length, loansBefore, "no reservations for appointments");
  const f = DB.Requests.find(x => x.id === id).fields;
  assert.equal(f.Status, "Converted"); assert.equal(f["Appointment At"], expected);
  const mail = resendCalls().at(-1);
  assert.deepEqual(mail.to, ["chana@example.com"]);
  assert.match(mail.text, /^Hi Chana, see you then\.\n\n—\nOther Gemach/);
  assert.ok(mail.html.includes("Hi Chana, see you then."));
  assert.equal(mail.attachments.length, 1);
  assert.equal(mail.attachments[0].filename, "appointment.ics");
  const ics = Buffer.from(mail.attachments[0].content, "base64").toString("utf8").replace(/\r\n /g, "");
  assert.ok(ics.includes(`DTSTART:${expected.replace(/[-:]/g, "").replace(".000", "")}`));
  assert.ok(ics.includes("SUMMARY:Other Gemach appointment"));
  assert.ok(ics.includes("LOCATION:5 Elm St\\, Apt 2"));
  assert.match(ics, /UID:R-\d+-rec\w+@whgemachs\.org/);
  await Promise.allSettled(waits);
  const log = DB["tblC3PY7f5sXQDMJK"].at(-1).fields;
  assert.equal(log["Event Type"], "Request Confirmed");
  assert.match(log.Notes, /^Appointment \w{3}, \w{3} \d{1,2} at 8:00 PM$/);
});

await t("v3 GET /admin/appointments: upcoming + recent unvisited (past), sorted, scoped; visited ones drop off", async () => {
  DB.Requests.push(
    rec("recAPPTPAST000001", { "Request ID": "R-900", Name: "Past", "Request Type": "Appointment", Status: "Converted", "Appointment At": new Date(X.nyLocalToUtc(plusDays(-1), "10:00")).toISOString(), Gemach: [B.id], "Gemach Slug": [B.slug] }),
    rec("recAPPTOLD0000001", { "Request ID": "R-899", Name: "Old", "Request Type": "Appointment", Status: "Converted", "Appointment At": new Date(X.nyLocalToUtc(plusDays(-20), "10:00")).toISOString(), Gemach: [B.id], "Gemach Slug": [B.slug] }),
    rec("recAPPTDONE000001", { "Request ID": "R-898", Name: "Done", "Request Type": "Appointment", Status: "Converted", "Visit Outcome": "No-show", "Appointment At": new Date(X.nyLocalToUtc(plusDays(-2), "10:00")).toISOString(), Gemach: [B.id], "Gemach Slug": [B.slug] }),
    rec("recAPPTSOON00001", { "Request ID": "R-901", Name: "Soon", "Request Type": "Appointment", Status: "Converted", "Appointment At": new Date(X.nyLocalToUtc(plusDays(2), "10:00")).toISOString(), "Party Size": 2, Gemach: [B.id], "Gemach Slug": [B.slug] }),
    rec("recAPPTOTHER0001", { "Request ID": "R-902", Name: "OtherG", "Request Type": "Appointment", Status: "Converted", "Appointment At": new Date(X.nyLocalToUtc(plusDays(2), "11:00")).toISOString(), Gemach: [A.id], "Gemach Slug": [A.slug] }),
  );
  const d = await (await call(`/admin/appointments`, { headers: jsonB })).json();
  assert.deepEqual(d.map(x => x.name), ["Past", "Soon", "Chana Levi"]);
  assert.deepEqual(d.map(x => x.past), [true, false, false]);
  assert.deepEqual(Object.keys(d[1]).sort(), ["appointmentAt", "email", "eventDate", "id", "itemNames", "itemTypeIds", "items", "manageUrl", "name", "notes", "partySize", "past", "phone", "preferredContact", "requestId"].sort());
  assert.equal(d[1].partySize, 2);
});

// ─── Lending at the counter: appointment check-out, visits, walk-ins (checkout.js) ───
{
  const Bf = { Gemach: [B.id], "Gemach Slug": [B.slug] };
  DB["Item Types"].push(
    rec("recCOGOWNA0000001", { Name: "Navy gown – size 8", Description: "Beaded bodice, floor length.", "R2 Photo URL": "https://assets/sd-001.jpg", "More Photos": '["https://assets/sd-001b.jpg"]',
      Active: true, "Display Order": 1, Attributes: '{"Size":["8"],"Color":["Navy"]}', Items: ["recCOUNITA0000001"], ...Bf }),
    rec("recCOGOWNB0000001", { Name: "Gold gown – size 10", Active: true, "Display Order": 2, Items: ["recCOUNITB0000001"], ...Bf }),
    rec("recCOGOWNC0000001", { Name: "Black dress – size 6", Active: true, "Display Order": 3, Items: ["recCOUNITC0000001"], ...Bf }),
    rec("recCOCHAIRS000001", { Name: "Chairs", Active: true, Tracking: "Quantity", "Quantity Owned": 10, "Out of Service": 2, "Display Order": 4, ...Bf }),
    rec("recCOSHIRT0000001", { Name: "Sweatshirt", Active: true, Tracking: "Add-on", Price: 40, "Display Order": 5, ...Bf }),
    rec("recCOOFF000000001", { Name: "Retired gown", Active: false, "Display Order": 6, ...Bf }),
  );
  DB.Items.push(
    rec("recCOUNITA0000001", { "Item ID": "SD-001", "Item Type": ["recCOGOWNA0000001"], Active: true, Status: "Available", ...Bf }),
    rec("recCOUNITB0000001", { "Item ID": "SD-002", "Item Type": ["recCOGOWNB0000001"], Active: true, Status: "Available", ...Bf }),
    rec("recCOUNITC0000001", { "Item ID": "SD-003", "Item Type": ["recCOGOWNC0000001"], Active: true, Status: "Available", ...Bf }),
  );
  const at = d => new Date(X.nyLocalToUtc(plusDays(d), "19:00")).toISOString();
  DB.Requests.push(
    rec("recCOSALLY0000001", { "Request ID": "R-950", Name: "Sally Katz", Phone: "5165550101", Email: "sally@example.com", "Preferred Contact": "Email", "Request Type": "Appointment",
      Status: "Converted", "Appointment At": at(0), "Items Requested": ["recCOGOWNA0000001", "recCOGOWNB0000001"], "Event Date": plusDays(20), ...Bf }),
    rec("recCORIVKA0000001", { "Request ID": "R-951", Name: "Rivka", Phone: "5165550102", "Request Type": "Appointment", Status: "Converted", "Appointment At": at(3),
      "Items Requested": ["recCOGOWNB0000001"], ...Bf }),
    rec("recCOLOANREQ00001", { "Request ID": "R-952", Name: "Dates person", "Request Type": "Loan", Status: "New", ...Bf }),
  );
}
const postB = (path, body) => call(path, { method: "POST", headers: jsonB, body: JSON.stringify(body) });

await t("checkout options: active types with units, open loans, held-for-appointment hints, the request, usual loan length", async () => {
  setG(B.id, { "Default Loan Days": 21 });
  const r = await call(`/admin/checkout/options?request=recCOSALLY0000001`, { headers: jsonB });
  assert.equal(r.status, 200);
  const d = await r.json();
  assert.equal(d.defaultLoanDays, 21);
  assert.equal(d.today, todayNy);
  const byId = Object.fromEntries(d.types.map(x => [x.id, x]));
  assert.ok(!byId.recCOOFF000000001, "inactive types left out");
  assert.ok(!byId.recTYPEA000000001, "other gemach's types left out");
  assert.deepEqual(byId.recCOGOWNA0000001.units, [{ id: "recCOUNITA0000001", itemId: "SD-001", needsRepair: false }]);
  assert.equal(byId.recCOGOWNA0000001.tracking, "Units");
  assert.equal(byId.recCOCHAIRS000001.tracking, "Quantity"); assert.equal(byId.recCOCHAIRS000001.lendable, 8);
  assert.equal(byId.recCOSHIRT0000001.tracking, "Add-on"); assert.equal(byId.recCOSHIRT0000001.price, 40);
  assert.deepEqual(byId.recCOGOWNB0000001.held.map(h => h.name), ["Rivka"], "Rivka's appointment holds gown B");
  assert.deepEqual(byId.recCOGOWNA0000001.held, [], "Sally's own appointment isn't a hold");
  assert.equal(d.request.name, "Sally Katz");
  assert.deepEqual(d.request.itemTypeIds, ["recCOGOWNA0000001", "recCOGOWNB0000001"]);
  assert.match(d.request.manageUrl, /\/r\/recCOSALLY0000001\./);
  const r2 = await call(`/admin/checkout/options?request=recREQA0000000001`, { headers: jsonB });
  assert.equal(r2.status, 404, "another gemach's request");
});

await t("appointments list: each requested item with photo(s), description, filter values, rack number, on-loan status", async () => {
  setG(B.id, { "Item Attributes": JSON.stringify([{ name: "Size", values: ["8", "10"] }, { name: "Color", values: ["Navy", "Gold"] }]) });
  const d = await (await call(`/admin/appointments`, { headers: jsonB })).json();
  const sally = d.find(a => a.id === "recCOSALLY0000001");
  assert.deepEqual(sally.items.map(i => i.name), ["Navy gown – size 8", "Gold gown – size 10"]);
  const a = sally.items[0];
  assert.equal(a.description, "Beaded bodice, floor length.");
  assert.equal(a.photo, "https://assets/sd-001.jpg");
  assert.deepEqual(a.photos, ["https://assets/sd-001.jpg", "https://assets/sd-001b.jpg"]);
  assert.deepEqual(a.attributes, { Size: ["8"], Color: ["Navy"] });
  assert.deepEqual(a.units, ["SD-001"]);
  assert.deepEqual(a.out, []);
  assert.equal(sally.items[1].description, null);
  assert.equal(sally.items[1].photo, null);
});

await t("checkout: validation (items, units, counts, due date, request type)", async () => {
  const loansBefore = DB.Loans.length;
  const bad = async (body, status, re, id = "recCOSALLY0000001") => {
    const r = await postB(`/admin/requests/${id}/checkout`, body);
    assert.equal(r.status, status, JSON.stringify(body));
    if (re) assert.match((await r.json()).error, re);
  };
  await bad({ items: [] }, 400, /at least one/);
  await bad({ items: [{ itemTypeId: "recCOGOWNA0000001" }] }, 400, /Choose which/);
  await bad({ items: [{ itemTypeId: "recCOGOWNA0000001", itemId: "recCOUNITB0000001" }] }, 404, /wasn't found/);
  await bad({ items: [{ itemTypeId: "recTYPEA000000001", itemId: "recITEMA000000001" }] }, 404, /isn't in this gemach/);
  await bad({ items: [{ itemTypeId: "recCOCHAIRS000001", quantity: 9 }] }, 400, /8 or fewer/);
  await bad({ items: [{ itemTypeId: "recCOCHAIRS000001", quantity: 0 }] }, 400, /1 or more/);
  await bad({ items: [{ itemTypeId: "recCOCHAIRS000001", quantity: 1 }, { itemTypeId: "recCOCHAIRS000001", quantity: 1 }] }, 400, /twice/);
  await bad({ items: [{ itemTypeId: "recCOGOWNA0000001", itemId: "recCOUNITA0000001" }, { itemTypeId: "recCOGOWNA0000001", itemId: "recCOUNITA0000001" }] }, 400, /twice/);
  await bad({ items: [{ itemTypeId: "recCOGOWNA0000001", itemId: "recCOUNITA0000001" }], dueBack: plusDays(-1) }, 400, /past/);
  await bad({ items: [{ itemTypeId: "recCOGOWNA0000001", itemId: "recCOUNITA0000001" }], dueBack: "2026-02-30" }, 400, /valid/);
  await bad({ items: Array.from({ length: 21 }, () => ({ itemTypeId: "recCOCHAIRS000001" })) }, 400, /more than 20/);
  await bad({ items: [{ itemTypeId: "recCOGOWNA0000001", itemId: "recCOUNITA0000001" }] }, 400, /appointment requests/, "recCOLOANREQ00001");
  assert.equal(DB.Loans.length, loansBefore, "nothing written");
});

await t("checkout: lends what was taken (incl. an extra dress), add-on handed over, request marked, History + email", async () => {
  const due = plusDays(14);
  const r = await postB(`/admin/requests/recCOSALLY0000001/checkout`, {
    items: [
      { itemTypeId: "recCOGOWNA0000001", itemId: "recCOUNITA0000001" },
      { itemTypeId: "recCOGOWNC0000001", itemId: "recCOUNITC0000001" },
      { itemTypeId: "recCOCHAIRS000001", quantity: 3 },
      { itemTypeId: "recCOSHIRT0000001", quantity: 2 },
    ],
    dueBack: due, message: "Hi Sally, enjoy the simcha!", sendMessage: true,
  });
  assert.equal(r.status, 200);
  const d = await r.json();
  assert.equal(d.loans.length, 4);
  const loans = d.loans.map(l => DB.Loans.find(x => x.id === l.id).fields);
  for (const f of loans) {
    assert.deepEqual(f["Source Request"], ["recCOSALLY0000001"]);
    assert.equal(f["Date Borrowed"], todayNy);
    assert.match(f["Loan ID"], /^L-\d{3,}$/);
  }
  assert.equal(new Set(loans.map(f => f["Loan ID"])).size, 4, "distinct loan ids");
  assert.equal(loans[0].Status, "Active"); assert.deepEqual(loans[0].Item, ["recCOUNITA0000001"]); assert.deepEqual(loans[0]["Item to Reserve"], ["recCOGOWNA0000001"]);
  assert.equal(loans[0]["Expected Return"], due);
  assert.equal(loans[2].Status, "Active"); assert.equal(loans[2].Quantity, 3); assert.equal(loans[2].Item, undefined);
  assert.equal(loans[3].Status, "Returned"); assert.equal(loans[3].Quantity, 2); assert.equal(loans[3]["Date Returned"], todayNy);
  const req = DB.Requests.find(x => x.id === "recCOSALLY0000001").fields;
  assert.equal(req.Status, "Converted"); assert.equal(req["Visit Outcome"], "Checked out"); assert.ok(req["Visited At"]);
  await Promise.allSettled(waits);
  const log = DB["tblC3PY7f5sXQDMJK"].filter(x => x.fields["Loan ID"] === "R-950").at(-1).fields;
  assert.equal(log["Event Type"], "Checked Out");
  assert.match(log.Notes, /4 items out; added: Black dress – size 6, Chairs × 3, Sweatshirt × 2; not taken: Gold gown – size 10; due back /);
  assert.ok(DB["tblC3PY7f5sXQDMJK"].some(x => x.fields["Event Type"] === "Add-on Handed Over" && /Checked out at appointment R-950/.test(x.fields.Notes || "")));
  const mail = resendCalls().at(-1);
  assert.deepEqual(mail.to, ["sally@example.com"]);
  assert.match(mail.text, /^Hi Sally, enjoy the simcha!/);
  // Done visits leave the appointments list; a second check-out is refused.
  const appts = await (await call(`/admin/appointments`, { headers: jsonB })).json();
  assert.ok(!appts.some(a => a.id === "recCOSALLY0000001"));
  const again = await postB(`/admin/requests/recCOSALLY0000001/checkout`, { items: [{ itemTypeId: "recCOGOWNB0000001", itemId: "recCOUNITB0000001" }] });
  assert.equal(again.status, 409);
});

await t("checkout: the borrower's manage link shows what she borrowed (no cancel), and her loans are in Loans", async () => {
  const opt = await (await call(`/admin/checkout/options?request=recCOSALLY0000001`, { headers: jsonB })).json();
  const token = opt.request.manageUrl.split("/r/")[1];
  const m = await (await call(`/public/manage/${token}`)).json();
  assert.equal(m.request.status, "out");
  assert.equal(m.request.visitOutcome, "Checked out");
  assert.equal(m.can.cancel, false);
  assert.equal(m.can.readyToReturn, true);
  assert.deepEqual(m.loans.filter(l => l.status === "Active").map(l => l.itemName).sort(), ["Black dress – size 6", "Chairs", "Navy gown – size 8"]);
  const loans = await (await call(`/admin/loans`, { headers: jsonB })).json();
  const mine = loans.filter(l => l.borrowerName === "Sally Katz");
  assert.equal(mine.length, 3);
  assert.ok(mine.every(l => l.manageUrl && l.manageUrl.includes("recCOSALLY0000001")));
  assert.ok(mine.some(l => l.itemId === "SD-001" && l.itemTypeName === "Navy gown – size 8"));
  // Another appointment that wants the navy gown sees it's out with Sally until the due date.
  DB.Requests.push(rec("recCOTOVA00000001", { "Request ID": "R-953", Name: "Tova", "Request Type": "Appointment", Status: "Converted",
    "Appointment At": new Date(X.nyLocalToUtc(plusDays(5), "19:00")).toISOString(), "Items Requested": ["recCOGOWNA0000001"], Gemach: [B.id], "Gemach Slug": [B.slug] }));
  const appts = await (await call(`/admin/appointments`, { headers: jsonB })).json();
  assert.deepEqual(appts.find(x => x.id === "recCOTOVA00000001").items[0].out, [{ itemId: "SD-001", borrower: "Sally Katz", dueBack: plusDays(14) }]);
  DB.Requests.splice(DB.Requests.findIndex(x => x.id === "recCOTOVA00000001"), 1);
  // The options now show SD-001 as out (an Active booking on that unit).
  const gA = opt.types.find(x => x.id === "recCOGOWNA0000001");
  assert.ok(gA.bookings.some(b => b.status === "Active" && b.unitId === "recCOUNITA0000001" && b.borrower === "Sally Katz"));
  // Each booking carries its loan's record id (the Edit sheet leaves the booking's own loans out of the free count).
  assert.ok(gA.bookings.every(b => /^rec/.test(b.loanId)), "bookings carry loanId");
});

await t("visit: nothing borrowed / no-show close the appointment; validation", async () => {
  const bad = await postB(`/admin/requests/recCORIVKA0000001/visit`, { outcome: "maybe" });
  assert.equal(bad.status, 400);
  assert.equal((await postB(`/admin/requests/recCOLOANREQ00001/visit`, { outcome: "nothing" })).status, 400);
  assert.equal((await postB(`/admin/requests/recCOSALLY0000001/visit`, { outcome: "noshow" })).status, 409, "already checked out");
  const r = await postB(`/admin/requests/recCORIVKA0000001/visit`, { outcome: "noshow" });
  assert.equal(r.status, 200);
  assert.equal(DB.Requests.find(x => x.id === "recCORIVKA0000001").fields["Visit Outcome"], "No-show");
  const appts = await (await call(`/admin/appointments`, { headers: jsonB })).json();
  assert.ok(!appts.some(a => a.id === "recCORIVKA0000001"));
  const opt = await (await call(`/admin/checkout/options`, { headers: jsonB })).json();
  assert.deepEqual(opt.types.find(x => x.id === "recCOGOWNB0000001").held, [], "no hold once the visit is closed");
  await Promise.allSettled(waits);
  const log = DB["tblC3PY7f5sXQDMJK"].at(-1).fields;
  assert.equal(log["Event Type"], "Visit Closed"); assert.equal(log.Notes, "No-show");
  const token = (await (await call(`/admin/checkout/options?request=recCORIVKA0000001`, { headers: jsonB })).json()).request.manageUrl.split("/r/")[1];
  const m = await (await call(`/public/manage/${token}`)).json();
  assert.equal(m.request.status, "closed"); assert.equal(m.can.cancel, false);
});

await t("walk-in loan: borrower details checked; unit already out refused; creates borrower + loans without a request", async () => {
  const bad = async (body, re) => { const r = await postB(`/admin/loans`, body); assert.equal(r.status, 400, JSON.stringify(body)); assert.match((await r.json()).error, re); };
  const items = [{ itemTypeId: "recCOGOWNB0000001", itemId: "recCOUNITB0000001" }];
  await bad({ borrower: { phone: "5165550199" }, items }, /name/);
  await bad({ borrower: { name: "Leah" }, items }, /phone number or email/);
  await bad({ borrower: { name: "Leah", email: "nope" }, items }, /email/);
  await bad({ borrower: { name: "Leah", phone: "5165550199", city: "Teaneck", state: "ZZ" }, items }, /state/);
  await bad({ borrower: { name: "Leah", phone: "5165550199", city: "x".repeat(101) }, items }, /city/);
  const out = await postB(`/admin/loans`, { borrower: { name: "Leah", phone: "5165550199" }, items: [{ itemTypeId: "recCOGOWNA0000001", itemId: "recCOUNITA0000001" }] });
  assert.equal(out.status, 409);
  assert.match((await out.json()).error, /SD-001 .* already out on loan/);
  const r = await postB(`/admin/loans`, { borrower: { name: "Leah Gold", phone: "516-555-0199", preferredContact: "WhatsApp", city: "  Teaneck ", state: "nj" }, items, dueBack: plusDays(7), notes: "Walked in Sunday" });
  assert.equal(r.status, 200);
  const d = await r.json();
  const f = DB.Loans.find(x => x.id === d.loans[0].id).fields;
  assert.equal(f.Status, "Active"); assert.equal(f["Source Request"], undefined); assert.equal(f.Notes, "Walked in Sunday");
  assert.equal(f["Expected Return"], plusDays(7));
  const bor = DB.Borrowers.find(x => x.id === f.Borrower[0]).fields;
  assert.equal(bor.Name, "Leah Gold"); assert.equal(bor["Preferred Contact"], "WhatsApp");
  assert.deepEqual([bor.City, bor.State], ["Teaneck", "NJ"], "city + state saved on the borrower (optional for admins)");
  const list = await (await call(`/admin/loans`, { headers: jsonB })).json();
  const mine = list.find(l => l.id === d.loans[0].id);
  assert.deepEqual([mine.borrowerCity, mine.borrowerState], ["Teaneck", "NJ"]);
});

await t("walk-in loan: 20 items at once stays well inside D1's 50-queries-per-request limit", async () => {
  const Bf = { Gemach: [B.id], "Gemach Slug": [B.slug] };
  const items = [];
  for (let i = 0; i < 20; i++) {
    const n = String(i).padStart(2, "0");
    DB["Item Types"].push(rec(`recCOBULKTYPE00${n}`, { Name: `Bulk ${n}`, Active: true, ...Bf }));
    DB.Items.push(rec(`recCOBULKUNIT00${n}`, { "Item ID": `BK-0${n}`, "Item Type": [`recCOBULKTYPE00${n}`], Active: true, Status: "Available", ...Bf }));
    items.push({ itemTypeId: `recCOBULKTYPE00${n}`, itemId: `recCOBULKUNIT00${n}` });
  }
  const before = DB.Loans.length;
  const r = await postB(`/admin/loans`, { borrower: { name: "Big Order", email: "big@example.com" }, items });
  assert.equal(r.status, 200);
  assert.equal(DB.Loans.length, before + 20);
  await Promise.allSettled(waits);
  assert.equal(DB["tblC3PY7f5sXQDMJK"].filter(x => x.fields.Borrower === "Big Order").length, 20, "one History row per loan");
  assert.ok(d1Queries <= 30, `used ${d1Queries} queries`);
});

// ─── Pre-launch guards (Oct 13, 2026): state checks, one-write confirm/cancel, NY "today" ──────────────
// d1Queries is reset by call(); awaiting waits afterwards adds the background work (History, cache) to it.
const bgQueries = async () => { await Promise.allSettled(waits); return d1Queries; };

await t("guards: confirming a 15-item request and the borrower cancelling it each stay under 50 D1 queries", async () => {
  const Bf = { Gemach: [B.id], "Gemach Slug": [B.slug] };
  const ids = [];
  for (let i = 0; i < 15; i++) {
    const n = String(i).padStart(2, "0");
    DB["Item Types"].push(rec(`recGDBULKTYPE00${n}`, { Name: `Gown ${n}`, Active: true, ...Bf }));
    ids.push(`recGDBULKTYPE00${n}`);
  }
  DB.Requests.push(rec("recREQGUARDBULK01", { "Request ID": "R-950", Name: "Many Gowns", Phone: "5165550950", Status: "New", "Items Requested": ids,
    "Needed From": "2027-03-01", "Needed Until": "2027-03-05", ...Bf }));
  const before = DB.Loans.length;
  const r = await postB(`/admin/requests/recREQGUARDBULK01/confirm`, {});
  assert.equal(r.status, 200, await r.clone().text());
  assert.equal((await r.json()).reservations.length, 15);
  const used = await bgQueries();
  assert.ok(used <= 50, `confirm used ${used} queries`);
  const made = DB.Loans.slice(before);
  assert.equal(made.length, 15);
  assert.equal(new Set(made.map(l => l.fields["Loan ID"])).size, 15, "distinct Loan IDs");
  assert.equal(DB["tblC3PY7f5sXQDMJK"].filter(x => x.fields.Borrower === "Many Gowns" && x.fields["Event Type"] === "Item Reserved").length, 15);

  const res = await (await call("/admin/reservations", { headers: jsonB })).json();
  const url = res.find(x => x.id === made[0].id).manageUrl;
  const c = await call(`/public/manage/${url.split("/r/")[1]}/cancel`, { method: "POST", body: "{}" });
  assert.equal(c.status, 200, await c.clone().text());
  const used2 = await bgQueries();
  assert.ok(used2 <= 50, `cancel used ${used2} queries`);
  assert.ok(made.every(l => l.fields.Status === "Cancelled"));
  assert.equal(DB.Requests.find(x => x.id === "recREQGUARDBULK01").fields.Status, "Cancelled");
});

await t("guards: confirm / decline only while the request is New (cancelled by the borrower → 409, nothing reserved)", async () => {
  const Bf = { Gemach: [B.id], "Gemach Slug": [B.slug] };
  DB.Requests.push(rec("recREQGUARDCANC01", { "Request ID": "R-951", Name: "Changed Mind", Status: "Cancelled", "Items Requested": ["recTYPEB000000001"], ...Bf }));
  const before = DB.Loans.length;
  const r = await postB(`/admin/requests/recREQGUARDCANC01/confirm`, {});
  assert.equal(r.status, 409);
  assert.match((await r.json()).error, /cancelled by the borrower/);
  assert.equal((await postB(`/admin/requests/recREQGUARDCANC01/decline`, {})).status, 409);
  assert.equal(DB.Loans.length, before);
  assert.equal(DB.Requests.find(x => x.id === "recREQGUARDCANC01").fields.Status, "Cancelled");
  // appointment requests too
  DB.Requests.push(rec("recREQGUARDAPPT01", { "Request ID": "R-952", Name: "Late Appt", Status: "Declined", "Request Type": "Appointment", ...Bf }));
  assert.equal((await postB(`/admin/requests/recREQGUARDAPPT01/confirm`, { appointmentAt: "2027-03-01T10:00" })).status, 409);
  // two confirms at once: one wins, the other gets 409, one set of reservations
  DB.Requests.push(rec("recREQGUARDTWIC01", { "Request ID": "R-953", Name: "Double Tap", Status: "New", "Items Requested": ["recTYPEB000000001"], "Needed From": "2027-04-01", ...Bf }));
  const before2 = DB.Loans.length;
  const [a, b] = await Promise.all([postB(`/admin/requests/recREQGUARDTWIC01/confirm`, {}), postB(`/admin/requests/recREQGUARDTWIC01/confirm`, {})]);
  assert.deepEqual([a.status, b.status].sort(), [200, 409]); // atomic
  assert.equal(DB.Loans.length, before2 + 1);
});

await t("partial confirm: a request with one free and one taken item → confirm the free one, note the other, one combined message", async () => {
  const Bf = { Gemach: [B.id], "Gemach Slug": [B.slug] };
  DB["Item Types"].push(
    rec("recPCTYPEFREE0001", { Name: "Navy gown – size 8", Active: true, ...Bf }),
    rec("recPCTYPETAKEN001", { Name: "Gold gown – size 10", Active: true, ...Bf }));
  DB.Items.push(
    rec("recPCUNITFREE0001", { "Item ID": "PC-001", "Item Type": ["recPCTYPEFREE0001"], Active: true, Status: "Available", ...Bf }),
    rec("recPCUNITTAKEN001", { "Item ID": "PC-002", "Item Type": ["recPCTYPETAKEN001"], Active: true, Status: "Available", ...Bf }));
  // the gold gown is reserved for someone else over those dates
  DB.Loans.push(rec("recPCLOANTAKEN001", { "Loan ID": "L-9901", Status: "Reserved", "Item to Reserve": ["recPCTYPETAKEN001"],
    "Reservation Start": "2027-05-01", "Reservation End": "2027-05-10", ...Bf }));
  DB.Requests.push(rec("recPCREQ000000001", { "Request ID": "R-960", Name: "Two Gowns", Phone: "5165550960", Email: "two@example.com", Status: "New",
    "Items Requested": ["recPCTYPEFREE0001", "recPCTYPETAKEN001"], "Needed From": "2027-05-03", "Needed Until": "2027-05-06", ...Bf }));

  // The admin list says which item is free for those dates (numbered units too).
  const list = await (await call("/admin/requests", { headers: jsonB })).json();
  const row = list.find(x => x.id === "recPCREQ000000001");
  assert.equal(row.items.find(i => i.id === "recPCTYPEFREE0001").availability.status, "ok");
  const taken = row.items.find(i => i.id === "recPCTYPETAKEN001").availability;
  assert.equal(taken.status, "none"); assert.equal(taken.backBy, "2027-05-10");

  // Unticking everything is refused (decline the request instead); nothing changed.
  const none = await postB(`/admin/requests/recPCREQ000000001/confirm`, { items: [
    { itemTypeId: "recPCTYPEFREE0001", confirm: false }, { itemTypeId: "recPCTYPETAKEN001", confirm: false }] });
  assert.equal(none.status, 400);
  assert.equal(DB.Requests.find(x => x.id === "recPCREQ000000001").fields.Status, "New");

  const before = DB.Loans.length;
  const r = await postB(`/admin/requests/recPCREQ000000001/confirm`, { message: "Hi Two, Navy is yours; gold isn't.", sendMessage: true,
    items: [{ itemTypeId: "recPCTYPETAKEN001", confirm: false, note: "Try size 12 instead" }] });
  assert.equal(r.status, 200, await r.clone().text());
  const out = await r.json();
  assert.equal(out.reservations.length, 1);
  assert.deepEqual(out.declined, [{ id: "recPCTYPETAKEN001", name: "Gold gown – size 10", note: "Try size 12 instead" }]);
  assert.equal(DB.Loans.length, before + 1, "only the confirmed item gets a reservation");
  assert.deepEqual(DB.Loans.at(-1).fields["Item to Reserve"], ["recPCTYPEFREE0001"]);
  const reqRec = DB.Requests.find(x => x.id === "recPCREQ000000001");
  assert.equal(reqRec.fields.Status, "Converted");
  assert.deepEqual(JSON.parse(reqRec.fields["Declined Items"]), { recPCTYPETAKEN001: "Try size 12 instead" });
  await Promise.allSettled(waits);
  const ev = DB["tblC3PY7f5sXQDMJK"].filter(l => l.fields["Event Type"] === "Request Confirmed" && l.fields.Borrower === "Two Gowns");
  assert.equal(ev.length, 1);
  assert.match(ev[0].fields.Notes || "", /Not available: Gold gown – size 10 \(Try size 12 instead\)/);

  // The borrower's manage page: partly confirmed, the other item "unavailable" with the note.
  const url = (await (await call("/admin/reservations", { headers: jsonB })).json()).find(x => x.id === out.reservations[0].id).manageUrl;
  const m = await (await call(`/public/manage/${url.split("/r/")[1]}`)).json();
  assert.equal(m.request.status, "confirmed");
  const mi = Object.fromEntries(m.request.items.map(i => [i.name, i]));
  assert.equal(mi["Gold gown – size 10"].unavailable, true);
  assert.equal(mi["Gold gown – size 10"].note, "Try size 12 instead");
  assert.equal(mi["Navy gown – size 8"].unavailable, undefined);
  assert.equal(m.loans.length, 1);
  assert.ok(!/two@example|5165550960/.test(JSON.stringify(m)), "no borrower contact on the manage page");

  // Confirming again is refused (claimed once), and a request with no decisions still confirms everything.
  assert.equal((await postB(`/admin/requests/recPCREQ000000001/confirm`, {})).status, 409);
  DB.Requests.push(rec("recPCREQ000000002", { "Request ID": "R-961", Name: "All Of It", Status: "New", "Items Requested": ["recPCTYPEFREE0001", "recPCTYPETAKEN001"], ...Bf }));
  const all = await (await postB(`/admin/requests/recPCREQ000000002/confirm`, {})).json();
  assert.equal(all.reservations.length, 2); assert.equal(all.declined, undefined);
  assert.equal(DB.Requests.find(x => x.id === "recPCREQ000000002").fields["Declined Items"], undefined);
});

await t("reservations: double-booked items carry clash (who else has them, how many promised)", async () => {
  const Bf = { Gemach: [B.id], "Gemach Slug": [B.slug] };
  const types = [
    rec("recDBLTYPECLOTH01", { Name: "Taupe Round", Active: true, Tracking: "Quantity", "Quantity Owned": 12, ...Bf }),
    rec("recDBLTYPEGOWN001", { Name: "Gown D", Active: true, ...Bf }),
    rec("recDBLTYPEADDON01", { Name: "Sweatshirt", Active: true, Tracking: "Add-on", ...Bf }),
  ];
  const units = [rec("recDBLUNITGOWN001", { "Item ID": "GD-001", "Item Type": ["recDBLTYPEGOWN001"], Active: true, ...Bf })];
  const people = [rec("recDBLBORROWER001", { Name: "Sisterhood", ...Bf }), rec("recDBLBORROWER002", { Name: "Chaya", ...Bf })];
  const reqs = [rec("recDBLREQUEST0002", { "Request ID": "R-911", Name: "Chaya", Status: "Converted", ...Bf })];
  const loan = (id, who, f) => rec(id, { Borrower: [who], ...Bf, ...f });
  const loans = [
    // Tablecloths: 12 owned, 12 + 12 promised over Aug 12–16 → both double-booked; the Aug 25 one is fine.
    loan("recDBLLOAN0000001", "recDBLBORROWER001", { "Loan ID": "L-971", Status: "Reserved", "Item to Reserve": ["recDBLTYPECLOTH01"], Quantity: 12, "Reservation Start": "2027-08-12", "Reservation End": "2027-08-18" }),
    loan("recDBLLOAN0000002", "recDBLBORROWER002", { "Loan ID": "L-972", Status: "Reserved", "Item to Reserve": ["recDBLTYPECLOTH01"], Quantity: 12, "Reservation Start": "2027-08-12", "Reservation End": "2027-08-16", "Source Request": ["recDBLREQUEST0002"] }),
    loan("recDBLLOAN0000003", "recDBLBORROWER002", { "Loan ID": "L-973", Status: "Reserved", "Item to Reserve": ["recDBLTYPECLOTH01"], Quantity: 12, "Reservation Start": "2027-08-25", "Reservation End": "2027-08-27" }),
    // A cancelled one never counts.
    loan("recDBLLOAN0000004", "recDBLBORROWER002", { "Loan ID": "L-974", Status: "Cancelled", "Item to Reserve": ["recDBLTYPECLOTH01"], Quantity: 12, "Reservation Start": "2027-08-25", "Reservation End": "2027-08-27" }),
    // One gown, out on loan with no due date (open-ended) → the reservation for it clashes.
    loan("recDBLLOAN0000005", "recDBLBORROWER002", { "Loan ID": "L-975", Status: "Active", Item: ["recDBLUNITGOWN001"], "Date Borrowed": "2027-01-01" }),
    loan("recDBLLOAN0000006", "recDBLBORROWER001", { "Loan ID": "L-976", Status: "Reserved", "Item to Reserve": ["recDBLTYPEGOWN001"], "Reservation Start": "2027-09-01", "Reservation End": "2027-09-03" }),
    // Add-ons are never double-booked.
    loan("recDBLLOAN0000007", "recDBLBORROWER001", { "Loan ID": "L-977", Status: "Reserved", "Item to Reserve": ["recDBLTYPEADDON01"], Quantity: 400, "Reservation Start": "2027-08-12" }),
  ];
  DB["Item Types"].push(...types); DB.Items.push(...units); DB.Borrowers.push(...people); DB.Requests.push(...reqs); DB.Loans.push(...loans);
  try {
    const rows = await (await call(`/admin/reservations`, { headers: jsonB })).json();
    const row = id => rows.find(r => r.id === id);
    const a = row("recDBLLOAN0000001").clash;
    assert.equal(a.cap, 12); assert.equal(a.booked, 24);
    assert.deepEqual(a.others, [{ id: "recDBLLOAN0000002", loanId: "L-972", status: "Reserved", borrower: "Chaya", requestId: "R-911", from: "2027-08-12", to: "2027-08-16", quantity: 12 }]);
    assert.equal(row("recDBLLOAN0000002").clash.others[0].borrower, "Sisterhood", "flagged on both sides");
    assert.equal(row("recDBLLOAN0000003").clash, null, "later dates are free");
    const gown = row("recDBLLOAN0000006").clash;
    assert.equal(gown.cap, 1); assert.equal(gown.others[0].status, "Active"); assert.equal(gown.others[0].to, null, "open-ended loan");
    assert.equal(row("recDBLLOAN0000007").clash, null, "add-on");
  } finally {
    const drop = (tbl, xs) => xs.forEach(x => DB[tbl].splice(DB[tbl].indexOf(x), 1));
    drop("Item Types", types); drop("Items", units); drop("Borrowers", people); drop("Requests", reqs); drop("Loans", loans);
  }
});

await t("guards: pickup / return / cancel check the loan's state; unit pickups get a due date", async () => {
  const Bf = { Gemach: [B.id], "Gemach Slug": [B.slug] };
  DB["Item Types"].push(rec("recGUARDTYPEU0001", { Name: "Guard Chair", Active: true, ...Bf }), rec("recGUARDTYPEU0002", { Name: "Other Thing", Active: true, ...Bf }),
    rec("recGUARDTYPEQ0001", { Name: "Guard Tables", Active: true, Tracking: "Quantity", "Quantity Owned": 10, ...Bf }));
  DB.Items.push(rec("recGUARDUNIT00001", { "Item ID": "GC-001", "Item Type": ["recGUARDTYPEU0001"], Active: true, Status: "Available", ...Bf }),
    rec("recGUARDUNIT00002", { "Item ID": "OT-001", "Item Type": ["recGUARDTYPEU0002"], Active: true, Status: "Available", ...Bf }));
  DB.Borrowers.push(rec("recGUARDBORROW001", { Name: "Guard Person", ...Bf }));
  const loan = (id, f) => rec(id, { Borrower: ["recGUARDBORROW001"], ...Bf, ...f });
  DB.Loans.push(
    loan("recGUARDLOANRES01", { "Loan ID": "L-960", Status: "Reserved", "Item to Reserve": ["recGUARDTYPEU0001"], "Reservation Start": "2027-05-01", "Reservation End": "2027-05-20" }),
    loan("recGUARDLOANCAN01", { "Loan ID": "L-961", Status: "Cancelled", "Item to Reserve": ["recGUARDTYPEU0001"] }),
    loan("recGUARDLOANQTY01", { "Loan ID": "L-962", Status: "Active", "Item to Reserve": ["recGUARDTYPEQ0001"], Quantity: 4, "Date Borrowed": "2027-01-01" }),
  );
  const L = id => DB.Loans.find(x => x.id === id).fields;
  // wrong unit type → 400; cancelled loan can't be picked up → 409
  assert.equal((await postB(`/admin/loans/recGUARDLOANRES01/pickup`, { itemId: "recGUARDUNIT00002" })).status, 400);
  assert.equal((await postB(`/admin/loans/recGUARDLOANCAN01/pickup`, { itemId: "recGUARDUNIT00001" })).status, 409);
  assert.equal(L("recGUARDLOANCAN01").Status, "Cancelled");
  // a reserved loan can't be "returned"
  assert.equal((await postB(`/admin/loans/recGUARDLOANRES01/return`, {})).status, 409);
  // pickup: Active, and the reservation's end date becomes the due date
  assert.equal((await postB(`/admin/loans/recGUARDLOANRES01/pickup`, { itemId: "recGUARDUNIT00001" })).status, 200);
  assert.equal(L("recGUARDLOANRES01").Status, "Active");
  assert.equal(L("recGUARDLOANRES01")["Expected Return"], "2027-05-20");
  // picking it up again, or cancelling it now that it's out → 409
  assert.equal((await postB(`/admin/loans/recGUARDLOANRES01/pickup`, { itemId: "recGUARDUNIT00001" })).status, 409);
  assert.equal((await postB(`/admin/reservations/recGUARDLOANRES01/cancel`, {})).status, 409);
  assert.equal(L("recGUARDLOANRES01").Status, "Active");
  // quantity return with "gone for good": a second tap is refused and the count owned drops once
  const back = () => postB(`/admin/loans/recGUARDLOANQTY01/return`, { quantityReturned: 3, reduceOwned: true });
  assert.equal((await back()).status, 200);
  assert.equal((await back()).status, 409);
  assert.equal(DB["Item Types"].find(x => x.id === "recGUARDTYPEQ0001").fields["Quantity Owned"], 9);
});

await t("guards: server 'today' is the New York date, not UTC", async () => {
  const { today } = await import("../src/records.js");
  const ny = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
  assert.equal(today(), ny);
  const RealDate = Date;
  try {
    // 9:30 pm EDT on Oct 20 = 01:30 UTC Oct 21
    globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : ["2026-10-21T01:30:00Z"])); } static now() { return new RealDate("2026-10-21T01:30:00Z").getTime(); } };
    assert.equal(today(), "2026-10-20");
  } finally { globalThis.Date = RealDate; }
});

// ─── Abuse protection (Oct 13, 2026): Turnstile, rate limits, honeypot, size caps, receipt cap ─────────
{
  const goodBody = extra => ({ gemach: A.slug, name: "Abuse Check", phone: "5165550777", preferredContact: "Phone",
    itemsRequested: ["recTYPEA000000002"], neededFrom: plusDays(30), ...extra });
  const send = (extra, headers = {}) => call("/submit-request", { method: "POST", headers: { "Content-Type": "application/json", "CF-Connecting-IP": "9.9.9.9", ...headers }, body: JSON.stringify(goodBody(extra)) });

  await t("abuse: honeypot, name / note length, body size", async () => {
    const before = DB.Requests.length;
    assert.equal((await send({ website: "http://spam.example" })).status, 400, "honeypot filled");
    assert.equal((await send({ name: "x".repeat(201) })).status, 400, "name too long");
    assert.equal((await send({ notes: "y".repeat(5001) })).status, 400, "note too long");
    const big = await call("/submit-request", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(goodBody({ junk: "z".repeat(70000) })) });
    assert.equal(big.status, 413);
    assert.equal(DB.Requests.length, before, "nothing saved");
    assert.equal((await send({ website: "" })).status, 200, "empty honeypot is fine");
  });

  await t("abuse: Turnstile is off until both keys are set; then a good token is needed (outage lets requests through)", async () => {
    let cfg = await (await call("/public/config")).json();
    assert.equal(cfg.turnstileSiteKey, null);
    env.TURNSTILE_SITE_KEY = "0x4AAA-site";
    assert.equal((await (await call("/public/config")).json()).turnstileSiteKey, null, "site key alone isn't enough");
    env.TURNSTILE_SECRET = "0x4AAA-secret";
    try {
      const r = await call("/public/config");
      assert.equal((await r.json()).turnstileSiteKey, "0x4AAA-site");
      assert.match(r.headers.get("Cache-Control"), /max-age=300/);
      const before = DB.Requests.length;
      let s = await send({});
      assert.equal(s.status, 403, "no token"); assert.equal((await s.json()).turnstile, true);
      assert.equal((await send({ turnstileToken: "bad" })).status, 403);
      assert.equal(DB.Requests.length, before);
      const mark = calls.length;
      assert.equal((await send({ turnstileToken: "good" })).status, 200);
      const sv = calls.slice(mark).find(c => c.url.includes("siteverify"));
      const p = new URLSearchParams(sv.body);
      assert.equal(p.get("secret"), "0x4AAA-secret"); assert.equal(p.get("remoteip"), "9.9.9.9");
      // solved on someone else's site, or for another action → refused
      const keep = turnstileAnswer;
      turnstileAnswer = () => new Response(JSON.stringify({ success: true, hostname: "evil.example", action: "request" }));
      assert.equal((await send({ turnstileToken: "good" })).status, 403, "wrong hostname");
      turnstileAnswer = () => new Response(JSON.stringify({ success: true, hostname: "preview-1.whgemachs.pages.dev", action: "request" }));
      assert.equal((await send({ turnstileToken: "good" })).status, 200, "Pages preview ok");
      turnstileAnswer = () => { throw new Error("network down"); };
      assert.equal((await send({ turnstileToken: "anything" })).status, 200, "Cloudflare's check unreachable → let through");
      turnstileAnswer = keep;
    } finally { delete env.TURNSTILE_SITE_KEY; delete env.TURNSTILE_SECRET; }
  });

  await t("abuse: rate limit binding answers 429 for the request form and quietly skips counting events", async () => {
    const keys = [];
    env.SUBMIT_LIMITER = { limit: async ({ key }) => { keys.push(key); return { success: false }; } };
    env.PUBLIC_LOG_LIMITER = { limit: async () => ({ success: false }) };
    try {
      const before = DB.Requests.length;
      const r = await send({});
      assert.equal(r.status, 429); assert.match((await r.json()).error, /wait a minute/);
      assert.deepEqual(keys, ["9.9.9.9"]);
      assert.equal(DB.Requests.length, before);
      const e = await call("/public/event", { method: "POST", headers: { "CF-Connecting-IP": "9.9.9.9" }, body: JSON.stringify({ kind: "load-fail", what: "directory", page: "/" }) });
      assert.equal(e.status, 204);
      // a limiter that errors never blocks anyone
      env.SUBMIT_LIMITER = { limit: async () => { throw new Error("limiter down"); } };
      assert.equal((await send({})).status, 200);
    } finally { delete env.SUBMIT_LIMITER; delete env.PUBLIC_LOG_LIMITER; }
  });

  await t("public page: unit counts skip inactive units; Needs Repair and reserved units aren't 'available'", async () => {
    const Bf = { Gemach: [B.id], "Gemach Slug": [B.slug] };
    DB["Item Types"].push(rec("recPUBCOUNTTYPE01", { Name: "Count Check", Active: true, ...Bf }));
    DB.Items.push(
      rec("recPUBCOUNTUNIT01", { "Item ID": "CC-1", "Item Type": ["recPUBCOUNTTYPE01"], Active: true, Status: "Available", ...Bf }),
      rec("recPUBCOUNTUNIT02", { "Item ID": "CC-2", "Item Type": ["recPUBCOUNTTYPE01"], Active: true, Status: "Available", Condition: "Needs Repair", ...Bf }),
      rec("recPUBCOUNTUNIT03", { "Item ID": "CC-3", "Item Type": ["recPUBCOUNTTYPE01"], Active: false, Status: "Available", ...Bf }),
      rec("recPUBCOUNTUNIT04", { "Item ID": "CC-4", "Item Type": ["recPUBCOUNTTYPE01"], Active: true, Status: "Reserved", ...Bf }));
    DB.Loans.push(rec("recPUBCOUNTLOAN01", { "Loan ID": "L-970", Status: "Reserved", Item: ["recPUBCOUNTUNIT04"], "Item to Reserve": ["recPUBCOUNTTYPE01"], ...Bf }));
    const d = await (await call("/public/gemach/" + B.slug)).json();
    const it = d.items.find(x => x.id === "recPUBCOUNTTYPE01");
    assert.equal(it.totalUnits, 3, "inactive unit not counted");
    assert.equal(it.availableCount, 1, "only CC-1 is free");
    const dir = await (await call("/public/directory")).json();
    const it2 = dir.gemachs.find(g => g.slug === B.slug).items.find(x => x.id === "recPUBCOUNTTYPE01");
    assert.deepEqual([it2.totalUnits, it2.availableCount], [3, 1]);
  });

  await t("abuse: anonymous counting can add only so many new rows a day (events and searches)", async () => {
    const X2 = await import("../src/events.js"), S2 = await import("../src/search.js");
    const db = __WHG_TEST__.makeDbForTest(env);
    const date = __WHG_TEST__.nyToday();
    const SE = DB["Site Events"], SL = DB["tblpy91cyNSkKx1NL"] || DB["Search Log"];
    const seBefore = SE.length;
    for (let i = 0; i < X2.NEW_ROWS_PER_KIND_PER_DAY; i++) SE.push(rec(`recCAPEVENT${String(i).padStart(6, "0")}`, { Date: date, Kind: "js-error", Key: `cap-${i}`, Count: 1 }));
    await X2.recordSiteEvent(db, { kind: "js-error", key: "one-more", slug: null, label: "x", detail: null });
    assert.equal(SE.filter(r => r.fields.Key === "one-more").length, 0, "no new row past the cap");
    await X2.recordSiteEvent(db, { kind: "js-error", key: "cap-5", slug: null, label: "x", detail: null });
    assert.equal(SE.find(r => r.fields.Key === "cap-5").fields.Count, 2, "known rows still count up");
    await X2.recordSiteEvent(db, { kind: "load-fail", key: "directory|/", slug: null, label: "directory", detail: null });
    assert.ok(SE.some(r => r.fields.Kind === "load-fail" && r.fields.Key === "directory|/"), "the cap is per kind");
    SE.splice(seBefore);
    const now = new Date().toISOString();
    const slBefore = SL.length;
    for (let i = 0; i < S2.NEW_SEARCHES_PER_DAY; i++) SL.push(rec(`recCAPSEARCH${String(i).padStart(5, "0")}`, { Query: `capq ${i}`, Count: 1, "First Searched": now, "Last Searched": now }));
    await S2.recordSearch(db, "brand new query", "Nothing found", "");
    assert.ok(!SL.some(r => r.fields.Query === "brand new query"), "no new search row past the cap");
    SL.splice(slBefore);
  });

  await t("submit: a slow email service doesn't hold up the answer; the gemach is still emailed afterwards", async () => {
    const realFetch = globalThis.fetch;
    globalThis.fetch = async (input, init) => {
      const url = typeof input === "string" ? input : input.url;
      if (url.startsWith("https://api.resend.com")) await new Promise(r => setTimeout(r, 1500));
      return realFetch(input, init);
    };
    try {
      const mark = resendCalls().length;
      const t0 = Date.now();
      const r = await send({ name: "Slow Mail" });
      assert.equal(r.status, 200);
      assert.ok(Date.now() - t0 < 1200, `answered in ${Date.now() - t0} ms`);
      await Promise.allSettled(waits);
      assert.ok(resendCalls().slice(mark).some(m => /Slow Mail/.test(m.subject + m.text)), "gemach notification still sent");
    } finally { globalThis.fetch = realFetch; }
  });

  await t("abuse: 'We got your request' goes to one address at most 3 times a day", async () => {
    const receipts = () => resendCalls().filter(m => String(m.to?.[0]).toLowerCase() === "flood@example.com" && /We got your request/.test(m.subject)).length;
    for (let i = 0; i < 5; i++) {
      const r = await send({ email: "Flood@Example.com", name: `Flood ${i}` });
      assert.equal(r.status, 200);
      assert.ok((await r.json()).manageUrl, "link still shown on screen");
      await Promise.allSettled(waits);
    }
    assert.equal(receipts(), 3);
  });
}

await t("settings: usual loan length is optional (1–365 days, blank clears)", async () => {
  const patch = v => call(`/admin/gemach`, { method: "PATCH", headers: jsonB, body: JSON.stringify({ defaultLoanDays: v }) });
  assert.equal((await patch(0)).status, 400);
  assert.equal((await patch(366)).status, 400);
  assert.equal((await patch("abc")).status, 400);
  assert.equal((await patch(30)).status, 200);
  assert.equal((await (await call(`/admin/gemach`, { headers: jsonB })).json()).defaultLoanDays, 30);
  assert.equal((await patch("")).status, 200);
  assert.equal((await (await call(`/admin/gemach`, { headers: jsonB })).json()).defaultLoanDays, null);
  const pub = await (await call(`/public/gemach/${B.slug}`)).json();
  assert.ok(!("defaultLoanDays" in (pub.gemach || pub)), "not on the public page");
});

// ─── Editing a booking (booking.js) ───
{
  const Bf = { Gemach: [B.id], "Gemach Slug": [B.slug] };
  DB["Item Types"].push(
    rec("recBKTYPEX0000001", { Name: "Gown X", Active: true, Items: ["recBKUNITX0000001"], ...Bf }),
    rec("recBKTYPEY0000001", { Name: "Gown Y", Active: true, Items: ["recBKUNITY0000001"], ...Bf }),
    rec("recBKTYPEZ0000001", { Name: "Gown Z", Active: true, Items: ["recBKUNITZ0000001"], ...Bf }),
    rec("recBKTYPEW0000001", { Name: "Gown W", Active: true, Items: ["recBKUNITW0000001"], ...Bf }),
  );
  DB.Items.push(
    rec("recBKUNITX0000001", { "Item ID": "BX-001", "Item Type": ["recBKTYPEX0000001"], Active: true, Status: "Reserved", ...Bf }),
    rec("recBKUNITY0000001", { "Item ID": "BY-001", "Item Type": ["recBKTYPEY0000001"], Active: true, Status: "Available", ...Bf }),
    rec("recBKUNITZ0000001", { "Item ID": "BZ-001", "Item Type": ["recBKTYPEZ0000001"], Active: true, Status: "On Loan", ...Bf }),
    rec("recBKUNITW0000001", { "Item ID": "BW-001", "Item Type": ["recBKTYPEW0000001"], Active: true, Status: "Available", ...Bf }),
  );
  DB.Borrowers.push(
    rec("recBKBORROWER0001", { Name: "Dana Fisch", Phone: "5165550301", Email: "dana@example.com", "Preferred Contact": "Text", ...Bf }),
    rec("recBKBORROWER0002", { Name: "Walk In", Phone: "5165550302", ...Bf }),
  );
  DB.Requests.push(
    rec("recBKREQRES000001", { "Request ID": "R-960", Name: "Dana Fisch", Phone: "5165550301", Email: "dana@example.com", "Preferred Contact": "SMS", "Request Type": "Loan", Status: "Converted",
      "Needed From": plusDays(5), "Needed Until": plusDays(10), "Items Requested": ["recBKTYPEX0000001", "recCOCHAIRS000001"], ...Bf }),
    rec("recBKREQAPPT00001", { "Request ID": "R-970", Name: "Appt Person", Phone: "5165550303", Email: "appt@example.com", "Request Type": "Appointment", Status: "Converted",
      "Appointment At": new Date(X.nyLocalToUtc(plusDays(4), "18:00")).toISOString(), "Items Requested": ["recBKTYPEY0000001"], ...Bf }),
    rec("recBKREQNEW000001", { "Request ID": "R-971", Name: "New Person", Phone: "5165550304", "Request Type": "Loan", Status: "New",
      "Needed From": plusDays(8), "Needed Until": plusDays(9), "Items Requested": ["recBKTYPEY0000001"], ...Bf }),
  );
  DB.Loans.push(
    rec("recBKLOANRES00001", { "Loan ID": "L-801", Status: "Reserved", "Item to Reserve": ["recBKTYPEX0000001"], Borrower: ["recBKBORROWER0001"], "Source Request": ["recBKREQRES000001"],
      "Reservation Start": plusDays(5), "Reservation End": plusDays(10), ...Bf }),
    rec("recBKLOANRES00002", { "Loan ID": "L-802", Status: "Reserved", "Item to Reserve": ["recCOCHAIRS000001"], Quantity: 2, Borrower: ["recBKBORROWER0001"], "Source Request": ["recBKREQRES000001"],
      "Reservation Start": plusDays(5), "Reservation End": plusDays(10), ...Bf }),
    rec("recBKLOANACT00001", { "Loan ID": "L-810", Status: "Active", Item: ["recBKUNITZ0000001"], Borrower: ["recBKBORROWER0002"], "Date Borrowed": plusDays(-2), "Expected Return": plusDays(3), ...Bf }),
  );
}
const patchBk = body => call(`/admin/booking`, { method: "PATCH", headers: jsonB, body: JSON.stringify(body) });

await t("booking GET: a reservation is the request + all its open loans + borrower; scoped", async () => {
  const r = await call(`/admin/booking?loan=recBKLOANRES00002`, { headers: jsonB });
  assert.equal(r.status, 200);
  const d = await r.json();
  assert.equal(d.kind, "reservation");
  assert.equal(d.request.requestId, "R-960");
  assert.deepEqual(d.loans.map(l => [l.loanId, l.itemTypeName, l.quantity]), [["L-801", "Gown X", null], ["L-802", "Chairs", 2]]);
  assert.equal(d.borrower.name, "Dana Fisch");
  assert.equal((await call(`/admin/booking?loan=recLOANWC0020000A`, { headers: jsonB })).status, 404, "another gemach's loan");
  assert.equal((await call(`/admin/booking`, { headers: jsonB })).status, 400);
  const w = await (await call(`/admin/booking?loan=recBKLOANACT00001`, { headers: jsonB })).json();
  assert.equal(w.kind, "loan"); assert.equal(w.request, null);
  assert.deepEqual([w.loans[0].itemTypeName, w.loans[0].itemId], ["Gown Z", "BZ-001"], "unit-only loan named from its unit");
  assert.equal((await (await call(`/admin/booking?request=recBKREQAPPT00001`, { headers: jsonB })).json()).kind, "appointment");
  assert.equal((await (await call(`/admin/booking?request=recBKREQNEW000001`, { headers: jsonB })).json()).kind, "request");
});

await t("booking PATCH: validation (dates, counts, removing everything, wrong kind of date)", async () => {
  const ref = { request: "recBKREQRES000001" };
  const bad = async (body, re) => { const r = await patchBk({ ...ref, ...body }); assert.equal(r.status, 400, JSON.stringify(body)); assert.match((await r.json()).error, re); };
  await bad({ reservationStart: plusDays(9), reservationEnd: plusDays(6) }, /ends before it starts/);
  await bad({ reservationStart: "2026-02-30" }, /valid reservation start/);
  await bad({ expectedReturn: plusDays(20) }, /reservation dates instead/);
  await bad({ quantities: { recBKLOANRES00002: 9 } }, /8 Chairs/);
  await bad({ quantities: { recBKLOANRES00001: 2 } }, /Only counted items/);
  await bad({ remove: ["recBKLOANRES00001", "recBKLOANRES00002"] }, /cancel the reservation instead/);
  await bad({ remove: ["recLOANWC0020000A"] }, /isn't part of this booking/);
  await bad({ borrower: { name: "" } }, /name/);
  await bad({ borrower: { phone: "", email: "" } }, /phone number or email/);
  await bad({ borrower: { email: "nope" } }, /email/);
  await bad({ appointmentAt: plusDays(3) + "T10:00" }, /isn't an appointment/);
  await bad({ requestedItems: [] }, /reserved items instead/);
  const before = JSON.stringify(DB.Loans.filter(l => l.fields["Source Request"]?.[0] === "recBKREQRES000001").map(l => l.fields));
  assert.equal(JSON.stringify(DB.Loans.filter(l => l.fields["Source Request"]?.[0] === "recBKREQRES000001").map(l => l.fields)), before, "nothing written");
});

await t("booking PATCH reservation: contact, dates for every item, count, add + remove, notes, History, email", async () => {
  const r = await patchBk({
    request: "recBKREQRES000001",
    borrower: { name: "Dana Fischer", phone: "516-555-0399", email: "dana.f@example.com", preferredContact: "WhatsApp" },
    reservationStart: plusDays(6), reservationEnd: plusDays(12),
    quantities: { recBKLOANRES00002: 4 },
    remove: ["recBKLOANRES00001"],
    add: [{ itemTypeId: "recBKTYPEY0000001" }], addAs: "reserved",
    notes: "Bring the garment bag",
    message: "Hi Dana, we've updated your reservation.", sendMessage: true,
  });
  assert.equal(r.status, 200);
  const d = await r.json();
  const bor = DB.Borrowers.find(x => x.id === "recBKBORROWER0001").fields;
  assert.deepEqual([bor.Name, bor.Phone, bor.Email, bor["Preferred Contact"]], ["Dana Fischer", "516-555-0399", "dana.f@example.com", "WhatsApp"]);
  const rq = DB.Requests.find(x => x.id === "recBKREQRES000001").fields;
  assert.deepEqual([rq.Name, rq.Email, rq["Preferred Contact"], rq["Needed From"], rq["Needed Until"]], ["Dana Fischer", "dana.f@example.com", "WhatsApp", plusDays(6), plusDays(12)]);
  assert.equal(DB.Loans.find(x => x.id === "recBKLOANRES00001").fields.Status, "Cancelled");
  const chairs = DB.Loans.find(x => x.id === "recBKLOANRES00002").fields;
  assert.deepEqual([chairs.Quantity, chairs["Reservation Start"], chairs["Reservation End"], chairs.Notes], [4, plusDays(6), plusDays(12), "Bring the garment bag"]);
  const added = DB.Loans.find(x => x.fields["Item to Reserve"]?.[0] === "recBKTYPEY0000001" && x.fields["Source Request"]?.[0] === "recBKREQRES000001").fields;
  assert.deepEqual([added.Status, added.Borrower[0], added["Reservation Start"], added["Reservation End"], added.Item], ["Reserved", "recBKBORROWER0001", plusDays(6), plusDays(12), undefined]);
  assert.deepEqual(d.booking.loans.map(l => l.itemTypeName).sort(), ["Chairs", "Gown Y"]);
  await Promise.allSettled(waits);
  const log = DB["tblC3PY7f5sXQDMJK"].filter(x => x.fields["Event Type"] === "Booking Updated").at(-1).fields;
  assert.equal(log["Loan ID"], "R-960");
  assert.match(log.Notes, /Contact: name Dana Fisch → Dana Fischer, phone, email, preferred contact/);
  assert.match(log.Notes, /Reserved .*→ .*; Notes; Chairs 2 → 4; Removed Gown X; Added Gown Y/);
  assert.ok(DB["tblC3PY7f5sXQDMJK"].some(x => x.fields["Event Type"] === "Reservation Cancelled" && x.fields["Loan ID"] === "L-801"));
  const mail = resendCalls().at(-1);
  assert.deepEqual(mail.to, ["dana.f@example.com"]);
  assert.match(mail.subject, /reservation — updated/);
});

await t("booking PATCH loan: change / extend the due date, picked-up date, add an item out now; cancel refused", async () => {
  const ref = { loan: "recBKLOANACT00001" };
  assert.equal((await patchBk({ ...ref, expectedReturn: plusDays(-5) })).status, 400, "before it was picked up");
  assert.equal((await patchBk({ ...ref, dateBorrowed: plusDays(1) })).status, 400, "picked up in the future");
  assert.equal((await patchBk({ ...ref, reservationEnd: plusDays(5) })).status, 400, "no reservation dates on a loan");
  const r = await patchBk({ ...ref, expectedReturn: plusDays(10), dateBorrowed: plusDays(-3), add: [{ itemTypeId: "recBKTYPEW0000001", itemId: "recBKUNITW0000001" }], addAs: "active" });
  assert.equal(r.status, 200);
  const f = DB.Loans.find(x => x.id === "recBKLOANACT00001").fields;
  assert.deepEqual([f["Expected Return"], f["Date Borrowed"]], [plusDays(10), plusDays(-3)]);
  const added = DB.Loans.find(x => x.fields.Item?.[0] === "recBKUNITW0000001").fields;
  assert.deepEqual([added.Status, added.Borrower[0], added["Expected Return"]], ["Active", "recBKBORROWER0002", plusDays(10)]);
  const d = await r.json();
  assert.equal(d.booking.kind, "loan");
  assert.deepEqual(d.booking.loans.map(l => l.loanId), ["L-810"], "a loan made without a request stays a booking of its own");
  assert.equal((await patchBk({ ...ref, expectedReturn: null })).status, 200, "due date can be cleared");
  assert.ok(!DB.Loans.find(x => x.id === "recBKLOANACT00001").fields["Expected Return"], "cleared");
  const c = await call(`/admin/booking/cancel`, { method: "POST", headers: jsonB, body: JSON.stringify(ref) });
  assert.equal(c.status, 409);
  assert.match((await c.json()).error, /mark the items returned/);
});

await t("booking PATCH appointment: reschedule (calendar invite), change what she wants to see; waiting request: dates + items", async () => {
  const at = plusDays(6) + "T19:30";
  const r = await patchBk({ request: "recBKREQAPPT00001", appointmentAt: at, requestedItems: [{ itemTypeId: "recBKTYPEY0000001" }, { itemTypeId: "recCOCHAIRS000001", quantity: 3 }],
    message: "New time: see you then.", sendMessage: true });
  assert.equal(r.status, 200);
  const f = DB.Requests.find(x => x.id === "recBKREQAPPT00001").fields;
  assert.equal(f["Appointment At"], new Date(X.nyLocalToUtc(plusDays(6), "19:30")).toISOString());
  assert.deepEqual(f["Items Requested"], ["recBKTYPEY0000001", "recCOCHAIRS000001"]);
  assert.equal(f["Item Quantities"], JSON.stringify({ recCOCHAIRS000001: 3 }));
  const mail = resendCalls().at(-1);
  assert.match(mail.subject, /appointment — updated/);
  assert.equal(mail.attachments?.[0]?.filename, "appointment.ics");
  // A request still waiting for an answer
  assert.equal((await patchBk({ request: "recBKREQNEW000001", neededFrom: plusDays(9), neededUntil: plusDays(8) })).status, 400);
  assert.equal((await patchBk({ request: "recBKREQNEW000001", requestedItems: [] })).status, 400, "a loan request keeps at least one item");
  const r2 = await patchBk({ request: "recBKREQNEW000001", neededFrom: plusDays(9), openEnded: true, requestedItems: [{ itemTypeId: "recBKTYPEW0000001" }] });
  assert.equal(r2.status, 200);
  const n = DB.Requests.find(x => x.id === "recBKREQNEW000001").fields;
  assert.deepEqual([n["Needed From"], n["Needed Until"] || null, n["Open-ended duration"], n["Items Requested"]], [plusDays(9), null, true, ["recBKTYPEW0000001"]]);
});

await t("booking cancel: reservation → its reserved items + the request; appointment; then nothing left to cancel", async () => {
  const c = await call(`/admin/booking/cancel`, { method: "POST", headers: jsonB, body: JSON.stringify({ loan: "recBKLOANRES00002", message: "Sorry, cancelled.", sendMessage: true }) });
  assert.equal(c.status, 200);
  const d = await c.json();
  assert.equal(d.cancelled, 2); assert.equal(d.requestCancelled, true);
  assert.ok(DB.Loans.filter(l => l.fields["Source Request"]?.[0] === "recBKREQRES000001").every(l => l.fields.Status === "Cancelled"));
  assert.equal(DB.Requests.find(x => x.id === "recBKREQRES000001").fields.Status, "Cancelled");
  assert.match(resendCalls().at(-1).subject, /reservation — cancelled/);
  assert.equal((await call(`/admin/booking/cancel`, { method: "POST", headers: jsonB, body: JSON.stringify({ request: "recBKREQRES000001" }) })).status, 409);
  const a = await call(`/admin/booking/cancel`, { method: "POST", headers: jsonB, body: JSON.stringify({ request: "recBKREQAPPT00001" }) });
  assert.equal(a.status, 200);
  assert.equal(DB.Requests.find(x => x.id === "recBKREQAPPT00001").fields.Status, "Cancelled");
  await Promise.allSettled(waits);
  assert.ok(DB["tblC3PY7f5sXQDMJK"].some(x => x.fields["Event Type"] === "Request Cancelled" && x.fields["Loan ID"] === "R-970" && /cancelled by the gemach/.test(x.fields.Notes)));
});

// ─── New reservation / new appointment / upcoming (newbooking.js) ───
await t("new reservation: validation", async () => {
  const before = DB.Requests.length;
  const items = [{ itemTypeId: "recCOGOWNB0000001" }];
  const borrower = { name: "Phone Caller", phone: "5165550401" };
  const bad = async (body, re) => { const r = await postB(`/admin/reservations`, body); assert.equal(r.status, 400, JSON.stringify(body)); assert.match((await r.json()).error, re); };
  await bad({ borrower, items: [], reservationStart: plusDays(3) }, /at least one item/);
  await bad({ borrower, items, reservationStart: "" }, /needed from/);
  await bad({ borrower, items, reservationStart: plusDays(-1) }, /past/);
  await bad({ borrower, items, reservationStart: plusDays(5), reservationEnd: plusDays(4) }, /before the start/);
  await bad({ borrower: { name: "No Contact" }, items, reservationStart: plusDays(3) }, /phone number or email/);
  await bad({ borrower, items: [{ itemTypeId: "recCOCHAIRS000001", quantity: 9 }], reservationStart: plusDays(3) }, /8 Chairs/);
  assert.equal((await postB(`/admin/reservations`, { borrower, items: [{ itemTypeId: "recTYPEA000000001" }], reservationStart: plusDays(3) })).status, 404, "another gemach's item");
  assert.equal(DB.Requests.length, before, "nothing written");
});

await t("new reservation: confirmed request (Source Admin) + reserved items + manage link + History + email with the link", async () => {
  const r = await postB(`/admin/reservations`, {
    borrower: { name: "Phone Caller", phone: "516-555-0401", email: "caller@example.com", preferredContact: "Text", city: "West Hempstead", state: "NY" },
    items: [{ itemTypeId: "recCOGOWNB0000001" }, { itemTypeId: "recCOCHAIRS000001", quantity: 3 }],
    reservationStart: plusDays(2), reservationEnd: plusDays(6), eventDate: plusDays(4), notes: "Called Sunday",
    message: "Hi, you're all set. Manage it here: {manage_link}", sendMessage: true,
  });
  assert.equal(r.status, 200);
  const d = await r.json();
  assert.match(d.requestId, /^R-\d+$/);
  assert.match(d.manageUrl, new RegExp(`/r/${d.request}\\.`));
  const rq = DB.Requests.find(x => x.id === d.request).fields;
  assert.deepEqual([rq.Status, rq["Request Type"], rq.Source, rq.Name, rq["Preferred Contact"], rq["Needed From"], rq["Needed Until"], rq["Event Date"]],
    ["Converted", "Loan", "Admin", "Phone Caller", "SMS", plusDays(2), plusDays(6), plusDays(4)]);
  assert.deepEqual(rq["Items Requested"], ["recCOGOWNB0000001", "recCOCHAIRS000001"]);
  assert.equal(rq["Item Quantities"], JSON.stringify({ recCOCHAIRS000001: 3 }));
  const loans = DB.Loans.filter(l => l.fields["Source Request"]?.[0] === d.request).map(l => l.fields);
  assert.equal(loans.length, 2);
  assert.ok(loans.every(f => f.Status === "Reserved" && f["Reservation Start"] === plusDays(2) && f["Reservation End"] === plusDays(6) && f.Notes === "Called Sunday" && !f.Item));
  assert.equal(loans.find(f => f["Item to Reserve"][0] === "recCOCHAIRS000001").Quantity, 3);
  const bor = DB.Borrowers.find(b => b.id === loans[0].Borrower[0]).fields;
  assert.deepEqual([bor.Name, bor["Preferred Contact"]], ["Phone Caller", "Text"]);
  assert.deepEqual([rq.Town, rq.State, rq["Payment Tier"]], ["West Hempstead", "NY", undefined], "request keeps the city like the public form");
  assert.deepEqual([bor.City, bor.State], ["West Hempstead", "NY"]);
  await Promise.allSettled(waits);
  const log = DB["tblC3PY7f5sXQDMJK"].filter(x => x.fields["Loan ID"] === d.requestId).map(x => x.fields);
  assert.equal(log.find(x => x["Event Type"] === "Reservation Made").Notes, `${plusDays(2)} → ${plusDays(6)}; Called Sunday`);
  assert.equal(DB["tblC3PY7f5sXQDMJK"].filter(x => x.fields["Event Type"] === "Item Reserved" && x.fields.Notes === `Made in admin (${d.requestId})`).length, 2);
  const mail = resendCalls().at(-1);
  assert.deepEqual(mail.to, ["caller@example.com"]);
  assert.ok(mail.text.includes(d.manageUrl) && !mail.text.includes("{manage_link}"), "email has the real link");
  // It behaves like any other reservation: the manage page and the Edit sheet see it.
  const m = await (await call(`/public/manage/${d.manageUrl.split("/r/")[1]}`)).json();
  assert.equal(m.request.status, "confirmed"); assert.equal(m.can.cancel, true);
  const bk = await (await call(`/admin/booking?request=${d.request}`, { headers: jsonB })).json();
  assert.equal(bk.kind, "reservation"); assert.equal(bk.loans.length, 2);
  globalThis.__adminRes = d;
});

await t("new reservation: open-ended; not counted as a request received in How it's going", async () => {
  const s0 = await (await call(`/admin/stats?days=30&fresh=1`, { headers: jsonB })).json();
  const r = await postB(`/admin/reservations`, { borrower: { name: "Open Ended", email: "oe@example.com" }, items: [{ itemTypeId: "recCOGOWNC0000001" }], reservationStart: todayNy, reservationEnd: null });
  assert.equal(r.status, 200);
  const newId = (await r.json()).request;
  const rq = DB.Requests.find(x => x.id === newId).fields;
  assert.equal(rq["Open-ended duration"], true); assert.ok(!rq["Needed Until"]);
  const s1 = await (await call(`/admin/stats?days=30&fresh=1`, { headers: jsonB })).json();
  assert.equal(s1.requests.received, s0.requests.received, "admin-made bookings aren't requests received");
  assert.equal(s1.requests.confirmed, s0.requests.confirmed);
});

await t("new appointment: validation; confirmed appointment request with items + calendar invite; listed", async () => {
  const borrower = { name: "Gown Seeker", phone: "5165550402", email: "seeker@example.com" };
  assert.equal((await postB(`/admin/appointments`, { borrower, appointmentAt: plusDays(2) })).status, 400, "time required");
  assert.equal((await postB(`/admin/appointments`, { borrower, appointmentAt: plusDays(-1) + "T10:00" })).status, 400, "not in the past");
  const at = plusDays(3) + "T20:15";
  const r = await postB(`/admin/appointments`, { borrower, appointmentAt: at, items: [{ itemTypeId: "recCOGOWNA0000001" }], eventDate: plusDays(40), notes: "Bringing her mother",
    message: "See you then! {manage_link}", sendMessage: true });
  assert.equal(r.status, 200);
  const d = await r.json();
  const rq = DB.Requests.find(x => x.id === d.request).fields;
  assert.deepEqual([rq["Request Type"], rq.Status, rq.Source, rq["Appointment At"], rq.Notes, rq["Event Date"]],
    ["Appointment", "Converted", "Admin", new Date(X.nyLocalToUtc(plusDays(3), "20:15")).toISOString(), "Bringing her mother", plusDays(40)]);
  const mail = resendCalls().at(-1);
  assert.equal(mail.attachments?.[0]?.filename, "appointment.ics");
  assert.ok(mail.text.includes(d.manageUrl));
  const appts = await (await call(`/admin/appointments`, { headers: jsonB })).json();
  assert.ok(appts.some(a => a.id === d.request && a.items[0].name === "Navy gown – size 8"));
  // Appointments with nothing picked yet are fine (she's coming to look).
  assert.equal((await postB(`/admin/appointments`, { borrower, appointmentAt: plusDays(9) + "T11:00" })).status, 200);
  globalThis.__adminAppt = d;
});

await t("upcoming: reservations (one row per booking, late pickups flagged) and appointments within N days", async () => {
  DB.Loans.push(rec("recUPLATE00000001", { "Loan ID": "L-990", Status: "Reserved", "Item to Reserve": ["recCOGOWNC0000001"], Borrower: [DB.Borrowers[0].id],
    "Reservation Start": plusDays(-2), "Reservation End": plusDays(3), Gemach: [B.id], "Gemach Slug": [B.slug] }));
  DB.Loans.push(rec("recUPFAR000000001", { "Loan ID": "L-991", Status: "Reserved", "Item to Reserve": ["recCOGOWNC0000001"], Borrower: [DB.Borrowers[0].id],
    "Reservation Start": plusDays(25), Gemach: [B.id], "Gemach Slug": [B.slug] }));
  const d = await (await call(`/admin/upcoming?days=7`, { headers: jsonB })).json();
  assert.equal(d.days, 7); assert.equal(d.until, plusDays(7));
  const res = d.items.find(x => x.requestId === globalThis.__adminRes.requestId);
  assert.ok(res, "the new reservation is upcoming");
  assert.deepEqual([res.kind, res.date, res.end, res.name, res.late], ["reservation", plusDays(2), plusDays(6), "Phone Caller", false]);
  assert.deepEqual(res.items.sort(), ["Chairs × 3", "Gold gown – size 10"]);
  assert.deepEqual(res.ref, { request: globalThis.__adminRes.request });
  // Each reserved item, in the same shape the Reservations list uses (so Upcoming can mark it picked up, send pickup info).
  assert.deepEqual(res.loans.map(l => [l.itemTypeName, l.quantity, l.isQuantity, l.borrowerName, l.reservationStart]).sort(),
    [["Chairs", 3, true, "Phone Caller", plusDays(2)], ["Gold gown – size 10", null, false, "Phone Caller", plusDays(2)]]);
  assert.ok(res.loans.every(l => l.id && l.loanId && l.manageUrl === globalThis.__adminRes.manageUrl));
  const late = d.items.find(x => x.ref.loan === "recUPLATE00000001");
  assert.equal(late.late, true); assert.equal(late.date, plusDays(-2));
  assert.ok(!d.items.some(x => x.ref.loan === "recUPFAR000000001"), "beyond N days left out");
  const ap = d.items.find(x => x.requestId === globalThis.__adminAppt.requestId);
  assert.deepEqual([ap.kind, ap.date, ap.items], ["appointment", plusDays(3), ["Navy gown – size 8"]]);
  assert.ok(!d.items.some(x => x.kind === "appointment" && x.date > plusDays(7)), "the day-9 appointment is beyond 7 days");
  assert.ok(d.items.every((x, i, a) => i === 0 || a[i - 1].date <= x.date), "soonest first");
  const d30 = await (await call(`/admin/upcoming?days=30`, { headers: jsonB })).json();
  assert.ok(d30.items.some(x => x.ref.loan === "recUPFAR000000001") && d30.items.some(x => x.kind === "appointment" && x.date === plusDays(9)));
  assert.equal((await (await call(`/admin/upcoming?days=999`, { headers: jsonB })).json()).days, 7, "out of range → 7");
  const other = await (await call(`/admin/upcoming`, { headers: { ...auth(tokenA), "X-Gemach": A.slug } })).json();
  assert.ok(!other.items.some(x => x.name === "Phone Caller"), "scoped to the gemach");
});

// ─── Borrower lookup in the admin sheets (borrowers.js) ───
await t("borrower lookup: this gemach's borrowers, most recent first, with loan counts and what's out", async () => {
  const r = await call(`/admin/borrowers`, { headers: jsonB });
  assert.equal(r.status, 200);
  const { borrowers } = await r.json();
  assert.ok(borrowers.length >= 2);
  const leah = borrowers.find(b => b.name === "Leah Gold");
  assert.ok(leah, "walk-in borrower listed");
  assert.equal(leah.phone, "516-555-0199"); assert.equal(leah.preferredContact, "WhatsApp");
  assert.deepEqual([leah.city, leah.state], ["Teaneck", "NJ"], "lookup fills the city too");
  assert.ok(leah.loans >= 1 && leah.out >= 1, JSON.stringify(leah));
  assert.equal(leah.dueBack, plusDays(7));
  const caller = borrowers.find(b => b.name === "Phone Caller");
  assert.ok(caller && caller.out === 0 && caller.loans === 2, JSON.stringify(caller));
  const ats = borrowers.map(b => b.lastAt || "");
  assert.deepEqual(ats, [...ats].sort((a, b) => b.localeCompare(a)), "most recent activity first");
  // Gemach A's admins never see gemach B's borrowers
  const a = await (await call(`/admin/borrowers`, { headers: auth(tokenA) })).json();
  assert.ok(!a.borrowers.some(b => b.name === "Leah Gold" || b.name === "Phone Caller"));
});

await t("borrower lookup: picking a borrower reuses that record and saves changed details; foreign id ignored", async () => {
  const caller = DB.Borrowers.find(b => b.fields.Name === "Phone Caller");
  const n0 = DB.Borrowers.length;
  // A different spelling and a new email would normally make a second record; the picked id keeps it one.
  const r = await postB(`/admin/reservations`, { borrower: { id: caller.id, name: "Phone Caller-Katz", phone: "516-555-0401", email: "new@example.com", preferredContact: "Email" },
    items: [{ itemTypeId: "recCOCHAIRS000001", quantity: 1 }], reservationStart: plusDays(10), reservationEnd: plusDays(11) });
  assert.equal(r.status, 200, await r.clone().text());
  const d = await r.json();
  assert.equal(DB.Borrowers.length, n0, "no new borrower");
  const loan = DB.Loans.find(l => l.fields["Source Request"]?.[0] === d.request);
  assert.equal(loan.fields.Borrower[0], caller.id);
  const f = DB.Borrowers.find(b => b.id === caller.id).fields;
  assert.deepEqual([f.Name, f.Email, f["Preferred Contact"]], ["Phone Caller-Katz", "new@example.com", "Email"]);
  // Blank phone in the sheet doesn't wipe the stored phone.
  const w = await postB(`/admin/loans`, { borrower: { id: caller.id, name: "Phone Caller-Katz", email: "new@example.com" }, items: [{ itemTypeId: "recCOCHAIRS000001", quantity: 1 }], dueBack: plusDays(5) });
  assert.equal(w.status, 200, await w.clone().text());
  assert.equal(DB.Borrowers.find(b => b.id === caller.id).fields.Phone, "516-555-0401");
  const wLoan = (await w.json()).loans[0].id;
  assert.equal(DB.Loans.find(l => l.id === wLoan).fields.Borrower[0], caller.id);
  // Another gemach's borrower id: ignored, matched/created as usual within this gemach.
  DB.Borrowers.push(rec("recBORROWERA00001", { Name: "Other Gemach Person", Phone: "5165559999", Gemach: [A.id], "Gemach Slug": [A.slug] }));
  const x = await postB(`/admin/appointments`, { borrower: { id: "recBORROWERA00001", name: "Walk In", phone: "5165558888" }, appointmentAt: `${plusDays(3)}T10:00` });
  assert.equal(x.status, 200, await x.clone().text());
  assert.equal(DB.Borrowers.find(b => b.id === "recBORROWERA00001").fields.Name, "Other Gemach Person", "foreign record untouched");
  assert.ok(DB.Borrowers.some(b => b.fields.Name === "Walk In" && (b.fields.Gemach || [])[0] === B.id));
});

await t("v3 GET /admin/gemach: appointment template (+ no-address variant), new placeholders, profile fields", async () => {
  const d = await (await call(`/admin/gemach`, { headers: jsonB })).json();
  assert.equal(d.templates.appointment, "Hi {first_name}, your appointment at the {gemach} is set for {appointment_time}. The address is {pickup_address}. {pickup_instructions} Please let us know if you need to reschedule. Thank you!\n\nManage or cancel: {manage_link}");
  assert.equal(d.rawTemplates.appointment, null);
  assert.ok(d.placeholders.includes("appointment_time") && d.placeholders.includes("deposit_info") && d.placeholders.includes("event_date"));
  assert.equal(d.requestStyle, "Appointment"); assert.equal(d.depositInfo, "$50 check");
  setG(B.id, { "Pickup Address": "" });
  const d2 = await (await call(`/admin/gemach`, { headers: jsonB })).json();
  assert.ok(!d2.templates.appointment.includes("{pickup_address}"));
});

await t("v3 PATCH validation: contacts, colors, days, bools, style, label, logoUrl prefix", async () => {
  setG(B.id, { Phone: "516-555-2222", Email: "b@example.com", WhatsApp: "", "Primary Contact": "Email", "Secondary Contact": null });
  const bad = [
    [{ primaryContact: "" }, /Primary contact is required/],
    [{ primaryContact: "Fax" }, /must be one of/],
    [{ secondaryContact: "Email" }, /different from the primary/],
    [{ primaryContact: "Call", phone: "" }, /needs a phone number/],
    [{ email: "" }, /Primary contact is “Email”, which needs an email address/],
    [{ themeColor: "red" }, /hex color/], [{ accentColor: "#12345" }, /hex color/],
    [{ pickupDaysBefore: 15 }, /0 to 14/], [{ returnDaysAfter: -1 }, /0 to 14/], [{ pickupDaysBefore: 1.5 }, /0 to 14/],
    [{ depositRequired: "yes" }, /true or false/], [{ shabbosAdjust: 1 }, /true or false/],
    [{ requestStyle: "Rental" }, /must be one of/], [{ eventLabel: "x".repeat(61) }, /max 60/],
    [{ gemachInfo: "x".repeat(2001) }, /max 2000/], [{ appointmentMessage: "x".repeat(2001) }, /max 2000/],
    [{ logoUrl: "https://evil.example/other-gemach/logo/1.png" }, /Upload logo/],
    [{ logoUrl: "https://assets/wh-medical/logo/1.png" }, /Upload logo/],
    [{ logoUrl: "https://assets/other-gemach/logo/../x.png" }, /Upload logo/],
  ];
  for (const [b, re] of bad) {
    const r = await call(`/admin/gemach`, { method: "PATCH", headers: jsonB, body: JSON.stringify(b) });
    assert.equal(r.status, 400, JSON.stringify(b));
    assert.match((await r.json()).error, re, JSON.stringify(b));
  }
  // WhatsApp falls back to phone
  const ok = await call(`/admin/gemach`, { method: "PATCH", headers: jsonB, body: JSON.stringify({
    primaryContact: "WhatsApp", secondaryContact: "Email", themeColor: "#f5e6a8", accentColor: "", depositRequired: true, depositInfo: "Refundable $50",
    gemachInfo: "Closed Chol Hamoed", requestStyle: "Event", eventLabel: "Wedding date", pickupDaysBefore: "2", returnDaysAfter: 3, shabbosAdjust: true,
    appointmentMessage: "Custom {appointment_time}", logoUrl: "https://assets/other-gemach/logo/123.webp" }) });
  assert.equal(ok.status, 200);
  const d = await ok.json();
  assert.equal(d.primaryContact, "WhatsApp"); assert.equal(d.secondaryContact, "Email");
  assert.equal(d.themeColor, "#F5E6A8"); assert.equal(d.accentColor, null);
  assert.equal(d.depositRequired, true); assert.equal(d.requestStyle, "Event"); assert.equal(d.eventLabel, "Wedding date");
  assert.equal(d.pickupDaysBefore, 2); assert.equal(d.returnDaysAfter, 3); assert.equal(d.shabbosAdjust, true);
  assert.equal(d.templates.appointment, "Custom {appointment_time}");
  assert.equal(d.logoUrl, "https://assets/other-gemach/logo/123.webp");
  // clearing secondary + logo
  const clr = await (await call(`/admin/gemach`, { method: "PATCH", headers: jsonB, body: JSON.stringify({ secondaryContact: "", logoUrl: "" }) })).json();
  assert.equal(clr.secondaryContact, null);
  assert.equal(clr.logoUrl, null, "Airtable Logo attachment is ignored once Logo URL is cleared");
  assert.equal(DB.Gemachs.find(r => r.id === B.id).fields["Logo URL"], null);
});

function multipart(field, bytes, type, filename = "logo.bin") {
  const fd = new FormData();
  fd.append(field, new Blob([bytes], { type }), filename);
  return fd;
}
const PNG = new Uint8Array([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 13, 1, 2, 3]);
const WEBP = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 1, 2]);

await t("v3 POST /admin/gemach/logo: type/magic/size checks, Volunteer 403, stores + sets Logo URL", async () => {
  const H = { ...auth(tokenB), "X-Gemach": B.slug };
  const up = fd => call(`/admin/gemach/logo`, { method: "POST", headers: H, body: fd });
  assert.equal((await up(multipart("logo", PNG, "image/gif"))).status, 400, "gif rejected");
  assert.equal((await up(multipart("logo", PNG, "image/webp"))).status, 400, "magic mismatch");
  assert.equal((await up(multipart("logo", new TextEncoder().encode("<svg/>"), "image/png"))).status, 400, "svg disguised");
  assert.equal((await up(multipart("photo", PNG, "image/png"))).status, 400, "wrong field");
  const big = new Uint8Array(2 * 1024 * 1024 + 1); big.set(PNG);
  assert.equal((await up(multipart("logo", big, "image/png"))).status, 413);
  const vol = await sign({ email: "v@b", name: "V", role: "Volunteer", gemachs: [{ id: B.id, slug: B.slug, name: "Other" }] });
  assert.equal((await call(`/admin/gemach/logo`, { method: "POST", headers: { ...auth(vol), "X-Gemach": B.slug }, body: multipart("logo", PNG, "image/png") })).status, 403);
  assert.equal(R2.length, 0);
  const r = await up(multipart("logo", WEBP, "image/webp"));
  assert.equal(r.status, 200);
  const d = await r.json();
  assert.equal(R2.length, 1);
  assert.match(R2[0].key, /^other-gemach\/logo\/\d+\.webp$/);
  assert.equal(R2[0].opts.httpMetadata.contentType, "image/webp");
  assert.equal(d.logoUrl, `https://assets/${R2[0].key}`);
  assert.equal(DB.Gemachs.find(r => r.id === B.id).fields["Logo URL"], d.logoUrl);
  // the uploaded URL passes the PATCH prefix check
  assert.equal((await call(`/admin/gemach`, { method: "PATCH", headers: jsonB, body: JSON.stringify({ logoUrl: d.logoUrl }) })).status, 200);
});

await t("v3 borrower emails: HTML with theme band, logo, contrast text; text part unchanged", async () => {
  DB.Requests.push(rec("recREQA0000000V31", { "Request ID": "R-931", Name: "Barry", Status: "New", "Items Requested": ["recTYPEA000000002"], Gemach: [A.id], "Gemach Slug": [A.slug] }));
  const r = await call(`/admin/requests/recREQA0000000V31/decline`, { method: "POST", headers: jsonH(tokenA), body: JSON.stringify({ message: "Sorry <b>Barry</b>", sendMessage: true }) });
  assert.equal(r.status, 200);
  // R-004 has no email -> no mail; use a fresh request with email on gemach B
  DB.Requests.push(rec("recREQB0000000009", { "Request ID": "R-990", Name: "Z", Email: "z@example.com", Status: "New", "Items Requested": ["recTYPEB000000001"], Gemach: [B.id], "Gemach Slug": [B.slug] }));
  await call(`/admin/requests/recREQB0000000009/decline`, { method: "POST", headers: jsonB, body: JSON.stringify({ message: "Sorry <b>Z</b>", sendMessage: true }) });
  const mail = resendCalls().at(-1);
  assert.deepEqual(mail.to, ["z@example.com"]);
  assert.equal(mail.text, "Sorry <b>Z</b>\n\n—\nOther Gemach\n516-555-2222 · b@example.com");
  assert.ok(mail.html.includes("Sorry &lt;b&gt;Z&lt;/b&gt;"));
  assert.ok(mail.html.includes("background:#F5E6A8;color:#111111"), "light theme -> dark text");
  assert.ok(mail.html.includes(`<img src="https://assets/other-gemach/logo/`));
  assert.ok(mail.html.includes("max-width:600px"));
});

// ─── Round 4: network admin, condition, names, loan logging, categories ──────
DB.Admins.push(
  rec("recADMINNET000001", { Name: "Net Admin", Email: "Net@Example.com", Active: true, Role: "Network Admin", Gemachs: [] }),
  rec("recADMINDEMOTED01", { Name: "Demoted", Email: "demoted@example.com", Active: true, Role: "Owner", Gemachs: [A.id] }),
  rec("recADMINVOL000001", { Name: "Vol", Email: "vol@example.com", Active: true, Role: "Volunteer", Gemachs: [A.id] }),
);
DB.Gemachs.push(rec("recHIDDENGEMACH01", { Name: "Hidden Gemach", Slug: "hidden-one", Active: false, Mode: "Full", Category: "Baby", "Display Order": 90 }));
const tokNet = await sign({ email: "net@example.com", name: "Net Admin", role: "Network Admin", gemachs: [] });
const tokDemoted = await sign({ email: "demoted@example.com", name: "Demoted", role: "Network Admin", gemachs: [] }); // stale JWT, Airtable says Owner
const tokVol = await sign({ email: "vol@example.com", name: "Vol", role: "Volunteer", gemachs: [{ id: A.id, slug: A.slug, name: "WH" }] });
const J = (t, extra = {}) => ({ ...auth(t), "Content-Type": "application/json", ...extra });
const req = (t, method, path, body) => call(path, { method, headers: J(t), body: body === undefined ? undefined : JSON.stringify(body) });

const NET_ROUTES = [
  ["GET", "/admin/network/gemachs"], ["POST", "/admin/network/gemachs", { name: "X", category: "Other", mode: "Full" }],
  ["PATCH", `/admin/network/gemachs/${A.id}`, { name: "Hacked" }],
  ["GET", "/admin/network/admins"], ["POST", "/admin/network/admins", { name: "E", email: "e@x.com", role: "Owner", gemachIds: [A.id] }],
  ["PATCH", "/admin/network/admins/recADMIN000000001", { role: "Volunteer" }],
  ["GET", "/admin/network/categories"], ["POST", "/admin/network/categories", { name: "Evil" }],
  ["PATCH", "/admin/network/categories/recCAT0000000000A", { name: "Evil" }],
];

await t("r4 network routes: Owner, Volunteer and stale-JWT (demoted) Network Admin all get 403; nothing written", async () => {
  const snap = JSON.stringify([DB.Gemachs, DB.Admins, DB["Product Categories"]]);
  for (const [tok, who] of [[tokenA, "owner"], [tokVol, "volunteer"], [tokDemoted, "demoted network admin"]]) {
    for (const [m, path, body] of NET_ROUTES) {
      const r = await req(tok, m, "/api" + path, body);
      assert.equal(r.status, 403, `${who} ${m} ${path}`);
    }
  }
  assert.equal(JSON.stringify([DB.Gemachs, DB.Admins, DB["Product Categories"]]), snap);
  assert.equal((await call("/admin/network/gemachs")).status, 401, "no token");
});

await t("r4 Network Admin: /admin/me lists ALL gemachs incl. hidden with active flag; can open a hidden gemach; public stays active-only", async () => {
  const me = await (await call("/admin/me", { headers: auth(tokNet) })).json();
  const hidden = me.gemachs.find(g => g.slug === "hidden-one");
  assert.deepEqual(hidden, { id: "recHIDDENGEMACH01", slug: "hidden-one", name: "Hidden Gemach", active: false });
  assert.ok(me.gemachs.every(g => typeof g.active === "boolean"));
  assert.equal((await call("/admin/gemach?g=hidden-one", { headers: auth(tokNet) })).status, 200);
  assert.equal((await call("/admin/gemach?g=hidden-one", { headers: auth(tokenA) })).status, 403);
  assert.equal((await call("/public/gemach/hidden-one")).status, 404);
  const dir = await (await call("/public/directory")).json();
  assert.ok(!dir.gemachs.some(g => g.slug === "hidden-one"));
  // login + session refresh also carry all gemachs for network admins
  const r = await call(`/admin/login`, { method: "POST", body: JSON.stringify({ googleToken: "abc" }) });
  assert.equal(r.status, 200); // (Barry is an Owner in the mock) — network variant covered via /admin/me
});

await t("r4 GET /admin/network/gemachs: all gemachs sorted by name with counts", async () => {
  const d = await (await req(tokNet, "GET", "/admin/network/gemachs")).json();
  assert.deepEqual(d.map(g => g.name), [...d.map(g => g.name)].sort((a, b) => a.localeCompare(b)));
  const a = d.find(g => g.id === A.id);
  assert.deepEqual(Object.keys(a).sort(), ["active", "adminCount", "browseCategoryIds", "category", "comingSoon", "displayOrder", "email", "id", "itemCount", "mode", "name", "phone", "slug"]);
  assert.equal(a.adminCount, 4, "Barry + v@ + Demoted + Vol are active admins of A");
  assert.ok(d.some(g => g.slug === "hidden-one" && g.active === false && g.category === "Baby"));
});

let createdG;
await t("r4 POST /admin/network/gemachs: validation, auto slug uniqueness, defaults", async () => {
  assert.equal((await req(tokNet, "POST", "/admin/network/gemachs", { name: "", category: "Other" })).status, 400);
  assert.equal((await req(tokNet, "POST", "/admin/network/gemachs", { name: "Z", category: "Toys" })).status, 400);
  assert.equal((await req(tokNet, "POST", "/admin/network/gemachs", { name: "Z", category: "Other", mode: "Shop" })).status, 400);
  assert.equal((await req(tokNet, "POST", "/admin/network/gemachs", { name: "Z", category: "Other", email: "nope" })).status, 400);
  assert.equal((await req(tokNet, "POST", "/admin/network/gemachs", { name: "Z", category: "Other", slug: "Bad Slug" })).status, 400);
  assert.equal((await req(tokNet, "POST", "/admin/network/gemachs", { name: "Z", category: "Other", slug: "wh-medical" })).status, 409);
  const dupName = await req(tokNet, "POST", "/admin/network/gemachs", { name: "  other   GEMACH ", category: "Other" });
  assert.equal(dupName.status, 409);
  assert.equal((await dupName.json()).error, "Another gemach already uses that name.");
  const r = await req(tokNet, "POST", "/admin/network/gemachs", { name: "  Other   Gemach! ", category: "Wedding & Events", mode: "Directory", email: "og@example.com" });
  assert.equal(r.status, 201);
  createdG = await r.json();
  assert.equal(createdG.slug, "other-gemach-2", "suffix when taken");
  assert.equal(createdG.active, false);
  const f = DB.Gemachs.find(x => x.id === createdG.id).fields;
  assert.equal(f.Name, "Other Gemach!");
  assert.deepEqual(f.Community, ["recCCCCCCCCCCCCC1"], "same community as wh-medical");
  assert.equal(f["Request Style"], "Dates"); assert.equal(f["Primary Contact"], "Email"); assert.equal(f["Theme Color"], "#1B3A4B");
  assert.equal(f["Display Order"], 100, "max (90) + 10");
  assert.equal(f.Mode, "Directory"); assert.equal(f.Category, "Wedding & Events");
  const r3 = await (await req(tokNet, "POST", "/admin/network/gemachs", { name: "Other Gemach?", category: "Other", phone: "516-555-1212", email: "x@y.co" })).json();
  assert.equal(r3.slug, "other-gemach-3");
  assert.equal(DB.Gemachs.find(x => x.id === r3.id).fields["Primary Contact"], "Call");
  const r4 = await (await req(tokNet, "POST", "/admin/network/gemachs", { name: "Ohel Chésed & Co!", category: "Food" })).json();
  assert.equal(r4.slug, "ohel-chesed-and-co");
});

await t("r4 PATCH /admin/network/gemachs: slug only while inactive, unique & valid; other fields validated", async () => {
  assert.equal((await req(tokNet, "PATCH", `/admin/network/gemachs/${A.id}`, { slug: "new-wh" })).status, 400, "active gemach slug locked");
  assert.equal((await req(tokNet, "PATCH", `/admin/network/gemachs/${createdG.id}`, { slug: "wh-medical" })).status, 409);
  assert.equal((await req(tokNet, "PATCH", `/admin/network/gemachs/${createdG.id}`, { slug: "-bad" })).status, 400);
  assert.equal((await req(tokNet, "PATCH", `/admin/network/gemachs/${createdG.id}`, { category: "Toys" })).status, 400);
  const books = await req(tokNet, "PATCH", `/admin/network/gemachs/${createdG.id}`, { category: "Books" });
  assert.equal(books.status, 200, "Books is a gemach category");
  assert.equal(DB.Gemachs.find(x => x.id === createdG.id).fields.Category, "Books");
  assert.equal((await req(tokNet, "PATCH", `/admin/network/gemachs/${createdG.id}`, { category: "Wedding & Events" })).status, 200);
  assert.equal((await req(tokNet, "PATCH", `/admin/network/gemachs/${createdG.id}`, { active: "yes" })).status, 400);
  assert.equal((await req(tokNet, "PATCH", `/admin/network/gemachs/recNOPENOPENOPE01`, { name: "x" })).status, 404);
  const r = await req(tokNet, "PATCH", `/admin/network/gemachs/${createdG.id}`, { slug: "kallah-gowns", name: "Kallah Gowns", displayOrder: 5, mode: "Full" });
  assert.equal(r.status, 200);
  const d = await r.json();
  assert.equal(d.slug, "kallah-gowns"); assert.equal(d.name, "Kallah Gowns"); assert.equal(d.displayOrder, 5); assert.equal(d.mode, "Full");
  assert.equal((await req(tokNet, "PATCH", `/admin/network/gemachs/${createdG.id}`, { active: true })).status, 200);
  assert.equal((await req(tokNet, "PATCH", `/admin/network/gemachs/${createdG.id}`, { slug: "kallah-2" })).status, 400, "locked once active");
  assert.equal((await call("/public/gemach/kallah-gowns")).status, 200, "now public");
});

await t("r4 admins: list, create (dup 409, bad gemach 400), invite email content", async () => {
  const list = await (await req(tokNet, "GET", "/admin/network/admins")).json();
  const barry = list.find(a => a.email === "barry@example.com");
  assert.deepEqual(barry.gemachs, [{ id: A.id, slug: A.slug, name: "West Hempstead Medical Gemach" }]);
  assert.equal(barry.role, "Owner"); assert.equal(barry.active, true);
  assert.equal((await req(tokNet, "POST", "/admin/network/admins", { name: "Dup", email: "BARRY@example.com", role: "Owner", gemachIds: [A.id] })).status, 409);
  assert.equal((await req(tokNet, "POST", "/admin/network/admins", { name: "N", email: "n1@example.com", role: "Owner", gemachIds: ["recNOPENOPENOPE01"] })).status, 400);
  assert.equal((await req(tokNet, "POST", "/admin/network/admins", { name: "N", email: "n1@example.com", role: "Boss", gemachIds: [A.id] })).status, 400);
  assert.equal((await req(tokNet, "POST", "/admin/network/admins", { name: "N", email: "n1@example.com", role: "Owner", gemachIds: [] })).status, 400, "needs a gemach");
  assert.equal((await req(tokNet, "POST", "/admin/network/admins", { name: "N", email: "bad", role: "Owner", gemachIds: [A.id] })).status, 400);
  const mailsBefore = resendCalls().length;
  const r = await req(tokNet, "POST", "/admin/network/admins", { name: "Rivka", email: "Rivka@Example.com", role: "Manager", gemachIds: [A.id, createdG.id], sendInvite: true });
  assert.equal(r.status, 201);
  const d = await r.json();
  assert.equal(d.email, "rivka@example.com"); assert.equal(d.active, true); assert.equal(d.invited, true);
  assert.deepEqual(d.gemachs.map(g => g.slug), [A.slug, "kallah-gowns"]);
  const mail = resendCalls().at(-1);
  assert.equal(resendCalls().length, mailsBefore + 1);
  assert.deepEqual(mail.to, ["rivka@example.com"]);
  assert.ok(mail.text.includes("You've been added as an admin of West Hempstead Medical Gemach and Kallah Gowns on whgemachs.org. Sign in with this Google account at https://whgemachs.org/admin"), mail.text);
  assert.ok(mail.html.includes("You&#39;ve been added as an admin"));
  const r2 = await req(tokNet, "POST", "/admin/network/admins", { name: "Quiet", email: "quiet@example.com", role: "Volunteer", gemachIds: [A.id] });
  assert.equal(r2.status, 201);
  assert.equal(resendCalls().length, mailsBefore + 1, "no invite unless asked");
});

await t("r4 admins PATCH: self-demotion/deactivation blocked; others editable", async () => {
  assert.equal((await req(tokNet, "PATCH", "/admin/network/admins/recADMINNET000001", { role: "Owner", gemachIds: [A.id] })).status, 400);
  assert.equal((await req(tokNet, "PATCH", "/admin/network/admins/recADMINNET000001", { active: false })).status, 400);
  assert.equal((await req(tokNet, "PATCH", "/admin/network/admins/recADMINNET000001", { name: "Net A." })).status, 200, "self rename ok");
  const r = await req(tokNet, "PATCH", "/admin/network/admins/recADMINVOL000001", { role: "Manager", gemachIds: [A.id, B.id], active: false });
  assert.equal(r.status, 200);
  const d = await r.json();
  assert.equal(d.role, "Manager"); assert.equal(d.active, false); assert.equal(d.gemachs.length, 2);
  assert.equal((await req(tokNet, "PATCH", "/admin/network/admins/recADMINVOL000001", { gemachIds: [] })).status, 400, "non-network needs a gemach");
  // deactivated volunteer loses access at next session check
  const stale = await sign({ email: "vol@example.com", name: "Vol", role: "Volunteer", gemachs: [{ id: A.id, slug: A.slug, name: "WH" }], iat: Date.now() - 13 * 3600000 });
  assert.equal((await call(`/admin/dashboard`, { headers: auth(stale) })).status, 401);
});

await t("r4 categories: list/create/patch with validation and cache purge", async () => {
  const deleted = [];
  globalThis.caches = { default: { match: async () => undefined, put: async () => {}, delete: async rq => { deleted.push(rq.url); return true; } } };
  try {
    const list = await (await req(tokNet, "GET", "/admin/network/categories")).json();
    assert.ok(list.some(c => c.name === "Hidden" && c.active === false), "includes inactive");
    assert.equal((await req(tokNet, "POST", "/admin/network/categories", { name: "" })).status, 400);
    assert.equal((await req(tokNet, "POST", "/admin/network/categories", { name: "wheelchairs" })).status, 409, "case-insensitive dup");
    assert.equal((await req(tokNet, "POST", "/admin/network/categories", { name: "Cribs", icon: "not an emoji at all" })).status, 400);
    const r = await req(tokNet, "POST", "/admin/network/categories", { name: " Cribs ", icon: "🛏️", keywords: "crib, bassinet,, pack n play", displayOrder: 30 });
    assert.equal(r.status, 201);
    const cat = await r.json();
    assert.deepEqual({ name: cat.name, icon: cat.icon, keywords: cat.keywords, active: cat.active },
      { name: "Cribs", icon: "🛏️", keywords: ["crib", "bassinet", "pack n play"], active: true });
    assert.ok(!("displayOrder" in cat), "no display order (categories are A–Z; an old admin page sending one is ignored)");
    await Promise.allSettled(waits);
    assert.ok(deleted.some(u => u.endsWith("/directory")) && deleted.some(u => u.endsWith("/gemach/wh-medical")));
    const p = await (await req(tokNet, "PATCH", `/admin/network/categories/${cat.id}`, { active: false, keywords: ["cot"] })).json();
    assert.equal(p.active, false); assert.deepEqual(p.keywords, ["cot"]);
    assert.equal((await req(tokNet, "PATCH", `/admin/network/categories/${cat.id}`, { name: "Walkers" })).status, 409);
    assert.equal((await req(tokNet, "PATCH", `/admin/network/categories/recCAT0000000000A`, { name: "Wheelchairs" })).status, 200, "same name on self ok");
    globalThis.__catCribs = cat.id;
  } finally { delete globalThis.caches; }
});

await t("r4 item types: categoryId in GET, validated on POST/PATCH ('' clears, inactive/unknown 400), cross-gemach 404", async () => {
  const H = J(tokenA, { "X-Gemach": A.slug });
  const types = await (await call("/admin/catalog/item-types", { headers: H })).json();
  assert.equal(types.find(x => x.id === "recTYPEA000000001").categoryId, "recCAT0000000000A");
  assert.equal(types.find(x => x.id === "recTYPEA000000002").categoryId, null);
  const cats = await (await call("/admin/catalog/categories", { headers: H })).json();
  assert.deepEqual(cats.map(c => c.name), ["Walkers", "Wheelchairs", "Zebra"], "active only, A–Z (Cribs deactivated)");
  const patch = (id, b, h = H) => call(`/admin/catalog/item-types/${id}`, { method: "PATCH", headers: h, body: JSON.stringify(b) });
  assert.equal((await patch("recTYPEA000000002", { categoryId: "recCAT0000000000D" })).status, 400, "inactive");
  assert.equal((await patch("recTYPEA000000002", { categoryId: globalThis.__catCribs })).status, 400, "deactivated");
  assert.equal((await patch("recTYPEA000000002", { categoryId: "recNOPENOPENOPE01" })).status, 400, "unknown");
  assert.equal((await patch("recTYPEA000000002", { categoryId: "junk" })).status, 400);
  assert.equal((await patch("recTYPEA000000002", { categoryId: "recCAT0000000000B" })).status, 200);
  assert.deepEqual(DB["Item Types"].find(x => x.id === "recTYPEA000000002").fields["Product Category"], ["recCAT0000000000B"]);
  assert.equal((await patch("recTYPEA000000001", { categoryId: "" })).status, 200);
  assert.deepEqual(DB["Item Types"].find(x => x.id === "recTYPEA000000001").fields["Product Category"], []);
  assert.equal((await patch("recTYPEB000000001", { categoryId: "recCAT0000000000A" })).status, 404, "other gemach's type");
  assert.equal(DB["Item Types"].find(x => x.id === "recTYPEB000000001").fields["Product Category"], undefined);
  const c1 = await call("/admin/catalog/item-types", { method: "POST", headers: H, body: JSON.stringify({ name: "Rollator", categoryId: "recCAT0000000000D" }) });
  assert.equal(c1.status, 400);
  const c2 = await call("/admin/catalog/item-types", { method: "POST", headers: H, body: JSON.stringify({ name: "Rollator", categoryId: "recCAT0000000000B" }) });
  assert.equal(c2.status, 200);
  assert.deepEqual((await c2.json()).fields["Product Category"], ["recCAT0000000000B"]);
});

await t("r4 item condition validated on create/update", async () => {
  const H = J(tokenA, { "X-Gemach": A.slug });
  assert.equal((await call("/admin/catalog/items/recITEMA000000001", { method: "PATCH", headers: H, body: JSON.stringify({ condition: "Fair" }) })).status, 400);
  assert.equal((await call("/admin/catalog/items/recITEMA000000001", { method: "PATCH", headers: H, body: JSON.stringify({ condition: "" }) })).status, 400);
  assert.equal((await call("/admin/catalog/items/recITEMA000000001", { method: "PATCH", headers: H, body: JSON.stringify({ condition: "Needs Repair" }) })).status, 200);
  assert.equal(DB.Items.find(x => x.id === "recITEMA000000001").fields.Condition, "Needs Repair");
  assert.equal((await call("/admin/catalog/items", { method: "POST", headers: H, body: JSON.stringify({ itemTypeId: "recTYPEA000000001", condition: "Out of Service" }) })).status, 400);
  const ok = await call("/admin/catalog/items", { method: "POST", headers: H, body: JSON.stringify({ itemTypeId: "recTYPEA000000001", condition: "Needs Repair" }) });
  assert.equal(ok.status, 200);
  assert.equal((await ok.json()).fields.Condition, "Needs Repair");
});

await t("inventory sheet: item notes save on the item for every status; /assign without notes leaves loan notes alone", async () => {
  const H = J(tokenA, { "X-Gemach": A.slug });
  const item = () => DB.Items.find(x => x.id === "recITEMA000000001").fields;
  const patch = b => call("/admin/catalog/items/recITEMA000000001", { method: "PATCH", headers: H, body: JSON.stringify(b) });
  const assign = b => call("/admin/inventory/recITEMA000000001/assign", { method: "POST", headers: H, body: JSON.stringify(b) });
  // Available: a note saves on the item.
  assert.equal((await patch({ notes: "Blue" })).status, 200);
  assert.equal(item().Notes, "Blue");
  // Needs Repair: /assign sets the condition and does not touch the item's note; the note PATCH still saves.
  assert.equal((await assign({ status: "Needs Repair" })).status, 200);
  assert.equal(item().Condition, "Needs Repair");
  assert.equal(item().Notes, "Blue", "assign leaves the item note alone");
  assert.equal((await patch({ notes: "Blue, broken armrest" })).status, 200);
  assert.equal(item().Notes, "Blue, broken armrest");
  // On Loan: the loan gets no Notes unless the caller sends some; the item note is edited separately.
  const r = await assign({ status: "On Loan", borrowerName: "Dina Cohen", borrowerPhone: "5165550100" });
  assert.equal(r.status, 200);
  const loanLabel = (await r.json()).loanId;
  const loan = DB.Loans.find(l => l.fields["Loan ID"] === loanLabel);
  assert.ok(loan, "loan created");
  assert.ok(!loan.fields.Notes, "loan has no notes from this sheet");
  assert.equal((await patch({ notes: "Blue, left wheel squeaks" })).status, 200);
  assert.equal(item().Notes, "Blue, left wheel squeaks");
  assert.ok(!loan.fields.Notes, "item note edit never touches the loan");
  // Back to Available for later tests.
  assert.equal((await assign({ status: "Available", existingLoanId: loan.id })).status, 200);
  await patch({ condition: "Good", notes: "" });
});

await t("inventory sheet: city + state saved on the borrower and shown on the unit (optional; bad state refused)", async () => {
  const H = J(tokenA, { "X-Gemach": A.slug });
  const mk = await call("/admin/catalog/items", { method: "POST", headers: H, body: JSON.stringify({ itemTypeId: "recTYPEA000000001", itemId: "WC-CITY" }) });
  const unitId = (await mk.json()).id;
  const assign = b => call(`/admin/inventory/${unitId}/assign`, { method: "POST", headers: H, body: JSON.stringify(b) });
  const who = { borrowerName: "Shira Weiss", borrowerPhone: "5165550333" };
  assert.equal((await assign({ status: "On Loan", ...who, borrowerCity: "Malverne", borrowerState: "XX" })).status, 400);
  const r = await assign({ status: "On Loan", ...who, borrowerCity: "Malverne", borrowerState: "NY" });
  assert.equal(r.status, 200, await r.clone().text());
  const label = (await r.json()).loanId;
  const inv = await (await call("/admin/inventory", { headers: H })).json();
  const cl = inv.find(i => i.id === unitId).currentLoan;
  assert.deepEqual([cl.borrowerName, cl.borrowerCity, cl.borrowerState], ["Shira Weiss", "Malverne", "NY"]);
  const loan = DB.Loans.find(l => l.fields["Loan ID"] === label);
  const bor = DB.Borrowers.find(b => b.id === loan.fields.Borrower[0]).fields;
  assert.deepEqual([bor.City, bor.State], ["Malverne", "NY"]);
  assert.equal((await assign({ status: "Available", existingLoanId: loan.id })).status, 200);
});

await t("inventory sheet: expected return date on a manual loan (saved, validated, editable, clearable)", async () => {
  const H = J(tokenA, { "X-Gemach": A.slug });
  // A fresh unit, so earlier tests' loans on the shared fixtures can't get in the way.
  const mk = await call("/admin/catalog/items", { method: "POST", headers: H, body: JSON.stringify({ itemTypeId: "recTYPEA000000001", itemId: "WC-ER1" }) });
  assert.equal(mk.status, 200);
  const unitId = (await mk.json()).id;
  const assign = b => call(`/admin/inventory/${unitId}/assign`, { method: "POST", headers: H, body: JSON.stringify(b) });
  const borrower = { borrowerName: "Dina Cohen", borrowerPhone: "5165550100" };
  // Bad dates are refused and nothing is created.
  const before = DB.Loans.length;
  assert.equal((await assign({ status: "On Loan", ...borrower, dateBorrowed: "2026-10-16", expectedReturn: "not-a-date" })).status, 400);
  const early = await assign({ status: "On Loan", ...borrower, dateBorrowed: "2026-10-16", expectedReturn: "2026-10-10" });
  assert.equal(early.status, 400);
  assert.match((await early.json()).error, /before the date borrowed/);
  assert.equal(DB.Loans.length, before, "no loan created for a bad date");
  // A good date is stored on the new loan.
  const r = await assign({ status: "On Loan", ...borrower, dateBorrowed: "2026-10-16", expectedReturn: "2026-10-30" });
  assert.equal(r.status, 200);
  const label = (await r.json()).loanId;
  const loan = DB.Loans.find(l => l.fields["Loan ID"] === label);
  assert.equal(loan.fields["Expected Return"], "2026-10-30");
  // The inventory list returns it for the sheet.
  const inv = await (await call("/admin/inventory", { headers: H })).json();
  assert.equal(inv.find(i => i.id === unitId).currentLoan.expectedReturn, "2026-10-30");
  // Editing the existing loan changes it; an empty value clears it; leaving the key out leaves it alone.
  assert.equal((await assign({ status: "On Loan", ...borrower, existingLoanId: loan.id, dateBorrowed: "2026-10-16", expectedReturn: "2026-11-06" })).status, 200);
  assert.equal(loan.fields["Expected Return"], "2026-11-06");
  assert.equal((await assign({ status: "On Loan", ...borrower, existingLoanId: loan.id, dateBorrowed: "2026-10-16" })).status, 200);
  assert.equal(loan.fields["Expected Return"], "2026-11-06", "no expectedReturn key = unchanged");
  assert.equal((await assign({ status: "On Loan", ...borrower, existingLoanId: loan.id, dateBorrowed: "2026-10-16", expectedReturn: null })).status, 200);
  assert.ok(!loan.fields["Expected Return"], "null clears it");
  assert.equal((await assign({ status: "Available", existingLoanId: loan.id })).status, 200);
});

await t("network: home page categories on a gemach (listed, saved, validated, replaced, cleared)", async () => {
  const patch = b => req(tokNet, "PATCH", `/admin/network/gemachs/${B.id}`, b);
  const ids = async () => (await (await req(tokNet, "GET", "/admin/network/gemachs")).json()).find(g => g.id === B.id).browseCategoryIds;
  assert.deepEqual(await ids(), []);
  for (const bad of [["recCAT0000000000D"], ["recNOPE"], ["recCAT9999999999Z"], "recCAT0000000000A", [5]]) assert.equal((await patch({ browseCategoryIds: bad })).status, 400, JSON.stringify(bad));
  assert.deepEqual(await ids(), [], "rejected requests change nothing");
  const r = await patch({ browseCategoryIds: ["recCAT0000000000A", "recCAT0000000000B", "recCAT0000000000A"] });
  assert.equal(r.status, 200);
  assert.deepEqual((await r.json()).browseCategoryIds.sort(), ["recCAT0000000000A", "recCAT0000000000B"]);
  assert.deepEqual((await ids()).sort(), ["recCAT0000000000A", "recCAT0000000000B"]);
  await patch({ browseCategoryIds: ["recCAT0000000000C"] });
  assert.deepEqual(await ids(), ["recCAT0000000000C"], "replaced, not added");
  await patch({ browseCategoryIds: [] });
  assert.deepEqual(await ids(), [], "cleared");
});

await t("network: gemach types (starts from the standard list, add, rename moves gemachs, delete only when unused, new type usable)", async () => {
  const api = (m, path, b) => req(tokNet, m, `/admin/network/gemach-types${path}`, b);
  const list = await (await api("GET", "")).json();
  assert.deepEqual(list.map(x => x.name), ["Baby", "Books", "Clothing", "Food", "Medical", "Other", "Wedding & Events"], "seeded, listed A–Z");
  assert.ok(list.every(x => !("displayOrder" in x)), "no display order on types");
  assert.equal(list.find(x => x.name === "Baby").gemachCount, 1, "counts gemachs using it (Hidden Gemach)");
  assert.equal((await (await api("GET", "")).json()).length, 7, "seeding happens once");
  assert.equal((await api("POST", "", { name: "  " })).status, 400);
  assert.equal((await api("POST", "", { name: "baby" })).status, 409, "duplicate (case-insensitive)");
  const mk = await api("POST", "", { name: "Home & Appliances" });
  assert.equal(mk.status, 201);
  assert.deepEqual((await (await api("GET", "")).json()).map(x => x.name).slice(3, 6), ["Food", "Home & Appliances", "Medical"], "a new type lands in A–Z place");
  const home = await mk.json();
  assert.equal(home.gemachCount, 0);
  // a gemach can be given the new type, and unknown types are still refused
  assert.equal((await req(tokNet, "PATCH", `/admin/network/gemachs/${B.id}`, { category: "Toys" })).status, 400);
  const set = await req(tokNet, "PATCH", `/admin/network/gemachs/${B.id}`, { category: "Home & Appliances" });
  assert.equal(set.status, 200); assert.equal((await set.json()).category, "Home & Appliances");
  // can't delete while used
  assert.equal((await api("DELETE", `/${home.id}`)).status, 409);
  // rename carries the gemach along
  const rn = await api("PATCH", `/${home.id}`, { name: "Household" });
  assert.equal(rn.status, 200); assert.equal((await rn.json()).gemachCount, 1);
  const g = (await (await req(tokNet, "GET", "/admin/network/gemachs")).json()).find(x => x.id === B.id);
  assert.equal(g.category, "Household");
  assert.equal((await api("PATCH", `/${home.id}`, { name: "Baby" })).status, 409);
  // free it, then delete
  await req(tokNet, "PATCH", `/admin/network/gemachs/${B.id}`, { category: "Other" });
  assert.equal((await api("DELETE", `/${home.id}`)).status, 200);
  assert.ok(!(await (await api("GET", "")).json()).some(x => x.name === "Household"));
  assert.equal((await api("DELETE", `/${home.id}`)).status, 404);
  assert.equal((await call("/admin/network/gemach-types", { headers: auth(tokenA) })).status, 403, "not for gemach admins");
});

await t("r4 gemach name editable via PATCH /admin/gemach (1..100, trimmed); slug unchanged", async () => {
  const H = J(tokenA, { "X-Gemach": A.slug });
  const p = b => call("/admin/gemach", { method: "PATCH", headers: H, body: JSON.stringify(b) });
  assert.equal((await p({ name: "   " })).status, 400);
  assert.equal((await p({ name: "x".repeat(101) })).status, 400);
  const d = await (await p({ name: "  West Hempstead   Medical Gemach  " })).json();
  assert.equal(d.name, "West Hempstead Medical Gemach"); assert.equal(d.slug, A.slug);
  assert.equal((await p({ name: 5 })).status, 400);
});

await t("r4 history from loan record: cancel (empty body), return, pickup log borrower/itemType/itemCode/loanId", async () => {
  DB.Borrowers.push(rec("recBORROWER000001", { Name: "Leah Stern", Gemach: [A.id], "Gemach Slug": [A.slug] }));
  DB.Loans.push(
    rec("recLOANRES0000001", { "Loan ID": "L-501", Status: "Reserved", Borrower: ["recBORROWER000001"], "Item to Reserve": ["recTYPEA000000003"], Gemach: [A.id], "Gemach Slug": [A.slug] }),
    rec("recLOANACT0000001", { "Loan ID": "L-502", Status: "Active", Borrower: ["recBORROWER000001"], Item: ["recITEMA000000002"], Gemach: [A.id], "Gemach Slug": [A.slug] }),
    rec("recLOANRES0000002", { "Loan ID": "L-503", Status: "Reserved", Borrower: ["recBORROWER000001"], "Item to Reserve": ["recTYPEA000000001"], Gemach: [A.id], "Gemach Slug": [A.slug] }),
  );
  const H = J(tokenA, { "X-Gemach": A.slug });
  const logs = DB["tblC3PY7f5sXQDMJK"];
  const lastLog = async type => { await Promise.allSettled(waits); return [...logs].reverse().find(l => l.fields["Event Type"] === type).fields; };
  assert.equal((await call("/admin/reservations/recLOANRES0000001/cancel", { method: "POST", headers: H })).status, 200);
  let l = await lastLog("Reservation Cancelled");
  assert.equal(l.Borrower, "Leah Stern"); assert.equal(l["Item Type"], "Shower Chair"); assert.equal(l["Loan ID"], "L-501");
  assert.equal(l.Admin, "Bárry ✡");
  await call("/admin/loans/recLOANACT0000001/return", { method: "POST", headers: H, body: JSON.stringify({ borrower: "SPOOF", loanId: "L-999" }) });
  l = await lastLog("Item Returned");
  assert.equal(l.Borrower, "Leah Stern", "record wins over body"); assert.equal(l["Loan ID"], "L-502");
  assert.equal(l["Item Code"], "WC-002"); assert.equal(l["Item Type"], "Wheelchair");
  // WC-001 went out in an earlier test: a unit can't be on two loans at once
  const busy = await call("/admin/loans/recLOANRES0000002/pickup", { method: "POST", headers: H, body: JSON.stringify({ itemId: "recITEMA000000001" }) });
  assert.equal(busy.status, 409); assert.match((await busy.json()).error, /already out on loan/);
  DB.Items.push(rec("recITEMA000000003", { "Item ID": "WC-003", "Item Type": ["recTYPEA000000001"], Active: true, Status: "Available", Gemach: [A.id], "Gemach Slug": [A.slug] }));
  assert.equal((await call("/admin/loans/recLOANRES0000002/pickup", { method: "POST", headers: H, body: JSON.stringify({ itemId: "recITEMA000000003" }) })).status, 200);
  l = await lastLog("Loan Created");
  assert.equal(l.Borrower, "Leah Stern"); assert.equal(l["Item Code"], "WC-003"); assert.equal(l["Item Type"], "Wheelchair"); assert.equal(l["Loan ID"], "L-503");
  // cross-gemach loan still 404
  const tB = await sign({ email: "b@example.com", name: "Bee", role: "Manager", gemachs: [{ id: B.id, slug: B.slug, name: "Other" }] });
  assert.equal((await call("/admin/reservations/recLOANRES0000001/cancel", { method: "POST", headers: J(tB, { "X-Gemach": B.slug }) })).status, 404);
});

// ─── Round 5: live NA check, unique names, legacy inventory when inactive, id-based gemach match ──
await t("r5 stale Network Admin JWT: after downgrade cannot reach another gemach; after deactivation 401", async () => {
  DB.Admins.push(
    rec("recADMINNADOWN001", { Name: "Down", Email: "down@example.com", Active: true, Role: "Network Admin", Gemachs: [] }),
    rec("recADMINNAOFF0001", { Name: "Off", Email: "off@example.com", Active: true, Role: "Network Admin", Gemachs: [] }),
  );
  X.clearMemo();
  const tDown = await sign({ email: "down@example.com", name: "Down", role: "Network Admin", gemachs: [] });
  const tOff = await sign({ email: "off@example.com", name: "Off", role: "Network Admin", gemachs: [] });
  assert.equal((await call(`/admin/dashboard?g=${B.slug}`, { headers: auth(tDown) })).status, 200, "live NA ok");
  assert.equal((await call(`/admin/dashboard?g=${B.slug}`, { headers: auth(tOff) })).status, 200, "live NA ok");
  Object.assign(DB.Admins.find(r => r.id === "recADMINNADOWN001").fields, { Role: "Owner", Gemachs: [A.id] });
  DB.Admins.find(r => r.id === "recADMINNAOFF0001").fields.Active = false;
  X.clearMemo(); // simulate the 60s memo expiring
  const r1 = await call(`/admin/dashboard?g=${B.slug}`, { headers: auth(tDown) });
  assert.notEqual(r1.status, 200); assert.equal(r1.status, 401);
  assert.equal((await call(`/admin/gemach?g=${A.slug}`, { headers: auth(tDown) })).status, 401);
  assert.equal((await call(`/admin/dashboard?g=${B.slug}`, { headers: auth(tOff) })).status, 401);
  // /admin/me returns the live role/gemachs + a fresh token for the downgraded admin; deactivated -> 401
  const me = await call(`/admin/me`, { headers: auth(tDown) });
  const md = await me.json();
  assert.equal(md.role, "Owner"); assert.deepEqual(md.gemachs.map(g => g.slug), [A.slug]);
  const fresh = me.headers.get("X-Session-Token");
  assert.ok(fresh);
  assert.equal((await call(`/admin/dashboard?g=${A.slug}`, { headers: auth(fresh) })).status, 200);
  assert.equal((await call(`/admin/dashboard?g=${B.slug}`, { headers: auth(fresh) })).status, 403);
  assert.equal((await call(`/admin/me`, { headers: auth(tOff) })).status, 401);
});

await t("r5 /admin/me picks up a promotion to Network Admin without re-login (fresh token)", async () => {
  DB.Admins.push(rec("recADMINPROMO0001", { Name: "Promo", Email: "promo@example.com", Active: true, Role: "Manager", Gemachs: [A.id] }));
  const tP = await sign({ email: "promo@example.com", name: "Promo", role: "Manager", gemachs: [{ id: A.id, slug: A.slug, name: "West Hempstead Medical Gemach", active: true }] });
  assert.equal((await req(tP, "GET", "/admin/network/gemachs")).status, 403);
  DB.Admins.at(-1).fields.Role = "Network Admin";
  const me = await call(`/admin/me`, { headers: auth(tP) });
  assert.equal((await me.json()).role, "Network Admin");
  const fresh = me.headers.get("X-Session-Token");
  assert.ok(fresh);
  assert.equal((await req(fresh, "GET", "/admin/network/gemachs")).status, 200);
  DB.Admins.at(-1).fields.Active = false;
});

await t("r5 gemach names unique (case/space-insensitive): PATCH /admin/gemach and network PATCH -> 409; own name ok", async () => {
  const tA = await sign({ email: "barry@example.com", name: "Bárry ✡", role: "Owner", gemachs: [{ id: A.id, slug: A.slug, name: "WH" }] });
  const other = DB.Gemachs.find(r => r.id === B.id).fields.Name;
  const r = await call("/admin/gemach", { method: "PATCH", headers: J(tA, { "X-Gemach": A.slug }), body: JSON.stringify({ name: "  " + other.toUpperCase() + " " }) });
  assert.equal(r.status, 409);
  assert.equal((await r.json()).error, "Another gemach already uses that name.");
  const own = DB.Gemachs.find(x => x.id === A.id).fields.Name;
  assert.equal((await call("/admin/gemach", { method: "PATCH", headers: J(tA, { "X-Gemach": A.slug }), body: JSON.stringify({ name: own.toLowerCase() }) })).status, 200, "case change of own name ok");
  DB.Gemachs.find(x => x.id === A.id).fields.Name = own; X.clearMemo();
  const n = await req(tokNet, "PATCH", `/admin/network/gemachs/${B.id}`, { name: own });
  assert.equal(n.status, 409);
  assert.equal(DB.Gemachs.find(x => x.id === B.id).fields.Name, other);
  assert.equal((await req(tokNet, "PATCH", `/admin/network/gemachs/${B.id}`, { name: other })).status, 200, "own name ok");
});

await t("r5 slug rename: admin whose JWT has the old slug can use the new slug (matched by id)", async () => {
  const tB2 = await sign({ email: "b2@example.com", name: "B2", role: "Manager", gemachs: [{ id: B.id, slug: "old-b-slug", name: "Other" }] });
  const r = await call("/admin/dashboard", { headers: J(tB2, { "X-Gemach": B.slug }) });
  assert.equal(r.status, 200);
  assert.equal((await call("/admin/dashboard", { headers: J(tB2, { "X-Gemach": "old-b-slug" }) })).status, 403, "old slug no longer resolves");
  assert.equal((await call("/admin/dashboard", { headers: J(tB2, { "X-Gemach": A.slug }) })).status, 403, "other gemach still forbidden");
});

await t("r5 legacy /inventory returns [] when wh-medical is inactive", async () => {
  const f = DB.Gemachs.find(x => x.id === A.id).fields;
  f.Active = false; X.clearMemo();
  const r = await call("/inventory");
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), []);
  f.Active = true; X.clearMemo();
  assert.ok((await (await call("/inventory")).json()).length > 0);
});

// ─── round 5: submit-request validation ─────────────────────────────────────
{
  const base = { gemach: A.slug, name: "Rivka", phone: "516-555-1234", preferredContact: "WhatsApp", itemsRequested: ["recTYPEA000000002"], neededFrom: plusDays(2) };
  const err = async (body, re, label) => {
    const before = DB.Requests.length;
    const r = await post(`/submit-request`, body);
    assert.equal(r.status, 400, label);
    const e = (await r.json()).error;
    if (re) assert.match(e, re, label);
    assert.equal(DB.Requests.length, before, label + ": nothing written");
  };
  await t("r5 submit: preferredContact defaults to Email; otherwise one of WhatsApp/Phone/SMS/Email (never '' to Airtable)", async () => {
    for (const pc of ["Facebook", "Text", "whatsapp", 5]) await err({ ...base, preferredContact: pc }, /^Please choose the best way to reach you\.$/, `pc=${JSON.stringify(pc)}`);
    for (const pc of [undefined, "", "  "]) {
      const r = await post(`/submit-request`, { ...base, preferredContact: pc });
      assert.equal(r.status, 200, `pc=${JSON.stringify(pc)}`);
      assert.equal(DB.Requests.at(-1).fields["Preferred Contact"], "Email", `pc=${JSON.stringify(pc)} -> Email`);
    }
    for (const pc of ["WhatsApp", "Phone", "SMS", "Email"]) {
      const r = await post(`/submit-request`, { ...base, preferredContact: pc });
      assert.equal(r.status, 200, pc);
      assert.equal(DB.Requests.at(-1).fields["Preferred Contact"], pc);
    }
  });
  await t("r5 submit: email is required (and valid) whatever the preference", async () => {
    for (const pc of ["Email", "WhatsApp", "Phone"]) {
      await err({ ...base, preferredContact: pc, email: "" }, /^Name and email are required\.$/, `missing email (${pc})`);
      await err({ ...base, preferredContact: pc, email: "   " }, /email/i, `blank email (${pc})`);
    }
    await err({ ...base, email: "not-an-email" }, /valid email/i, "bad email");
    await err({ ...base, email: "nope@" }, /valid email/i, "bad email 2");
    const r = await post(`/submit-request`, { ...base, preferredContact: "Email", email: " r@example.com " });
    assert.equal(r.status, 200);
    const f = DB.Requests.at(-1).fields;
    assert.equal(f["Preferred Contact"], "Email"); assert.equal(f.Email, "r@example.com");
  });
  await t("r5 submit Dates: neededFrom required, >= today (NY), <= 2y; return strictly after; open-ended ignores return", async () => {
    await err({ ...base, neededFrom: undefined }, /^Please choose the date you need it from\.$/, "missing from");
    await err({ ...base, neededFrom: "" }, /^Please choose the date you need it from\.$/, "empty from");
    await err({ ...base, neededFrom: "2027-02-30" }, null, "impossible date");
    await err({ ...base, neededFrom: "10/18/2026" }, null, "bad format");
    await err({ ...base, neededFrom: plusDays(-1) }, /past/, "yesterday");
    await err({ ...base, neededFrom: plusDays(800) }, /2 years/, ">2y");
    await err({ ...base, neededUntil: base.neededFrom }, /^The approximate return date must be after the date you need it from\.$/, "same day");
    await err({ ...base, neededUntil: plusDays(1) }, /must be after/, "before from");
    await err({ ...base, neededUntil: "garbage" }, null, "bad until");
    let r = await post(`/submit-request`, { ...base, neededFrom: todayNy, neededUntil: "" });
    assert.equal(r.status, 200, "today allowed, return optional");
    let f = DB.Requests.at(-1).fields;
    assert.equal(f["Needed From"], todayNy); assert.ok(!("Needed Until" in f)); assert.equal(f["Open-ended duration"], false);
    r = await post(`/submit-request`, { ...base, neededUntil: plusDays(9) });
    assert.equal(r.status, 200);
    assert.equal(DB.Requests.at(-1).fields["Needed Until"], plusDays(9));
    r = await post(`/submit-request`, { ...base, openEnded: true, neededUntil: plusDays(-5) });
    assert.equal(r.status, 200, "open-ended ignores neededUntil");
    f = DB.Requests.at(-1).fields;
    assert.equal(f["Open-ended duration"], true); assert.ok(!("Needed Until" in f));
  });
  await t("r5 submit: phone optional; formatted when given; phone-based preferences need one; no empty strings written", async () => {
    const cases = [["5165551234", "(516) 555-1234"], [" 516.555.1234 ", "(516) 555-1234"], ["1-516-555-1234", "(516) 555-1234"],
                   ["+1 (516) 555 1234", "(516) 555-1234"], ["+44 20 7946 0958", "+44 20 7946 0958"], ["555-1234", "555-1234"], [" 011 972 2 555 1234 ", "011 972 2 555 1234"]];
    for (const [inp, want] of cases) {
      const r = await post(`/submit-request`, { ...base, phone: inp });
      assert.equal(r.status, 200, inp);
      assert.equal(DB.Requests.at(-1).fields.Phone, want, inp);
    }
    await err({ ...base, phone: "123-45" }, /phone/i, "6 digits");
    await err({ ...base, phone: "call me" }, /phone/i, "no digits");
    for (const pc of ["WhatsApp", "Phone", "SMS"]) {
      await err({ ...base, phone: "", preferredContact: pc }, /^Please enter your phone number so the gemach can reach you that way\.$/, `no phone (${pc})`);
    }
    await err({ ...base, name: { x: 1 } }, null, "object name");
    for (const phone of [undefined, "", "   "]) {
      const r = await post(`/submit-request`, { ...base, phone, preferredContact: "Email", email: "nophone@example.com", notes: "", neededUntil: "" });
      assert.equal(r.status, 200, `phone=${JSON.stringify(phone)}`);
      const f = DB.Requests.at(-1).fields;
      assert.ok(!("Phone" in f), "no Phone field written");
      for (const [k, v] of Object.entries(f)) assert.notEqual(v, "", `field ${k} written as ""`);
    }
    await Promise.allSettled(waits);
    const isNotice = m => /^New request/.test(m.text || "");
    const noPhone = resendCalls().filter(m => isNotice(m) && /nophone@example\.com/.test(m.text || "")).at(-1);
    assert.ok(noPhone, "gemach emailed");
    assert.match(noPhone.text, /Phone: not provided/, "notification says no phone");
    assert.match(noPhone.html, /not provided/);
    const r = await post(`/submit-request`, { ...base, email: "withphone@example.com", notes: "", neededUntil: "" });
    assert.equal(r.status, 200);
    await Promise.allSettled(waits);
    const mail = resendCalls().filter(m => isNotice(m) && /withphone@example\.com/.test(m.text || "")).at(-1);
    assert.match(mail.text, /\(516\) 555-1234/, "notification shows formatted phone");
  });
}

// ── Health + alerts ──
{
  const alerts = () => resendCalls().filter(m => m.to[0] === "alerts@example.com");
  const settle = async () => { await Promise.allSettled(waits); };
  await t("alerts: GET /health 200 when the database answers, 503 (no alert) when it doesn't", async () => {
    let r = await call("/health");
    assert.equal(r.status, 200); const j = await r.json(); assert.equal(j.ok, true); assert.equal(r.headers.get("Cache-Control"), "no-store");
    assert.equal(r.headers.get("Access-Control-Allow-Origin"), "*");
    const n = alerts().length;
    dbFail = () => true;
    r = await call("/health"); dbFail = null;
    assert.equal(r.status, 503); assert.equal((await r.json()).ok, false);
    await settle(); assert.equal(alerts().length, n, "health failures are for the uptime monitor, not alert emails");
  });
  await t("alerts: HEAD /health (UptimeRobot free plan) gets the same status as GET, with no body", async () => {
    let r = await call("/health", { method: "HEAD" });
    assert.equal(r.status, 200); assert.equal(await r.text(), ""); assert.equal(r.headers.get("Cache-Control"), "no-store");
    assert.equal(r.headers.get("Access-Control-Allow-Origin"), "*");
    dbFail = () => true;
    r = await call("/health", { method: "HEAD" }); dbFail = null;
    assert.equal(r.status, 503); assert.equal(await r.text(), "");
    r = await call("/inventory", { method: "HEAD" });
    assert.equal(r.status, 404, "only /health answers HEAD");
  });
  const base = { gemach: A.slug, name: "Failing Person", phone: "516-555-9999", email: "fp@example.com", preferredContact: "Phone", itemsRequested: ["recTYPEA000000002"], neededFrom: SOON, notes: "please call" };
  await t("alerts: failed request save emails the person's details (every time, not throttled)", async () => {
    const n = alerts().length;
    dbFail = (m, table, id) => m === "POST" && table === "Requests" && !id;
    let r = await post("/submit-request", base);
    assert.equal(r.status, 500);
    r = await post("/submit-request", { ...base, name: "Second Person" });
    dbFail = null; await settle();
    const got = alerts().slice(n);
    assert.equal(got.length, 2);
    assert.match(got[0].subject, /FAILED to save/);
    assert.match(got[0].text, /Failing Person/); assert.match(got[0].text, /516-555-9999/); assert.match(got[0].text, /fp@example\.com/); assert.match(got[0].text, /please call/);
    assert.match(got[1].text, /Second Person/);
    assert.ok(!("html" in got[0]), "plain text");
  });
  await t("alerts: request saved but gemach notification failed -> alert; success -> none", async () => {
    let n = alerts().length;
    let r = await post("/submit-request", base); assert.equal(r.status, 200); await settle();
    assert.equal(alerts().length, n);
    resendFail = true;
    r = await post("/submit-request", base); resendFail = false; assert.equal(r.status, 200, "borrower still sees success"); await settle();
    const a = alerts().slice(n);
    assert.equal(a.length, 1); assert.match(a[0].subject, /NOT notified/); assert.match(a[0].text, /failed to send/);
    assert.ok(!/Failing Person/.test(a[0].text), "no personal details needed here");
  });
  await t("alerts: borrower confirmation email failure -> emailSent:false + alert", async () => {
    DB.Requests.push(rec("recREQALERT000001", { "Request ID": "R-900", Name: "Mail Fail", Email: "mf@example.com", Status: "New", "Items Requested": ["recTYPEA000000002"], "Needed From": SOON, Gemach: [A.id], "Gemach Slug": [A.slug] }));
    const n = alerts().length;
    resendFail = true;
    const r = await call("/admin/requests/recREQALERT000001/decline", { method: "POST", headers: { ...auth(tokenA), "X-Gemach": A.slug, "Content-Type": "application/json" }, body: JSON.stringify({ message: "Sorry", sendMessage: true }) });
    resendFail = false; await settle();
    assert.equal(r.status, 200); const j = await r.json(); assert.equal(j.emailSent, false);
    const a = alerts().slice(n); assert.equal(a.length, 1); assert.match(a[0].subject, /decline email for R-900/);
  });
  await t("alerts: generic 5xx alerts once per route per 10 minutes", async () => {
    const n = alerts().length;
    dbFail = (m, table) => table === "Product Categories";
    for (let i = 0; i < 3; i++) { const r = await call("/public/directory?x=" + i); }
    dbFail = null; await settle();
    const a = alerts().slice(n);
    assert.equal(a.length, 1, "exactly one (throttled)"); assert.match(a[0].subject, /Server error: GET \/public\/directory/);
  });
}

// ── Search log + stats ──
{
  const SL = DB["tblpy91cyNSkKx1NL"];
  const settle = async () => { await Promise.allSettled(waits); };
  const logSearch = body => call("/public/search-log", { method: "POST", headers: { "Content-Type": "text/plain", Origin: "https://whgemachs.org" }, body: typeof body === "string" ? body : JSON.stringify(body) });
  await t("search log: normalizes, creates then counts, dedupes retyping, 204 always", async () => {
    let r = await logSearch({ q: "  Hospital   BED!! ", outcome: "none", category: "Bedroom" });
    assert.equal(r.status, 204); assert.ok(["*", "https://whgemachs.org"].includes(r.headers.get("Access-Control-Allow-Origin")));
    await settle();
    assert.equal(SL.length, 1); assert.equal(SL[0].fields.Query, "hospital bed"); assert.equal(SL[0].fields.Count, 1);
    assert.equal(SL[0].fields["Last Outcome"], "Nothing found"); assert.equal(SL[0].fields.Category, "Bedroom");
    assert.equal(SL[0].fields["Nothing Found Count"], 1); assert.equal(SL[0].fields["All On Loan Count"], 0);
    await logSearch({ q: "hospital bed", outcome: "none" }); await settle();
    assert.equal(SL[0].fields.Count, 1, "same search within 10 min not double-counted");
    await logSearch({ q: "Hospital bed", outcome: "all-on-loan" }); await settle();
    assert.equal(SL.length, 1); assert.equal(SL[0].fields.Count, 2); assert.equal(SL[0].fields["All On Loan Count"], 1);
    assert.equal(SL[0].fields["Last Outcome"], "All on loan"); assert.equal(SL[0].fields.Category, null);
  });
  await t("search log: never stores personal info or junk", async () => {
    const n = SL.length;
    for (const q of ["me@example.com", "516-555-1234", "call 5165551234", "ab", "x".repeat(61), "https://evil.example", "www.site.com"]) {
      assert.equal((await logSearch({ q, outcome: "none" })).status, 204, q);
    }
    for (const b of ["not json", "null", JSON.stringify({ q: "stroller", outcome: "found" }), JSON.stringify({ q: ["stroller"], outcome: "none" })]) {
      assert.equal((await logSearch(b)).status, 204);
    }
    await settle();
    assert.equal(SL.length, n);
    await logSearch({ q: "size 10 gown", outcome: "none" }); await settle();
    assert.equal(SL.length, n + 1, "a couple of digits is fine");
  });
  await t("network searches: Network Admin only; rows with counts", async () => {
    assert.equal((await call("/admin/network/searches", { headers: auth(tokenA) })).status, 403);
    const r = await call("/admin/network/searches?days=30", { headers: auth(tokNet) });
    assert.equal(r.status, 200);
    const d = await r.json();
    assert.equal(d.days, 30);
    const hb = d.searches.find(x => x.query === "hospital bed");
    assert.ok(hb); assert.equal(hb.count, 2); assert.equal(hb.nothingFound, 1); assert.equal(hb.allOnLoan, 1);
  });
  await t("network analytics: Network Admin only; per-gemach numbers leave out test requests and add-ons; reused for 5 minutes", async () => {
    assert.equal((await call("/admin/network/analytics", { headers: auth(tokenA) })).status, 403);
    const before = (await (await call("/admin/network/analytics?days=90&fresh=1", { headers: auth(tokNet) })).json()).people;
    const N = { id: "recANALYTICSGEM01", slug: "analytics-gemach" };
    DB.Gemachs.push(rec(N.id, { Name: "Analytics Gemach", Slug: N.slug, Active: true, "Coming Soon": true }));
    const sc = { Gemach: [N.id], "Gemach Slug": [N.slug] };
    const ago = h => new Date(Date.now() - h * 3600e3).toISOString();
    const day = n => { const d = new Date(__WHG_TEST__.nyToday() + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }; // calendar days (24h steps slip across a clock change)
    const R = (id, f, h) => ({ ...rec(id, { ...f, "Received At": ago(h), ...sc }), createdTime: ago(h) });
    DB["Item Types"].push(rec("recANTYPE00000001", { Name: "Analytics Crib", Active: true, ...sc }),
                          rec("recANTYPE00000002", { Name: "Sweatshirt", Active: true, Tracking: "Add-on", ...sc }),
                          rec("recANTYPE00000003", { Name: "Old thing", Active: false, ...sc }));
    DB.Items.push(rec("recANITEM00000001", { "Item ID": "AN-001", "Item Type": ["recANTYPE00000001"], Active: true, ...sc }),
                  rec("recANITEM00000002", { "Item ID": "AN-002", "Item Type": ["recANTYPE00000001"], Active: true, ...sc }));
    DB.Requests.push(
      R("recANREQ000000001", { "Request ID": "AN-1", Status: "Converted", Phone: "212-555-0199", "Items Requested": ["recANTYPE00000001"] }, 10),
      R("recANREQ000000002", { "Request ID": "AN-2", Status: "Declined", Email: "new.person@example.com", "Items Requested": ["recANTYPE00000001"] }, 30),
      R("recANREQ000000003", { "Request ID": "AN-3", Status: "New", Name: "Waiter" }, 60),
      R("recANREQ000000004", { "Request ID": "AN-4", Status: "New", Test: true }, 1),
      R("recANREQ000000005", { "Request ID": "AN-5", Status: "Converted", Source: "Admin" }, 2),
      R("recANREQ000000006", { "Request ID": "AN-6", Status: "Converted" }, 24 * 200));
    DB.tblC3PY7f5sXQDMJK.push(
      rec("recANLOG000000001", { Timestamp: ago(8), "Event Type": "Request Confirmed", "Loan ID": "AN-1", ...sc }),
      rec("recANLOG000000002", { Timestamp: ago(26), "Event Type": "Request Declined", "Loan ID": "AN-2", ...sc }));
    // One: borrows twice in the period (new). Two: borrowed 200 days ago, reserved now (not in the period).
    // One also has a record at gemach A (same phone, different format) = one person in two gemachs.
    DB.Borrowers.push(rec("recANBOR000000001", { Name: "One", Phone: "(212) 555-0199", ...sc }), rec("recANBOR000000002", { Name: "Two", Email: "Two.Analytics@Example.com", ...sc }),
                      rec("recANBOR000000003", { Name: "One", Phone: "+12125550199", Gemach: [A.id], "Gemach Slug": [A.slug] }));
    DB.Loans.push(
      rec("recANLOAN00000001", { "Loan ID": "AL-1", Status: "Active", Item: ["recANITEM00000001"], "Item to Reserve": ["recANTYPE00000001"], "Date Borrowed": day(-3), "Expected Return": day(-1), "Source Request": ["recANREQ000000001"], Borrower: ["recANBOR000000001"], ...sc }),
      rec("recANLOAN00000002", { "Loan ID": "AL-2", Status: "Reserved", "Item to Reserve": ["recANTYPE00000001"], "Reservation Start": day(5), Borrower: ["recANBOR000000002"], ...sc }),
      rec("recANLOAN00000003", { "Loan ID": "AL-3", Status: "Returned", Item: ["recANITEM00000002"], "Date Borrowed": day(-10), "Date Returned": day(-5), Borrower: ["recANBOR000000003"], Gemach: [A.id], "Gemach Slug": [A.slug] }),
      rec("recANLOAN00000006", { "Loan ID": "AL-6", Status: "Returned", Item: ["recANITEM00000002"], "Date Borrowed": day(-200), "Date Returned": day(-190), Borrower: ["recANBOR000000002"], ...sc }),
      rec("recANLOAN00000004", { "Loan ID": "AL-4", Status: "Reserved", "Item to Reserve": ["recANTYPE00000001"], "Source Request": ["recANREQ000000004"], ...sc }),
      rec("recANLOAN00000005", { "Loan ID": "AL-5", Status: "Reserved", "Item to Reserve": ["recANTYPE00000002"], Quantity: 3, ...sc }));
    const r = await call("/admin/network/analytics?days=90&fresh=1", { headers: auth(tokNet) });
    assert.equal(r.status, 200, await r.clone().text());
    const d = await r.json();
    assert.equal(d.days, 90); assert.equal(d.trend.by, "week"); assert.equal(d.trend.buckets.length, 13);
    assert.equal(d.trend.buckets.at(-1).start, day(-6));
    const g = d.byGemach.find(x => x.id === N.id);
    assert.deepEqual({ ...g, lastActivity: !!g.lastActivity }, {
      id: N.id, name: "Analytics Gemach", slug: N.slug, status: "Coming soon", mode: "Full",
      requests: 3, confirmed: 1, declined: 1, adminBookings: 1, waiting: 1, waitingOver48h: 1,
      reserved: 1, out: 1, overdue: 1, loansStarted: 1, loansReturned: 0, borrowers: 2, itemTypes: 1,
      medianReplyHours: 3, lastActivity: true, peopleInPeriod: 1,
    });
    assert.ok(d.byGemach.every(x => x.name), "every gemach listed");
    assert.ok(d.topRequested.some(x => x.name === "Analytics Crib" && x.gemach === "Analytics Gemach" && x.requests === 2));
    for (const k of ["waiting", "reserved", "out", "overdue"]) assert.equal(d.now[k], d.byGemach.reduce((n, x) => n + x[k], 0), k);
    assert.ok(d.period.requests >= 3 && d.period.loansStarted >= 2 && d.gemachs.comingSoon >= 1);
    const dp = k => d.people[k] - before[k];
    assert.equal(dp("records"), 3); assert.equal(dp("total"), 2, "One's two records are one person " + JSON.stringify([before, d.people]));
    assert.equal(dp("multiGemach"), 1); assert.equal(dp("withLoanNow"), 1); assert.equal(dp("overdue"), 1);
    assert.equal(dp("withReservationNow"), 1, "Two has a reservation and nothing out");
    assert.equal(dp("borrowedInPeriod"), 1); assert.equal(dp("newInPeriod"), 1); assert.equal(dp("returningInPeriod"), 0);
    assert.equal(dp("repeat"), 1, "One borrowed twice (across two gemachs)");
    assert.equal(dp("requesters"), 2); assert.equal(dp("requestersNeverBorrowed"), 1, "the declined new person");
    assert.ok(d.trend.buckets.reduce((n, b) => n + b.requests, 0) === d.period.requests, "trend adds up to the period total");
    const y = await (await call("/admin/network/analytics?days=365&fresh=1", { headers: auth(tokNet) })).json();
    assert.equal(y.trend.by, "month"); assert.equal(y.byGemach.find(x => x.id === N.id).requests, 4, "the 200-day-old request counts in 12 months");
    // Short periods: cut by the hour, charted by day (a period starting part-way through a day gets that day's bar too).
    const h24 = await (await call("/admin/network/analytics?days=1&fresh=1", { headers: auth(tokNet) })).json();
    assert.equal(h24.days, 1); assert.equal(h24.trend.by, "day");
    assert.deepEqual(h24.trend.buckets.map(b => b.start), [day(-1), day(0)]);
    const g24 = h24.byGemach.find(x => x.id === N.id);
    assert.equal(g24.requests, 1, "only the request from 10 hours ago"); assert.equal(g24.adminBookings, 1);
    const w7 = await (await call("/admin/network/analytics?days=7&fresh=1", { headers: auth(tokNet) })).json();
    assert.equal(w7.trend.by, "day"); assert.equal(w7.trend.buckets.length, 8); assert.equal(w7.trend.buckets.at(-1).start, day(0));
    assert.equal(w7.byGemach.find(x => x.id === N.id).requests, 3);
    assert.equal(w7.trend.buckets.reduce((n, b) => n + b.requests, 0), w7.period.requests, "daily bars add up to the period total");
    assert.equal((await (await call("/admin/network/analytics?days=3&fresh=1", { headers: auth(tokNet) })).json()).days, 3);
    assert.equal((await (await call("/admin/network/analytics?days=14&fresh=1", { headers: auth(tokNet) })).json()).days, 90, "other numbers fall back to 90");
    const again = await (await call("/admin/network/analytics?days=90", { headers: auth(tokNet) })).json();
    assert.ok(again.cachedAt, "second load within 5 minutes reuses the first");
    // Leave the shared data as it was for later tests.
    for (const [t, pre] of [["Gemachs", "recANALYTICS"], ["Item Types", "recANTYPE"], ["Items", "recANITEM"], ["Requests", "recANREQ"], ["tblC3PY7f5sXQDMJK", "recANLOG"], ["Borrowers", "recANBOR"], ["Loans", "recANLOAN"]]) {
      for (let i = DB[t].length - 1; i >= 0; i--) if (DB[t][i].id.startsWith(pre)) DB[t].splice(i, 1);
    }
  });
  await t("site events: item photos / ticks, browser errors and load failures counted per day; junk and personal details dropped", async () => {
    const SE = DB["Site Events"];
    const send = (body, ip = "1.1.1.1", ua = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605 Version/17.0 Mobile Safari/604.1") =>
      call("/public/event", { method: "POST", headers: { "Content-Type": "text/plain", Origin: "https://whgemachs.org", "CF-Connecting-IP": ip, "User-Agent": ua }, body: typeof body === "string" ? body : JSON.stringify(body) });
    const settle = () => Promise.allSettled(waits);
    let r = await send({ kind: "item-photos", gemach: A.slug, item: "recTYPEA000000001" });
    assert.equal(r.status, 204); assert.ok(["*", "https://whgemachs.org"].includes(r.headers.get("Access-Control-Allow-Origin")));
    await settle();
    assert.equal(SE.length, 1); assert.equal(SE[0].fields.Kind, "item-photos"); assert.equal(SE[0].fields.Key, "recTYPEA000000001");
    assert.equal(SE[0].fields.Count, 1); assert.equal(SE[0].fields.Slug, A.slug); assert.equal(SE[0].fields.Date, __WHG_TEST__.nyToday());
    await send({ kind: "item-photos", gemach: A.slug, item: "recTYPEA000000001" }); await settle();
    assert.equal(SE[0].fields.Count, 1, "same visitor again within 30 minutes isn't counted twice");
    await send({ kind: "item-photos", gemach: A.slug, item: "recTYPEA000000001" }, "2.2.2.2"); await settle();
    assert.equal(SE.length, 1); assert.equal(SE[0].fields.Count, 2, "another visitor adds to the same row");
    await send({ kind: "item-pick", gemach: A.slug, item: "recTYPEA000000001" }); await settle();
    assert.equal(SE.length, 2, "a tick is its own row");
    await send({ kind: "item-share", gemach: A.slug, item: "recTYPEA000000001" }); await send({ kind: "item-link", gemach: A.slug, item: "recTYPEA000000001" }); await settle();
    assert.deepEqual(SE.filter(x => /item-(share|link)/.test(x.fields.Kind)).map(x => x.fields.Kind).sort(), ["item-link", "item-share"], "shares and shared-link opens counted");
    for (const b of ["nope", "null", { kind: "item-photos", gemach: "Bad Slug!", item: "recTYPEA000000001" }, { kind: "item-photos", gemach: A.slug, item: "x" },
                     { kind: "hack" }, { kind: "js-error", msg: "" }, { kind: "load-fail", what: "everything" }]) assert.equal((await send(b)).status, 204);
    await settle();
    assert.equal(SE.length, 4, "junk ignored");
    await send({ kind: "js-error", msg: "TypeError: x is undefined for me@example.com at https://whgemachs.org/r/recREQA0000000002.sigsig?x=1 phone 5165551234 recTYPEA000000001",
      src: "https://whgemachs.org/assets/gemach.js?v=25", line: 412, page: "https://whgemachs.org/r/recREQA0000000002.sig?test=abc" }); await settle();
    const je = SE.find(x => x.fields.Kind === "js-error");
    assert.ok(je, "error stored");
    assert.ok(!/example\.com|5165551234|recREQA|recTYPEA|sigsig/.test(JSON.stringify(je.fields)), "no personal details: " + JSON.stringify(je.fields));
    assert.match(je.fields.Label, /^TypeError: x is undefined for \[email\] at whgemachs\.org\/r\/… phone # \[id\]$/);
    const det = JSON.parse(je.fields.Detail);
    assert.deepEqual(det, { src: "/assets/gemach.js", line: 412, page: "/r/…", browser: "iPhone/iPad Safari" });
    await send({ kind: "load-fail", what: "gemach", page: "/g/wh-medical?x=1" }); await settle();
    const lf = SE.find(x => x.fields.Kind === "load-fail");
    assert.equal(lf.fields.Key, "gemach|/g/wh-medical"); assert.equal(lf.fields.Slug, "wh-medical");
    // In Network → Analytics
    const d = await (await call("/admin/network/analytics?days=30&fresh=1", { headers: auth(tokNet) })).json();
    const wc = d.topLooked.find(x => x.name === "Wheelchair");
    assert.ok(wc && wc.photos === 2 && wc.picks === 1 && wc.shares === 1 && wc.linkOpens === 1 && wc.gemach, "most looked at: " + JSON.stringify(d.topLooked));
    assert.equal(d.siteHealth.jsErrors, 1); assert.equal(d.siteHealth.loadFails, 1);
    const top = d.siteHealth.top.find(x => x.kind === "js-error");
    assert.ok(top.label.startsWith("TypeError") && top.src === "/assets/gemach.js" && top.line === 412 && top.browser === "iPhone/iPad Safari" && top.page === "/r/…");
    SE.length = 0;
  });

  await t("traffic: not set up without the token; with it, visitors / sources / gemach views / errors from Cloudflare", async () => {
    assert.equal((await call("/admin/network/traffic", { headers: auth(tokenA) })).status, 403);
    let d = await (await call("/admin/network/traffic?days=30", { headers: auth(tokNet) })).json();
    assert.deepEqual(d, { configured: false, days: 30 });
    env.CF_ANALYTICS_TOKEN = "cf-test-token";
    const seen = [];
    const day = n => __WHG_TEST__.nyToday(Date.now() + n * 864e5);
    let rejectBot = false, rejectTime = false;
    cfAnswer = (url, init) => {
      assert.equal(init.headers.Authorization, "Bearer cf-test-token");
      if (url.includes("/zones?name=whgemachs.org")) return new Response(JSON.stringify({ result: [{ id: "zone123" }] }));
      const b = JSON.parse(init.body); seen.push(b);
      const J = o => new Response(JSON.stringify(o));
      if (/query Rum/.test(b.query)) {
        if (rejectBot && /bot: 0/.test(b.query)) return J({ data: null, errors: [{ message: "unknown field \"bot\"" }] });
        if (rejectTime && /datetime_geq/.test(b.query)) return J({ data: null, errors: [{ message: "unknown field \"datetime_geq\"" }] });
        if (b.variables.to < day(-40)) return J({ data: null, errors: [{ message: "cannot request data older than 31 days" }] });
        const g = (count, visits, dimensions) => ({ count, sum: { visits }, dimensions });
        return J({ data: { viewer: { accounts: [{
          byDate: [g(30, 12, { date: day(-1) }), g(20, 8, { date: day(0) })],
          bySource: [g(0, 9, { refererHost: "" }), g(0, 6, { refererHost: "l.wl.co" }), g(0, 3, { refererHost: "www.google.com" }), g(0, 1, { refererHost: "whgemachs.org" }), g(0, 1, { refererHost: "www.anshei.org" })],
          byPath: [g(25, 10, { requestPath: "/" }), g(15, 6, { requestPath: "/g/wh-medical" }), g(5, 2, { requestPath: "/g/other-gemach" }), g(3, 1, { requestPath: "/r/recREQA0000000002.secret" })],
          byDevice: [g(40, 16, { deviceType: "mobile" }), g(10, 4, { deviceType: "desktop" })],
          byCountry: [g(48, 19, { countryName: "US" })],
        }] } } });
      }
      if (/query Worker/.test(b.query)) {
        assert.equal(b.variables.script, "wh-gemach");
        return J({ data: { viewer: { accounts: [{ workersInvocationsAdaptive: [
          { sum: { requests: 900, errors: 0 }, dimensions: { date: day(-1), status: "success" } },
          { sum: { requests: 4, errors: 4 }, dimensions: { date: day(-1), status: "exceededResources" } },
          { sum: { requests: 1, errors: 1 }, dimensions: { date: day(0), status: "scriptThrewException" } },
        ] }] } } });
      }
      if (/query Http/.test(b.query)) {
        assert.equal(b.variables.zone, "zone123");
        return J({ data: { viewer: { zones: [{
          byStatus: [{ count: 7, dimensions: { clientRequestHTTPHost: "whgemachs.org", edgeResponseStatus: 404 } }, { count: 2, dimensions: { clientRequestHTTPHost: "api.whgemachs.org", edgeResponseStatus: 500 } },
                     { count: 30, dimensions: { clientRequestHTTPHost: "api.whgemachs.org", edgeResponseStatus: 401 } }],
          byPath: [{ count: 5, dimensions: { clientRequestPath: "/wp-login.php", edgeResponseStatus: 404 } }, { count: 2, dimensions: { clientRequestPath: "/r/recREQA0000000002.zz", edgeResponseStatus: 404 } }],
        }] } } });
      }
      return J({ errors: [{ message: "unexpected" }] });
    };
    try {
      d = await (await call("/admin/network/traffic?days=30&fresh=1", { headers: auth(tokNet) })).json();
      assert.equal(d.configured, true); assert.deepEqual(d.problems, []);
      const v = d.visitors;
      assert.equal(v.visits, 20); assert.equal(v.pageViews, 50); assert.equal(v.byDate.length, 2); assert.equal(v.botsExcluded, true);
      assert.deepEqual(v.sources.map(x => x.name), ["Direct (typed, bookmark or app)", "WhatsApp", "Google", "anshei.org"], "moving around inside the site isn't a source");
      assert.deepEqual(v.gemachViews, { "wh-medical": { pageViews: 15, visits: 6 }, "other-gemach": { pageViews: 5, visits: 2 } });
      assert.ok(v.pages.some(p => p.name === "/r/…") && !JSON.stringify(d).includes("secret") && !JSON.stringify(d).includes("recREQA"), "private links hidden");
      assert.equal(v.devices[0].name, "mobile");
      assert.deepEqual({ requests: d.worker.requests, errors: d.worker.errors, byStatus: d.worker.byStatus }, { requests: 905, errors: 5, byStatus: { exceededResources: 4, scriptThrewException: 1 } });
      assert.deepEqual({ site4xx: d.http.site4xx, api5xx: d.http.api5xx, api4xx: d.http.api4xx }, { site4xx: 7, api5xx: 2, api4xx: 30 });
      assert.deepEqual(d.http.top.map(x => x.path), ["/wp-login.php", "/r/…"]);
      // Short periods: one window, cut by the hour (24 hours = exactly that).
      for (const days of [1, 3, 7]) {
        seen.length = 0;
        d = await (await call(`/admin/network/traffic?days=${days}&fresh=1`, { headers: auth(tokNet) })).json();
        const rum = seen.filter(b => /query Rum/.test(b.query));
        assert.equal(rum.length, 1); assert.match(rum[0].query, /datetime_geq: \$from/); assert.match(rum[0].query, /\$from: Time!/);
        assert.ok(Math.abs(Date.parse(rum[0].variables.from) - (Date.now() - days * 864e5)) < 60e3, "starts " + days + " × 24 hours ago");
        assert.equal(d.days, days); assert.equal(d.since, day(-days)); assert.deepEqual(d.problems, []); assert.equal(d.visitors.visits, 20);
        assert.equal(d.worker.days, days);
      }
      // Cloudflare refusing the hour filter: asked again by whole days.
      rejectTime = true; seen.length = 0;
      d = await (await call("/admin/network/traffic?days=1&fresh=1", { headers: auth(tokNet) })).json();
      assert.deepEqual(d.problems, []); assert.equal(d.visitors.visits, 20);
      assert.match(seen.filter(b => /query Rum/.test(b.query)).at(-1).query, /date_geq: \$from/);
      rejectTime = false;
      // 12 months: 13 windows asked for; ones older than Cloudflare keeps are skipped quietly.
      seen.length = 0;
      d = await (await call("/admin/network/traffic?days=365&fresh=1", { headers: auth(tokNet) })).json();
      assert.equal(seen.filter(b => /query Rum/.test(b.query)).length, 13);
      assert.deepEqual(d.problems, []); assert.equal(d.visitors.visits, 40, "the two windows Cloudflare had");
      assert.equal(d.worker.days, 30, "errors cover 30 days at most");
      assert.ok(d.visitors.from > d.since);
      // A Cloudflare that doesn't take the bot filter: asked again without it.
      rejectBot = true;
      d = await (await call("/admin/network/traffic?days=30&fresh=1", { headers: auth(tokNet) })).json();
      assert.equal(d.visitors.botsExcluded, false); assert.equal(d.visitors.visits, 20);
      // Reused for 10 minutes
      const n = seen.length;
      d = await (await call("/admin/network/traffic?days=30", { headers: auth(tokNet) })).json();
      assert.ok(d.cachedAt && seen.length === n);
      // A bad token: shown as a problem, not a crash.
      cfAnswer = () => new Response(JSON.stringify({ errors: [{ message: "Authentication error" }] }), { status: 401 });
      d = await (await call("/admin/network/traffic?days=90&fresh=1", { headers: auth(tokNet) })).json();
      assert.equal(d.visitors, null); assert.ok(d.problems.some(p => /Authentication error/.test(p)), JSON.stringify(d.problems));
    } finally { delete env.CF_ANALYTICS_TOKEN; }
  });

  await t("stats: request outcomes, reply time, waiting >48h, most requested, loan length, never lent", async () => {
    const G = { id: "recSTATSGEMACH001", slug: "stats-gemach" };
    DB.Gemachs.push(rec(G.id, { Name: "Stats Gemach", Slug: G.slug, Active: true, Email: "s@example.com" }));
    const sc = { Gemach: [G.id], "Gemach Slug": [G.slug] };
    const hoursAgo = h => new Date(Date.now() - h * 3600e3).toISOString();
    DB["Item Types"].push(rec("recSTYPE000000001", { Name: "Crib", Active: true, ...sc }), rec("recSTYPE000000002", { Name: "Stroller", Active: true, ...sc }));
    const oldItem = (id, type, status, statuses) => ({ ...rec(id, { "Item Type": [type], Active: true, Status: status, "Loan Statuses": statuses, ...sc }), createdTime: hoursAgo(24 * 100) });
    DB.Items.push(oldItem("recSITEM000000001", "recSTYPE000000001", "On Loan", ["Active"]), oldItem("recSITEM000000002", "recSTYPE000000001", "On Loan", ["Returned", "Active"]),
                  oldItem("recSITEM000000003", "recSTYPE000000002", "Available", []), oldItem("recSITEM000000004", "recSTYPE000000002", "Available", ["Cancelled"]));
    DB.Requests.push(
      rec("recSREQ0000000001", { "Request ID": "S-1", Status: "Converted", "Received At": hoursAgo(50), "Items Requested": ["recSTYPE000000001"], ...sc }),
      rec("recSREQ0000000002", { "Request ID": "S-2", Status: "Declined", "Received At": hoursAgo(30), "Items Requested": ["recSTYPE000000001", "recSTYPE000000002"], ...sc }),
      rec("recSREQ0000000003", { "Request ID": "S-3", Status: "New", Name: "Old Waiter", "Received At": hoursAgo(60), "Items Requested": ["recSTYPE000000001"], ...sc }),
      rec("recSREQ0000000004", { "Request ID": "S-4", Status: "New", Name: "Fresh", "Received At": hoursAgo(2), ...sc }));
    DB["tblC3PY7f5sXQDMJK"].push(
      rec("recSLOG0000000001", { "Event Type": "Request Confirmed", "Loan ID": "S-1", Timestamp: hoursAgo(46), ...sc }),   // 4h
      rec("recSLOG0000000002", { "Event Type": "Request Declined", "Loan ID": "S-2", Timestamp: hoursAgo(0), ...sc }),     // 30h
      rec("recSLOG0000000003", { "Event Type": "Item Returned", "Loan ID": "S-1", Timestamp: hoursAgo(1), ...sc }));
    const d0 = new Date(); const iso = n => new Date(d0.getTime() - n * 86400e3).toISOString().slice(0, 10);
    DB.Loans.push(
      rec("recSLOAN000000001", { Status: "Returned", "Date Borrowed": iso(20), "Date Returned": iso(10), Item: ["recSITEM000000002"], "Item Type (from Item)": ["recSTYPE000000001"], ...sc }),
      rec("recSLOAN000000002", { Status: "Returned", "Date Borrowed": iso(8), "Date Returned": iso(4), Item: ["recSITEM000000002"], "Item Type (from Item)": ["recSTYPE000000001"], ...sc }),
      rec("recSLOAN000000003", { Status: "Active", "Date Borrowed": iso(3), Item: ["recSITEM000000001"], ...sc }),
      // (so the items' computed status matches what the fixture says: D1 works it out from loans)
      rec("recSLOAN000000004", { Status: "Active", "Date Borrowed": iso(2), Item: ["recSITEM000000002"], ...sc }),
      rec("recSLOAN000000005", { Status: "Cancelled", Item: ["recSITEM000000004"], ...sc }));
    const r = await call("/admin/stats?days=90&g=" + G.slug, { headers: auth(tokNet) });
    assert.equal(r.status, 200);
    const s = await r.json();
    assert.equal(s.days, 90);
    assert.deepEqual(s.requests, { received: 4, confirmed: 1, declined: 1, waiting: 2 });
    assert.equal(s.response.answered, 2); assert.equal(s.response.medianHours, 17); assert.equal(s.response.within24hPct, 50);
    assert.equal(s.waitingOver48h.count, 1); assert.equal(s.waitingOver48h.oldest[0].name, "Old Waiter");
    assert.deepEqual(s.topRequested[0], { name: "Crib", requests: 3, units: 2, available: 0 });
    assert.deepEqual(s.topRequested[1], { name: "Stroller", requests: 1, units: 2, available: 2 });
    assert.deepEqual(s.loanLength, [{ name: "Crib", loans: 2, medianDays: 7 }]);
    assert.equal(s.loansReturned, 2);
    assert.equal(s.neverLent.count, 2); assert.deepEqual(s.neverLent.types, [{ name: "Stroller", count: 2, units: 2 }]);
    // other gemachs' data never leaks in; an unsupported period falls back to 90
    const s2 = await (await call("/admin/stats?days=7", { headers: { ...auth(tokenA), "X-Gemach": A.slug } })).json();
    assert.equal(s2.days, 90);
    assert.ok(!s2.topRequested.some(x => x.name === "Crib" || x.name === "Stroller"));
    assert.ok(!(s2.waitingOver48h.oldest || []).some(x => x.name === "Old Waiter"));
  });
}

{
  await t("photos: only real JPEG / PNG / WebP files are stored (by their bytes); no importing from a web address; covers must be our uploads", async () => {
    const HA = { ...auth(tokenA), "X-Gemach": A.slug };
    const up = (bytes, type, name) => { const fd = new FormData(); fd.append("photo", new Blob([new Uint8Array(bytes)], { type }), name); return call("/admin/catalog/upload-photo", { method: "POST", headers: HA, body: fd }); };
    const before = R2.length;
    const svg = [...new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')];
    assert.equal((await up(svg, "image/svg+xml", "x.svg")).status, 400, "SVG refused");
    assert.equal((await up(svg, "image/jpeg", "x.jpg")).status, 400, "an SVG renamed to .jpg refused");
    assert.equal(R2.length, before, "nothing stored");
    const png = await up([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0], "image/jpeg", "Holiday Pic.jpeg");
    assert.equal(png.status, 200);
    const stored = R2.at(-1);
    assert.equal(stored.opts.httpMetadata.contentType, "image/png", "type from the bytes, not the label");
    assert.match(stored.key, new RegExp(`^${A.slug}/photos/\\d+-holiday-pic\\.png$`));
    assert.equal((await png.json()).url, `https://assets/${stored.key}`);
    const viaUrl = await call("/admin/catalog/upload-photo", { method: "POST", headers: { ...HA, "Content-Type": "application/json" }, body: JSON.stringify({ url: "https://example.com/a.jpg" }) });
    assert.equal(viaUrl.status, 400, "no import from a web address");
    // cover photo address
    const H = { ...HA, "Content-Type": "application/json" };
    assert.equal((await call("/admin/catalog/item-types", { method: "POST", headers: H, body: JSON.stringify({ name: "Cover Check", r2PhotoUrl: "https://evil.example/x.jpg" }) })).status, 400);
    const ok = await call("/admin/catalog/item-types", { method: "POST", headers: H, body: JSON.stringify({ name: "Cover Check", r2PhotoUrl: "https://assets/x/photos/1.jpg" }) });
    assert.equal(ok.status, 200, await ok.clone().text());
    const id = (await ok.json()).id || DB["Item Types"].find(r => r.fields.Name === "Cover Check").id;
    assert.equal((await call(`/admin/catalog/item-types/${id}`, { method: "PATCH", headers: H, body: JSON.stringify({ r2PhotoUrl: "http://tracker.example/p.gif" }) })).status, 400);
    // an older cover from somewhere else is kept when it isn't being changed
    DB["Item Types"].find(r => r.id === id).fields["R2 Photo URL"] = "https://old.example/legacy.jpg";
    assert.equal((await call(`/admin/catalog/item-types/${id}`, { method: "PATCH", headers: H, body: JSON.stringify({ r2PhotoUrl: "https://old.example/legacy.jpg", description: "x" }) })).status, 200);
  });

  await t("photos from a link: fetch-photo hands back only real JPEG / PNG / WebP pictures, stores nothing, refuses local addresses", async () => {
    const H = { ...auth(tokenA), "X-Gemach": A.slug, "Content-Type": "application/json" };
    const JPEG = new Uint8Array([0xFF, 0xD8, 0xFF, 0xE0, 1, 2, 3, 4, 5, 6, 7, 8]);
    const realFetch = globalThis.fetch;
    const hits = [];
    globalThis.fetch = async (input, init) => {
      const url = typeof input === "string" ? input : input.url;
      const site = url.match(/^https?:\/\/(photos\.example|shop\.example)\//);
      if (!site) return realFetch(input, init);
      hits.push({ url, redirect: init?.redirect });
      if (url.endsWith("/gown.jpg")) return new Response(JPEG, { headers: { "Content-Type": "image/jpeg" } });
      if (url.endsWith("/move")) return new Response(null, { status: 302, headers: { Location: "/gown.jpg" } });
      if (url.endsWith("/to-local")) return new Response(null, { status: 301, headers: { Location: "http://localhost/x.jpg" } });
      if (url.endsWith("/loop")) return new Response(null, { status: 302, headers: { Location: "/loop" } });
      if (url.endsWith("/page")) return new Response("<html>gallery</html>", { headers: { "Content-Type": "text/html" } });
      if (url.endsWith("/svg")) return new Response('<svg xmlns="http://www.w3.org/2000/svg"/>', { headers: { "Content-Type": "image/jpeg" } });
      if (url.endsWith("/huge.jpg")) return new Response(JPEG, { headers: { "Content-Length": String(11 * 1024 * 1024) } });
      if (url.endsWith("/blocked")) return new Response("no", { status: 403 });
      throw new Error("unexpected " + url);
    };
    const go = url => call("/admin/catalog/fetch-photo", { method: "POST", headers: H, body: JSON.stringify({ url }) });
    try {
      const before = R2.length, purges = calls.filter(x => x.url.includes("purge")).length;
      const r = await go("https://photos.example/gown.jpg");
      assert.equal(r.status, 200, await r.clone().text());
      assert.equal(r.headers.get("Content-Type"), "image/jpeg");
      assert.deepEqual(new Uint8Array(await r.arrayBuffer()), JPEG, "the picture's bytes come back");
      assert.equal(R2.length, before, "nothing stored (the browser uploads it after shrinking)");
      assert.equal(hits.at(-1).redirect, "manual", "redirects are followed by hand, each one checked");
      assert.equal((await go("https://shop.example/move")).status, 200, "a redirect to the picture is followed");
      const err = async (url, status, re) => { const x = await go(url); assert.equal(x.status, status, url); assert.match((await x.json()).error, re, url); };
      await err("https://shop.example/to-local", 400, /can't be used/);
      await err("https://shop.example/loop", 400, /redirecting/);
      await err("https://shop.example/page", 400, /web page, not the picture/);
      await err("https://shop.example/svg", 400, /JPG, PNG or WebP/);
      await err("https://photos.example/huge.jpg", 413, /too large/);
      await err("https://shop.example/blocked", 400, /answered 403/);
      const n = hits.length;
      for (const bad of ["http://127.0.0.1/a.jpg", "http://localhost/a.jpg", "https://[::1]/a.jpg", "https://printer.local/a.jpg", "https://photos.example:8080/a.jpg",
                         "ftp://photos.example/a.jpg", "file:///etc/passwd", "javascript:alert(1)", "https://user:pw@photos.example/a.jpg", "intranet/a.jpg", ""])
        assert.equal((await go(bad)).status, 400, bad);
      assert.equal(hits.length, n, "refused links are never fetched");
      assert.equal(calls.filter(x => x.url.includes("purge")).length, purges, "no public cache purge");
      assert.equal((await call("/admin/catalog/fetch-photo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: "https://photos.example/gown.jpg" }) })).status, 401, "admins only");
    } finally { globalThis.fetch = realFetch; }
  });

}

// ── Public cache resilience (fake Cache API) ──
{
  const store = new Map();
  globalThis.caches = { default: {
    match: async req => { const r = store.get(req.url); return r ? r.clone() : undefined; },
    put: async (req, res) => { store.set(req.url, res.clone()); },
    delete: async req => store.delete(req.url),
  } };
  const settle = async () => { await Promise.allSettled(waits); };
  const dirKey = "https://whgemachs.org/__cache/v1/directory";
  const setAge = (key, ms) => { const r = store.get(key); const h = new Headers(r.headers); h.set("X-Cached-At", String(Date.now() - ms)); return r.text().then(b => store.set(key, new Response(b, { headers: h }))); };
  await t("cache: miss builds and stores; hit served; rebuild kept alive with waitUntil", async () => {
    const before = waits.length;
    let r = await call("/public/directory");
    assert.equal(r.status, 200); assert.equal(r.headers.get("X-Cache"), "MISS");
    assert.ok(waits.length > before, "miss rebuild registered with waitUntil");
    await settle();
    assert.ok(store.has(dirKey));
    r = await call("/public/directory"); assert.equal(r.headers.get("X-Cache"), "HIT");
  });
  await t("cache: stale (2h) served instantly with background refresh; >24h + Airtable down serves old copy", async () => {
    await setAge(dirKey, 2 * 3600e3);
    let r = await call("/public/directory"); assert.equal(r.headers.get("X-Cache"), "STALE"); await settle();
    r = await call("/public/directory"); assert.equal(r.headers.get("X-Cache"), "HIT", "refreshed in background");
    await setAge(dirKey, 30 * 3600e3);
    dbFail = () => true;
    r = await call("/public/directory");
    dbFail = null; await settle();
    assert.equal(r.status, 200); assert.equal(r.headers.get("X-Cache"), "STALE-ERROR");
    assert.ok(Array.isArray((await r.json()).gemachs));
  });
  await t("cache: admin change purges and immediately rebuilds with the new data", async () => {
    await call("/public/directory"); await settle();
    const r = await call("/admin/gemach", { method: "PATCH", headers: { ...auth(tokenA), "X-Gemach": A.slug, "Content-Type": "application/json" }, body: JSON.stringify({ tagline: "Fresh tagline 123" }) });
    assert.equal(r.status, 200, await r.clone().text());
    await settle();
    assert.ok(store.has(dirKey), "directory rebuilt after purge");
    const d = await (await store.get(dirKey).clone()).json();
    assert.equal(d.gemachs.find(g => g.slug === A.slug).tagline, "Fresh tagline 123");
    const gk = "https://whgemachs.org/__cache/v1/gemach/" + A.slug;
    assert.ok(store.has(gk), "gemach page rebuilt after purge");
    const hit = await call("/public/gemach/" + A.slug); assert.equal(hit.headers.get("X-Cache"), "HIT");
  });
  await t("cache: a burst of admin changes runs at most one extra rebuild, which starts after the last change", async () => {
    const key = "https://whgemachs.org/__cache/v1/burst-test";
    let builds = 0, running = 0, maxRunning = 0, version = 0;
    const seen = [];
    const build = async () => {
      builds++; running++; maxRunning = Math.max(maxRunning, running);
      const v = version; await new Promise(r => setTimeout(r, 20));
      running--; seen.push(v); return { status: 200, data: { v } };
    };
    const ps = [];
    for (let i = 0; i < 50; i++) { version = i; ps.push(X.refreshCache(key, build, { force: true })); await new Promise(r => setTimeout(r, 1)); }
    await Promise.all(ps);
    assert.equal(maxRunning, 1, "never two rebuilds of the same page at once");
    assert.ok(builds <= 6, `50 changes caused ${builds} rebuilds`);
    assert.equal(seen[seen.length - 1], 49, "the last rebuild saw the last change");
    assert.equal(JSON.parse(await (await store.get(key).clone()).text()).v, 49);
  });
  await t("cache: a stale copy is kept while the data version is unchanged; another location's change makes it rebuild", async () => {
    await call("/public/directory"); await settle();
    const builtWith = store.get(dirKey).headers.get("X-Data-Version");
    assert.ok(builtWith, "copy remembers the data version it was built from");
    await setAge(dirKey, 2 * 60e3);
    await new Promise(r => setTimeout(r, 5100)); // past the 5 s version memo
    let r = await call("/public/directory");
    assert.equal(r.headers.get("X-Cache"), "CURRENT");
    assert.ok(d1Queries <= 1, `checking the version is one small read (used ${d1Queries})`);
    await settle();
    r = await call("/public/directory"); assert.equal(r.headers.get("X-Cache"), "HIT", "re-stamped for another minute");
    // An admin change handled somewhere else: only the version row changes here.
    await env.DB.prepare("UPDATE site_meta SET value = 'elsewhere' WHERE id = 'recSITEMETADATAV1'").run();
    await setAge(dirKey, 2 * 60e3);
    await new Promise(r => setTimeout(r, 5100));
    r = await call("/public/directory"); assert.equal(r.headers.get("X-Cache"), "STALE", "out of date → served once while it rebuilds");
    await settle();
    assert.equal(store.get(dirKey).headers.get("X-Data-Version"), "elsewhere");
  });
  await t("cache: a hidden gemach's page stops being served once its rebuild says it's gone", async () => {
    const gk = "https://whgemachs.org/__cache/v1/gemach/" + B.slug;
    await call("/public/gemach/" + B.slug); await settle();
    assert.ok(store.has(gk));
    const gm = DB.Gemachs.find(x => x.id === B.id);
    gm.fields.Active = false;
    X.clearMemo(); // the 60 s gemach memo has expired
    try {
      await env.DB.prepare("UPDATE site_meta SET value = 'hidden-b' WHERE id = 'recSITEMETADATAV1'").run();
      await setAge(gk, 2 * 60e3);
      await new Promise(r => setTimeout(r, 5100));
      await call("/public/gemach/" + B.slug); await settle();
      assert.ok(!store.has(gk), "old copy dropped");
      assert.equal((await call("/public/gemach/" + B.slug)).status, 404);
    } finally { gm.fields.Active = true; X.clearMemo(); }
  });
  await t("cache: photo upload does not purge the public cache", async () => {
    await call("/public/directory"); await settle();
    const fd = new FormData(); fd.append("photo", new Blob([new Uint8Array([0xFF, 0xD8, 0xFF, 0])], { type: "image/jpeg" }), "x.jpg");
    const r = await call("/admin/catalog/upload-photo", { method: "POST", headers: { ...auth(tokenA), "X-Gemach": A.slug }, body: fd });
    assert.ok(store.has(dirKey), "directory copy kept (status " + r.status + ")");
  });
  delete globalThis.caches;
}

// ── Admin notification: item table, quantities, availability conflicts ──
{
  const G = { id: "recNOTIFYGEMACH01", slug: "notify-gemach" };
  DB.Gemachs.push(rec(G.id, { Name: "Notify Gemach", Slug: G.slug, Active: true, Mode: "Full", Email: "notify@example.com" }));
  const sc = { Gemach: [G.id], "Gemach Slug": [G.slug] };
  const day = n => { const d = new Date(); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  DB["Item Types"].push(
    rec("recNTYPE000000001", { Name: "Walker", Active: true, ...sc }),                                         // 2 units, both booked over the window
    rec("recNTYPE000000002", { Name: "Cane", Active: true, ...sc }),                                           // 2 units, 1 booked -> ok
    rec("recNTYPE000000003", { Name: "Folding Chair", Active: true, Tracking: "Quantity", "Quantity Owned": 60, "Out of Service": 0, ...sc }), // 50 booked -> short
    rec("recNTYPE000000004", { Name: "Bath Bench", Active: true, ...sc }),                                     // no units listed
    rec("recNTYPE000000005", { Name: "Table", Active: true, Tracking: "Quantity", "Quantity Owned": 10, ...sc }));  // plenty
  DB.Items.push(
    rec("recNITEM000000001", { "Item ID": "W-1", "Item Type": ["recNTYPE000000001"], Active: true, ...sc }),
    rec("recNITEM000000002", { "Item ID": "W-2", "Item Type": ["recNTYPE000000001"], Active: true, ...sc }),
    rec("recNITEM000000003", { "Item ID": "C-1", "Item Type": ["recNTYPE000000002"], Active: true, ...sc }),
    rec("recNITEM000000004", { "Item ID": "C-2", "Item Type": ["recNTYPE000000002"], Active: true, ...sc }),
    rec("recNITEM000000005", { "Item ID": "W-3", "Item Type": ["recNTYPE000000001"], Active: false, ...sc }));   // inactive: not counted
  DB.Loans.push(
    rec("recNLOAN000000001", { Status: "Active", Item: ["recNITEM000000001"], "Date Borrowed": day(-3), "Expected Return": day(12), ...sc }),
    rec("recNLOAN000000002", { Status: "Reserved", "Item to Reserve": ["recNTYPE000000001"], "Reservation Start": day(5), "Reservation End": day(9), ...sc }),
    rec("recNLOAN000000003", { Status: "Active", Item: ["recNITEM000000003"], "Date Borrowed": day(-1), ...sc }),               // open-ended cane
    rec("recNLOAN000000004", { Status: "Reserved", "Item to Reserve": ["recNTYPE000000003"], Quantity: 50, "Reservation Start": day(6), "Reservation End": day(8), ...sc }),
    rec("recNLOAN000000005", { Status: "Returned", Item: ["recNITEM000000004"], "Date Borrowed": day(-9), "Date Returned": day(-2), ...sc }));
  const all = ["recNTYPE000000001", "recNTYPE000000002", "recNTYPE000000003", "recNTYPE000000004", "recNTYPE000000005"];

  await t("notify: items table with quantities and per-item availability; conflicts flagged in subject, banner and text", async () => {
    const r = await post("/submit-request", { gemach: G.slug, name: "Many Items", phone: "5165551234", preferredContact: "Phone",
      itemsRequested: all, quantities: { recNTYPE000000003: 20, recNTYPE000000005: 4 }, neededFrom: day(7), neededUntil: day(8), notes: "line1\nline2 <b>x</b>" });
    assert.equal(r.status, 200, await r.clone().text());
    const m = resendCalls().filter(x => x.to[0] === "notify@example.com").at(-1);
    assert.ok(m, "gemach notified");
    assert.match(m.subject, /^⚠ New Notify Gemach Request: Many Items — Walker, Cane \+3 more$/);
    // text
    assert.match(m.text, /⚠ 3 of 5 items may not be available/);
    assert.match(m.text, /Items requested \(5\):/);
    assert.match(m.text, /• Walker — None free — all 2 out or reserved \(next due back /);
    assert.match(m.text, /• Cane — 1 free/);
    assert.match(m.text, /• Folding Chair × 20 — Only 10 of 20 free/);
    assert.match(m.text, /• Bath Bench — None listed in your inventory/);
    assert.match(m.text, /• Table × 4 — 10 of 10 free/);
    assert.match(m.text, /Dates: \w{3}, \w{3} \d+, \d{4} → \w{3}, \w{3} \d+, \d{4}/);
    // html
    assert.ok(m.html.includes("Items requested (5)"));
    assert.ok(m.html.includes("<strong>× 20</strong>") && m.html.includes("<strong>× 4</strong>"));
    assert.ok(m.html.includes("may not be available for these dates:</strong> Walker, Folding Chair × 20, Bath Bench"));
    assert.ok(m.html.includes("line1<br>line2 &lt;b&gt;x&lt;/b&gt;"), "notes escaped");
    assert.ok(m.html.includes("Review in admin"));
    // The button and the text link open the Requests tab with this request outlined (like the push notification).
    const reqId = [...m.html.matchAll(/href="([^"]*\/admin\?[^"]*)"/g)].map(x => x[1].replace(/&amp;/g, "&")).find(h => h.includes("tab=requests"));
    assert.ok(reqId, "admin link goes to the Requests tab");
    assert.match(reqId, /\?g=notify-gemach&tab=requests&req=rec\w+$/);
    assert.ok(m.text.includes(`Log in to review: ${reqId}`));
    assert.ok(!m.html.includes("<b>x</b>"));
  });
  await t("notify: everything available -> no warning; window outside bookings frees items", async () => {
    await post("/submit-request", { gemach: G.slug, name: "All Good", phone: "5165551234", preferredContact: "Phone",
      itemsRequested: ["recNTYPE000000001", "recNTYPE000000003"], quantities: { recNTYPE000000003: 60 }, neededFrom: day(20), neededUntil: day(22) });
    const m = resendCalls().filter(x => x.to[0] === "notify@example.com").at(-1);
    assert.match(m.subject, /^New Notify Gemach Request: All Good — Walker, Folding Chair × 60$/);
    assert.ok(!/may not be available/.test(m.text));
    assert.match(m.text, /• Walker — 2 free/);
    assert.match(m.text, /• Folding Chair × 60 — 60 of 60 free/);
  });
  await t("notify: availability lookup failure still sends the email (with a note) and saves the request", async () => {
    dbFail = (m, table, id) => table === "Loans" && id === "listRecords";
    const r = await post("/submit-request", { gemach: G.slug, name: "Check Fail", phone: "5165551234", preferredContact: "Phone",
      itemsRequested: ["recNTYPE000000002"], neededFrom: day(3) });
    dbFail = null;
    assert.equal(r.status, 200);
    const m = resendCalls().filter(x => x.to[0] === "notify@example.com").at(-1);
    assert.match(m.subject, /Check Fail — Cane$/);
    assert.match(m.text, /Couldn't check availability/);
  });
}

await t("donation info: saved from Settings (trimmed, ≤2000, '' clears) and shown on the public page", async () => {
  const H = { ...auth(tokenA), "X-Gemach": A.slug, "Content-Type": "application/json" };
  const text = "For monetary donations, visit anshei.org/donate.\n\nEquipment: call (718) 986-7345.";
  let r = await call("/admin/gemach", { method: "PATCH", headers: H, body: JSON.stringify({ donationInfo: "  " + text + "  " }) });
  assert.equal(r.status, 200);
  const rec = DB.Gemachs.find(g => g.id === A.id);
  assert.equal(rec.fields["Donation Info"], text);
  assert.equal((await r.json()).donationInfo, text);
  __WHG_TEST__.clearMemo();
  const pub = await (await call("/public/gemach/" + A.slug)).json();
  assert.equal(pub.gemach.donationInfo, text);
  r = await call("/admin/gemach", { method: "PATCH", headers: H, body: JSON.stringify({ donationInfo: "x".repeat(2001) }) });
  assert.equal(r.status, 400);
  r = await call("/admin/gemach", { method: "PATCH", headers: H, body: JSON.stringify({ donationInfo: "" }) });
  assert.equal(r.status, 200);
  assert.ok(!rec.fields["Donation Info"]);
});

// ── Add-ons (made to order, for purchase) ──
{
  const G = { id: "recADDONGEMACH001", slug: "addon-gemach" };
  DB.Gemachs.push(rec(G.id, { Name: "Addon Gemach", Slug: G.slug, Active: true, Mode: "Full", Email: "addon@example.com" }));
  const sc = { Gemach: [G.id], "Gemach Slug": [G.slug] };
  const day = n => { const d = new Date(); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  DB["Item Types"].push(
    rec("recADDTYPE0000001", { Name: "Family Sweatshirt", Active: true, Tracking: "Add-on", Price: 40, Description: "$40 each", ...sc }),
    rec("recADDTYPE0000002", { Name: "Tumblers", Active: true, Tracking: "Add-on", ...sc }), // no price
    rec("recADDTYPE0000003", { Name: "Arch", Active: true, Items: ["recADDITEM0000001"], ...sc }));
  DB.Items.push(rec("recADDITEM0000001", { "Item ID": "AR-001", "Item Type": ["recADDTYPE0000003"], Active: true, Status: "Available", ...sc }));
  const H = { ...auth(tokNet), "X-Gemach": G.slug, "Content-Type": "application/json" };
  const settle = async () => { await Promise.allSettled(waits); };

  await t("add-ons: public page marks them as add-ons with price, never 'available' counts", async () => {
    __WHG_TEST__.clearMemo();
    const d = await (await call("/public/gemach/" + G.slug)).json();
    const sw = d.items.find(i => i.name === "Family Sweatshirt");
    assert.equal(sw.tracking, "addon"); assert.equal(sw.price, 40); assert.equal(sw.availableCount, null); assert.equal(sw.totalUnits, 0);
    assert.equal(d.items.find(i => i.name === "Tumblers").price, null);
    assert.equal(d.items.find(i => i.name === "Arch").tracking, undefined);
  });

  let reqRec;
  await t("add-ons: can be ordered on their own, with a count; email shows price, total, no availability warning", async () => {
    const r = await post("/submit-request", { gemach: G.slug, name: "Sweat Shirt", phone: "5165551234", preferredContact: "Phone",
      itemsRequested: ["recADDTYPE0000001", "recADDTYPE0000002"], quantities: { recADDTYPE0000001: 4 }, neededFrom: day(20) });
    assert.equal(r.status, 200, await r.clone().text());
    reqRec = DB.Requests.at(-1);
    assert.deepEqual(JSON.parse(reqRec.fields["Item Quantities"]), { recADDTYPE0000001: 4, recADDTYPE0000002: 1 });
    await settle();
    const m = resendCalls().filter(x => x.to[0] === "addon@example.com").at(-1);
    assert.match(m.text, /• Family Sweatshirt × 4 — Add-on · \$40 × 4 = \$160/);
    assert.match(m.text, /• Tumblers × 1 — Add-on \(for purchase\)/);
    assert.match(m.text, /Add-ons total: \$160 \(separate payment\)/);
    assert.ok(!/may not be available/.test(m.text) && !/^⚠/.test(m.subject), "no conflict warning for add-ons");
    assert.ok(m.html.includes("Add-ons total: $160"));
    const bad = await post("/submit-request", { gemach: G.slug, name: "X", phone: "5165551234", preferredContact: "Phone",
      itemsRequested: ["recADDTYPE0000001"], quantities: { recADDTYPE0000001: 0 }, neededFrom: day(20) });
    assert.equal(bad.status, 400);
  });

  await t("add-ons: admin request card, confirm -> add-on reservation, hand over completes it", async () => {
    const list = await (await call("/admin/requests", { headers: H })).json();
    const card = list.find(x => x.id === reqRec.id);
    const it = card.items.find(i => i.id === "recADDTYPE0000001");
    assert.equal(it.addon, true); assert.equal(it.price, 40); assert.equal(it.quantity, 4); assert.equal(it.available, null);
    let r = await call(`/admin/requests/${reqRec.id}/confirm`, { method: "POST", headers: H, body: JSON.stringify({ quantities: { recADDTYPE0000001: 5 } }) });
    assert.equal(r.status, 200, await r.clone().text());
    const created = (await r.json()).reservations;
    assert.equal(created.length, 2);
    const loan = DB.Loans.find(l => l.id === created.find(c => /Sweatshirt/.test(c.itemTypeName)).id);
    assert.equal(loan.fields.Status, "Reserved"); assert.equal(loan.fields.Quantity, 5);
    await settle();
    assert.ok(DB["tblC3PY7f5sXQDMJK"].some(l => l.fields["Event Type"] === "Add-on Ordered" && l.fields["Loan ID"] === loan.fields["Loan ID"]));
    const res = await (await call("/admin/reservations", { headers: H })).json();
    const row = res.find(x => x.id === loan.id);
    assert.equal(row.isAddon, true); assert.equal(row.isQuantity, false); assert.equal(row.price, 40); assert.equal(row.quantity, 5);
    r = await call(`/admin/loans/${loan.id}/pickup`, { method: "POST", headers: H, body: JSON.stringify({}) });
    assert.equal(r.status, 200); assert.equal((await r.json()).handedOver, true);
    assert.equal(loan.fields.Status, "Returned"); assert.ok(loan.fields["Date Borrowed"] && loan.fields["Date Borrowed"] === loan.fields["Date Returned"]);
    await settle();
    assert.ok(DB["tblC3PY7f5sXQDMJK"].some(l => l.fields["Event Type"] === "Add-on Handed Over" && l.fields["Loan ID"] === loan.fields["Loan ID"]));
    const loans = await (await call("/admin/loans", { headers: H })).json();
    assert.ok(!loans.some(l => l.id === loan.id), "never shows as out on loan");
    const stats = await (await call("/admin/stats?days=90", { headers: H })).json();
    assert.ok(!stats.loanLength.some(x => x.name === "Family Sweatshirt"), "not counted as a loan");
    assert.equal(stats.topRequested.find(x => x.name === "Family Sweatshirt").addon, true);
  });

  await t("add-ons: an add-on-only order needs no deposit acknowledgement; borrowing still does", async () => {
    const gr = DB.Gemachs.find(x => x.id === G.id); gr.fields["Deposit Required"] = true; __WHG_TEST__.clearMemo();
    const base = { gemach: G.slug, name: "Dep Test", phone: "5165551234", preferredContact: "Phone", neededFrom: day(25) };
    let r = await post("/submit-request", { ...base, itemsRequested: ["recADDTYPE0000001"] });
    assert.equal(r.status, 200, await r.clone().text());
    r = await post("/submit-request", { ...base, itemsRequested: ["recADDTYPE0000001", "recADDTYPE0000003"] });
    assert.equal(r.status, 400); assert.match((await r.json()).error, /deposit/i);
    gr.fields["Deposit Required"] = false; __WHG_TEST__.clearMemo();
  });

  await t("add-ons: item types take Tracking 'Add-on' + price; no numbered units for add-ons", async () => {
    let r = await call("/admin/catalog/items", { method: "POST", headers: H, body: JSON.stringify({ itemTypeId: "recADDTYPE0000001" }) });
    assert.equal(r.status, 400); assert.match((await r.json()).error, /add-on/i);
    r = await call("/admin/catalog/item-types/recADDTYPE0000003", { method: "PATCH", headers: H, body: JSON.stringify({ tracking: "Add-on" }) });
    assert.equal(r.status, 400); assert.match((await r.json()).error, /numbered unit/);
    r = await call("/admin/catalog/item-types/recADDTYPE0000002", { method: "PATCH", headers: H, body: JSON.stringify({ price: "28" }) });
    assert.equal(r.status, 200); assert.equal(DB["Item Types"].find(x => x.id === "recADDTYPE0000002").fields.Price, 28);
    r = await call("/admin/catalog/item-types/recADDTYPE0000002", { method: "PATCH", headers: H, body: JSON.stringify({ price: "abc" }) });
    assert.equal(r.status, 400);
    const types = await (await call("/admin/catalog/item-types", { headers: H })).json();
    assert.equal(types.find(x => x.id === "recADDTYPE0000001").tracking, "Add-on");
    assert.equal(types.find(x => x.id === "recADDTYPE0000002").price, 28);
  });
}

// ── New-request email for a gemach with no Email → network fallback, with a note saying why ──
{
  const G = { id: "recNOEMAILGEMACH1", slug: "no-email-gemach" };
  DB.Gemachs.push(rec(G.id, { Name: "Quiet Gemach", Slug: G.slug, Active: true, Mode: "Full", Phone: "(516) 555-0100" }));
  DB["Item Types"].push(rec("recNOEMAILTYPE001", { Name: "Punch Bowl", Active: true, Tracking: "Quantity", "Quantity Owned": 2, Gemach: [G.id], "Gemach Slug": [G.slug] }));
  const day = n => { const d = new Date(); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  await t("request email with no gemach Email goes to NOTIFY_EMAIL and explains why", async () => {
    env.NOTIFY_EMAIL = "network@example.com";
    try {
      const r = await post("/submit-request", { gemach: G.slug, name: "No Mail", phone: "5165551234", preferredContact: "Phone",
        itemsRequested: ["recNOEMAILTYPE001"], neededFrom: day(10), neededUntil: day(12) });
      assert.equal(r.status, 200, await r.clone().text());
      await Promise.allSettled(waits);
      const m = resendCalls().filter(x => x.to[0] === "network@example.com").at(-1);
      assert.ok(m, "sent to the fallback address");
      assert.match(m.text, /Quiet Gemach has no email address in its Settings, so this request came to you instead\. Gemach contact: \(516\) 555-0100\./);
      assert.ok(m.html.includes("Why you got this:"));
      // A gemach that has its own Email gets no such note.
      const own = resendCalls().filter(x => x.to[0] === "addon@example.com").at(-1);
      assert.ok(own && !/no email address in its Settings/.test(own.text) && !own.html.includes("Why you got this"));
    } finally { delete env.NOTIFY_EMAIL; }
  });
}

// ── Item attributes (filters like Size / Color for gown gemachs) ──
{
  const G = { id: "recGOWNGEMACH0001", slug: "gown-gemach" };
  DB.Gemachs.push(rec(G.id, { Name: "Gown Gemach", Slug: G.slug, Active: true, Mode: "Full", Email: "gown@example.com", "Request Style": "Appointment" }));
  const sc = { Gemach: [G.id], "Gemach Slug": [G.slug] };
  DB["Item Types"].push(
    rec("recGOWNTYPE000001", { Name: "Navy A-line", Active: true, ...sc }),
    rec("recGOWNTYPE000002", { Name: "Gold Mermaid", Active: true, ...sc, Attributes: JSON.stringify({ size: ["12"], Color: ["gold", "Silver"], Old: ["x"] }) }));
  const H = { ...auth(tokNet), "X-Gemach": G.slug, "Content-Type": "application/json" };
  const patchG = b => call("/admin/gemach", { method: "PATCH", headers: H, body: JSON.stringify(b) });

  await t("attributes: Settings saves the gemach's filters (cleaned, deduped); bad input refused", async () => {
    let r = await patchG({ itemAttributes: [{ name: " Size ", values: "0, 2, 4,6,8,10,12, 2" }, { name: "Color", values: ["Navy", "Gold", "Black", "Silver"] }, { name: "Length", values: ["Floor", "Tea"] }] });
    assert.equal(r.status, 200, await r.clone().text());
    const saved = JSON.parse(DB.Gemachs.find(x => x.id === G.id).fields["Item Attributes"]);
    assert.deepEqual(saved[0], { name: "Size", values: ["0", "2", "4", "6", "8", "10", "12"] });
    assert.deepEqual((await r.json()).itemAttributes.map(a => a.name), ["Size", "Color", "Length"]);
    for (const bad of [[{ name: "", values: "a" }], [{ name: "Size", values: "a" }, { name: "size", values: "b" }], [{ name: "Size", values: " , " }],
      "Size", [{ name: "x".repeat(31), values: "a" }], Array.from({ length: 7 }, (_, i) => ({ name: "A" + i, values: "x" }))]) {
      r = await patchG({ itemAttributes: bad });
      assert.equal(r.status, 400, JSON.stringify(bad));
    }
  });

  await t("attributes: item values checked against the gemach's list; public page shows them in list order", async () => {
    let r = await call("/admin/catalog/item-types/recGOWNTYPE000001", { method: "PATCH", headers: H, body: JSON.stringify({ attributes: { Size: "8", color: ["gold", "Navy"] } }) });
    assert.equal(r.status, 200, await r.clone().text());
    assert.deepEqual(JSON.parse(DB["Item Types"].find(x => x.id === "recGOWNTYPE000001").fields.Attributes), { Size: ["8"], Color: ["Navy", "Gold"] });
    r = await call("/admin/catalog/item-types/recGOWNTYPE000001", { method: "PATCH", headers: H, body: JSON.stringify({ attributes: { Size: "9" } }) });
    assert.equal(r.status, 400); assert.match((await r.json()).error, /isn't a Size choice/);
    r = await call("/admin/catalog/item-types/recGOWNTYPE000001", { method: "PATCH", headers: H, body: JSON.stringify({ attributes: { Fabric: "Silk" } }) });
    assert.equal(r.status, 400);
    r = await call("/admin/catalog/item-types", { method: "POST", headers: H, body: JSON.stringify({ name: "Black Sheath", attributes: { Length: ["Tea"] } }) });
    assert.equal(r.status, 200, await r.clone().text());
    const types = await (await call("/admin/catalog/item-types", { headers: H })).json();
    assert.deepEqual(types.find(x => x.name === "Black Sheath").attributes, { Length: ["Tea"] });

    __WHG_TEST__.clearMemo();
    const d = await (await call("/public/gemach/" + G.slug + "?attrs=1")).json();
    assert.deepEqual(d.gemach.itemAttributes.find(a => a.name === "Size").values.slice(0, 3), ["0", "2", "4"]);
    assert.deepEqual(d.items.find(i => i.name === "Navy A-line").attributes, { Size: ["8"], Color: ["Navy", "Gold"] });
    // Stored values are matched case-insensitively; values/filters the gemach no longer offers are dropped.
    assert.deepEqual(d.items.find(i => i.name === "Gold Mermaid").attributes, { Size: ["12"], Color: ["Gold", "Silver"] });
    const dir = await (await call("/public/directory?attrs=1")).json();
    assert.deepEqual(dir.gemachs.find(x => x.slug === G.slug).items.find(i => i.name === "Navy A-line").attributes.Size, ["8"]);

    // Clearing an item's values
    r = await call("/admin/catalog/item-types/recGOWNTYPE000001", { method: "PATCH", headers: H, body: JSON.stringify({ attributes: {} }) });
    assert.equal(r.status, 200); assert.equal(DB["Item Types"].find(x => x.id === "recGOWNTYPE000001").fields.Attributes, null);
  });

  await t("attributes: gemachs without filters get no attributes on items", async () => {
    const d = await (await call("/public/gemach/wh-medical?attrs=2")).json();
    assert.deepEqual(d.gemach.itemAttributes, []);
    assert.ok(d.items.every(i => !("attributes" in i)));
  });
}

// ── Status "Coming soon" + type "Info only" ──
{
  const CS = { id: "recCOMINGSOON0001", slug: "soon-gemach" }, IN = { id: "recINFOONLY000001", slug: "info-gemach" };
  DB.Gemachs.push(
    rec(CS.id, { Name: "Soon Gemach", Slug: CS.slug, Active: true, Mode: "Full", Email: "soon@example.com", Phone: "(516) 555-0111" }),
    rec(IN.id, { Name: "Info Gemach", Slug: IN.slug, Active: true, Mode: "Info", Email: "info@example.com", Phone: "(516) 555-0122", "Gemach Info": "Call Sarah for sizes." }));
  DB["Item Types"].push(
    rec("recCSTYPE00000001", { Name: "Soon Item", Active: true, Gemach: [CS.id], "Gemach Slug": [CS.slug] }),
    rec("recINTYPE00000001", { Name: "Info Item", Active: true, Gemach: [IN.id], "Gemach Slug": [IN.slug] }));
  const HI = { ...auth(tokNet), "X-Gemach": IN.slug, "Content-Type": "application/json" };

  await t("status: Network Admin sets Coming soon; public data carries it; requests refused", async () => {
    let r = await req(tokNet, "PATCH", `/admin/network/gemachs/${CS.id}`, { comingSoon: true });
    assert.equal(r.status, 200, await r.clone().text());
    assert.equal((await r.json()).comingSoon, true);
    assert.equal(DB.Gemachs.find(x => x.id === CS.id).fields["Coming Soon"], true);
    assert.equal((await req(tokNet, "PATCH", `/admin/network/gemachs/${CS.id}`, { comingSoon: "yes" })).status, 400);
    __WHG_TEST__.clearMemo();
    const d = await (await call(`/public/gemach/${CS.slug}?cs=1`)).json();
    assert.equal(d.gemach.comingSoon, true);
    assert.equal(d.items.length, 1, "items still shown as a preview");
    const dir = await (await call("/public/directory?cs=1")).json();
    assert.equal(dir.gemachs.find(g => g.slug === CS.slug).comingSoon, true);
    assert.equal(dir.gemachs.find(g => g.slug === "wh-medical").comingSoon, false);
    r = await post("/submit-request", { gemach: CS.slug, name: "X", phone: "5165551234", preferredContact: "Phone", itemsRequested: ["recCSTYPE00000001"], neededFrom: "2030-01-01" });
    assert.equal(r.status, 400); assert.match((await r.json()).error, /doesn't take online requests/);
    assert.ok(!DB.Requests.some(x => (x.fields["Gemach Slug"] || [])[0] === CS.slug));
  });

  await t("type: Info only — no items published, no requests; mode settable by Network Admin", async () => {
    __WHG_TEST__.clearMemo();
    const d = await (await call(`/public/gemach/${IN.slug}?in=1`)).json();
    assert.equal(d.gemach.mode, "Info"); assert.deepEqual(d.items, []);
    assert.equal(d.gemach.gemachInfo, "Call Sarah for sizes.");
    const dir = await (await call("/public/directory?in=1")).json();
    assert.deepEqual(dir.gemachs.find(g => g.slug === IN.slug).items, []);
    const r = await post("/submit-request", { gemach: IN.slug, name: "X", phone: "5165551234", preferredContact: "Phone", itemsRequested: ["recINTYPE00000001"], neededFrom: "2030-01-01" });
    assert.equal(r.status, 400);
    const p = await req(tokNet, "PATCH", `/admin/network/gemachs/${CS.id}`, { mode: "Info" });
    assert.equal(p.status, 200); assert.equal((await p.json()).mode, "Info");
    await req(tokNet, "PATCH", `/admin/network/gemachs/${CS.id}`, { mode: "Full" });
    assert.equal((await req(tokNet, "PATCH", `/admin/network/gemachs/${CS.id}`, { mode: "Other" })).status, 400);
  });

  await t("browse categories: saved from Settings (active categories only) and published", async () => {
    let r = await call("/admin/gemach", { method: "PATCH", headers: HI, body: JSON.stringify({ browseCategoryIds: ["recCAT0000000000A", "recCAT0000000000C", "recCAT0000000000A"] }) });
    assert.equal(r.status, 200, await r.clone().text());
    assert.deepEqual((await r.json()).browseCategoryIds, ["recCAT0000000000A", "recCAT0000000000C"]);
    for (const bad of [["recCAT0000000000D"], ["recNOPE0000000000"], ["nope"], "recCAT0000000000A"]) {
      r = await call("/admin/gemach", { method: "PATCH", headers: HI, body: JSON.stringify({ browseCategoryIds: bad }) });
      assert.equal(r.status, 400, JSON.stringify(bad));
    }
    __WHG_TEST__.clearMemo();
    const dir = await (await call("/public/directory?bc=1")).json();
    assert.deepEqual(dir.gemachs.find(g => g.slug === IN.slug).browseCategoryIds, ["recCAT0000000000A", "recCAT0000000000C"]);
    r = await call("/admin/gemach", { method: "PATCH", headers: HI, body: JSON.stringify({ browseCategoryIds: [] }) });
    assert.equal(r.status, 200); assert.deepEqual((await r.json()).browseCategoryIds, []);
  });
}

// ── Borrower manage link (cancel, ready to return) ──
{
  const HA = { ...auth(tokenA), "X-Gemach": A.slug, "Content-Type": "application/json" };
  const tokOf = u => u.split("/r/")[1];
  const mg = (tok, action) => action ? call(`/public/manage/${tok}/${action}`, { method: "POST", body: "{}" }) : call(`/public/manage/${tok}`);
  const soon = n => { const d = new Date(); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const submit = extra => post("/submit-request", { gemach: A.slug, name: "Rivka Manage", phone: "5165559999", preferredContact: "Phone",
    itemsRequested: ["recTYPEA000000002"], neededFrom: soon(10), neededUntil: soon(14), ...extra });
  const logsFor = rid => DB["tblC3PY7f5sXQDMJK"].filter(l => l.fields["Loan ID"] === rid).map(l => l.fields["Event Type"]);

  await t("manage: submit returns a signed link; tampered/unknown links refused; receipt emailed when there's an email", async () => {
    const r = await submit({ email: "rivka@example.com" });
    assert.equal(r.status, 200);
    const d = await r.json();
    assert.match(d.manageUrl, /^https:\/\/whgemachs\.org\/r\/rec[A-Za-z0-9]{14}\.[A-Za-z0-9_-]{22}$/);
    const tok = tokOf(d.manageUrl);
    await Promise.allSettled(waits);
    const receipt = resendCalls().filter(x => x.to[0] === "rivka@example.com").at(-1);
    assert.ok(receipt && receipt.text.includes(d.manageUrl) && /We got your request/.test(receipt.subject));
    assert.match(receipt.text, /received your request \(R-\d+\) for the following:\n• Walker\n\nThey'll be in touch soon\./, "items as a list");
    assert.match(receipt.html, /for the following:<\/p><ul style="[^"]*"><li>Walker<\/li><\/ul>/);
    const g = await (await mg(tok)).json();
    assert.equal(g.request.status, "waiting"); assert.equal(g.request.firstName, "Rivka"); assert.equal(g.can.cancel, true);
    assert.ok(!("phone" in g.request) && !JSON.stringify(g).includes("5165559999"), "no borrower phone in the page data");
    const bad = tok.slice(0, -1) + (tok.endsWith("A") ? "B" : "A");
    assert.equal((await mg(bad)).status, 404);
    assert.equal((await mg("recNOPE0000000000.AAAAAAAAAAAAAAAAAAAAAA")).status, 404);
    assert.equal((await mg("junk")).status, 404);
    globalThis.__mgWaiting = { tok, id: DB.Requests.at(-1).id, rid: DB.Requests.at(-1).fields["Request ID"] };
  });

  await t("manage: cancel a waiting request — status Cancelled, gemach emailed, History logged; can't cancel twice", async () => {
    const { tok, id, rid } = globalThis.__mgWaiting;
    const before = resendCalls().length;
    const r = await mg(tok, "cancel");
    assert.equal(r.status, 200, await r.clone().text());
    assert.equal((await r.json()).request.status, "cancelled");
    assert.equal(DB.Requests.find(x => x.id === id).fields.Status, "Cancelled");
    await Promise.allSettled(waits);
    const mail = resendCalls().slice(before).find(x => /^Cancelled:/.test(x.subject));
    assert.ok(mail, "gemach told");
    assert.match(mail.text, new RegExp(`cancelled request ${rid}`));
    assert.match(mail.text, /\nItems:\n• Walker\n/, "items listed one per line");
    assert.match(mail.html, /<p[^>]*>Items:<\/p><ul[^>]*><li>Walker<\/li><\/ul>/);
    assert.ok(logsFor(rid).includes("Request Cancelled"));
    assert.equal((await mg(tok, "cancel")).status, 409);
    const list = await (await call("/admin/requests", { headers: HA })).json();
    assert.ok(!list.some(x => x.id === id), "gone from admin Requests");
  });

  await t("manage: cancel a confirmed request releases its reservations", async () => {
    const d = await (await submit({})).json();
    const reqRec = DB.Requests.at(-1);
    const list = await (await call("/admin/requests", { headers: HA })).json();
    assert.equal(list.find(x => x.id === reqRec.id).manageUrl, d.manageUrl, "admin sees the same link");
    const c = await call(`/admin/requests/${reqRec.id}/confirm`, { method: "POST", headers: HA, body: JSON.stringify({}) });
    assert.equal(c.status, 200, await c.clone().text());
    const loanId = (await c.json()).reservations[0].id;
    const res = await (await call("/admin/reservations", { headers: HA })).json();
    assert.equal(res.find(x => x.id === loanId).manageUrl, d.manageUrl);
    const g = await (await mg(tokOf(d.manageUrl))).json();
    assert.equal(g.request.status, "confirmed"); assert.equal(g.loans.length, 1); assert.equal(g.loans[0].status, "Reserved");
    const r = await mg(tokOf(d.manageUrl), "cancel");
    assert.equal(r.status, 200, await r.clone().text());
    assert.equal(DB.Loans.find(l => l.id === loanId).fields.Status, "Cancelled");
    assert.equal(reqRec.fields.Status, "Cancelled");
    await Promise.allSettled(waits);
    const ev = DB["tblC3PY7f5sXQDMJK"].filter(l => l.fields.Admin === "Borrower (online)").map(l => l.fields["Event Type"]);
    assert.ok(ev.includes("Reservation Cancelled") && ev.includes("Request Cancelled"));
  });

  await t("manage: once picked up — no cancel; 'ready to return' flags the loan, emails the gemach, shows in admin Loans", async () => {
    const d = await (await submit({})).json();
    const reqRec = DB.Requests.at(-1);
    const c = await call(`/admin/requests/${reqRec.id}/confirm`, { method: "POST", headers: HA, body: JSON.stringify({}) });
    const newLoanId = (await c.json()).reservations[0].id;
    const loan = DB.Loans.find(l => l.id === newLoanId);
    Object.assign(loan.fields, { Status: "Active", "Date Borrowed": soon(-2) }); // picked up
    const tok = tokOf(d.manageUrl);
    let g = await (await mg(tok)).json();
    assert.equal(g.request.status, "out"); assert.equal(g.can.cancel, false); assert.equal(g.can.readyToReturn, true);
    assert.equal((await mg(tok, "cancel")).status, 409);
    const before = resendCalls().length;
    const r = await mg(tok, "ready");
    assert.equal(r.status, 200, await r.clone().text());
    assert.ok(loan.fields["Ready To Return At"]);
    g = await r.json();
    assert.equal(g.can.readyToReturn, false); assert.ok(g.loans[0].readyToReturnAt);
    await Promise.allSettled(waits);
    const rmail = resendCalls().slice(before).find(x => /^Ready to return:/.test(x.subject));
    assert.ok(rmail && /5165559999|\(516\) 555-9999/.test(rmail.text));
    assert.match(rmail.text, /ready to return \(request R-\d+\):\n• Walker\n/, "items listed one per line");
    assert.ok(logsFor(loan.fields["Loan ID"]).includes("Ready to Return"));
    assert.equal((await mg(tok, "ready")).status, 409, "only once");
    const loans = await (await call("/admin/loans", { headers: HA })).json();
    const row = loans.find(x => x.id === loan.id);
    assert.ok(row.readyToReturnAt && row.manageUrl === d.manageUrl);
  });

  await t("manage: link expires 30 days after everything is finished", async () => {
    const d = await (await submit({})).json();
    Object.assign(DB.Requests.at(-1).fields, { Status: "Declined", "Needed From": soon(-60), "Needed Until": soon(-50), "Received At": new Date(Date.now() - 70 * 864e5).toISOString() });
    const r = await mg(tokOf(d.manageUrl));
    assert.equal(r.status, 410); assert.equal((await r.json()).expired, true);
  });
}

// ── Speed: Network overview in one request; Server-Timing; stats reused for 5 minutes ──
{
  const airtableCalls = () => calls.filter(c => c.url.startsWith("https://api.airtable.com/")).length;
  await t("network overview: gemachs + admins + categories in one request with 3 Airtable reads; role checked from it", async () => {
    await Promise.allSettled(waits);
    const n0 = calls.length;
    const r = await req(tokNet, "GET", "/admin/network/overview");
    assert.equal(r.status, 200, await r.clone().text());
    const tables = new Set(calls.slice(n0).map(c => (c.url.match(/appTEST\/([^/?]+)/) || [])[1]).filter(Boolean).map(decodeURIComponent));
    assert.deepEqual([...tables].sort(), ["Admins", "Gemachs", "Product Categories"], "reads just three tables (the fake Airtable pages in small chunks, so count tables not calls)");
    const d = await r.json();
    const g = await (await req(tokNet, "GET", "/admin/network/gemachs")).json();
    const a = await (await req(tokNet, "GET", "/admin/network/admins")).json();
    const c = await (await req(tokNet, "GET", "/admin/network/categories")).json();
    assert.deepEqual(d.gemachs, g); assert.deepEqual(d.admins, a); assert.deepEqual(d.categories, c);
    __WHG_TEST__.clearMemo();
    assert.equal((await req(tokDemoted, "GET", "/admin/network/overview")).status, 403, "stale JWT, Airtable says not a network admin");
    assert.equal((await req(tokenA, "GET", "/admin/network/overview")).status, 403);
  });

  await t("every response carries Server-Timing with the D1 query count", async () => {
    const r = await req(tokNet, "GET", "/admin/network/overview");
    assert.match(r.headers.get("Server-Timing") || "", /^total;dur=\d+, db;dur=\d+;desc="\d+ queries"$/);
    const h = await call("/health");
    assert.match(h.headers.get("Server-Timing") || "", /db;dur=\d+;desc="1 query"/);
  });

  await t("dashboard stats: second load within 5 minutes reuses the first (no Airtable reads); ?fresh=1 rebuilds", async () => {
    const H = { ...auth(tokenA), "X-Gemach": A.slug };
    const first = await (await call("/admin/stats?days=30", { headers: H })).json();
    const n0 = airtableCalls();
    const second = await (await call("/admin/stats?days=30", { headers: H })).json();
    assert.ok(airtableCalls() - n0 <= 2, "only the session/gemach checks, not the stats reads");
    assert.ok(second.cachedAt); assert.deepEqual({ ...second, cachedAt: undefined }, { ...first, cachedAt: undefined });
    const n1 = airtableCalls();
    const fresh = await (await call("/admin/stats?days=30&fresh=1", { headers: H })).json();
    assert.ok(airtableCalls() - n1 >= 5 && !fresh.cachedAt);
  });
}

// ── Payment (a fee) instead of a refundable deposit ──
{
  const G = { id: "recPAYGEMACH00001", slug: "pay-gemach" };
  DB.Gemachs.push(rec(G.id, { Name: "Pay Gemach", Slug: G.slug, Active: true, Mode: "Full", Email: "pay@example.com", "Deposit Required": true, "Deposit Info": "$15 per tablecloth" }));
  DB["Item Types"].push(rec("recPAYTYPE0000001", { Name: "Gold Tablecloth", Active: true, Tracking: "Quantity", "Quantity Owned": 10, Gemach: [G.id], "Gemach Slug": [G.slug] }));
  const H = { ...auth(tokNet), "X-Gemach": G.slug, "Content-Type": "application/json" };
  const soon = n => { const d = new Date(); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

  await t("payment: blank Charge Type means Deposit; Settings switches to Payment; bad value refused", async () => {
    __WHG_TEST__.clearMemo();
    assert.equal((await (await call(`/public/gemach/${G.slug}?p=1`)).json()).gemach.chargeType, "Deposit");
    let r = await call("/admin/gemach", { method: "PATCH", headers: H, body: JSON.stringify({ chargeType: "Payment" }) });
    assert.equal(r.status, 200, await r.clone().text());
    assert.equal((await r.json()).chargeType, "Payment");
    assert.equal(DB.Gemachs.find(x => x.id === G.id).fields["Charge Type"], "Payment");
    assert.equal((await call("/admin/gemach", { method: "PATCH", headers: H, body: JSON.stringify({ chargeType: "Tip" }) })).status, 400);
    __WHG_TEST__.clearMemo();
    assert.equal((await (await call(`/public/gemach/${G.slug}?p=2`)).json()).gemach.chargeType, "Payment");
  });

  await t("request form link: blank by default; Settings saves an https link; http/garbage refused; blank clears", async () => {
    __WHG_TEST__.clearMemo();
    assert.equal((await (await call(`/public/gemach/${G.slug}?f=1`)).json()).gemach.requestFormUrl, null);
    const form = "https://docs.google.com/forms/d/e/1FAIpQLSexample/viewform?usp=sf_link";
    let r = await call("/admin/gemach", { method: "PATCH", headers: H, body: JSON.stringify({ requestFormUrl: form }) });
    assert.equal(r.status, 200, await r.clone().text());
    assert.equal((await r.json()).requestFormUrl, form);
    assert.equal(DB.Gemachs.find(x => x.id === G.id).fields["Request Form URL"], form);
    for (const bad of ["http://docs.google.com/forms/x", "not a link", "javascript:alert(1)", "https://" + "a".repeat(600) + ".com"]) {
      assert.equal((await call("/admin/gemach", { method: "PATCH", headers: H, body: JSON.stringify({ requestFormUrl: bad }) })).status, 400, bad);
    }
    __WHG_TEST__.clearMemo();
    assert.equal((await (await call(`/public/gemach/${G.slug}?f=2`)).json()).gemach.requestFormUrl, form);
    r = await call("/admin/gemach", { method: "PATCH", headers: H, body: JSON.stringify({ requestFormUrl: "" }) });
    assert.equal(r.status, 200);
    assert.equal((await r.json()).requestFormUrl, null);
  });

  await t("item view: blank = List; Settings sets Grid/Photos; bad value refused", async () => {
    __WHG_TEST__.clearMemo();
    assert.equal((await (await call(`/public/gemach/${G.slug}?v=1`)).json()).gemach.itemView, "List");
    let r = await call("/admin/gemach", { method: "PATCH", headers: H, body: JSON.stringify({ itemView: "Grid" }) });
    assert.equal(r.status, 200, await r.clone().text());
    assert.equal((await r.json()).itemView, "Grid");
    assert.equal(DB.Gemachs.find(x => x.id === G.id).fields["Item View"], "Grid");
    assert.equal((await call("/admin/gemach", { method: "PATCH", headers: H, body: JSON.stringify({ itemView: "Carousel" }) })).status, 400);
    __WHG_TEST__.clearMemo();
    assert.equal((await (await call(`/public/gemach/${G.slug}?v=2`)).json()).gemach.itemView, "Grid");
    await call("/admin/gemach", { method: "PATCH", headers: H, body: JSON.stringify({ itemView: "Photos" }) });
    __WHG_TEST__.clearMemo();
    assert.equal((await (await call(`/public/gemach/${G.slug}?v=3`)).json()).gemach.itemView, "Photos");
  });

  await t("payment: request must acknowledge payment; gemach email says 'Payment'", async () => {
    const base = { gemach: G.slug, name: "Tova", phone: "5165557777", preferredContact: "Phone", itemsRequested: ["recPAYTYPE0000001"], quantities: { recPAYTYPE0000001: 3 }, neededFrom: soon(9) };
    let r = await post("/submit-request", base);
    assert.equal(r.status, 400); assert.match((await r.json()).error, /payment requirement/);
    r = await post("/submit-request", { ...base, depositAck: true, town: "Lynbrook" });
    assert.equal(r.status, 200, await r.clone().text());
    await Promise.allSettled(waits);
    const m = resendCalls().filter(x => x.to[0] === "pay@example.com").at(-1);
    assert.match(m.text, /Payment acknowledged: yes/); assert.ok(!/Deposit acknowledged/.test(m.text));
    assert.ok(m.html.includes(">Payment<"));
  });

  // ── Town on every request; required for a payment; local payment tier (places.js) ──
  const lastReq = () => DB.Requests.filter(x => (x.fields.Gemach || [])[0] === G.id).at(-1).fields;
  const payBase = { gemach: G.slug, name: "Tova Katz", email: "tova@example.com", itemsRequested: ["recPAYTYPE0000001"], quantities: { recPAYTYPE0000001: 3 }, neededFrom: soon(9), depositAck: true };

  await t("town: required when the gemach charges a payment; stored as typed (tidied)", async () => {
    __WHG_TEST__.clearMemo();
    const pub = (await (await call(`/public/gemach/${G.slug}?town=1`)).json()).gemach;
    assert.equal(pub.townRequired, true); assert.deepEqual(pub.localPlaces, []); assert.equal(pub.localDepositInfo, null);
    let r = await post("/submit-request", payBase);
    assert.equal(r.status, 400); assert.match((await r.json()).error, /city/);
    r = await post("/submit-request", { ...payBase, town: "   " });
    assert.equal(r.status, 400);
    r = await post("/submit-request", { ...payBase, town: 12 });
    assert.equal(r.status, 400);
    r = await post("/submit-request", { ...payBase, town: "x".repeat(101) });
    assert.equal(r.status, 400);
    r = await post("/submit-request", { ...payBase, town: "  Lynbrook,   NY " });
    assert.equal(r.status, 200, await r.clone().text());
    assert.equal(lastReq()["Town"], "Lynbrook, NY");
    assert.equal(lastReq()["Payment Tier"], undefined, "no local tier set up yet");
  });

  await t("local tier: Settings saves the towns tidied with the local text; one without the other refused; admin sees both", async () => {
    let r = await call("/admin/gemach", { method: "PATCH", headers: H, body: JSON.stringify({ localPlaces: "West Hempstead" }) });
    assert.equal(r.status, 400); assert.match((await r.json()).error, /local borrowers/);
    r = await call("/admin/gemach", { method: "PATCH", headers: H, body: JSON.stringify({ localDepositInfo: "$36 minimum donation" }) });
    assert.equal(r.status, 400); assert.match((await r.json()).error, /local city/);
    r = await call("/admin/gemach", { method: "PATCH", headers: H, body: JSON.stringify({ localPlaces: "x".repeat(1001), localDepositInfo: "$36" }) });
    assert.equal(r.status, 400);
    r = await call("/admin/gemach", { method: "PATCH", headers: H, body: JSON.stringify({
      localPlaces: " West Hempstead, W. Hempstead,, WH ,11552,\nFranklin  Square, west hempstead ", localDepositInfo: "West Hempstead resident fee: $36 minimum donation" }) });
    assert.equal(r.status, 200, await r.clone().text());
    const d = await r.json();
    assert.deepEqual(d.localPlaces, ["West Hempstead", "W. Hempstead", "WH", "11552", "Franklin Square"]);
    assert.equal(d.localDepositInfo, "West Hempstead resident fee: $36 minimum donation");
    assert.equal(DB.Gemachs.find(x => x.id === G.id).fields["Local Places"], "West Hempstead, W. Hempstead, WH, 11552, Franklin Square");
    __WHG_TEST__.clearMemo();
    const pub = (await (await call(`/public/gemach/${G.slug}?town=2`)).json()).gemach;
    assert.deepEqual(pub.localPlaces, d.localPlaces); assert.equal(pub.localDepositInfo, d.localDepositInfo);
  });

  await t("local tier: local towns get the local rate, others the usual; both emails say which amount", async () => {
    for (const [town, tier] of [["w. hempstead ny", "Local"], ["Franklin Square, NY 11010", "Local"], ["Hempstead 11552", "Local"], ["Lynbrook, NY 11563", "Standard"], ["Hempstead", "Standard"]]) {
      const r = await post("/submit-request", { ...payBase, town });
      assert.equal(r.status, 200, await r.clone().text());
      assert.equal(lastReq()["Payment Tier"], tier, town);
    }
    await Promise.allSettled(waits);
    await post("/submit-request", { ...payBase, email: "local@example.com", town: "WH" });
    await Promise.allSettled(waits);
    const gm = resendCalls().filter(x => x.to[0] === "pay@example.com").at(-1);
    assert.match(gm.text, /City: WH · local rate/); assert.match(gm.text, /Payment for them: West Hempstead resident fee: \$36/);
    assert.ok(gm.html.includes("local rate"));
    const rc = resendCalls().filter(x => x.to[0] === "local@example.com").at(-1);
    assert.match(rc.text, /Payment: West Hempstead resident fee: \$36/);
    await post("/submit-request", { ...payBase, email: "away@example.com", town: "Teaneck, NJ" });
    await Promise.allSettled(waits);
    assert.match(resendCalls().filter(x => x.to[0] === "pay@example.com").at(-1).text, /City: Teaneck, NJ · not local[\s\S]*Payment for them: \$15 per tablecloth/);
    assert.match(resendCalls().filter(x => x.to[0] === "away@example.com").at(-1).text, /Payment: \$15 per tablecloth/);
    await post("/submit-request", { ...payBase, email: "st@example.com", town: "Lakewood", state: "nj" });
    await Promise.allSettled(waits);
    assert.equal(lastReq()["State"], "NJ"); assert.equal(lastReq()["Town"], "Lakewood");
    assert.match(resendCalls().filter(x => x.to[0] === "pay@example.com").at(-1).text, /City: Lakewood, NJ · not local/);
    assert.equal((await post("/submit-request", { ...payBase, town: "Lakewood", state: "XX" })).status, 400);
    assert.equal((await post("/submit-request", { ...payBase, town: "Lakewood", state: 5 })).status, 400);
    const list = await (await call("/admin/requests", { headers: H })).json();
    const mine = list.find(x => x.email === "away@example.com");
    assert.equal(mine.town, "Teaneck, NJ"); assert.equal(mine.paymentTier, "Standard");
    const st = list.find(x => x.email === "st@example.com");
    assert.equal(st.town, "Lakewood"); assert.equal(st.state, "NJ");
  });

  await t("local tier: clearing both turns it off; no charge = town optional", async () => {
    let r = await call("/admin/gemach", { method: "PATCH", headers: H, body: JSON.stringify({ localPlaces: "", localDepositInfo: "" }) });
    assert.equal(r.status, 200, await r.clone().text());
    assert.deepEqual((await r.json()).localPlaces, []);
    r = await call("/admin/gemach", { method: "PATCH", headers: H, body: JSON.stringify({ depositRequired: false }) });
    assert.equal(r.status, 200);
    __WHG_TEST__.clearMemo();
    assert.equal((await (await call(`/public/gemach/${G.slug}?town=3`)).json()).gemach.townRequired, false);
    const { depositAck, ...noAck } = payBase;
    r = await post("/submit-request", noAck);
    assert.equal(r.status, 200, await r.clone().text());
    assert.equal(lastReq()["Town"], undefined);
    r = await call("/admin/gemach", { method: "PATCH", headers: H, body: JSON.stringify({ depositRequired: true }) });
    assert.equal(r.status, 200);
  });

  await t("policies: Settings saves them (line breaks kept, max 5000); page shows them; requests must confirm reading them", async () => {
    let r = await call("/admin/gemach", { method: "PATCH", headers: H, body: JSON.stringify({ policies: "x".repeat(5001) }) });
    assert.equal(r.status, 400); assert.match((await r.json()).error, /Gemach policies is too long \(max 5000/);
    const text = "Cleaning: $5 per tablecloth.\n\nReturn within 2 days of your simcha.\nLate: $10 a day.";
    r = await call("/admin/gemach", { method: "PATCH", headers: H, body: JSON.stringify({ policies: "  " + text + "  " }) });
    assert.equal(r.status, 200, await r.clone().text());
    assert.equal((await r.json()).policies, text);
    assert.equal(DB.Gemachs.find(x => x.id === G.id).fields["Policies"], text);
    __WHG_TEST__.clearMemo();
    assert.equal((await (await call(`/public/gemach/${G.slug}?pol=1`)).json()).gemach.policies, text);
    const base = { ...payBase, town: "Lynbrook" };
    r = await post("/submit-request", base);
    assert.equal(r.status, 400); assert.match((await r.json()).error, /policies/);
    r = await post("/submit-request", { ...base, policiesAck: "yes" });
    assert.equal(r.status, 400);
    r = await post("/submit-request", { ...base, policiesAck: true });
    assert.equal(r.status, 200, await r.clone().text());
    // cleared: no policies, no check needed
    r = await call("/admin/gemach", { method: "PATCH", headers: H, body: JSON.stringify({ policies: "" }) });
    assert.equal(r.status, 200);
    assert.equal(DB.Gemachs.find(x => x.id === G.id).fields["Policies"], null);
    __WHG_TEST__.clearMemo();
    assert.equal((await (await call(`/public/gemach/${G.slug}?pol=2`)).json()).gemach.policies, null);
    r = await post("/submit-request", base);
    assert.equal(r.status, 200, await r.clone().text());
  });

  await t("town: Settings can make it required without any payment", async () => {
    let r = await call("/admin/gemach", { method: "PATCH", headers: H, body: JSON.stringify({ depositRequired: false, requireTown: true }) });
    assert.equal(r.status, 200, await r.clone().text());
    assert.equal((await r.json()).requireTown, true);
    assert.equal(DB.Gemachs.find(x => x.id === G.id).fields["Require Town"], true);
    __WHG_TEST__.clearMemo();
    const pub = (await (await call(`/public/gemach/${G.slug}?town=4`)).json()).gemach;
    assert.equal(pub.townRequired, true); assert.equal(pub.requireTown, true);
    const { depositAck, ...noAck } = payBase;
    r = await post("/submit-request", noAck);
    assert.equal(r.status, 400); assert.match((await r.json()).error, /city/);
    r = await post("/submit-request", { ...noAck, town: "Malverne" });
    assert.equal(r.status, 200, await r.clone().text());
    assert.equal(lastReq()["Town"], "Malverne");
    assert.equal((await call("/admin/gemach", { method: "PATCH", headers: H, body: JSON.stringify({ requireTown: "yes" }) })).status, 400);
    r = await call("/admin/gemach", { method: "PATCH", headers: H, body: JSON.stringify({ depositRequired: true, requireTown: false }) });
    assert.equal(r.status, 200);
  });

  await t("city: confirming a public request saves its city + state on the borrower", async () => {
    const r = await post("/submit-request", { ...payBase, email: "conf@example.com", name: "Chana Conf", town: "Cedarhurst", state: "NY" });
    assert.equal(r.status, 200, await r.clone().text());
    const reqRec = DB.Requests.filter(x => x.fields.Email === "conf@example.com").at(-1);
    const c = await call(`/admin/requests/${reqRec.id}/confirm`, { method: "POST", headers: H, body: JSON.stringify({ sendMessage: false }) });
    assert.equal(c.status, 200, await c.clone().text());
    const bor = DB.Borrowers.find(b => b.fields.Name === "Chana Conf").fields;
    assert.deepEqual([bor.City, bor.State], ["Cedarhurst", "NY"]);
  });

  await t("places: matching rules (case, punctuation, state, zip)", async () => {
    const { isLocalTown, parseLocalPlaces } = await import("../src/places.js");
    const P = "West Hempstead, W Hempstead, W. Hempstead, WH, 11552, Franklin Square";
    for (const yes of ["West Hempstead", "west hempstead", "WEST HEMPSTEAD, NY", "West Hempstead New York", "W.Hempstead".replace(".", ". "), "wh", "W.H.".replace(/\./g, ""), "11552", "West Hempstead, NY 11552", "Hempstead NY 11552-1234", "Franklin Square", "franklin square ny", "Franklin Square, N.Y."]) {
      assert.equal(isLocalTown(P, yes), true, yes);
    }
    for (const no of ["", "Hempstead", "Lakewood, NJ", "Franklin", "Square", "11553", "West Hempstead Avenue Brooklyn", "Woodmere 11598"]) {
      assert.equal(isLocalTown(P, no), false, no);
    }
    assert.equal(isLocalTown("", "West Hempstead"), null);
    assert.deepEqual(parseLocalPlaces(" a ,b,, A, c\nd "), ["a", "b", "c", "d"]);
  });
}

// ── Several photos per item (cover = R2 Photo URL, More Photos = JSON list) ──
{
  const G = { id: "recPHOTOGEMACH001", slug: "photo-gemach" };
  DB.Gemachs.push(rec(G.id, { Name: "Photo Gemach", Slug: G.slug, Active: true, Mode: "Full", Email: "ph@example.com" }));
  DB["Item Types"].push(rec("recPHOTOTYPE00001", { Name: "Lace Tablecloth", Active: true, Gemach: [G.id], "Gemach Slug": [G.slug] }));
  const H = { ...auth(tokNet), "X-Gemach": G.slug, "Content-Type": "application/json" };
  const patch = b => call("/admin/catalog/item-types/recPHOTOTYPE00001", { method: "PATCH", headers: H, body: JSON.stringify(b) });
  const P = n => `https://assets/${G.slug}/photos/${n}.jpg`;

  await t("photos: cover + up to 9 more, in order; only our own links; cover never repeated", async () => {
    let r = await patch({ r2PhotoUrl: P(1), morePhotos: [P(2), P(3), P(1), P(2), "https://whgemachs.org/assets/gemachs/photo-gemach/x.jpg"] });
    assert.equal(r.status, 200, await r.clone().text());
    const f = DB["Item Types"].find(x => x.id === "recPHOTOTYPE00001").fields;
    assert.deepEqual(JSON.parse(f["More Photos"]), [P(2), P(3), "https://whgemachs.org/assets/gemachs/photo-gemach/x.jpg"]);
    for (const bad of [["https://evil.example/a.jpg"], ["http://assets/x.jpg"], Array.from({ length: 10 }, (_, i) => P(i + 10)), "nope", ["https://assets/../x.jpg"]]) {
      assert.equal((await patch({ morePhotos: bad })).status, 400, JSON.stringify(bad).slice(0, 60));
    }
    const types = await (await call("/admin/catalog/item-types", { headers: H })).json();
    assert.deepEqual(types.find(x => x.id === "recPHOTOTYPE00001").morePhotos.length, 3);
  });

  await t("photos: gemach page gets the full list (cover first); home page stays light", async () => {
    __WHG_TEST__.clearMemo();
    const d = await (await call(`/public/gemach/${G.slug}?ph=1`)).json();
    const it = d.items.find(i => i.name === "Lace Tablecloth");
    assert.equal(it.photoUrl, P(1)); assert.deepEqual(it.photos.slice(0, 3), [P(1), P(2), P(3)]);
    const dir = await (await call("/public/directory?ph=1")).json();
    assert.ok(!("photos" in dir.gemachs.find(g => g.slug === G.slug).items[0]));
  });

  await t("photos: making another photo the cover moves the old cover into the list; clearing works", async () => {
    let r = await patch({ r2PhotoUrl: P(3), morePhotos: [P(1), P(2)] });
    assert.equal(r.status, 200);
    const f = DB["Item Types"].find(x => x.id === "recPHOTOTYPE00001").fields;
    assert.equal(f["R2 Photo URL"], P(3)); assert.deepEqual(JSON.parse(f["More Photos"]), [P(1), P(2)]);
    r = await patch({ morePhotos: [] });
    assert.equal(r.status, 200); assert.equal(f["More Photos"], null);
    __WHG_TEST__.clearMemo();
    const d = await (await call(`/public/gemach/${G.slug}?ph=2`)).json();
    assert.ok(!("photos" in d.items.find(i => i.name === "Lace Tablecloth")), "single photo: no list");
  });
}

await t("borrower email: pickup address is our own Maps link (instructions not swallowed); web links clickable", async () => {
  const g = { name: "WH Medical", pickupAddress: "507 Walton Court", phone: "(718) 986-7345", email: "g@example.com" };
  const msg = "Hi Binyamin, great news.\n\nPickup is at 507 Walton Court. In the driveway.\n\nManage or cancel: https://whgemachs.org/r/recAAAAAAAAAAAAAA.p0LoBdlHI_hcYLEp9QRaKK";
  const html = __WHG_TEST__.buildEmailHtml(g, msg, { signature: true });
  assert.ok(html.includes('<a href="https://www.google.com/maps/search/?api=1&amp;query=507%20Walton%20Court" style="color:#1B3A4B;">507 Walton Court</a>. In the driveway.'), "only the address is linked");
  assert.ok(html.includes('<a href="https://whgemachs.org/r/recAAAAAAAAAAAAAA.p0LoBdlHI_hcYLEp9QRaKK" style="color:#1B3A4B;">https://whgemachs.org/r/recAAAAAAAAAAAAAA.p0LoBdlHI_hcYLEp9QRaKK</a>'), "manage link clickable");
  const tricky = __WHG_TEST__.buildEmailHtml({ name: "X", pickupAddress: "5 Elm St <b>" }, "See https://example.org/a?x=1&y=2. Pickup at 5 Elm St <b>.", { signature: false });
  assert.ok(tricky.includes('href="https://example.org/a?x=1&amp;y=2"') && tricky.includes("</a>. Pickup") && !tricky.includes("<b>") && tricky.includes("5 Elm St &lt;b&gt;</a>"), "escaped; trailing period outside the link");
});

// ── Package size: quantity items lent in whole packages (e.g. bags of 6 tablecloths) ──
{
  const G = { id: "recPKGGEMACH00001", slug: "pkg-gemach" };
  DB.Gemachs.push(rec(G.id, { Name: "Package Gemach", Slug: G.slug, Active: true, Mode: "Full", Email: "pk@example.com" }));
  DB["Item Types"].push(rec("recPKGTYPE0000001", { Name: "Gold Jacquard · Round", Active: true, Tracking: "Quantity", "Quantity Owned": 12, "Package Size": 6, "Package Unit": "bag", Gemach: [G.id], "Gemach Slug": [G.slug] }));
  DB["Item Types"].push(rec("recPKGTYPE0000002", { Name: "Folding Chairs", Active: true, Tracking: "Quantity", "Quantity Owned": 10, Gemach: [G.id], "Gemach Slug": [G.slug] }));
  DB["Item Types"].push(rec("recPKGTYPE0000003", { Name: "Odd Lot", Active: true, Tracking: "Quantity", "Quantity Owned": 10, "Package Size": 6, Gemach: [G.id], "Gemach Slug": [G.slug] }));
  DB["Item Types"].push(rec("recPKGTYPE0000004", { Name: "Wheel Chair", Active: true, "Package Size": 6, Gemach: [G.id], "Gemach Slug": [G.slug] }));
  const H = { ...auth(tokNet), "X-Gemach": G.slug, "Content-Type": "application/json" };
  const patch = (id, b) => call(`/admin/catalog/item-types/${id}`, { method: "PATCH", headers: H, body: JSON.stringify(b) });
  const fieldsOf = id => DB["Item Types"].find(x => x.id === id).fields;
  const soon = n => { const d = new Date(); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const base = { gemach: G.slug, name: "Tova", phone: "5165557777", preferredContact: "Phone", neededFrom: soon(9) };

  await t("package: admin item types list size + word (1 / null by default; numbered units always 1)", async () => {
    const types = await (await call("/admin/catalog/item-types", { headers: H })).json();
    const by = id => types.find(x => x.id === id);
    assert.equal(by("recPKGTYPE0000001").packageSize, 6); assert.equal(by("recPKGTYPE0000001").packageUnit, "bag");
    assert.equal(by("recPKGTYPE0000002").packageSize, 1); assert.equal(by("recPKGTYPE0000002").packageUnit, null);
    assert.equal(by("recPKGTYPE0000004").packageSize, 1);
  });

  await t("package: PATCH sets / clears; bad values refused", async () => {
    let r = await patch("recPKGTYPE0000002", { packageSize: 4, packageUnit: " box " });
    assert.equal(r.status, 200, await r.clone().text());
    assert.equal(fieldsOf("recPKGTYPE0000002")["Package Size"], 4); assert.equal(fieldsOf("recPKGTYPE0000002")["Package Unit"], "box");
    for (const bad of [0, 2.5, "x", 1001]) assert.equal((await patch("recPKGTYPE0000002", { packageSize: bad })).status, 400, String(bad));
    assert.equal((await patch("recPKGTYPE0000002", { packageUnit: "x".repeat(31) })).status, 400);
    r = await patch("recPKGTYPE0000002", { packageSize: 1, packageUnit: "" });
    assert.equal(r.status, 200);
    assert.equal(fieldsOf("recPKGTYPE0000002")["Package Size"], null); assert.equal(fieldsOf("recPKGTYPE0000002")["Package Unit"], null);
    r = await patch("recPKGTYPE0000002", { name: "Folding Chairs" });
    assert.equal(r.status, 200); assert.ok(!("Package Size" in (DB["Item Types"].find(x => x.id === "recPKGTYPE0000002").fields)) || fieldsOf("recPKGTYPE0000002")["Package Size"] == null);
  });

  await t("package: create with a package size", async () => {
    const r = await call("/admin/catalog/item-types", { method: "POST", headers: H, body: JSON.stringify({ name: "Lilac Velvet · Rectangle", tracking: "Quantity", quantityOwned: 12, packageSize: 6, packageUnit: "bag" }) });
    assert.equal(r.status, 200, await r.clone().text());
    const f = DB["Item Types"].find(x => x.fields.Name === "Lilac Velvet · Rectangle").fields;
    assert.equal(f["Package Size"], 6); assert.equal(f["Package Unit"], "bag");
  });

  await t("package: public page carries size + word on packaged quantity items only", async () => {
    __WHG_TEST__.clearMemo();
    const d = await (await call(`/public/gemach/${G.slug}?pkg=1`)).json();
    const items = d.items || [];
    const q = items.find(x => x.id === "recPKGTYPE0000001");
    assert.equal(q.packageSize, 6); assert.equal(q.packageUnit, "bag"); assert.equal(q.totalUnits, 12);
    assert.equal(items.find(x => x.id === "recPKGTYPE0000002").packageSize, undefined);
    assert.equal(items.find(x => x.id === "recPKGTYPE0000004").packageSize, undefined);
  });

  await t("package: requests must be whole packages; total capped at whole packages", async () => {
    const q = (id, n) => post("/submit-request", { ...base, itemsRequested: [id], quantities: n == null ? {} : { [id]: n } });
    let r = await q("recPKGTYPE0000001", 7);
    assert.equal(r.status, 400); assert.match((await r.json()).error, /come in bags of 6 — please ask for 6, 12/);
    r = await q("recPKGTYPE0000001", 18);
    assert.equal(r.status, 400); assert.match((await r.json()).error, /12 or fewer/);
    r = await q("recPKGTYPE0000003", 12);
    assert.equal(r.status, 400); assert.match((await r.json()).error, /6 Odd Lot to lend in total/);
    r = await q("recPKGTYPE0000001", 12);
    assert.equal(r.status, 200, await r.clone().text());
    r = await q("recPKGTYPE0000001", null); // no count sent → one package
    assert.equal(r.status, 200, await r.clone().text());
    const last = DB.Requests.filter(x => (x.fields.Gemach || [])[0] === G.id).at(-1);
    assert.deepEqual(JSON.parse(last.fields["Item Quantities"]), { recPKGTYPE0000001: 6 });
    r = await q("recPKGTYPE0000002", 7); // no package size: any count
    assert.equal(r.status, 200, await r.clone().text());
  });

  await t("max per request: admin sets / clears it; public page and submit enforce it (rounded to whole packages)", async () => {
    DB["Item Types"].push(rec("recPKGTYPE0000005", { Name: "Solid Navy · Rectangle", Active: true, Tracking: "Quantity", "Quantity Owned": 24, "Package Size": 6, "Package Unit": "bag", Gemach: [G.id], "Gemach Slug": [G.slug] }));
    for (const bad of [-1, 2.5, "x", 10001]) assert.equal((await patch("recPKGTYPE0000005", { maxPerRequest: bad })).status, 400, String(bad));
    let r = await patch("recPKGTYPE0000005", { maxPerRequest: 14 }); // 14 with bags of 6 → 12
    assert.equal(r.status, 200, await r.clone().text());
    assert.equal(fieldsOf("recPKGTYPE0000005")["Max Per Request"], 14);
    const types = await (await call("/admin/catalog/item-types", { headers: H })).json();
    assert.equal(types.find(x => x.id === "recPKGTYPE0000005").maxPerRequest, 12);
    assert.equal(types.find(x => x.id === "recPKGTYPE0000001").maxPerRequest, null);
    __WHG_TEST__.clearMemo();
    const items = (await (await call(`/public/gemach/${G.slug}?mpr=1`)).json()).items;
    assert.equal(items.find(x => x.id === "recPKGTYPE0000005").maxPerRequest, 12);
    assert.equal(items.find(x => x.id === "recPKGTYPE0000001").maxPerRequest, undefined);
    const q = n => post("/submit-request", { ...base, itemsRequested: ["recPKGTYPE0000005"], quantities: { recPKGTYPE0000005: n } });
    r = await q(18);
    assert.equal(r.status, 400); assert.match((await r.json()).error, /up to 12 Solid Navy · Rectangle at a time/);
    r = await q(12);
    assert.equal(r.status, 200, await r.clone().text());
    r = await patch("recPKGTYPE0000005", { maxPerRequest: null });
    assert.equal(r.status, 200); assert.equal(fieldsOf("recPKGTYPE0000005")["Max Per Request"], null);
    r = await q(24);
    assert.equal(r.status, 200, await r.clone().text());
  });
}
await t("inventory ?holds=1: reservations without a unit yet, per numbered item type", async () => {
  const H = { ...auth(tokenA), "X-Gemach": A.slug };
  const sc = { Gemach: [A.id], "Gemach Slug": [A.slug] };
  DB.Borrowers.push(rec("recBORRHOLD000001", { Name: "Moshe Wasserman", ...sc }));
  DB.Loans.push(
    rec("recLOANHOLD000001", { "Loan ID": "L-901", Status: "Reserved", Borrower: ["recBORRHOLD000001"], "Item to Reserve": ["recTYPEA000000001"], "Reservation Start": "2026-10-02", ...sc }),
    rec("recLOANHOLD000002", { "Loan ID": "L-902", Status: "Reserved", Borrower: ["recBORRHOLD000001"], "Item to Reserve": ["recTYPEA000000001"], Item: ["recITEMA000000001"], "Reservation Start": "2026-10-03", ...sc }), // unit already chosen
    rec("recLOANHOLD000003", { "Loan ID": "L-903", Status: "Cancelled", Borrower: ["recBORRHOLD000001"], "Item to Reserve": ["recTYPEA000000001"], ...sc }));
  const plain = await (await call("/admin/inventory", { headers: H })).json();
  assert.ok(Array.isArray(plain), "without ?holds the old list shape is kept");
  assert.equal(plain.find(i => i.itemId === "WC-001").itemTypeId, "recTYPEA000000001");
  const d = await (await call("/admin/inventory?holds=1", { headers: H })).json();
  assert.ok(Array.isArray(d.items) && d.items.length === plain.length);
  const mine = d.holds.filter(h => h.borrowerName === "Moshe Wasserman");
  assert.deepEqual(mine.map(h => h.loanId), ["L-901"], "only the reservation with no unit, not cancelled");
  assert.equal(mine[0].itemTypeId, "recTYPEA000000001"); assert.equal(mine[0].itemTypeName, "Wheelchair"); assert.equal(mine[0].reservationStart, "2026-10-02");
  assert.ok(!d.holds.some(h => /Sweatshirt|Folding|Table/.test(h.itemTypeName || "")), "quantity and add-on types are left out");
  DB.Loans = DB.Loans.filter(l => !/^recLOANHOLD/.test(l.id));
});

await t("loans list: items of the same booking that already came back are listed on each loan still out", async () => {
  const H = { ...auth(tokenA), "X-Gemach": A.slug, "Content-Type": "application/json" };
  const sc = { Gemach: [A.id], "Gemach Slug": [A.slug] };
  DB.Requests.push(rec("recREQPARTRET0001", { "Request ID": "R-950", Name: "Part Return", Status: "Converted", ...sc }),
    rec("recREQPARTRET0002", { "Request ID": "R-951", Name: "Other", Status: "Converted", ...sc }));
  DB.Loans.push(
    rec("recLOANPARTRET001", { "Loan ID": "L-960", Status: "Active", "Item to Reserve": ["recTYPEA000000002"], "Date Borrowed": "2026-10-01", "Source Request": ["recREQPARTRET0001"], ...sc }),
    rec("recLOANPARTRET002", { "Loan ID": "L-961", Status: "Returned", "Item to Reserve": ["recTYPEA000000003"], "Date Borrowed": "2026-10-01", "Date Returned": "2026-10-20", "Source Request": ["recREQPARTRET0001"], ...sc }),
    rec("recLOANPARTRET003", { "Loan ID": "L-962", Status: "Cancelled", "Item to Reserve": ["recTYPEA000000001"], "Source Request": ["recREQPARTRET0001"], ...sc }),
    rec("recLOANPARTRET004", { "Loan ID": "L-963", Status: "Returned", "Item to Reserve": ["recTYPEA000000001"], "Date Returned": "2026-10-21", "Source Request": ["recREQPARTRET0002"], ...sc }));
  const loans = await (await call("/admin/loans", { headers: H })).json();
  const l = loans.find(x => x.id === "recLOANPARTRET001");
  assert.equal(l.bookingReturned.length, 1, JSON.stringify(l.bookingReturned));
  assert.equal(l.bookingReturned[0].itemTypeName, "Shower Chair");
  assert.equal(l.bookingReturned[0].dateReturned, "2026-10-20");
  assert.deepEqual(loans.find(x => x.id === "recLOANWC0020000A").bookingReturned, [], "walk-in loans: none");
  DB.Loans = DB.Loans.filter(x => !/^recLOANPARTRET/.test(x.id));
  DB.Requests = DB.Requests.filter(x => !/^recREQPARTRET/.test(x.id));
});

await t("reservations list: items of the same booking already picked up are listed on each item still reserved", async () => {
  const H = { ...auth(tokenA), "X-Gemach": A.slug, "Content-Type": "application/json" };
  const sc = { Gemach: [A.id], "Gemach Slug": [A.slug] };
  DB.Requests.push(rec("recREQPARTPCK0001", { "Request ID": "R-952", Name: "Part Pickup", Status: "Converted", ...sc }));
  DB.Loans.push(
    rec("recLOANPARTPCK001", { "Loan ID": "L-970", Status: "Reserved", "Item to Reserve": ["recTYPEA000000002"], "Reservation Start": "2026-11-01", "Source Request": ["recREQPARTPCK0001"], ...sc }),
    rec("recLOANPARTPCK002", { "Loan ID": "L-971", Status: "Active", "Item to Reserve": ["recTYPEA000000003"], "Date Borrowed": "2026-10-28", "Source Request": ["recREQPARTPCK0001"], ...sc }),
    rec("recLOANPARTPCK003", { "Loan ID": "L-972", Status: "Cancelled", "Item to Reserve": ["recTYPEA000000001"], "Source Request": ["recREQPARTPCK0001"], ...sc }));
  const res = await (await call("/admin/reservations", { headers: H })).json();
  const r = res.find(x => x.id === "recLOANPARTPCK001");
  assert.equal(r.bookingPickedUp.length, 1, JSON.stringify(r.bookingPickedUp));
  assert.equal(r.bookingPickedUp[0].itemTypeName, "Shower Chair");
  assert.equal(r.bookingPickedUp[0].status, "Active");
  assert.equal(r.bookingPickedUp[0].datePickedUp, "2026-10-28");
  DB.Loans = DB.Loans.filter(x => !/^recLOANPARTPCK/.test(x.id));
  DB.Requests = DB.Requests.filter(x => !/^recREQPARTPCK/.test(x.id));
});

await t("return reminder: stamps the loan, logs it, only for loans that are out; template saved in Settings", async () => {
  const H = { ...auth(tokenA), "X-Gemach": A.slug, "Content-Type": "application/json" };
  const sc = { Gemach: [A.id], "Gemach Slug": [A.slug] };
  DB.Loans.push(rec("recLOANREMIND0001", { "Loan ID": "L-951", Status: "Active", "Item to Reserve": ["recTYPEA000000001"], "Date Borrowed": "2026-09-01", "Expected Return": "2026-09-20", ...sc }),
    rec("recLOANREMIND0002", { "Loan ID": "L-952", Status: "Returned", ...sc }));
  let r = await call("/admin/loans/recLOANREMIND0001/reminder", { method: "POST", headers: H, body: JSON.stringify({ via: "whatsapp" }) });
  assert.equal(r.status, 200, await r.clone().text());
  const at = (await r.json()).reminderSentAt;
  assert.equal(DB.Loans.find(l => l.id === "recLOANREMIND0001").fields["Reminder Sent At"], at);
  await Promise.allSettled(waits);
  const log = DB["tblC3PY7f5sXQDMJK"].find(l => l.fields["Event Type"] === "Return Reminder Sent" && l.fields["Loan ID"] === "L-951");
  assert.ok(log && log.fields.Notes === "Sent by WhatsApp" && log.fields.Gemach[0] === A.id);
  const loans = await (await call("/admin/loans", { headers: H })).json();
  assert.equal(loans.find(l => l.id === "recLOANREMIND0001").reminderSentAt, at);
  assert.equal((await call("/admin/loans/recLOANREMIND0002/reminder", { method: "POST", headers: H, body: "{}" })).status, 409);
  assert.equal((await call("/admin/loans/recLOANREMIND0001/reminder", { method: "POST", headers: { ...auth(tokenA), "X-Gemach": B.slug, "Content-Type": "application/json" }, body: "{}" })).status >= 400, true, "other gemach can't");
  r = await call("/admin/gemach", { method: "PATCH", headers: H, body: JSON.stringify({ returnReminderMessage: "Hi {first_name}, please bring back {items}." }) });
  assert.equal(r.status, 200, await r.clone().text());
  assert.equal((await r.json()).templates.returnReminder, "Hi {first_name}, please bring back {items}.");
  assert.equal(DB.Gemachs.find(g => g.id === A.id).fields["Return Reminder Message"], "Hi {first_name}, please bring back {items}.");
  // Email is sent by the server to the borrower's address on file
  DB.Borrowers.push(rec("recBORRMAIL000001", { Name: "Mail Person", Email: "mail.person@example.com", Gemach: [A.id], "Gemach Slug": [A.slug] }));
  DB.Loans.push(rec("recLOANREMIND0003", { "Loan ID": "L-953", Status: "Active", Borrower: ["recBORRMAIL000001"], "Item to Reserve": ["recTYPEA000000001"], Gemach: [A.id], "Gemach Slug": [A.slug] }),
    rec("recLOANREMIND0004", { "Loan ID": "L-954", Status: "Reserved", Borrower: ["recBORRMAIL000001"], "Item to Reserve": ["recTYPEA000000001"], Gemach: [A.id], "Gemach Slug": [A.slug] }));
  const n0 = resendCalls().length;
  assert.equal((await call("/admin/loans/recLOANREMIND0003/reminder", { method: "POST", headers: H, body: JSON.stringify({ via: "email", message: "  " }) })).status, 400, "empty message refused");
  r = await call("/admin/loans/recLOANREMIND0003/reminder", { method: "POST", headers: H, body: JSON.stringify({ via: "email", message: "Hi Mail, please return the Wheelchair.", email: "attacker@example.com" }) });
  assert.equal(r.status, 200, await r.clone().text());
  const mail = resendCalls().slice(n0).filter(m => m.to[0] !== "alerts@example.com");
  assert.equal(mail.length, 1); assert.equal(mail[0].to[0], "mail.person@example.com", "address from Airtable, not the request");
  assert.match(mail[0].subject, /^Reminder: please return the Wheelchair — /);
  assert.match(mail[0].text, /^Hi Mail, please return the Wheelchair\./); assert.ok(mail[0].html.includes("please return the Wheelchair"));
  assert.equal(DB.Loans.find(l => l.id === "recLOANREMIND0003").fields["Reminder Sent Via"], "email");
  assert.equal((await call("/admin/loans/recLOANREMIND0001/reminder", { method: "POST", headers: H, body: JSON.stringify({ via: "email", message: "x" }) })).status, 400, "borrower without email");
  resendFail = true;
  const before = DB.Loans.find(l => l.id === "recLOANREMIND0003").fields["Reminder Sent At"];
  r = await call("/admin/loans/recLOANREMIND0003/reminder", { method: "POST", headers: H, body: JSON.stringify({ via: "email", message: "again" }) });
  resendFail = false;
  assert.equal(r.status, 422); assert.match((await r.json()).error, /didn't go through/);
  assert.equal(DB.Loans.find(l => l.id === "recLOANREMIND0003").fields["Reminder Sent At"], before, "failed email isn't recorded");
  // WhatsApp / text from the admin's phone + an email copy for the borrower's records
  const n2 = resendCalls().length;
  r = await call("/admin/loans/recLOANREMIND0003/reminder", { method: "POST", headers: H, body: JSON.stringify({ via: "sms", emailCopy: true, message: "Hi Mail, text: please return it." }) });
  assert.equal(r.status, 200, await r.clone().text());
  const rj = await r.json();
  assert.equal(rj.emailSent, true); assert.equal(rj.reminderSentVia, "text message");
  const cm = resendCalls().slice(n2).filter(m => m.to[0] !== "alerts@example.com");
  assert.equal(cm.length, 1, "copy emailed"); assert.equal(cm[0].to[0], "mail.person@example.com"); assert.match(cm[0].text, /^Hi Mail, text: please return it\./);
  await Promise.allSettled(waits);
  assert.ok(DB["tblC3PY7f5sXQDMJK"].some(l => l.fields["Loan ID"] === "L-953" && l.fields.Notes === "Sent by text message (copy emailed)"), "log says a copy was emailed");
  // no email on file → the phone reminder is still noted, nothing emailed
  const n3 = resendCalls().length;
  r = await call("/admin/loans/recLOANREMIND0001/reminder", { method: "POST", headers: H, body: JSON.stringify({ via: "whatsapp", emailCopy: true, message: "Hi" }) });
  assert.equal(r.status, 200); assert.equal((await r.json()).emailSent, undefined);
  assert.equal(resendCalls().length, n3, "no address, no email");
  // copy fails → still noted (the WhatsApp / text already went), admin told
  resendFail = true;
  r = await call("/admin/loans/recLOANREMIND0003/reminder", { method: "POST", headers: H, body: JSON.stringify({ via: "whatsapp", emailCopy: true, message: "Hi again" }) });
  resendFail = false;
  assert.equal(r.status, 200); assert.equal((await r.json()).emailSent, false);
  assert.equal(DB.Loans.find(l => l.id === "recLOANREMIND0003").fields["Reminder Sent Via"], "WhatsApp");
  // without emailCopy (an older admin page) nothing is emailed
  const n4 = resendCalls().length;
  await call("/admin/loans/recLOANREMIND0003/reminder", { method: "POST", headers: H, body: JSON.stringify({ via: "whatsapp", message: "Hi" }) });
  assert.equal(resendCalls().length, n4);
  // Pickup details by email
  const n1 = resendCalls().length;
  r = await call("/admin/loans/recLOANREMIND0004/pickup-email", { method: "POST", headers: H, body: JSON.stringify({ message: "Your Wheelchair is ready at 507 Walton Court." }) });
  assert.equal(r.status, 200, await r.clone().text());
  const pm = resendCalls().slice(n1).filter(m => m.to[0] !== "alerts@example.com");
  assert.equal(pm.length, 1); assert.equal(pm[0].to[0], "mail.person@example.com"); assert.match(pm[0].subject, /^Pickup details — /);
  assert.equal((await call("/admin/loans/recLOANREMIND0002/pickup-email", { method: "POST", headers: H, body: JSON.stringify({ message: "x" }) })).status, 409, "returned loan");
  assert.equal((await call("/admin/loans/recLOANREMIND0004/pickup-email", { method: "POST", headers: { ...auth(tokenA), "X-Gemach": B.slug, "Content-Type": "application/json" }, body: JSON.stringify({ message: "x" }) })).status >= 400, true, "other gemach can't");
  DB.Loans = DB.Loans.filter(l => !/^recLOANREMIND/.test(l.id));
});

await t("returned message: template in Settings; return can email a thank-you (or its copy); return stands if the email fails", async () => {
  const H = { ...auth(tokenA), "X-Gemach": A.slug, "Content-Type": "application/json" };
  const sc = { Gemach: [A.id], "Gemach Slug": [A.slug] };
  // Default template carries the donation placeholders; Settings saves a custom one
  let r = await call("/admin/gemach", { headers: H });
  const gj = await r.json();
  assert.match(gj.templates.returned, /\{donation_info\}/); assert.match(gj.templates.returned, /\{donation_link\}/);
  assert.ok(gj.placeholders.includes("donation_info") && gj.placeholders.includes("donation_link"));
  r = await call("/admin/gemach", { method: "PATCH", headers: H, body: JSON.stringify({ returnedMessage: "Thanks {first_name}! {donation_info}" }) });
  assert.equal(r.status, 200, await r.clone().text());
  assert.equal((await r.json()).templates.returned, "Thanks {first_name}! {donation_info}");
  assert.equal(DB.Gemachs.find(g => g.id === A.id).fields["Returned Message"], "Thanks {first_name}! {donation_info}");

  // Off by default (Settings → "Thank-you when returned"); turned on here
  assert.equal(gj.returnedMessageOn, false);
  r = await call("/admin/gemach", { method: "PATCH", headers: H, body: JSON.stringify({ returnedMessageOn: true }) });
  assert.equal(r.status, 200, await r.clone().text());
  assert.equal((await r.json()).returnedMessageOn, true);
  DB.Borrowers.push(rec("recBORRRETMAIL001", { Name: "Ret Person", Email: "ret.person@example.com", ...sc }));
  DB.Loans.push(rec("recLOANRETMSG0001", { "Loan ID": "L-961", Status: "Active", Borrower: ["recBORRRETMAIL001"], "Item to Reserve": ["recTYPEA000000001"], ...sc }),
    rec("recLOANRETMSG0002", { "Loan ID": "L-962", Status: "Active", Borrower: ["recBORRRETMAIL001"], "Item to Reserve": ["recTYPEA000000001"], ...sc }),
    rec("recLOANRETMSG0003", { "Loan ID": "L-963", Status: "Active", Borrower: ["recBORRRETMAIL001"], "Item to Reserve": ["recTYPEA000000001"], ...sc }),
    rec("recLOANRETMSG0004", { "Loan ID": "L-964", Status: "Active", Borrower: ["recBORRRETMAIL001"], "Item to Reserve": ["recTYPEA000000001"], ...sc }));
  // Email: sent to the address on file
  let n = resendCalls().length;
  r = await call("/admin/loans/recLOANRETMSG0001/return", { method: "POST", headers: H, body: JSON.stringify({ via: "email", message: "Thanks Ret! Donate at example.org." }) });
  assert.equal(r.status, 200, await r.clone().text());
  assert.equal((await r.json()).emailSent, true);
  let mail = resendCalls().slice(n).filter(m => m.to[0] !== "alerts@example.com");
  assert.equal(mail.length, 1); assert.equal(mail[0].to[0], "ret.person@example.com");
  assert.match(mail[0].subject, /^Thank you for returning the Wheelchair — /); assert.match(mail[0].text, /^Thanks Ret! Donate at example\.org\./);
  assert.equal(DB.Loans.find(l => l.id === "recLOANRETMSG0001").fields.Status, "Returned");
  await Promise.allSettled(waits);
  assert.ok(DB["tblC3PY7f5sXQDMJK"].some(l => l.fields["Loan ID"] === "L-961" && l.fields["Event Type"] === "Item Returned" && l.fields.Notes === "Thank-you sent by email"));
  // WhatsApp + email copy
  n = resendCalls().length;
  r = await call("/admin/loans/recLOANRETMSG0002/return", { method: "POST", headers: H, body: JSON.stringify({ via: "whatsapp", emailCopy: true, message: "Thanks!" }) });
  assert.equal(r.status, 200); assert.equal((await r.json()).emailSent, true);
  assert.equal(resendCalls().slice(n).filter(m => m.to[0] !== "alerts@example.com").length, 1);
  await Promise.allSettled(waits);
  assert.ok(DB["tblC3PY7f5sXQDMJK"].some(l => l.fields["Loan ID"] === "L-962" && l.fields.Notes === "Thank-you sent by WhatsApp (copy emailed)"));
  // Email fails: still returned, admin told
  resendFail = true;
  r = await call("/admin/loans/recLOANRETMSG0003/return", { method: "POST", headers: H, body: JSON.stringify({ via: "email", message: "Thanks!" }) });
  resendFail = false;
  assert.equal(r.status, 200);
  const fj = await r.json();
  assert.equal(fj.emailSent, false); assert.match(fj.emailError, /didn't go through/);
  assert.equal(DB.Loans.find(l => l.id === "recLOANRETMSG0003").fields.Status, "Returned");
  // No message (Don't send / older admin page): nothing emailed, no emailSent key
  n = resendCalls().length;
  r = await call("/admin/loans/recLOANRETMSG0004/return", { method: "POST", headers: H, body: "{}" });
  assert.equal(r.status, 200); assert.equal((await r.json()).emailSent, undefined);
  assert.equal(resendCalls().length, n);
  // Turned off: a message sent with the return is ignored (older admin page, or a stale sheet)
  r = await call("/admin/gemach", { method: "PATCH", headers: H, body: JSON.stringify({ returnedMessageOn: false }) });
  assert.equal(r.status, 200);
  DB.Loans.push(rec("recLOANRETMSG0005", { "Loan ID": "L-965", Status: "Active", Borrower: ["recBORRRETMAIL001"], "Item to Reserve": ["recTYPEA000000001"], ...sc }));
  n = resendCalls().length;
  r = await call("/admin/loans/recLOANRETMSG0005/return", { method: "POST", headers: H, body: JSON.stringify({ via: "email", message: "Thanks!" }) });
  assert.equal(r.status, 200); assert.equal((await r.json()).emailSent, undefined, "nothing sent while off");
  assert.equal(resendCalls().length, n);
  assert.equal(DB.Loans.find(l => l.id === "recLOANRETMSG0005").fields.Status, "Returned");
  DB.Loans = DB.Loans.filter(l => !/^recLOANRETMSG/.test(l.id));
  await call("/admin/gemach", { method: "PATCH", headers: H, body: JSON.stringify({ returnedMessage: "" }) });
});

{
  const E = await import("../src/email.js");
  await t("email: bullet lines become a list in the HTML (•, * and - all count)", async () => {
    assert.equal(E.messageHtml("For you:\n• Chairs × 58\n• Tables × 6\n\nThanks", {}),
      'For you:<ul style="margin:4px 0 12px 0;padding-left:22px;"><li>Chairs × 58</li><li>Tables × 6</li></ul>Thanks');
    assert.equal(E.messageHtml("Return Instructions\n* Wipe down\n* Re-cover\n\nDonation:\n- Chairs: $20", {}),
      'Return Instructions<ul style="margin:4px 0 12px 0;padding-left:22px;"><li>Wipe down</li><li>Re-cover</li></ul>Donation:<ul style="margin:4px 0 12px 0;padding-left:22px;"><li>Chairs: $20</li></ul>');
    assert.equal(E.messageHtml("a\nb\n\nc", {}), "a<br>b<br><br>c", "plain text unchanged");
    assert.match(E.messageHtml("• <b>x</b>", {}), /<li>&lt;b&gt;x&lt;\/b&gt;<\/li>/, "still escaped");
  });
}

{
  const R = await import("../src/reminders.js");
  await t("reminders: which reminder is due (before / overdue / repeat / never twice a day)", async () => {
    const due = (expected, today, lastSent, before = 2, repeat = 7) => R.reminderDue({ expected, today, lastSent, before, repeat });
    assert.equal(due("2026-10-10", "2026-10-07", null), null, "3 days out: too early");
    assert.equal(due("2026-10-10", "2026-10-08", null), "before", "2 days before");
    assert.equal(due("2026-10-10", "2026-10-09", null), "before", "missed yesterday: still sent");
    assert.equal(due("2026-10-10", "2026-10-09", "2026-10-08"), null, "already reminded in the window");
    assert.equal(due("2026-10-10", "2026-10-09", "2026-10-01"), "before", "an older reminder doesn't count");
    assert.equal(due("2026-10-10", "2026-10-10", null, 0), "before", "0 = on the due date");
    assert.equal(due("2026-10-10", "2026-10-11", "2026-10-08"), "overdue", "first overdue: the day after");
    assert.equal(due("2026-10-10", "2026-10-11", "2026-10-11"), null, "never twice a day");
    assert.equal(due("2026-10-10", "2026-10-15", "2026-10-11"), null, "repeat not yet");
    assert.equal(due("2026-10-10", "2026-10-18", "2026-10-11"), "overdue", "repeat after 7 days");
    assert.equal(due("2026-10-10", "2026-10-11", null, 2, 0), null, "repeat 0: no overdue reminders");
    assert.equal(due("", "2026-10-11", null), null, "no due date: never");
  });
  await t("reminders: template filling matches admin (dates, blanks dropped, link)", async () => {
    const g = { name: "WH Medical", rawTemplates: {} };
    const m = R.reminderMessage(g, { firstName: "Moshe", items: "Wheelchair", borrowed: "2026-09-04", expected: "2026-10-01", today: "2026-10-05", link: "https://whgemachs.org/r/x" });
    assert.match(m, /^Hi Moshe, a friendly reminder from the WH Medical about what you borrowed on Fri, Sep 4:\n• Wheelchair\n\nYour loan was due back on Thu, Oct 1\. Please let us know/);
    assert.match(m, /Manage your loan: https:\/\/whgemachs\.org\/r\/x\n\nThank you!$/);
    const n = R.reminderMessage(g, { firstName: "Leah", items: "Chairs × 40", borrowed: "2026-10-03", expected: "2026-10-07", today: "2026-10-05", link: null });
    assert.match(n, /borrowed on Sat, Oct 3:\n• Chairs × 40\n\nYour loan is due back on Wed, Oct 7\./);
    // Older / custom wording with {items} inside the sentence still reads as one sentence ("are" for several items).
    const old = { name: "WH Medical", rawTemplates: { returnReminder: "Hi {first_name}: the {items} you borrowed on {borrowed_date} {due_back}." } };
    assert.equal(R.reminderMessage(old, { firstName: "B", items: ["Walker", "Cane"], borrowed: "2026-10-03", expected: "2026-10-07", today: "2026-10-05", link: null, plural: true }),
      "Hi B: the Walker and Cane you borrowed on Sat, Oct 3 are due back on Wed, Oct 7.");
    const none = R.fillTemplate("Items:\n{items}\nBye", { items: [] });
    assert.equal(none, "Items:\nBye", "no items: the list line goes away");
    assert.ok(!/Manage your loan/.test(n), "no link: the line is dropped");
    const c = R.reminderMessage({ name: "X", rawTemplates: { returnReminder: "Hi {first_name}, {items} {due_back}. Out {days_out} days." } }, { firstName: "A", items: "Walker", borrowed: "2026-10-01", expected: "2026-10-05", today: "2026-10-05", link: "https://l" });
    assert.equal(c, "Hi A, Walker is due back today. Out 4 days.\n\nManage your loan: https://l", "custom template; link line added when the template has none");
  });
  await t("reminders: daily run emails due/overdue borrowers once, stamps + logs, dry run sends nothing", async () => {
    const G = { id: "recREMGEMACH00001", slug: "rem-gemach" };
    const sc = { Gemach: [G.id], "Gemach Slug": [G.slug] };
    DB.Gemachs.push(rec(G.id, { Name: "Reminder Gemach", Slug: G.slug, Active: true, Mode: "Full", Email: "rem@example.com", "Auto Reminders": true, "Reminder Days Before": 2, "Reminder Repeat Days": 7 }),
      rec("recREMGEMACHOFF01", { Name: "No Reminders", Slug: "no-rem", Active: true, Mode: "Full" }));
    DB["Item Types"].push(rec("recREMTYPE0000001", { Name: "Walker", Active: true, ...sc }), rec("recREMTYPE0000002", { Name: "Folding Chair", Active: true, Tracking: "Quantity", "Quantity Owned": 50, ...sc }));
    DB.Borrowers.push(rec("recREMBORROWER001", { Name: "Dina Katz", Email: "dina@example.com", ...sc }), rec("recREMBORROWER002", { Name: "Phone Only", Phone: "5165550000", ...sc }));
    const L = (id, f) => rec(id, { Status: "Active", Borrower: ["recREMBORROWER001"], "Item to Reserve": ["recREMTYPE0000001"], "Date Borrowed": "2026-09-20", ...sc, ...f });
    DB.Loans.push(
      L("recREMLOAN0000001", { "Loan ID": "L-R1", "Expected Return": "2026-10-07" }),                                    // 2 days out → before
      L("recREMLOAN0000002", { "Loan ID": "L-R2", "Expected Return": "2026-10-04", "Item to Reserve": ["recREMTYPE0000002"], Quantity: 20 }), // overdue 1 day → overdue
      L("recREMLOAN0000003", { "Loan ID": "L-R3", "Expected Return": "2026-10-01", "Reminder Sent At": "2026-10-03T14:00:00.000Z" }), // repeat not yet
      L("recREMLOAN0000004", { "Loan ID": "L-R4", "Expected Return": "2026-10-06", Borrower: ["recREMBORROWER002"] }),     // no email
      L("recREMLOAN0000005", { "Loan ID": "L-R5" }),                                                                     // open-ended: never
      L("recREMLOAN0000006", { "Loan ID": "L-R6", "Expected Return": "2026-10-20" }),                                    // too early
      rec("recREMLOAN0000007", { "Loan ID": "L-R7", Status: "Active", Borrower: ["recREMBORROWER001"], "Expected Return": "2026-10-06", Gemach: ["recREMGEMACHOFF01"], "Gemach Slug": ["no-rem"] })); // gemach has it off
    const now = Date.parse("2026-10-05T14:00:00Z");
    const before = resendCalls().length;
    const dry = await R.runReminders(env, ctx, { now, dryRun: true });
    assert.deepEqual(dry.sent.map(x => x.loanId).sort(), ["L-R1", "L-R2"]);
    assert.equal(dry.noEmail, 1);
    assert.equal(resendCalls().length, before, "dry run sends nothing");
    assert.ok(!DB.Loans.find(l => l.id === "recREMLOAN0000001").fields["Reminder Sent At"], "dry run changes nothing");

    const run = await R.runReminders(env, ctx, { now });
    await Promise.allSettled(waits);
    assert.deepEqual(run.sent.map(x => [x.loanId, x.kind]).sort(), [["L-R1", "before"], ["L-R2", "overdue"]]);
    const mails = resendCalls().slice(before);
    assert.equal(mails.length, 2);
    const m1 = mails.find(m => /Walker/.test(m.subject));
    assert.equal(m1.to[0], "dina@example.com"); assert.equal(m1.reply_to, "rem@example.com");
    assert.match(m1.subject, /^Reminder: Walker due back Wed, Oct 7 — Reminder Gemach$/);
    assert.match(m1.text, /^Hi Dina, a friendly reminder from the Reminder Gemach about what you borrowed on Sun, Sep 20:\n• Walker\n\nYour loan is due back on Wed, Oct 7\./);
    assert.match(m1.html, /<ul style="[^"]*"><li>Walker<\/li><\/ul>Your loan is due back/, "the email shows a real list");
    const m2 = mails.find(m => /Folding Chair/.test(m.subject));
    assert.match(m2.subject, /^Reminder: please return the Folding Chair × 20/);
    assert.match(m2.text, /was due back on Sun, Oct 4/);
    const l1 = DB.Loans.find(l => l.id === "recREMLOAN0000001").fields;
    assert.equal(l1["Reminder Sent At"], new Date(now).toISOString()); assert.equal(l1["Reminder Sent Via"], "Email (automatic)");
    const lg = DB["tblC3PY7f5sXQDMJK"].filter(x => x.fields["Event Type"] === "Return Reminder Sent" && x.fields.Admin === "Automatic");
    assert.ok(lg.some(x => x.fields["Loan ID"] === "L-R2" && /\(overdue\)/.test(x.fields.Notes)) && lg.every(x => x.fields.Gemach[0] === G.id));

    const again = await R.runReminders(env, ctx, { now: now + 3600e3 });
    assert.equal(again.sent.length, 0, "a second run the same day sends nothing");
    assert.equal(typeof worker.scheduled, "function", "daily cron handler exported");
    const loans = await (await call("/admin/loans", { headers: { ...auth(await sign({ email: "n@x", name: "N", role: "Network Admin", gemachs: [] })), "X-Gemach": G.slug } })).json();
    const v = Array.isArray(loans) ? loans.find(l => l.id === "recREMLOAN0000001") : null;
    assert.equal(v && v.reminderSentVia, "Email (automatic)", "admin sees how it was sent");
    DB.Loans = DB.Loans.filter(l => !/^recREMLOAN/.test(l.id));
  });
  await t("reminders: several items borrowed together get one email listing them all", async () => {
    assert.equal(R.itemsLabel([{ typeName: "Chairs", qty: 58, isQuantity: true }, { typeName: "Tables", qty: 6, isQuantity: true }]), "Chairs × 58 and Tables × 6");
    assert.equal(R.itemsLabel([{ typeName: "Wheelchair", qty: 1 }, { typeName: "Walker", qty: 1 }, { typeName: "Wheelchair", qty: 1 }, { typeName: "Cane", qty: 1 }]), "Wheelchair × 2, Walker and Cane");
    assert.equal(R.itemsLabel([{ typeName: "Walker", qty: 1 }]), "Walker");
    assert.deepEqual(R.itemsList([{ typeName: "Chairs", qty: 58, isQuantity: true }, { typeName: "Tables", qty: 6, isQuantity: true }]), ["Chairs × 58", "Tables × 6"]);
    const G = { id: "recREMGRPGEMACH01", slug: "rem-grp" };
    const sc = { Gemach: [G.id], "Gemach Slug": [G.slug] };
    DB.Gemachs.push(rec(G.id, { Name: "Group Gemach", Slug: G.slug, Active: true, Mode: "Full", Email: "grp@example.com", "Auto Reminders": true, "Reminder Days Before": 2, "Reminder Repeat Days": 7 }));
    DB["Item Types"].push(rec("recREMGRPTYPE0001", { Name: "Chairs", Active: true, Tracking: "Quantity", "Quantity Owned": 60, ...sc }),
      rec("recREMGRPTYPE0002", { Name: "Tables", Active: true, Tracking: "Quantity", "Quantity Owned": 9, ...sc }),
      rec("recREMGRPTYPE0003", { Name: "Urn", Active: true, ...sc }));
    DB.Borrowers.push(rec("recREMGRPBORROW01", { Name: "Sara Gold", Email: "sara@example.com", ...sc }), rec("recREMGRPBORROW02", { Name: "Avi Stern", Email: "avi@example.com", ...sc }));
    DB.Requests.push(rec("recREMGRPREQUEST1", { "Request ID": "R-G1", Name: "Sara Gold", Status: "Converted", ...sc }),
      rec("recREMGRPREQUEST2", { "Request ID": "R-G2", Name: "Sara Gold", Status: "Converted", ...sc }));
    const L = (id, f) => rec(id, { Status: "Active", Borrower: ["recREMGRPBORROW01"], "Date Borrowed": "2026-10-01", "Expected Return": "2026-10-07", ...sc, ...f });
    DB.Loans.push(
      L("recREMGRPLOAN0001", { "Loan ID": "L-G1", "Item to Reserve": ["recREMGRPTYPE0001"], Quantity: 58, "Source Request": ["recREMGRPREQUEST1"] }),
      L("recREMGRPLOAN0002", { "Loan ID": "L-G2", "Item to Reserve": ["recREMGRPTYPE0002"], Quantity: 6, "Source Request": ["recREMGRPREQUEST1"] }),
      L("recREMGRPLOAN0003", { "Loan ID": "L-G3", "Item to Reserve": ["recREMGRPTYPE0003"], "Source Request": ["recREMGRPREQUEST2"] }),   // another request: its own email
      L("recREMGRPLOAN0004", { "Loan ID": "L-G4", "Item to Reserve": ["recREMGRPTYPE0001"], Quantity: 10, Borrower: ["recREMGRPBORROW02"] }), // admin-made, no request
      L("recREMGRPLOAN0005", { "Loan ID": "L-G5", "Item to Reserve": ["recREMGRPTYPE0003"], Borrower: ["recREMGRPBORROW02"] }));
    const now = Date.parse("2026-10-05T14:00:00Z");
    const mark = resendCalls().length;
    const run = await R.runReminders(env, ctx, { now });
    await Promise.allSettled(waits);
    const mails = resendCalls().slice(mark).filter(m => / — Group Gemach$/.test(m.subject || ""));
    assert.equal(mails.length, 3, "one email per borrowing, not per item");
    const sara = mails.filter(m => m.to[0] === "sara@example.com");
    const both = sara.find(m => /Chairs/.test(m.subject));
    assert.equal(both.subject, "Reminder: Chairs × 58 and Tables × 6 due back Wed, Oct 7 — Group Gemach");
    assert.match(both.text, /about what you borrowed on Thu, Oct 1:\n• Chairs × 58\n• Tables × 6\n\nYour loan is due back on Wed, Oct 7\./);
    assert.match(both.text, /Manage your loan: https:\/\/whgemachs\.org\/r\/recREMGRPREQUEST1\./);
    assert.ok(sara.some(m => /^Reminder: Urn due back/.test(m.subject)), "a separate request gets its own email");
    const avi = mails.find(m => m.to[0] === "avi@example.com");
    assert.match(avi.subject, /^Reminder: Chairs × 10 and Urn due back/, "admin-made loans picked up together: one email");
    assert.ok(["recREMGRPLOAN0001", "recREMGRPLOAN0002", "recREMGRPLOAN0004", "recREMGRPLOAN0005"].every(id => DB.Loans.find(l => l.id === id).fields["Reminder Sent At"]), "every loan stamped");
    const lg = DB["tblC3PY7f5sXQDMJK"].filter(x => x.fields["Event Type"] === "Return Reminder Sent" && x.fields.Gemach?.[0] === G.id);
    assert.deepEqual(lg.map(x => x.fields["Loan ID"]).sort(), ["L-G1", "L-G2", "L-G3", "L-G4", "L-G5"], "History: one row per loan");
    const e1 = lg.find(x => x.fields["Loan ID"] === "L-G1").fields, e2 = lg.find(x => x.fields["Loan ID"] === "L-G2").fields;
    assert.ok(e1["Email ID"] && e1["Email ID"] === e2["Email ID"], "both History rows open the same email");
    assert.equal(run.sent.filter(x => x.gemach === G.slug).length, 3);
    assert.deepEqual(run.sent.find(x => x.loanIds?.includes("L-G1")).loanIds, ["L-G1", "L-G2"]);
    DB.Loans = DB.Loans.filter(l => !/^recREMGRP/.test(l.id));
  });
  await t("reminders: many gemachs in one run stay under the query limit; test loans skipped; over 40 left for tomorrow with an alert", async () => {
    const now = Date.parse("2026-10-05T14:00:00Z");
    const mark = resendCalls().length;
    for (let gi = 0; gi < 12; gi++) {
      const gid = `recREMMANYG${String(gi).padStart(6, "0")}`, slug = `rem-many-${gi}`;
      const sc = { Gemach: [gid], "Gemach Slug": [slug] };
      DB.Gemachs.push(rec(gid, { Name: `Many ${gi}`, Slug: slug, Active: true, Mode: "Full", Email: `m${gi}@example.com`, "Auto Reminders": true, "Reminder Days Before": 2, "Reminder Repeat Days": 7 }));
      DB["Item Types"].push(rec(`recREMMANYT${String(gi).padStart(6, "0")}`, { Name: "Crutches", Active: true, ...sc }));
      for (let li = 0; li < 4; li++) {
        const n = `${String(gi).padStart(2, "0")}${li}`;
        DB.Borrowers.push(rec(`recREMMANYB${n.padStart(6, "0")}`, { Name: `Person ${n}`, Email: `p${n}@example.com`, ...sc }));
        DB.Loans.push(rec(`recREMMANYL${n.padStart(6, "0")}`, { "Loan ID": `L-M${n}`, Status: "Active", Borrower: [`recREMMANYB${n.padStart(6, "0")}`],
          "Item to Reserve": [`recREMMANYT${String(gi).padStart(6, "0")}`], "Date Borrowed": "2026-09-25", "Expected Return": "2026-10-06", ...sc }));
      }
    }
    // a loan from a request sent through the test link
    DB.Requests.push(rec("recREMMANYTESTREQ", { "Request ID": "R-T99", Name: "Tester", Status: "Converted", Test: true, Gemach: ["recREMMANYG000000"], "Gemach Slug": ["rem-many-0"] }));
    DB.Borrowers.push(rec("recREMMANYBTEST01", { Name: "Tester", Email: "tester@example.com", Gemach: ["recREMMANYG000000"], "Gemach Slug": ["rem-many-0"] }));
    DB.Loans.push(rec("recREMMANYLTEST01", { "Loan ID": "L-MT", Status: "Active", Borrower: ["recREMMANYBTEST01"], "Item to Reserve": ["recREMMANYT000000"],
      "Source Request": ["recREMMANYTESTREQ"], "Date Borrowed": "2026-09-25", "Expected Return": "2026-10-06", Gemach: ["recREMMANYG000000"], "Gemach Slug": ["rem-many-0"] }));
    d1Queries = 0;
    const run = await R.runReminders(env, ctx, { now });
    await Promise.allSettled(waits);
    assert.ok(d1Queries <= 30, `reminder run used ${d1Queries} queries`);
    const mine = run.sent.filter(x => x.gemach.startsWith("rem-many-"));
    assert.equal(run.sent.length, R.MAX_EMAILS_PER_RUN, "capped at one day's sends");
    assert.ok(mine.length <= R.MAX_EMAILS_PER_RUN && run.deferred >= 48 - mine.length, `deferred ${run.deferred}`);
    assert.equal(run.skippedTest, 1, "test-link loan skipped");
    assert.ok(!resendCalls().slice(mark).some(m => m.to?.[0] === "tester@example.com"), "no reminder to the tester");
    const stamped = DB.Loans.filter(l => l.id.startsWith("recREMMANYL") && l.fields["Reminder Sent At"]).length;
    assert.equal(stamped, mine.length, "every sent one stamped (one write)");
    const alert = resendCalls().slice(mark).find(m => /left for tomorrow/.test(m.subject || ""));
    assert.ok(alert && /go out tomorrow/.test(alert.text), "Network Admin told some wait for tomorrow");
    // tomorrow: the rest go out
    const next = await R.runReminders(env, ctx, { now: now + 86400e3 });
    await Promise.allSettled(waits);
    assert.ok(next.sent.filter(x => x.gemach.startsWith("rem-many-")).length >= 48 - mine.length, "the rest sent the next day");
  });

  await t("usage watch: alerts once per level per day when requests / D1 rows near the free limits; says so when it can't read", async () => {
    const U = await import("../src/usagewatch.js");
    // pure parts
    assert.deepEqual([49999, 50000, 79999, 80000, 100000, 250000].map(n => U.levelFor(n, 100000)), [0, 50, 50, 80, 100, 100]);
    const d1 = U.dueAlerts({ requests: 60000, rowsRead: 10, rowsWritten: null }, null, "2026-10-19");
    assert.deepEqual(d1.alerts.map(a => [a.metric, a.level]), [["requests", 50]]);
    assert.equal(U.dueAlerts({ requests: 70000 }, d1.state, "2026-10-19").alerts.length, 0, "same level, same day: quiet");
    assert.deepEqual(U.dueAlerts({ requests: 85000 }, d1.state, "2026-10-19").alerts.map(a => a.level), [80], "next level alerts");
    assert.deepEqual(U.dueAlerts({ requests: 60000 }, d1.state, "2026-10-20").alerts.map(a => a.level), [50], "new day starts over");

    // the job, with a faked Cloudflare
    const NOW = Date.parse("2026-10-19T15:07:00Z");
    let usage = { requests: 30000, rowsRead: 100000, rowsWritten: 50 }, broken = null;
    cfAnswer = (url, init) => {
      const b = JSON.parse(init.body);
      if (broken && broken.test(b.query)) return new Response(JSON.stringify({ errors: [{ message: "unknown field" }] }), { status: 400 });
      if (/query WorkerUsage/.test(b.query)) {
        assert.match(b.variables.from, /^\d{4}-\d\d-\d\dT00:00:00Z$/);
        return new Response(JSON.stringify({ data: { viewer: { accounts: [{ workersInvocationsAdaptive: [
          { sum: { requests: usage.requests - 1000 }, dimensions: { scriptName: "wh-gemach" } },
          { sum: { requests: 1000 }, dimensions: { scriptName: "whgemachs" } }] }] } } }));
      }
      assert.match(b.variables.day, /^\d{4}-\d\d-\d\d$/); assert.equal(b.variables.db, "974be829-ed62-4e9a-9965-77784d5d74a5");
      return new Response(JSON.stringify({ data: { viewer: { accounts: [{ d1AnalyticsAdaptiveGroups: [{ sum: { rowsRead: usage.rowsRead, rowsWritten: usage.rowsWritten } }] }] } } }));
    };
    const mail = () => resendCalls().filter(m => /% of today's free limit|couldn't read Cloudflare/.test(m.subject || ""));
    const before = mail().length;
    env.CF_ANALYTICS_TOKEN = "cf-test-token";
    delete env.USAGE_WATCH;
    let r = await U.runUsageWatch(env, { now: NOW });
    assert.equal(r.alerts.length, 0, "30% is quiet"); assert.equal(mail().length, before);

    usage = { requests: 82000, rowsRead: 3000000, rowsWritten: 50 };
    r = await U.runUsageWatch(env, { now: NOW + 3600e3 });
    await Promise.allSettled(waits);
    const sent = mail().slice(before);
    assert.deepEqual(sent.map(m => m.subject).sort(), ["[whgemachs] D1 rows read at 50% of today's free limit (3,000,000 of 5,000,000)", "[whgemachs] Worker requests at 80% of today's free limit (82,000 of 100,000)"]);
    assert.ok(sent.every(m => m.to[0] === "alerts@example.com"));
    const wr = sent.find(m => /Worker requests/.test(m.subject));
    assert.match(wr.text, /Error 1027/); assert.match(wr.text, /resets at midnight UTC/); assert.match(wr.text, /wh-gemach 81,000, whgemachs 1,000/);

    await U.runUsageWatch(env, { now: NOW + 7200e3 });
    assert.equal(mail().slice(before).length, 2, "nothing new an hour later at the same levels");
    usage.requests = 100500;
    await U.runUsageWatch(env, { now: NOW + 10800e3 });
    assert.ok(mail().slice(before).some(m => /Worker requests at 100%/.test(m.subject)), "100% alerts");

    // can't read one part: one explanatory email per day, the other part still works
    broken = /query D1Usage/;
    await U.runUsageWatch(env, { now: Date.parse("2026-10-20T10:07:00Z") });
    await U.runUsageWatch(env, { now: Date.parse("2026-10-20T11:07:00Z") });
    await Promise.allSettled(waits);
    assert.equal(mail().filter(m => /couldn't read Cloudflare/.test(m.subject)).length, 1, "told once that D1 numbers can't be read");
    assert.ok(mail().some(m => /D1 rows/.test(m.text || "")) && !mail().some(m => /Worker requests: /.test(m.text || "")), "only the D1 part was unreadable");
    broken = null;

    // off / no token
    env.USAGE_WATCH = "off"; assert.deepEqual(await U.runUsageWatch(env, { now: NOW }), { skipped: "off" }); delete env.USAGE_WATCH;
    delete env.CF_ANALYTICS_TOKEN; assert.deepEqual(await U.runUsageWatch(env, { now: NOW }), { skipped: "no token" });

    // the cron hands :07 to the usage check and 14:00 to reminders
    env.CF_ANALYTICS_TOKEN = "cf-test-token"; usage = { requests: 1, rowsRead: 1, rowsWritten: 1 };
    const seenQ = []; const prev = cfAnswer; cfAnswer = (u, i) => { seenQ.push(JSON.parse(i.body).query); return prev(u, i); };
    const cw = []; await worker.scheduled({ cron: U.USAGE_CRON }, env, { waitUntil: p => cw.push(p) }); await Promise.allSettled(cw);
    assert.ok(seenQ.some(q => /WorkerUsage/.test(q)), "hourly cron runs the usage check");
    delete env.CF_ANALYTICS_TOKEN; cfAnswer = () => new Response("{}", { status: 500 });
  });

  await t("reminders: settings — on/off, days before, repeat; validated", async () => {
    const tokNet2 = await sign({ email: "n@x", name: "N", role: "Network Admin", gemachs: [] });
    const H = { ...auth(tokNet2), "X-Gemach": "rem-gemach", "Content-Type": "application/json" };
    let r = await call("/admin/gemach", { method: "PATCH", headers: H, body: JSON.stringify({ autoReminders: false, reminderDaysBefore: 3, reminderRepeatDays: 0 }) });
    assert.equal(r.status, 200, await r.clone().text());
    const d = await r.json();
    assert.equal(d.autoReminders, false); assert.equal(d.reminderDaysBefore, 3); assert.equal(d.reminderRepeatDays, 0);
    assert.equal((await call("/admin/gemach", { method: "PATCH", headers: H, body: JSON.stringify({ reminderRepeatDays: 31 }) })).status, 400);
    assert.equal((await call("/admin/gemach", { method: "PATCH", headers: H, body: JSON.stringify({ reminderDaysBefore: 15 }) })).status, 400);
  });
}

await t("network: edit a gemach's name, email, phone, display order; email/phone not blanked here", async () => {
  DB.Gemachs.push(rec("recNETEDITGEMACH1", { Name: "Edit Me", Slug: "edit-me", Active: true, Mode: "Full", Email: "old@example.com", Phone: "111" }));
  X.clearMemo();
  let r = await req(tokNet, "PATCH", "/admin/network/gemachs/recNETEDITGEMACH1", { name: "Edited Gemach", email: " new@example.com ", phone: "516-555-1212", displayOrder: 5 });
  assert.equal(r.status, 200, await r.clone().text());
  const d = await r.json();
  assert.deepEqual([d.name, d.email, d.phone, d.displayOrder], ["Edited Gemach", "new@example.com", "516-555-1212", 5]);
  assert.equal((await req(tokNet, "PATCH", "/admin/network/gemachs/recNETEDITGEMACH1", { email: "" })).status, 400);
  assert.equal((await req(tokNet, "PATCH", "/admin/network/gemachs/recNETEDITGEMACH1", { email: "nope" })).status, 400);
  r = await req(tokNet, "PATCH", "/admin/network/gemachs/recNETEDITGEMACH1", { name: "Edited Gemach", email: "new@example.com" });
  assert.equal(r.status, 200, "unchanged values are fine");
  assert.equal((await req(tokNet, "PATCH", "/admin/network/gemachs/recNETEDITGEMACH1", { slug: "other-addr" })).status, 400, "web address only while hidden");
});

await t("list photos: loans, reservations and requests carry the item type's photo (R2 only; Airtable attachments are ignored)", async () => {
  const wc = DB["Item Types"].find(r => r.id === "recTYPEA000000001").fields;
  const walker = DB["Item Types"].find(r => r.id === "recTYPEA000000002").fields;
  const before = [wc["R2 Photo URL"], wc.Photo, walker["R2 Photo URL"], walker.Photo];
  wc["R2 Photo URL"] = "https://pub-x.r2.dev/wh/photos/wc.jpg";
  walker.Photo = [{ url: "https://dl.airtable.com/full.jpg", thumbnails: { large: { url: "https://dl.airtable.com/large.jpg" } } }];
  delete walker["R2 Photo URL"];
  try {
    const H = { headers: { ...auth(tokenA), "X-Gemach": A.slug } };
    const all = [...await (await call("/admin/loans", H)).json(), ...await (await call("/admin/reservations", H)).json()];
    const byType = id => all.filter(l => l.itemTypeId === id);
    assert.ok(byType("recTYPEA000000001").length, "fixture has wheelchair loans/reservations");
    assert.ok(byType("recTYPEA000000001").every(l => l.photo === "https://pub-x.r2.dev/wh/photos/wc.jpg"), "R2 photo");
    assert.ok(all.every(l => "photo" in l), "every row has a photo key");
    wc["More Photos"] = JSON.stringify(["https://pub-x.r2.dev/wh/photos/wc2.jpg"]);
    const again = await (await call("/admin/loans", H)).json();
    assert.deepEqual(again.find(l => l.itemTypeId === "recTYPEA000000001").photos, ["https://pub-x.r2.dev/wh/photos/wc.jpg", "https://pub-x.r2.dev/wh/photos/wc2.jpg"], "all photos, cover first");
    delete wc["More Photos"];
    const reqs = await (await call("/admin/requests", H)).json();
    const items = reqs.flatMap(r => r.items);
    assert.ok(items.length && items.every(i => "photo" in i), "request items carry photo");
    const w = items.find(i => i.id === "recTYPEA000000002");
    if (w) assert.equal(w.photo, null, "an Airtable attachment alone is ignored (no R2 copy = no photo)");
  } finally {
    [wc["R2 Photo URL"], wc.Photo, walker["R2 Photo URL"], walker.Photo] = before;
    for (const [o, k] of [[wc, "R2 Photo URL"], [wc, "Photo"], [walker, "R2 Photo URL"], [walker, "Photo"]]) if (o[k] === undefined) delete o[k];
  }
});

await t("history: entries get their item type's photos (matched by name; several types; renamed types none)", async () => {
  const wc = DB["Item Types"].find(r => r.id === "recTYPEA000000001").fields;
  wc["R2 Photo URL"] = "https://pub-x.r2.dev/wh/photos/wc.jpg";
  const L = DB["tblC3PY7f5sXQDMJK"];
  const stamp = "2030-01-01T00:00:0";
  L.unshift(rec("recLOGPHOTO000001", { Timestamp: stamp + "1.000Z", "Event Type": "Photo Test", "Item Type": "wheelchair", Gemach: [A.id], "Gemach Slug": [A.slug] }),
         rec("recLOGPHOTO000002", { Timestamp: stamp + "2.000Z", "Event Type": "Photo Test", "Item Type": "Walker, Wheelchair × 2", Gemach: [A.id], "Gemach Slug": [A.slug] }),
         rec("recLOGPHOTO000003", { Timestamp: stamp + "3.000Z", "Event Type": "Photo Test", "Item Type": "Old Name", Gemach: [A.id], "Gemach Slug": [A.slug] }));
  try {
    const H = { headers: { ...auth(tokenA), "X-Gemach": A.slug } };
    const d1 = await (await call("/admin/history?eventType=Photo%20Test", H)).json();
    const d2 = d1.offset ? await (await call(`/admin/history?eventType=Photo%20Test&offset=${d1.offset}`, H)).json() : { records: [] }; // the fake Airtable pages 2 at a time
    const by = id => [...d1.records, ...d2.records].find(r => r.id === id);
    assert.deepEqual(by("recLOGPHOTO000001").photos, [{ name: "Wheelchair", photos: ["https://pub-x.r2.dev/wh/photos/wc.jpg"] }]);
    assert.deepEqual(by("recLOGPHOTO000002").photos.map(p => p.name), ["Wheelchair"], "walker has no photo; wheelchair matched despite × 2");
    assert.equal(by("recLOGPHOTO000003").photos, undefined, "renamed type: no photo");
  } finally {
    delete wc["R2 Photo URL"];
    for (const id of ["recLOGPHOTO000001", "recLOGPHOTO000002", "recLOGPHOTO000003"]) L.splice(L.findIndex(r => r.id === id), 1);
  }
});

// ─── Team: owners manage their gemach's admins ─────────────────────────────────
{
  DB.Gemachs.push(rec("recTEAMGEMACH0001", { Name: "Team Gemach", Slug: "team-gemach", Active: true, Mode: "Full" }),
                  rec("recTEAMOTHER00001", { Name: "Other Team Gemach", Slug: "team-other", Active: true, Mode: "Full" }));
  DB.Admins.push(
    rec("recTEAMOWNER00001", { Name: "Olivia Owner", Email: "olivia@example.com", Active: true, Role: "Owner", Gemachs: ["recTEAMGEMACH0001"] }),
    rec("recTEAMMGR0000001", { Name: "Moe Manager", Email: "moe@example.com", Active: true, Role: "Manager", Gemachs: ["recTEAMGEMACH0001"] }),
    rec("recTEAMSHARED0001", { Name: "Sam Shared", Email: "sam@example.com", Active: true, Role: "Volunteer", Gemachs: ["recTEAMGEMACH0001", "recTEAMOTHER00001"] }),
    rec("recTEAMELSEWHERE1", { Name: "Ella Else", Email: "ella@example.com", Active: true, Role: "Manager", Gemachs: ["recTEAMOTHER00001"] }),
    rec("recTEAMGONE000001", { Name: "Gus Gone", Email: "gus@example.com", Active: false, Role: "Volunteer", Gemachs: [] }),
    rec("recTEAMOFF0000001", { Name: "Otto Off", Email: "otto@example.com", Active: false, Role: "Volunteer", Gemachs: ["recTEAMOTHER00001"] }),
  );
  X.clearMemo();
  const G = { id: "recTEAMGEMACH0001", slug: "team-gemach", name: "Team Gemach" };
  const tokOwner = await sign({ email: "olivia@example.com", name: "Olivia Owner", role: "Owner", gemachs: [G] });
  const tokMgr = await sign({ email: "moe@example.com", name: "Moe Manager", role: "Manager", gemachs: [G] });
  const TH = (tok, extra) => ({ ...auth(tok), "X-Gemach": G.slug, "Content-Type": "application/json", ...extra });
  const team = (tok, method, path, body) => call(path, { method, headers: TH(tok), body: body === undefined ? undefined : JSON.stringify(body) });
  const row = id => DB.Admins.find(r => r.id === id).fields;

  await t("team: only owners (and network admins) can see or change it; canManageTeam in the gemach payload", async () => {
    assert.equal((await team(tokMgr, "GET", "/admin/team")).status, 403);
    assert.equal((await team(tokMgr, "POST", "/admin/team", { name: "X", email: "x@example.com", role: "Volunteer" })).status, 403);
    assert.equal((await (await team(tokMgr, "GET", "/admin/gemach")).json()).canManageTeam, false);
    assert.equal((await (await team(tokOwner, "GET", "/admin/gemach")).json()).canManageTeam, true);
    const r = await team(tokOwner, "GET", "/admin/team");
    assert.equal(r.status, 200);
    const d = await r.json();
    assert.deepEqual(d.members.map(m => m.email), ["olivia@example.com", "moe@example.com", "sam@example.com"], "owners first; not other gemachs' people, not turned off");
    assert.equal(d.members[0].you, true);
    assert.deepEqual(d.members[2].otherGemachs, ["Other Team Gemach"]);
    const net = await call("/admin/team", { headers: { ...auth(tokNet), "X-Gemach": G.slug } });
    assert.equal(net.status, 200, "network admin too");
  });

  await t("team: add a new person (invite email names the role and who added them); duplicates refused", async () => {
    const before = resendCalls().length;
    let r = await team(tokOwner, "POST", "/admin/team", { name: "Vera Vol", email: " Vera@Example.com ", role: "Volunteer", sendInvite: true });
    assert.equal(r.status, 201, await r.clone().text());
    const d = await r.json();
    assert.equal(d.email, "vera@example.com"); assert.equal(d.role, "Volunteer"); assert.equal(d.invited, true); assert.equal(d.linked, false);
    const added = DB.Admins.find(x => x.fields.Email === "vera@example.com").fields;
    assert.deepEqual(added.Gemachs, [G.id]); assert.equal(added.Active, true);
    const mail = resendCalls().slice(before).at(-1);
    assert.deepEqual(mail.to, ["vera@example.com"]);
    assert.match(mail.text, /Olivia Owner added you as an admin of Team Gemach/);
    assert.match(mail.text, /Your role: Volunteer/);
    assert.equal((await team(tokOwner, "POST", "/admin/team", { name: "Vera", email: "vera@example.com", role: "Volunteer" })).status, 409, "already on the team");
    assert.equal((await team(tokOwner, "POST", "/admin/team", { name: "N", email: "net@example.com", role: "Owner" })).status, 409, "network admin");
    assert.equal((await team(tokOwner, "POST", "/admin/team", { name: "", email: "q@example.com", role: "Owner" })).status, 400);
    assert.equal((await team(tokOwner, "POST", "/admin/team", { name: "Q", email: "nope", role: "Owner" })).status, 400);
    assert.equal((await team(tokOwner, "POST", "/admin/team", { name: "Q", email: "q@example.com", role: "Network Admin" })).status, 400, "owners can't make network admins");
  });

  await t("team: someone from another gemach is linked, keeping their one role; removed people come back; turned-off accounts don't", async () => {
    let r = await team(tokOwner, "POST", "/admin/team", { name: "Ella", email: "ella@example.com", role: "Volunteer" });
    assert.equal(r.status, 409, "different role than they have elsewhere");
    assert.equal((await r.json()).role, "Manager");
    r = await team(tokOwner, "POST", "/admin/team", { name: "Ella", email: "ella@example.com", role: "Manager" });
    assert.equal(r.status, 201);
    assert.equal((await r.json()).linked, true);
    assert.deepEqual(row("recTEAMELSEWHERE1").Gemachs, ["recTEAMOTHER00001", G.id]);
    assert.equal(row("recTEAMELSEWHERE1").Name, "Ella Else", "existing name kept");
    r = await team(tokOwner, "POST", "/admin/team", { name: "Gus G", email: "gus@example.com", role: "Owner" });
    assert.equal(r.status, 201);
    assert.deepEqual([row("recTEAMGONE000001").Active, row("recTEAMGONE000001").Role, row("recTEAMGONE000001").Name], [true, "Owner", "Gus G"]);
    assert.equal((await team(tokOwner, "POST", "/admin/team", { name: "Otto", email: "otto@example.com", role: "Volunteer" })).status, 409, "turned off by a network admin");
    assert.equal(row("recTEAMOFF0000001").Active, false);
  });

  await t("team: edit name/role; not your own role; not the role of someone on another team", async () => {
    let r = await team(tokOwner, "PATCH", "/admin/team/recTEAMMGR0000001", { name: "Moe M", role: "Owner" });
    assert.equal(r.status, 200);
    assert.deepEqual([row("recTEAMMGR0000001").Name, row("recTEAMMGR0000001").Role], ["Moe M", "Owner"]);
    assert.equal((await team(tokOwner, "PATCH", "/admin/team/recTEAMOWNER00001", { role: "Manager" })).status, 400, "own role");
    assert.equal((await team(tokOwner, "PATCH", "/admin/team/recTEAMOWNER00001", { name: "Olivia O" })).status, 200, "own name ok");
    assert.equal((await team(tokOwner, "PATCH", "/admin/team/recTEAMSHARED0001", { role: "Manager" })).status, 409, "shared with another gemach");
    assert.equal((await team(tokOwner, "PATCH", "/admin/team/recTEAMSHARED0001", { role: "Volunteer" })).status, 200, "same role is fine");
    assert.equal((await team(tokOwner, "PATCH", "/admin/team/recTEAMMGR0000001", { role: "Boss" })).status, 400);
    assert.equal((await team(tokOwner, "PATCH", "/admin/team/recADMIN000000001", { name: "Not mine" })).status, 404, "other gemach's admin");
    // promoted Moe is an owner now: his (stale Manager) token is checked live
    assert.equal((await team(tokMgr, "GET", "/admin/team")).status, 200);
    row("recTEAMMGR0000001").Role = "Manager"; X.clearMemo();
  });

  await t("team: remove unlinks this gemach (account off when it was the only one) and takes effect without re-login", async () => {
    const tokVera = await sign({ email: "vera@example.com", name: "Vera Vol", role: "Volunteer", gemachs: [G] });
    assert.equal((await team(tokVera, "GET", "/admin/dashboard")).status, 200);
    const vera = DB.Admins.find(x => x.fields.Email === "vera@example.com");
    let r = await team(tokOwner, "DELETE", `/admin/team/${vera.id}`);
    assert.equal(r.status, 200);
    assert.equal((await r.json()).deactivated, true);
    assert.deepEqual([vera.fields.Active, vera.fields.Gemachs], [false, []]);
    assert.equal((await team(tokVera, "GET", "/admin/dashboard")).status, 401, "lost access right away");
    r = await team(tokOwner, "DELETE", "/admin/team/recTEAMSHARED0001");
    assert.equal((await r.json()).deactivated, false);
    assert.deepEqual([row("recTEAMSHARED0001").Active, row("recTEAMSHARED0001").Gemachs], [true, ["recTEAMOTHER00001"]]);
    const tokSam = await sign({ email: "sam@example.com", name: "Sam", role: "Volunteer", gemachs: [G, { id: "recTEAMOTHER00001", slug: "team-other", name: "Other" }] });
    assert.equal((await team(tokSam, "GET", "/admin/dashboard")).status, 403, "not on this team any more");
    assert.equal((await call("/admin/dashboard", { headers: { ...auth(tokSam), "X-Gemach": "team-other" } })).status, 200, "still on the other one");
    assert.equal((await team(tokOwner, "DELETE", "/admin/team/recTEAMOWNER00001")).status, 400, "not yourself");
    assert.equal((await team(tokOwner, "DELETE", "/admin/team/recTEAMSHARED0001")).status, 404, "already off");
  });

  await t("team: network admins linked to the gemach are listed (read-only); Last Active stamped by /admin/me at most hourly", async () => {
    DB.Admins.push(rec("recTEAMNETLINKED1", { Name: "Nate Net", Email: "nate@example.com", Active: true, Role: "Network Admin", Gemachs: [G.id] }));
    X.clearMemo();
    let d = await (await team(tokOwner, "GET", "/admin/team")).json();
    const nate = d.members.find(m => m.email === "nate@example.com");
    assert.ok(nate && nate.network === true && nate.role === "Network Admin", "linked network admin listed");
    assert.equal(d.members.findIndex(m => m.network), d.members.filter(m => m.role === "Owner").length, "right after the owners");
    assert.ok(!d.members.some(m => m.email === "net@example.com"), "unlinked network admins not listed");
    assert.equal((await team(tokOwner, "PATCH", "/admin/team/recTEAMNETLINKED1", { name: "x" })).status, 404, "not editable here");
    assert.equal((await team(tokOwner, "DELETE", "/admin/team/recTEAMNETLINKED1")).status, 404, "not removable here");
    // Last Active
    const o = row("recTEAMOWNER00001");
    delete o["Last Active"];
    const writes = () => calls.filter(c => c.method === "PATCH" && c.url.includes("/Admins") && /Last Active/.test(c.body || "")).length;
    const before = writes();
    await call("/admin/me", { headers: auth(tokOwner) }); await Promise.allSettled(waits);
    assert.ok(o["Last Active"] && Date.now() - Date.parse(o["Last Active"]) < 60000, "stamped");
    assert.equal(writes(), before + 1);
    await call("/admin/me", { headers: auth(tokOwner) }); await Promise.allSettled(waits);
    assert.equal(writes(), before + 1, "not again within the hour");
    o["Last Active"] = new Date(Date.now() - 2 * 3600e3).toISOString();
    await call("/admin/me", { headers: auth(tokOwner) }); await Promise.allSettled(waits);
    assert.equal(writes(), before + 2, "again after an hour");
    d = await (await team(tokOwner, "GET", "/admin/team")).json();
    assert.ok(d.members.find(m => m.you).lastActive, "team list carries lastActive");
    assert.equal(d.members.find(m => m.email === "moe@example.com").lastActive, null);
    const na = await (await call("/admin/network/admins", { headers: auth(tokNet) })).json();
    assert.ok(na.find(a => a.email === "olivia@example.com").lastActive, "network list carries lastActive");
  });

  await t("team: resend invite; a removed owner can't manage the team any more", async () => {
    const before = resendCalls().length;
    assert.equal((await team(tokOwner, "POST", "/admin/team/recTEAMMGR0000001/invite")).status, 200);
    assert.deepEqual(resendCalls().slice(before).at(-1).to, ["moe@example.com"]);
    assert.equal((await team(tokOwner, "POST", "/admin/team/recTEAMOWNER00001/invite")).status, 400, "not to yourself");
    row("recTEAMOWNER00001").Role = "Manager"; // demoted by a network admin; the token still says Owner
    X.clearMemo();
    assert.equal((await team(tokOwner, "GET", "/admin/team")).status, 403);
    row("recTEAMOWNER00001").Role = "Owner"; X.clearMemo();
  });
}

await Promise.allSettled(waits);
const logs = DB["tblC3PY7f5sXQDMJK"];
await t("activity log entries stamped with Gemach", async () => {
  assert.ok(logs.length > 0);
  for (const l of logs) assert.ok(Array.isArray(l.fields.Gemach) && l.fields.Gemach.length === 1);
});
await t("data layer refuses raw formulas (everything must be a structured query)", async () => {
  const { makeDbForTest } = globalThis.__WHG_TEST__;
  const db = makeDbForTest(env);
  await assert.rejects(db.listAll("Items", { filter: "{Active}=1" }), /no longer accepted/);
  await assert.rejects(db.listPage("Items", { filter: "{Active}=1" }), /no longer accepted/);
});
await t("network categories: each shows how many item types use it (reverse link)", async () => {
  // Earlier tests move item types between categories; line the fixture's reverse link up
  // with the item types (D1 works it out itself).
  const wc = DB["Item Types"].find(r => r.id === "recTYPEA000000001").fields;
  const before = wc["Product Category"];
  wc["Product Category"] = ["recCAT0000000000A"];
  const using = id => DB["Item Types"].filter(r => (r.fields["Product Category"] || []).includes(id)).map(r => r.id);
  DB["Product Categories"].find(c => c.id === "recCAT0000000000A").fields["Item Types"] = using("recCAT0000000000A");
  const expectA = using("recCAT0000000000A").length;
  assert.ok(expectA >= 1, "fixture: some item type is in Wheelchairs");
  const r = await call("/admin/network/categories", { headers: auth(tokNet) });
  assert.equal(r.status, 200);
  const cats = await r.json();
  const list = Array.isArray(cats) ? cats : cats.categories;
  assert.equal(list.find(c => c.id === "recCAT0000000000A").itemTypeCount, expectA);
  assert.equal(list.find(c => c.id === "recCAT0000000000C").itemTypeCount, 0);
  if (before === undefined) delete wc["Product Category"]; else wc["Product Category"] = before;
});

await t("network: delete a home page category (refused while item types use it; unlinks gemachs; 404 after)", async () => {
  const del = id => req(tokNet, "DELETE", `/admin/network/categories/${id}`);
  // put an item type in Wheelchairs (D1 works out the reverse link itself)
  const pr = await call("/admin/catalog/item-types/recTYPEA000000001", { method: "PATCH", headers: J(tokenA, { "X-Gemach": A.slug }), body: JSON.stringify({ categoryId: "recCAT0000000000A" }) });
  assert.equal(pr.status, 200, await pr.clone().text());
  assert.equal((await del("recCAT0000000000A")).status, 409, "Wheelchairs has item types");
  assert.equal((await del("recNOPE")).status, 404);
  assert.equal((await call("/admin/network/categories/recCAT0000000000Z", { method: "DELETE", headers: auth(tokenA) })).status, 403, "not for gemach admins");
  const made = await (await req(tokNet, "POST", "/admin/network/categories", { name: "Temp Cat" })).json();
  assert.equal((await req(tokNet, "PATCH", `/admin/network/gemachs/${B.id}`, { browseCategoryIds: [made.id, "recCAT0000000000B"] })).status, 200);
  assert.equal((await del(made.id)).status, 200);
  const g = (await (await req(tokNet, "GET", "/admin/network/gemachs")).json()).find(x => x.id === B.id);
  assert.deepEqual(g.browseCategoryIds, ["recCAT0000000000B"], "unlinked from the deleted category only");
  assert.ok(!(await (await req(tokNet, "GET", "/admin/network/categories")).json()).some(x => x.id === made.id));
  assert.equal((await del(made.id)).status, 404);
  await req(tokNet, "PATCH", `/admin/network/gemachs/${B.id}`, { browseCategoryIds: [] });
});

// ─── D1 layer ──────────────────────────────────────────────────────────────────
{
  const { schemaSql } = await import("../src/dbschema.js");
  const { readFileSync } = await import("node:fs");
  await t("schema.sql matches dbschema.js (run `npm run schema` after changing the schema)", async () => {
    assert.equal(readFileSync(new URL("../schema.sql", import.meta.url), "utf8"), schemaSql());
  });
}
{
  await t("D1: /health reports the database and answers from D1", async () => {
    const r = await call("/health");
    assert.equal(r.status, 200);
    const d = await r.json();
    assert.equal(d.ok, true); assert.equal(d.db, "d1");
  });
  await t("D1: item status is computed from its loans (On Loan > Reserved > Available)", async () => {
    const sql = d1.sqlite();
    const status = id => sql.prepare("SELECT status FROM items_v WHERE id = ?").get(id).status;
    const before = status("recITEMB000000001");
    sql.prepare("INSERT INTO loans (id, created_at, status, item_id, gemach_id) VALUES ('recTMPLOAN0000001', '2026-01-01', 'Reserved', 'recITEMB000000001', ?)").run(B.id);
    assert.equal(status("recITEMB000000001"), "Reserved");
    sql.prepare("INSERT INTO loans (id, created_at, status, item_id, gemach_id) VALUES ('recTMPLOAN0000002', '2026-01-01', 'Active', 'recITEMB000000001', ?)").run(B.id);
    assert.equal(status("recITEMB000000001"), "On Loan");
    sql.exec("DELETE FROM loans WHERE id IN ('recTMPLOAN0000001', 'recTMPLOAN0000002')");
    assert.equal(status("recITEMB000000001"), before);
  });
  await t("D1: new records get Airtable-style ids and a created time; unknown or computed fields are refused", async () => {
    const { makeDb } = await import("../src/db.js");
    const db = makeDb(env);
    const r = await db.create("Search Log", { Query: "d1 test", Count: 1 });
    assert.match(r.id, /^rec[A-Za-z0-9]{14}$/);
    assert.ok(Date.parse(r.createdTime) > Date.now() - 60000);
    assert.deepEqual(r.fields, { Query: "d1 test", Count: 1 });
    await assert.rejects(db.listAll("Items", { fields: ["Nope"] }), e => e.status === 422);
    await assert.rejects(db.update("Items", "recITEMA000000001", { Status: "Available" }), e => e.status === 422);
    await assert.rejects(db.update("Search Log", "recXXXXXXXXXXXXXX", { Count: 2 }), e => e.status === 404);
    await assert.rejects(db.create("Loans", { Item: ["recITEMA000000001", "recITEMA000000002"] }), e => e.status === 422, "one-link field");
    await db.del("Search Log", r.id);
    assert.equal(await db.get("Search Log", r.id), null);
  });
}
// ── Admin notifications (Web Push) ──
{
  const nodeCrypto = await import("node:crypto");
  const { encryptPayload } = await import("../src/push.js");
  const b64d = s => new Uint8Array(Buffer.from(s, "base64url"));
  const hkdf = (ikm, salt, info, n) => new Uint8Array(nodeCrypto.hkdfSync("sha256", ikm, salt, info, n));

  // A browser on the other end: its own key pair + auth secret, and an independent decryptor (node:crypto HKDF).
  function makeBrowser(host = "https://fcm.googleapis.com/fcm/send/") {
    const ecdh = nodeCrypto.createECDH("prime256v1");
    ecdh.generateKeys();
    const auth = nodeCrypto.randomBytes(16);
    const endpoint = host + nodeCrypto.randomBytes(12).toString("hex");
    return {
      endpoint,
      subscription: { endpoint, keys: { p256dh: Buffer.from(ecdh.getPublicKey()).toString("base64url"), auth: auth.toString("base64url") } },
      decrypt(body) {
        const salt = body.slice(0, 16), idlen = body[20], asPublic = body.slice(21, 21 + idlen), ct = body.slice(21 + idlen);
        const secret = ecdh.computeSecret(asPublic);
        const ikm = hkdf(secret, auth, Buffer.concat([Buffer.from("WebPush: info\0"), ecdh.getPublicKey(), asPublic]), 32);
        const cek = hkdf(ikm, salt, Buffer.from("Content-Encoding: aes128gcm\0"), 16);
        const nonce = hkdf(ikm, salt, Buffer.from("Content-Encoding: nonce\0"), 12);
        const d = nodeCrypto.createDecipheriv("aes-128-gcm", cek, nonce);
        d.setAuthTag(ct.slice(-16));
        const plain = Buffer.concat([d.update(ct.slice(0, -16)), d.final()]);
        assert.equal(plain.at(-1), 2, "last-record delimiter");
        return JSON.parse(plain.slice(0, -1).toString());
      },
    };
  }
  const sentTo = br => pushes.filter(p => p.url === br.endpoint);
  const lastTo = br => { const p = sentTo(br).at(-1); return p ? br.decrypt(p.body) : null; };

  // Push-test admins (own rows so earlier team tests can't change them).
  DB.Admins.push(
    rec("recADMINPUSHOWNER", { Name: "Push Owner", Email: "pushowner@example.com", Active: true, Role: "Owner", Gemachs: [A.id] }),
    rec("recADMINPUSHVOL01", { Name: "Push Vol", Email: "pushvol@example.com", Active: true, Role: "Volunteer", Gemachs: [A.id] }),
    rec("recADMINPUSHBMGR1", { Name: "Push B", Email: "pushb@example.com", Active: true, Role: "Manager", Gemachs: [B.id] }),
    rec("recADMINPUSHNET01", { Name: "Push Net", Email: "pushnet@example.com", Active: true, Role: "Network Admin", Gemachs: [] }),
  );
  const HP = async (email, role, gemachs) => ({ ...auth(await sign({ email, name: email, role, gemachs })), "Content-Type": "application/json" });
  const hOwner = await HP("pushowner@example.com", "Owner", [{ id: A.id, slug: A.slug, name: "WH" }]);
  const hVol = await HP("pushvol@example.com", "Volunteer", [{ id: A.id, slug: A.slug, name: "WH" }]);
  const hB = await HP("pushb@example.com", "Manager", [{ id: B.id, slug: B.slug, name: "Other" }]);
  const hNet = await HP("pushnet@example.com", "Network Admin", []);
  const subscribe = (h, br, device = "Test phone") => call("/admin/push/subscribe", { method: "POST", headers: h, body: JSON.stringify({ subscription: br.subscription, device }) });
  const settle = () => Promise.allSettled(waits);
  __WHG_TEST__.clearMemo();

  await t("push: encryption matches the RFC 8291 worked example", async () => {
    const asPub = b64d("BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8");
    const jwk = { kty: "EC", crv: "P-256", d: "yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw",
      x: Buffer.from(asPub.slice(1, 33)).toString("base64url"), y: Buffer.from(asPub.slice(33)).toString("base64url") };
    const body = await encryptPayload(new TextEncoder().encode("When I grow up, I want to be a watermelon"),
      "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4", "BTBZMqHH6r4Tts7J_aSIgg",
      { asPrivateJwk: jwk, salt: b64d("DGv6ra1nlYgDCS1FRnbzlw") });
    assert.equal(Buffer.from(body).toString("base64url"),
      "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN");
  });

  await t("push: not set up on the server → configured:false and subscribe refused", async () => {
    delete env.VAPID_PRIVATE_KEY;
    const r = await call("/admin/push", { headers: hOwner });
    assert.equal(r.status, 200);
    const d = await r.json();
    assert.equal(d.configured, false); assert.equal(d.publicKey, null); assert.deepEqual(d.devices, []);
    assert.equal((await subscribe(hOwner, makeBrowser())).status, 503);
    assert.equal((await call("/admin/push")).status, 401, "needs sign-in");
  });

  // Server key for the rest.
  const vk = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  env.VAPID_PRIVATE_KEY = JSON.stringify(await crypto.subtle.exportKey("jwk", vk.privateKey));
  const ownerPhone = makeBrowser(), volPhone = makeBrowser("https://web.push.apple.com/"), bPhone = makeBrowser(), netPhone = makeBrowser();

  await t("push: subscribe checks the push service and keys; default events by role; same device twice = one row", async () => {
    const info = await (await call("/admin/push", { headers: hOwner })).json();
    assert.equal(info.configured, true);
    assert.equal(b64d(info.publicKey).length, 65);
    assert.deepEqual(info.events, ["request", "cancel", "ready"]);
    const evil = makeBrowser("https://evil.example.com/push/");
    assert.equal((await subscribe(hOwner, evil)).status, 400, "unknown push host");
    const badKeys = makeBrowser(); badKeys.subscription.keys.auth = "short";
    assert.equal((await subscribe(hOwner, badKeys)).status, 400);
    let r = await subscribe(hOwner, ownerPhone, "Barry's iPhone");
    assert.equal(r.status, 200, await r.clone().text());
    const dev = (await r.json()).device;
    assert.deepEqual(dev.events, ["request", "cancel", "ready"]); assert.equal(dev.gemachs, null); assert.equal(dev.device, "Barry's iPhone");
    r = await subscribe(hOwner, ownerPhone, "Barry's iPhone");
    assert.equal((await r.json()).device.id, dev.id);
    assert.equal(DB["Push Subscriptions"].filter(x => x.fields.Endpoint === ownerPhone.endpoint).length, 1);
    for (const [h, br] of [[hVol, volPhone], [hB, bPhone], [hNet, netPhone]]) assert.equal((await subscribe(h, br)).status, 200);
    const net = await (await call("/admin/push", { headers: hNet })).json();
    assert.deepEqual(net.events, ["request", "cancel", "ready", "alert"]);
    assert.deepEqual(net.devices[0].events, ["request", "cancel", "ready", "alert"]);
    const mine = await (await call("/admin/push", { headers: hOwner })).json();
    assert.deepEqual(mine.devices.map(d => d.endpoint), [ownerPhone.endpoint], "only your own devices");
  });

  await t("push: change events / gemachs on your own device only", async () => {
    const id = (await (await call("/admin/push", { headers: hOwner })).json()).devices[0].id;
    let r = await call(`/admin/push/${id}`, { method: "PATCH", headers: hOwner, body: JSON.stringify({ events: ["request", "alert", "junk"] }) });
    assert.equal(r.status, 200);
    assert.deepEqual((await r.json()).device.events, ["request"], "alert is Network Admin only; unknown dropped");
    r = await call(`/admin/push/${id}`, { method: "PATCH", headers: hOwner, body: JSON.stringify({ gemachs: [B.id] }) });
    assert.equal(r.status, 403, "not one of your gemachs");
    r = await call(`/admin/push/${id}`, { method: "PATCH", headers: hOwner, body: JSON.stringify({ gemachs: [A.id] }) });
    assert.deepEqual((await r.json()).device.gemachs, [A.id]);
    r = await call(`/admin/push/${id}`, { method: "PATCH", headers: hOwner, body: JSON.stringify({ gemachs: null, events: ["request", "cancel", "ready"] }) });
    const d = (await r.json()).device;
    assert.equal(d.gemachs, null); assert.deepEqual(d.events, ["request", "cancel", "ready"]);
    assert.equal((await call(`/admin/push/${id}`, { method: "PATCH", headers: hB, body: JSON.stringify({ events: [] }) })).status, 404);
    assert.equal((await call(`/admin/push/${id}`, { method: "DELETE", headers: hB })).status, 404);
  });

  await t("push: a new request notifies that gemach's admins only — no borrower details, link to the request", async () => {
    pushes.length = 0;
    await settle();
    const r = await post("/submit-request", { gemach: A.slug, name: "Shira Pushkin", phone: "5165551212", email: "shira@example.com", preferredContact: "Phone",
      itemsRequested: ["recTYPEA000000002"], neededFrom: SOON });
    assert.equal(r.status, 200, await r.clone().text());
    await settle();
    { // the request plus everything it does afterwards (emails, history, pushes) shares one 50-query budget
      console.log(`  submit-request with pushes: ${d1Queries} D1 queries incl. background work`);
      assert.ok(d1Queries <= 40, String(d1Queries));
    }
    const req = DB.Requests.at(-1);
    const msg = lastTo(ownerPhone);
    assert.ok(msg, "owner notified");
    assert.equal(msg.title, "New request · West Hempstead Medical Gemach");
    assert.match(msg.body, /^1 item · needed \w{3}, \w{3} \d{1,2}$/);
    assert.equal(msg.url, `/admin?g=${A.slug}&tab=requests&req=${req.id}`);
    assert.equal(msg.event, "request");
    assert.ok(lastTo(volPhone), "volunteer of the same gemach notified");
    assert.equal(sentTo(bPhone).length, 0, "other gemach's manager not notified");
    assert.ok(lastTo(netPhone), "Network Admin (all gemachs) notified");
    for (const p of pushes) {
      const text = JSON.stringify(ownerPhone.endpoint === p.url ? ownerPhone.decrypt(p.body) : {});
      assert.ok(!/Shira|Pushkin|5165551212|555-1212|shira@/.test(text), "no borrower details");
      assert.equal(p.headers["Content-Encoding"], "aes128gcm");
      assert.equal(p.headers.Urgency, "high");
    }
    // VAPID: a token for this push service, signed by the server key that browsers were given.
    const authz = sentTo(ownerPhone).at(-1).headers.Authorization;
    const [, jwt, k] = authz.match(/^vapid t=([^,]+), k=(.+)$/);
    const [h, b, sig] = jwt.split(".");
    const claims = JSON.parse(Buffer.from(b, "base64url"));
    assert.equal(claims.aud, "https://fcm.googleapis.com"); assert.match(claims.sub, /^mailto:/); assert.ok(claims.exp > Date.now() / 1000);
    const pub = await crypto.subtle.importKey("raw", b64d(k), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
    assert.ok(await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, pub, b64d(sig), new TextEncoder().encode(`${h}.${b}`)));
    assert.equal(k, (await (await call("/admin/push", { headers: hOwner })).json()).publicKey);
    const stamped = DB["Push Subscriptions"].find(x => x.fields.Endpoint === ownerPhone.endpoint);
    assert.ok(stamped.fields["Last Sent At"]);
  });

  await t("push: device choices filter what it gets (events, gemachs); inactive admins get nothing", async () => {
    const netId = (await (await call("/admin/push", { headers: hNet })).json()).devices[0].id;
    await call(`/admin/push/${netId}`, { method: "PATCH", headers: hNet, body: JSON.stringify({ gemachs: [B.id] }) });
    const volId = (await (await call("/admin/push", { headers: hVol })).json()).devices[0].id;
    await call(`/admin/push/${volId}`, { method: "PATCH", headers: hVol, body: JSON.stringify({ events: ["ready"] }) });
    const owner = DB.Admins.find(a => a.id === "recADMINPUSHOWNER");
    owner.fields.Active = false;
    pushes.length = 0;
    const r = await post("/submit-request", { gemach: A.slug, name: "Someone", phone: "5165551313", preferredContact: "Phone", itemsRequested: ["recTYPEA000000002"], neededFrom: SOON });
    assert.equal(r.status, 200);
    await settle();
    assert.equal(pushes.length, 0, JSON.stringify(pushes.map(p => p.url)));
    owner.fields.Active = true;
    await call(`/admin/push/${netId}`, { method: "PATCH", headers: hNet, body: JSON.stringify({ gemachs: null }) });
    await call(`/admin/push/${volId}`, { method: "PATCH", headers: hVol, body: JSON.stringify({ events: ["request", "cancel", "ready"] }) });
  });

  await t("push: borrower cancel and 'ready to return' notify with links to the right tab", async () => {
    const soonD = n => { const d = new Date(); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
    const HA = { ...hOwner, "X-Gemach": A.slug };
    // waiting request → cancelled online → Requests tab
    let d = await (await post("/submit-request", { gemach: A.slug, name: "Leah Cancel", phone: "5165552020", preferredContact: "Phone", itemsRequested: ["recTYPEA000000002"], neededFrom: soonD(9), neededUntil: soonD(12) })).json();
    await settle(); pushes.length = 0;
    let r = await call(`/public/manage/${d.manageUrl.split("/r/")[1]}/cancel`, { method: "POST", body: "{}" });
    assert.equal(r.status, 200);
    await settle();
    let msg = lastTo(ownerPhone);
    assert.equal(msg.title, "Request cancelled · West Hempstead Medical Gemach");
    assert.match(msg.body, /^Walker · \w{3}, \w{3} \d{1,2} → /);
    assert.equal(msg.url, `/admin?g=${A.slug}&tab=requests`);
    assert.ok(!/Leah|2020/.test(JSON.stringify(msg)));
    // confirmed + picked up → ready to return → Loans tab, that loan
    d = await (await post("/submit-request", { gemach: A.slug, name: "Dina Ready", phone: "5165553030", preferredContact: "Phone", itemsRequested: ["recTYPEA000000002"], neededFrom: soonD(9) })).json();
    const reqRec = DB.Requests.at(-1);
    const c = await call(`/admin/requests/${reqRec.id}/confirm`, { method: "POST", headers: HA, body: JSON.stringify({}) });
    assert.equal(c.status, 200, await c.clone().text());
    const loanId = (await c.json()).reservations[0].id;
    Object.assign(DB.Loans.find(l => l.id === loanId).fields, { Status: "Active", "Date Borrowed": soonD(-1) });
    await settle(); pushes.length = 0;
    r = await call(`/public/manage/${d.manageUrl.split("/r/")[1]}/ready`, { method: "POST", body: "{}" });
    assert.equal(r.status, 200, await r.clone().text());
    await settle();
    msg = lastTo(ownerPhone);
    assert.equal(msg.title, "Ready to return · West Hempstead Medical Gemach");
    assert.equal(msg.body, "Walker");
    assert.equal(msg.url, `/admin?g=${A.slug}&tab=loans&loan=${loanId}`);
    assert.equal(sentTo(bPhone).length, 0);
  });

  await t("push: site alerts go to Network Admins only", async () => {
    const { sendAlert, alertHour } = await import("../src/alerts.js");
    alertHour.count = 0;
    pushes.length = 0;
    await sendAlert(env, { always: true, subject: "Test alert subject", text: "details stay in the email" });
    assert.equal(pushes.length, 1);
    const msg = netPhone.decrypt(pushes[0].body);
    assert.equal(msg.title, "Site alert"); assert.equal(msg.body, "Test alert subject"); assert.equal(msg.url, "/admin?tab=network");
  });

  await t("push: a device that's gone is removed; other failures are counted", async () => {
    pushStatusFor = url => (url === volPhone.endpoint ? 410 : url === netPhone.endpoint ? 500 : 201);
    const r = await post("/submit-request", { gemach: A.slug, name: "X", phone: "5165554040", preferredContact: "Phone", itemsRequested: ["recTYPEA000000002"], neededFrom: SOON });
    assert.equal(r.status, 200, "a push problem never affects the request");
    await settle();
    pushStatusFor = () => 201;
    assert.ok(!DB["Push Subscriptions"].some(x => x.fields.Endpoint === volPhone.endpoint), "410 → removed");
    const net = DB["Push Subscriptions"].find(x => x.fields.Endpoint === netPhone.endpoint);
    assert.equal(net.fields.Failures, 1); assert.match(net.fields["Last Error"], /^500/);
  });

  await t("push: test message to this device; turning off removes it", async () => {
    pushes.length = 0;
    let r = await call("/admin/push/test", { method: "POST", headers: hOwner, body: JSON.stringify({ endpoint: ownerPhone.endpoint }) });
    assert.equal(r.status, 200, await r.clone().text());
    assert.equal(lastTo(ownerPhone).title, "Test notification");
    r = await call("/admin/push/test", { method: "POST", headers: hB, body: JSON.stringify({ endpoint: ownerPhone.endpoint }) });
    assert.equal(r.status, 404, "not your device");
    r = await call("/admin/push/unsubscribe", { method: "POST", headers: hB, body: JSON.stringify({ endpoint: ownerPhone.endpoint }) });
    assert.ok(DB["Push Subscriptions"].some(x => x.fields.Endpoint === ownerPhone.endpoint), "someone else can't remove it");
    r = await call("/admin/push/unsubscribe", { method: "POST", headers: hOwner, body: JSON.stringify({ endpoint: ownerPhone.endpoint }) });
    assert.equal(r.status, 200);
    assert.ok(!DB["Push Subscriptions"].some(x => x.fields.Endpoint === ownerPhone.endpoint));
    const bId = (await (await call("/admin/push", { headers: hB })).json()).devices[0].id;
    assert.equal((await call(`/admin/push/${bId}`, { method: "DELETE", headers: hB })).status, 200);
    assert.deepEqual((await (await call("/admin/push", { headers: hB })).json()).devices, []);
  });

  delete env.VAPID_PRIVATE_KEY;
}


// ── Test link ("Test as a borrower") for gemachs that aren't Live ──
{
  const { testSig } = await import("../src/testmode.js");
  const HG = { id: "recHIDDENTEST0001", slug: "hidden-test" }, SG = { id: "recSOONTEST000001", slug: "soon-test" }, IG = { id: "recINFOTEST000001", slug: "info-test" };
  DB.Gemachs.push(
    rec(HG.id, { Name: "Hidden Test Gemach", Slug: HG.slug, Active: false, Mode: "Full", Email: "hidden@example.com", Phone: "(516) 555-0300" }),
    rec(SG.id, { Name: "Soon Test Gemach", Slug: SG.slug, Active: true, "Coming Soon": true, Mode: "Full", Email: "soontest@example.com" }),
    rec(IG.id, { Name: "Info Test Gemach", Slug: IG.slug, Active: false, Mode: "Info", Email: "infotest@example.com" }));
  DB["Item Types"].push(
    rec("recHTTYPE00000001", { Name: "Hidden Walker", Active: true, Items: ["recHTITEM00000001"], Gemach: [HG.id], "Gemach Slug": [HG.slug] }),
    rec("recSTTYPE00000001", { Name: "Soon Crib", Active: true, Gemach: [SG.id], "Gemach Slug": [SG.slug] }),
    rec("recITTYPE00000001", { Name: "Info Thing", Active: true, Gemach: [IG.id], "Gemach Slug": [IG.slug] }));
  DB.Items.push(rec("recHTITEM00000001", { "Item ID": "HW-001", "Item Type": ["recHTTYPE00000001"], Active: true, Status: "Available", Gemach: [HG.id], "Gemach Slug": [HG.slug] }));
  DB.Admins.push(
    rec("recADMINHT0000001", { Name: "Hilda", Email: "hilda@example.com", Active: true, Role: "Owner", Gemachs: [HG.id] }),
    rec("recADMINHTV000001", { Name: "Hank", Email: "hank@example.com", Active: true, Role: "Volunteer", Gemachs: [HG.id] }));
  X.clearMemo();
  const tokH = await sign({ email: "hilda@example.com", name: "Hilda", role: "Owner", gemachs: [{ id: HG.id, slug: HG.slug, name: "H" }] });
  const tokHV = await sign({ email: "hank@example.com", name: "Hank", role: "Volunteer", gemachs: [{ id: HG.id, slug: HG.slug, name: "H" }] });
  const sigH = await testSig(env, HG.id), sigS = await testSig(env, SG.id), sigI = await testSig(env, IG.id), sigA = await testSig(env, A.id);
  const form = (slug, extra = {}) => ({ gemach: slug, name: "Tess Tester", phone: "5165550301", email: "tess@example.com", preferredContact: "Phone", neededFrom: SOON, ...extra });
  const settle = () => Promise.allSettled(waits);
  let testReqId = null;

  await t("test link: hidden gemach page opens only with its own valid signature (fresh, never cached)", async () => {
    assert.equal(sigH.length, 22);
    assert.equal((await call(`/public/gemach/${HG.slug}`)).status, 404, "hidden without the link");
    assert.equal((await call(`/public/gemach/${HG.slug}?test=${sigS}`)).status, 404, "another gemach's signature");
    assert.equal((await call(`/public/gemach/${HG.slug}?test=${"x".repeat(22)}`)).status, 404, "made-up signature");
    const r = await call(`/public/gemach/${HG.slug}?test=${sigH}`);
    assert.equal(r.status, 200);
    assert.equal(r.headers.get("Cache-Control"), "no-store");
    const d = await r.json();
    assert.equal(d.gemach.testMode, true);
    assert.equal(d.items.length, 1);
    assert.ok(!JSON.stringify(d).includes("pickupAddress"));
    const dir = await (await call("/public/directory?tl=1")).json();
    assert.ok(!dir.gemachs.some(g => g.slug === HG.slug), "still not in the directory");
    assert.equal((await call(`/public/contact/${HG.slug}`)).status, 404, "contact hidden without the link");
    assert.equal((await call(`/public/contact/${HG.slug}?test=${sigS}`)).status, 404, "contact: another gemach's signature");
    const c = await call(`/public/contact/${HG.slug}?test=${sigH}`);
    assert.equal(c.status, 200);
    assert.equal(c.headers.get("Cache-Control"), "no-store");
    assert.ok("phone" in decodeC((await c.json()).c));
  });

  await t("test link: coming-soon gemach becomes requestable only through the link", async () => {
    const plain = await (await call(`/public/gemach/${SG.slug}`)).json();
    assert.equal(plain.gemach.comingSoon, true); assert.ok(!plain.gemach.testMode);
    const d = await (await call(`/public/gemach/${SG.slug}?test=${sigS}`)).json();
    assert.equal(d.gemach.comingSoon, false); assert.equal(d.gemach.testMode, true);
    let r = await post("/submit-request", form(SG.slug, { itemsRequested: ["recSTTYPE00000001"] }));
    assert.equal(r.status, 400, "no link → still refused");
    r = await post("/submit-request", form(SG.slug, { itemsRequested: ["recSTTYPE00000001"], testToken: sigS }));
    assert.equal(r.status, 200, await r.clone().text());
    assert.equal((await r.json()).test, true);
    await settle();
  });

  await t("test link: live gemach ignores it on the page and refuses it on submit", async () => {
    const d = await (await call(`/public/gemach/${A.slug}?test=${sigA}`)).json();
    assert.ok(!d.gemach.testMode);
    const before = DB.Requests.length;
    const r = await post("/submit-request", form(A.slug, { itemsRequested: ["recTYPEA000000002"], testToken: sigA }));
    assert.equal(r.status, 409); assert.match((await r.json()).error, /now open for real requests/);
    assert.equal(DB.Requests.length, before, "nothing saved");
  });

  await t("test link: Info-only gemach stays non-requestable; bad token refused", async () => {
    let r = await post("/submit-request", form(IG.slug, { itemsRequested: ["recITTYPE00000001"], testToken: sigI }));
    assert.equal(r.status, 400); assert.match((await r.json()).error, /doesn't take online requests/);
    r = await post("/submit-request", form(HG.slug, { itemsRequested: ["recHTTYPE00000001"], testToken: sigS }));
    assert.equal(r.status, 409); assert.match((await r.json()).error, /isn't valid/);
  });

  await t("test link: request saved as Test, emails marked [TEST], manage link works while hidden", async () => {
    const mark = calls.length;
    const r = await post("/submit-request", form(HG.slug, { itemsRequested: ["recHTTYPE00000001"], testToken: sigH }));
    assert.equal(r.status, 200, await r.clone().text());
    const d = await r.json();
    assert.equal(d.test, true);
    await settle();
    const saved = DB.Requests.find(x => x.fields["Request ID"] === d.requestId);
    assert.equal(saved.fields.Test, true);
    testReqId = saved.id;
    const subjects = calls.slice(mark).filter(c => c.url.startsWith("https://api.resend.com")).map(c => JSON.parse(c.body).subject);
    assert.ok(subjects.some(s => /^\[TEST\] New Hidden Test Gemach Request/.test(s)), subjects.join(" | "));
    assert.ok(subjects.some(s => /^\[TEST\] We got your request/.test(s)), "borrower receipt");
    const token = d.manageUrl.split("/r/")[1];
    const m = await call(`/public/manage/${token}`);
    assert.equal(m.status, 200);
    assert.equal((await m.json()).test, true);
  });

  await t("test link: admin sees the Test tag; stats leave test requests out", async () => {
    const list = await (await call("/admin/requests", { headers: J(tokH) })).json();
    const mine = list.find(x => x.id === testReqId);
    assert.equal(mine.test, true);
    const st = await (await call("/admin/stats?days=30&fresh=1", { headers: J(tokH) })).json();
    assert.equal(st.requests.received, 0); assert.equal(st.requests.waiting, 0);
    assert.deepEqual(st.topRequested, []);
  });

  await t("test link: GET /admin/test-data gives the link and counts; volunteer can't clear", async () => {
    const d = await (await call("/admin/test-data", { headers: J(tokHV) })).json();
    assert.equal(d.live, false);
    assert.equal(d.testUrl, `https://whgemachs.org/g/${HG.slug}?test=${sigH}`);
    assert.equal(d.requests, 1);
    const r = await call("/admin/test-data/clear", { method: "POST", headers: J(tokHV), body: "{}" });
    assert.equal(r.status, 403);
  });

  await t("test link: Clear test data removes test requests, their loans, borrowers and history", async () => {
    // Confirm it first, so a reservation, a borrower and History rows exist.
    let r = await call(`/admin/requests/${testReqId}/confirm`, { method: "POST", headers: J(tokH), body: JSON.stringify({ sendMessage: false }) });
    assert.equal(r.status, 200, await r.clone().text());
    await settle();
    const loan = DB.Loans.find(l => (l.fields["Source Request"] || []).includes(testReqId));
    assert.ok(loan, "reservation made");
    const borrowerId = (loan.fields.Borrower || [])[0];
    assert.ok(borrowerId);
    const rid = DB.Requests.find(x => x.id === testReqId).fields["Request ID"];
    assert.ok(DB.tblC3PY7f5sXQDMJK.some(x => x.fields["Loan ID"] === rid), "history logged");
    assert.equal((await (await call("/admin/test-data", { headers: J(tokH) })).json()).loans, 1);
    r = await call("/admin/test-data/clear", { method: "POST", headers: J(tokH), body: "{}" });
    assert.equal(r.status, 200, await r.clone().text());
    const out = await r.json();
    assert.deepEqual([out.requests, out.loans, out.borrowers], [1, 1, 1]);
    assert.ok(out.history >= 2);
    assert.ok(!DB.Requests.some(x => x.id === testReqId));
    assert.ok(!DB.Loans.some(l => l.id === loan.id));
    assert.ok(!DB.Borrowers.some(b => b.id === borrowerId));
    assert.ok(!DB.tblC3PY7f5sXQDMJK.some(x => x.fields["Loan ID"] === rid || x.fields["Loan ID"] === loan.fields["Loan ID"]));
    assert.equal((await (await call("/admin/test-data", { headers: J(tokH) })).json()).requests, 0);
    // The coming-soon gemach's test request is untouched (other gemach).
    assert.ok(DB.Requests.some(x => x.fields.Test && (x.fields["Gemach Slug"] || [])[0] === SG.slug));
  });

  await t("test link: a borrower with real loans is kept when test data is cleared", async () => {
    let r = await post("/submit-request", form(HG.slug, { itemsRequested: ["recHTTYPE00000001"], testToken: sigH, phone: "5165550399", name: "Real Person" }));
    const newId = (await r.json()).requestId;
    const reqId = DB.Requests.find(x => x.fields["Request ID"] === newId).id;
    r = await call(`/admin/requests/${reqId}/confirm`, { method: "POST", headers: J(tokH), body: JSON.stringify({ sendMessage: false }) });
    assert.equal(r.status, 200);
    await settle();
    const bId = (DB.Loans.find(l => (l.fields["Source Request"] || []).includes(reqId)).fields.Borrower || [])[0];
    DB.Loans.push(rec("recREALLOANHT0001", { "Loan ID": "L-HT1", Status: "Returned", Borrower: [bId], "Date Borrowed": "2026-01-02", "Date Returned": "2026-01-09", Gemach: [HG.id], "Gemach Slug": [HG.slug] }));
    r = await call("/admin/test-data/clear", { method: "POST", headers: J(tokH), body: "{}" });
    assert.equal((await r.json()).borrowers, 0);
    assert.ok(DB.Borrowers.some(b => b.id === bId));
    assert.ok(DB.Loans.some(l => l.id === "recREALLOANHT0001"));
  });

  await t("test link: once Live, no link is offered and the page is the normal one", async () => {
    setG(HG.id, { Active: true });
    const d = await (await call("/admin/test-data", { headers: J(tokH) })).json();
    assert.equal(d.live, true); assert.equal(d.testUrl, null);
    const p = await (await call(`/public/gemach/${HG.slug}?test=${sigH}&live=1`)).json();
    assert.ok(!p.gemach.testMode);
    setG(HG.id, { Active: false });
  });
}

// ── Catalog extras (Sefer Shelf): byline, search words, Featured / New, sections, holiday spotlight, borrow note ──
{
  const G = { id: "recCATGEMACH00001", slug: "cat-gemach" };
  const ATTRS = JSON.stringify([{ name: "Shelf", values: ["Middos", "Yom Tov"] }, { name: "Holiday", values: ["Chanukah", "Pesach"] }]);
  DB.Gemachs.push(rec(G.id, { Name: "Catalog Gemach", Slug: G.slug, Active: true, Mode: "Directory", Email: "cg@example.com", "Item Attributes": ATTRS }));
  const past = "2020-01-01", future = "2099-12-31";
  DB["Item Types"].push(rec("recCATTYPE0000001", { Name: "Yossi and Laibel", Active: true, Byline: "Dina Rosenfeld · Hachai", "Search Words": "series twins", Featured: true, "New Until": future, Attributes: JSON.stringify({ Shelf: ["Middos"] }), Gemach: [G.id], "Gemach Slug": [G.slug] }));
  DB["Item Types"].push(rec("recCATTYPE0000002", { Name: "Old Book", Active: true, "New Until": past, Gemach: [G.id], "Gemach Slug": [G.slug] }));
  const H = { ...auth(tokNet), "X-Gemach": G.slug, "Content-Type": "application/json" };
  const patchType = (id, b) => call(`/admin/catalog/item-types/${id}`, { method: "PATCH", headers: H, body: JSON.stringify(b) });
  const patchG = b => call("/admin/gemach", { method: "PATCH", headers: H, body: JSON.stringify(b) });
  const fieldsOf = id => DB["Item Types"].find(x => x.id === id).fields;

  await t("extras: public items carry byline / search words / featured / new (past New Until left out)", async () => {
    __WHG_TEST__.clearMemo();
    const d = await (await call(`/public/gemach/${G.slug}?x=1`)).json();
    const a = d.items.find(x => x.id === "recCATTYPE0000001"), b = d.items.find(x => x.id === "recCATTYPE0000002");
    assert.equal(a.byline, "Dina Rosenfeld · Hachai"); assert.equal(a.searchWords, "series twins");
    assert.equal(a.featured, true); assert.equal(a.newUntil, future);
    assert.equal(b.byline, undefined); assert.equal(b.featured, undefined); assert.equal(b.newUntil, undefined);
    assert.equal(d.gemach.groupBy, null); assert.equal(d.gemach.spotlightFilter, null); assert.equal(d.gemach.borrowNote, null);
  });

  await t("extras: admin list shows them; PATCH sets, trims and clears; bad values refused", async () => {
    const types = await (await call("/admin/catalog/item-types", { headers: H })).json();
    const b = types.find(x => x.id === "recCATTYPE0000002");
    assert.equal(b.newUntil, past); assert.equal(b.featured, false); assert.equal(b.byline, null);
    let r = await patchType("recCATTYPE0000002", { byline: "  Yaffa   Ganz ", searchWords: "classic", featured: true, newUntil: "2099-01-31" });
    assert.equal(r.status, 200, await r.clone().text());
    assert.equal(fieldsOf("recCATTYPE0000002").Byline, "Yaffa Ganz"); assert.equal(fieldsOf("recCATTYPE0000002").Featured, true);
    assert.equal(fieldsOf("recCATTYPE0000002")["New Until"], "2099-01-31");
    for (const bad of [{ byline: "x".repeat(121) }, { searchWords: "x".repeat(301) }, { featured: "yes" }, { newUntil: "2099-02-30" }, { newUntil: "soon" }, { byline: 5 }]) {
      assert.equal((await patchType("recCATTYPE0000002", bad)).status, 400, JSON.stringify(bad));
    }
    r = await patchType("recCATTYPE0000002", { byline: "", searchWords: null, featured: false, newUntil: "" });
    assert.equal(r.status, 200);
    const f = fieldsOf("recCATTYPE0000002");
    assert.ok(!f.Byline && !f["Search Words"] && !f.Featured && !f["New Until"]);
  });

  await t("extras: create an item type with byline + featured + new until", async () => {
    const r = await call("/admin/catalog/item-types", { method: "POST", headers: H, body: JSON.stringify({ name: "Bina Benny", byline: "Yaffa Ganz", featured: true, newUntil: "2099-03-01" }) });
    assert.equal(r.status, 200, await r.clone().text());
    const f = DB["Item Types"].find(x => x.fields.Name === "Bina Benny").fields;
    assert.equal(f.Byline, "Yaffa Ganz"); assert.equal(f.Featured, true); assert.equal(f["New Until"], "2099-03-01");
  });

  await t("extras: Settings sections / spotlight must name an item filter (stored in its spelling); borrow note", async () => {
    let r = await patchG({ groupBy: "shelf", spotlightFilter: "HOLIDAY", borrowNote: "Come visit during open hours.\nBorrow at the desk." });
    assert.equal(r.status, 200, await r.clone().text());
    const d = await r.json();
    assert.equal(d.groupBy, "Shelf"); assert.equal(d.spotlightFilter, "Holiday"); assert.equal(d.borrowNote, "Come visit during open hours.\nBorrow at the desk.");
    assert.equal(DB.Gemachs.find(x => x.id === G.id).fields["Group By"], "Shelf");
    assert.equal((await patchG({ groupBy: "Color" })).status, 400);
    // a filter added in the same save can be used right away
    r = await patchG({ itemAttributes: [{ name: "Shelf", values: ["Middos"] }, { name: "Holiday", values: ["Purim"] }, { name: "Ages", values: ["3–6"] }], groupBy: "Ages" });
    assert.equal(r.status, 200, await r.clone().text());
    assert.equal((await r.json()).groupBy, "Ages");
    __WHG_TEST__.clearMemo();
    const p = await (await call(`/public/gemach/${G.slug}?x=2`)).json();
    assert.equal(p.gemach.groupBy, "Ages"); assert.equal(p.gemach.spotlightFilter, "Holiday"); assert.match(p.gemach.borrowNote, /open hours/);
    // removing the filter switches sections off (not an error)
    r = await patchG({ itemAttributes: [{ name: "Holiday", values: ["Purim"] }] });
    assert.equal(r.status, 200);
    assert.equal((await r.json()).groupBy, null);
    r = await patchG({ groupBy: "", spotlightFilter: "", borrowNote: "" });
    assert.equal(r.status, 200);
    const e = await r.json();
    assert.equal(e.groupBy, null); assert.equal(e.spotlightFilter, null); assert.equal(e.borrowNote, null);
  });

  await t("extras: photo shape Landscape by default; Portrait saved; bad value refused", async () => {
    let r = await patchG({ photoShape: "Portrait" });
    assert.equal(r.status, 200, await r.clone().text());
    assert.equal((await r.json()).photoShape, "Portrait");
    assert.equal((await patchG({ photoShape: "Round" })).status, 400);
    r = await patchG({ photoShape: "Landscape" });
    assert.equal((await r.json()).photoShape, "Landscape");
    assert.equal(DB.Gemachs.find(x => x.id === G.id).fields["Photo Shape"], null);
  });
}

// ── Availability for a date (Settings → Availability): the page gets numbered units' booking windows ──
{
  const G = { id: "recAVLGEMACH00001", slug: "avail-gemach" };
  const Gf = { Gemach: [G.id], "Gemach Slug": [G.slug] };
  DB.Gemachs.push(rec(G.id, { Name: "Availability Gemach", Slug: G.slug, Active: true, Mode: "Full", Email: "ag@example.com", "Request Style": "Event" }));
  const day = n => { const d = new Date(__WHG_TEST__.nyToday() + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  DB["Item Types"].push(
    rec("recAVLTYPE0000001", { Name: "Navy gown", Active: true, ...Gf }),
    rec("recAVLTYPE0000002", { Name: "Gold gown (two sizes)", Active: true, ...Gf }),
    rec("recAVLTYPE0000003", { Name: "Chairs", Active: true, Tracking: "Quantity", "Quantity Owned": 10, ...Gf }),
    rec("recAVLTYPE0000004", { Name: "Sweatshirt", Active: true, Tracking: "Add-on", Price: 40, ...Gf }));
  DB.Items.push(
    rec("recAVLUNIT0000001", { "Item ID": "AV-1", "Item Type": ["recAVLTYPE0000001"], Active: true, Status: "Available", ...Gf }),
    rec("recAVLUNIT0000002", { "Item ID": "AV-2", "Item Type": ["recAVLTYPE0000002"], Active: true, Status: "Available", ...Gf }),
    rec("recAVLUNIT0000003", { "Item ID": "AV-3", "Item Type": ["recAVLTYPE0000002"], Active: true, Status: "Available", Condition: "Needs Repair", ...Gf }),
    rec("recAVLUNIT0000004", { "Item ID": "AV-4", "Item Type": ["recAVLTYPE0000002"], Active: false, Status: "Available", ...Gf }));
  DB.Loans.push(
    // reserved for a future window, by type only
    rec("recAVLLOAN0000001", { "Loan ID": "L-A1", Status: "Reserved", "Item to Reserve": ["recAVLTYPE0000001"], "Reservation Start": day(20), "Reservation End": day(23), Borrower: ["recSECRETBORROWER"], ...Gf }),
    // out now with the unit, no due date: open-ended
    rec("recAVLLOAN0000002", { "Loan ID": "L-A2", Status: "Active", Item: ["recAVLUNIT0000002"], "Date Borrowed": day(-3), ...Gf }),
    // over before today: not sent
    rec("recAVLLOAN0000003", { "Loan ID": "L-A3", Status: "Reserved", "Item to Reserve": ["recAVLTYPE0000001"], "Reservation Start": day(-9), "Reservation End": day(-6), ...Gf }),
    // quantity booking (already sent before this feature)
    rec("recAVLLOAN0000004", { "Loan ID": "L-A4", Status: "Reserved", "Item to Reserve": ["recAVLTYPE0000003"], Quantity: 4, "Reservation Start": day(20), "Reservation End": day(21), ...Gf }));
  const H = { ...auth(tokNet), "X-Gemach": G.slug, "Content-Type": "application/json" };
  const patchG = b => call("/admin/gemach", { method: "PATCH", headers: H, body: JSON.stringify(b) });
  const page = async () => { __WHG_TEST__.clearMemo(); return (await call(`/public/gemach/${G.slug}?x=${Math.random()}`)).json(); };
  const type = (d, id) => d.items.find(x => x.id === id);

  await t("availability: Now by default, Date saved (blank in the database), bad value refused", async () => {
    assert.equal((await page()).gemach.availabilityMode, "Now");
    let r = await patchG({ availabilityMode: "Date" });
    assert.equal(r.status, 200, await r.clone().text());
    assert.equal((await r.json()).availabilityMode, "Date");
    assert.equal(DB.Gemachs.find(x => x.id === G.id).fields["Availability Mode"], "Date");
    assert.equal((await patchG({ availabilityMode: "Tomorrow" })).status, 400);
    r = await patchG({ availabilityMode: "Now" });
    assert.equal((await r.json()).availabilityMode, "Now");
    assert.equal(DB.Gemachs.find(x => x.id === G.id).fields["Availability Mode"], null);
  });

  await t("availability: in Now mode numbered units carry no booking windows", async () => {
    const d = await page();
    assert.equal(type(d, "recAVLTYPE0000001").bookings, undefined);
    assert.equal(type(d, "recAVLTYPE0000001").capacity, undefined);
    assert.ok(type(d, "recAVLTYPE0000003").bookings, "quantity items always had them");
  });

  await t("availability: in Date mode numbered units carry capacity and booking windows (no names)", async () => {
    assert.equal((await patchG({ availabilityMode: "Date" })).status, 200);
    const d = await page();
    assert.equal(d.gemach.availabilityMode, "Date");
    const navy = type(d, "recAVLTYPE0000001");
    assert.equal(navy.capacity, 1);
    assert.deepEqual(navy.bookings, [{ from: day(20), to: day(23), qty: 1 }], "reserved window kept, the one that ended is dropped");
    const gold = type(d, "recAVLTYPE0000002");
    assert.equal(gold.capacity, 1, "Needs Repair and inactive units aren't bookable");
    assert.deepEqual(gold.bookings, [{ from: day(-3), to: null, qty: 1 }], "a loan picked up with a unit belongs to that unit's type; no due date = open-ended");
    assert.equal(type(d, "recAVLTYPE0000003").capacity, undefined);
    assert.deepEqual(type(d, "recAVLTYPE0000003").bookings, [{ from: day(20), to: day(21), qty: 4 }]);
    assert.equal(type(d, "recAVLTYPE0000004").bookings, undefined, "add-ons are never counted");
    const text = JSON.stringify(d);
    assert.ok(!/recSECRETBORROWER|L-A1|Borrower/.test(text), "no borrower details in the public page");
  });

  await t("availability: the directory (home page) doesn't carry unit booking windows", async () => {
    __WHG_TEST__.clearMemo();
    const dir = await (await call("/public/directory?x=" + Math.random())).json();
    const it = dir.gemachs.find(g => g.slug === G.slug).items.find(x => x.id === "recAVLTYPE0000001");
    assert.equal(it.bookings, undefined);
    assert.equal(dir.gemachs.find(g => g.slug === G.slug).availabilityMode, "Date");
  });
}

await t("bookings: loan and reservation rows carry their source request's card details (one batched read)", async () => {
  const Bf = { Gemach: [B.id], "Gemach Slug": [B.slug] };
  const Af = { Gemach: [A.id], "Gemach Slug": [A.slug] };
  DB["Item Types"].push(rec("recBKCTYPE0000001", { Name: "Toile cloth", Active: true, Tracking: "Quantity", "Quantity Owned": 24, ...Bf }));
  DB.Requests.push(
    rec("recBKCREQ00000001", { "Request ID": "R-990", Name: "Card Person", Status: "Converted", Town: "Cedarhurst", "Payment Tier": "Standard",
      "Deposit Acknowledged": true, "Event Date": "2027-06-01", Test: true, ...Bf }),
    rec("recBKCREQOTHERG01", { "Request ID": "R-991", Name: "Other Gemach", Status: "Converted", Town: "Elsewhere", ...Af }));
  DB.Loans.push(
    rec("recBKCLOANRES0001", { "Loan ID": "L-9990", Status: "Reserved", "Item to Reserve": ["recBKCTYPE0000001"], Quantity: 12,
      "Reservation Start": "2027-05-30", "Reservation End": "2027-06-02", "Source Request": ["recBKCREQ00000001"], ...Bf }),
    rec("recBKCLOANACT0001", { "Loan ID": "L-9991", Status: "Active", "Item to Reserve": ["recBKCTYPE0000001"], Quantity: 6,
      "Date Borrowed": "2027-05-29", "Source Request": ["recBKCREQ00000001"], ...Bf }),
    rec("recBKCLOANWALK001", { "Loan ID": "L-9992", Status: "Active", "Item to Reserve": ["recBKCTYPE0000001"], Quantity: 2, "Date Borrowed": "2027-05-29", ...Bf }),
    // a link to another gemach's request is never followed
    rec("recBKCLOANXGEM001", { "Loan ID": "L-9993", Status: "Reserved", "Item to Reserve": ["recBKCTYPE0000001"], Quantity: 1,
      "Reservation Start": "2027-05-30", "Source Request": ["recBKCREQOTHERG01"], ...Bf }));

  const res = await (await call("/admin/reservations", { headers: jsonB })).json();
  const r = res.find(x => x.id === "recBKCLOANRES0001");
  assert.equal(r.requestRecId, "recBKCREQ00000001");
  assert.deepEqual({ ...r.request, receivedAt: undefined }, { requestId: "R-990", receivedAt: undefined, source: null, eventDate: "2027-06-01",
    depositAcknowledged: true, town: "Cedarhurst", state: null, paymentTier: "Standard", test: true });
  const x = res.find(y => y.id === "recBKCLOANXGEM001");
  assert.equal(x.request, null, "another gemach's request isn't read");

  const loans = await (await call("/admin/loans", { headers: jsonB })).json();
  const a = loans.find(y => y.id === "recBKCLOANACT0001");
  assert.equal(a.requestRecId, "recBKCREQ00000001", "picked-up items share the booking with what's still reserved");
  assert.equal(a.request.town, "Cedarhurst");
  const w = loans.find(y => y.id === "recBKCLOANWALK001");
  assert.equal(w.requestRecId, null); assert.equal(w.request, null);
  assert.ok(d1Queries <= 8, `loans list used ${d1Queries} queries`);
});

await t("backup watch: alerts when the nightly export or an off-site copy is late; quiet when fresh or not set up", async () => {
  const B = await import("../src/backupwatch.js");
  const NOW = Date.parse("2026-11-02T14:00:00Z");
  const H = 3600e3;
  // fake private backups bucket
  const objs = new Map();
  const put = (key, uploaded, body = "") => objs.set(key, { uploaded: new Date(uploaded), body });
  const bucket = {
    list: async ({ prefix, cursor, limit }) => {
      const all = [...objs].filter(([k]) => k.startsWith(prefix)).map(([key, o]) => ({ key, uploaded: o.uploaded }));
      const start = cursor ? Number(cursor) : 0, page = all.slice(start, start + Math.min(limit || 1000, 2));
      return { objects: page, truncated: start + page.length < all.length, cursor: String(start + page.length) };
    },
    get: async key => objs.has(key) ? { json: async () => JSON.parse(objs.get(key).body) } : null,
  };
  const mail = () => resendCalls().filter(m => /backup/i.test(m.subject || ""));
  const before = mail().length;
  const e = { ...env, BACKUPS_BUCKET: bucket };

  // last night's export is in the previous month's folder (Nov 2 run looks back into October); paged list
  put("d1/2026/10/wh-gemach-2026-10-30T0717Z.sql.gz", NOW - 3 * 24 * H);
  put("d1/2026/10/wh-gemach-2026-10-31T0717Z.sql.gz", NOW - 2 * 24 * H);
  put("d1/2026/11/wh-gemach-2026-11-01T0717Z.sql.gz", NOW - 31 * H);
  put("d1/2026/11/wh-gemach-2026-11-02T0717Z.sql.gz", NOW - 7 * H);
  let r = await B.runBackupWatch(e, { now: NOW });
  assert.deepEqual(r.late, [], "fresh export, off-site not set up yet: quiet");
  assert.equal(mail().length, before);

  // off-site copies set up and fresh
  put("status/offsite-db.json", NOW, JSON.stringify({ at: new Date(NOW - 6 * H).toISOString() }));
  put("status/offsite-photos.json", NOW, JSON.stringify({ at: new Date(NOW - 5 * 24 * H).toISOString() }));
  r = await B.runBackupWatch(e, { now: NOW });
  assert.deepEqual(r.late, []);

  // nightly stopped two days ago, off-site db copy too, photos 10 days old
  objs.delete("d1/2026/11/wh-gemach-2026-11-02T0717Z.sql.gz"); objs.delete("d1/2026/11/wh-gemach-2026-11-01T0717Z.sql.gz");
  put("status/offsite-db.json", NOW, JSON.stringify({ at: new Date(NOW - 50 * H).toISOString() }));
  put("status/offsite-photos.json", NOW, JSON.stringify({ at: new Date(NOW - 10 * 24 * H).toISOString() }));
  r = await B.runBackupWatch(e, { now: NOW });
  await Promise.allSettled(waits);
  assert.deepEqual(r.late.map(l => l.id).sort(), ["database", "offsiteDb", "offsitePhotos"]);
  const m = mail().slice(before);
  assert.equal(m.length, 1, "one email for everything late");
  assert.equal(m[0].subject, "[whgemachs] 3 backups are late");
  assert.match(m[0].text, /Nightly database backup \(Cloudflare R2\): last one 2 days ago/);
  assert.match(m[0].text, /Weekly photo backup \(GitHub\): last one 10 days ago/);
  assert.match(m[0].text, /Enable workflow/);
  assert.ok(!/\n\n\n/.test(m[0].text), "no stray blank lines");

  // no exports at all; unreadable status file
  objs.clear(); put("status/offsite-db.json", NOW, "not json");
  r = await B.runBackupWatch(e, { now: NOW + 600e3 + 1 });
  assert.deepEqual(r.late.map(l => [l.id, l.at]), [["database", null], ["offsiteDb", null]]);

  // pure part, boundaries
  assert.deepEqual(B.lateChecks({ database: NOW - 30 * H, offsiteDb: null, offsitePhotos: null }, NOW), []);
  assert.deepEqual(B.lateChecks({ database: NOW - 30 * H - 1, offsiteDb: null, offsitePhotos: null }, NOW).map(l => l.id), ["database"]);

  // off / no binding / the daily cron runs it
  assert.deepEqual(await B.runBackupWatch({ ...e, BACKUP_WATCH: "off" }), { skipped: "off" });
  assert.deepEqual(await B.runBackupWatch(env), { skipped: "no bucket" });
  let listed = 0;
  const cw = [];
  await worker.scheduled({ cron: "0 14 * * *" }, { ...e, BACKUPS_BUCKET: { ...bucket, list: async a => { listed++; return bucket.list(a); } } }, { waitUntil: p => cw.push(p) });
  await Promise.allSettled(cw);
  assert.ok(listed > 0, "daily cron checks the backups");
});

// ── Vacations (Settings → Vacations): no borrower pickups / returns on those days; admin sees what's affected ──
{
  const G = { id: "recVACGEMACH00001", slug: "vacation-gemach" };
  const Gf = { Gemach: [G.id], "Gemach Slug": [G.slug] };
  const day = n => { const d = new Date(__WHG_TEST__.nyToday() + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  DB.Gemachs.push(rec(G.id, { Name: "Vacation Gemach", Slug: G.slug, Active: true, Mode: "Full", Email: "vg@example.com", "Request Style": "Dates" }));
  DB["Item Types"].push(rec("recVACTYPE0000001", { Name: "Walker", Active: true, ...Gf }));
  DB.Items.push(rec("recVACUNIT0000001", { "Item ID": "VW-1", "Item Type": ["recVACTYPE0000001"], Active: true, Status: "Available", ...Gf }));
  DB.Borrowers.push(rec("recVACBORROWER001", { Name: "Dina Away", Phone: "5165550101", ...Gf }));
  DB.Requests.push(
    rec("recVACREQUEST0001", { "Request ID": "R-V1", Name: "Waiting Wendy", Status: "New", "Request Type": "Loan", "Needed From": day(11), "Needed Until": day(30), ...Gf }),
    rec("recVACREQUEST0002", { "Request ID": "R-V2", Name: "Later Larry", Status: "New", "Request Type": "Loan", "Needed From": day(40), ...Gf }));
  DB.Loans.push(
    rec("recVACLOAN0000001", { "Loan ID": "L-V1", Status: "Reserved", "Item to Reserve": ["recVACTYPE0000001"], "Reservation Start": day(2), "Reservation End": day(12), Borrower: ["recVACBORROWER001"], ...Gf }),
    rec("recVACLOAN0000002", { "Loan ID": "L-V2", Status: "Active", Item: ["recVACUNIT0000001"], "Date Borrowed": day(-3), "Expected Return": day(5), Borrower: ["recVACBORROWER001"], ...Gf }));
  const H = { ...auth(tokNet), "X-Gemach": G.slug, "Content-Type": "application/json" };
  const putV = (list, h = H) => call("/admin/vacations", { method: "POST", headers: h, body: JSON.stringify({ vacations: list }) });
  const page = async () => { __WHG_TEST__.clearMemo(); return (await call(`/public/gemach/${G.slug}?x=${Math.random()}`)).json(); };
  const ask = extra => post("/submit-request", { gemach: G.slug, name: "Shira Ask", phone: "5165550202", preferredContact: "Phone", itemsRequested: ["recVACTYPE0000001"], ...extra });

  await t("vacations: saved sorted, past ones dropped, bad / overlapping refused, volunteers can't change them", async () => {
    let r = await putV([{ start: day(10), end: day(14) }, { start: day(-9), end: day(-5) }, { start: day(3), end: day(3) }]);
    assert.equal(r.status, 200, await r.clone().text());
    const d = await r.json();
    assert.deepEqual(d.vacations, [{ start: day(3), end: day(3) }, { start: day(10), end: day(14) }]);
    assert.deepEqual(JSON.parse(DB.Gemachs.find(x => x.id === G.id).fields.Vacations), d.vacations);
    assert.equal((await putV([{ start: day(5), end: day(4) }])).status, 400);
    assert.equal((await putV([{ start: "2026-02-30", end: day(4) }])).status, 400);
    r = await putV([{ start: day(5), end: day(9) }, { start: day(9), end: day(12) }]);
    assert.equal(r.status, 400);
    assert.match((await r.json()).error, /overlap/);
    const vol = await sign({ email: "v@example.com", name: "Vol", role: "Volunteer", gemachs: [{ id: G.id, slug: G.slug, name: "VG" }] });
    assert.ok([403, 401].includes((await putV([], { ...auth(vol), "X-Gemach": G.slug, "Content-Type": "application/json" })).status));
    const g = await (await call("/admin/vacations", { headers: H })).json();
    assert.deepEqual(g.vacations, d.vacations);
  });

  await t("vacations: the save lists bookings dated inside a vacation (pickup, return, due back)", async () => {
    const d = await (await putV([{ start: day(10), end: day(14) }, { start: day(5), end: day(5) }])).json();
    const rows = d.conflicts.map(c => [c.kind, c.name, c.what, c.date]);
    assert.deepEqual(rows, [
      ["loan", "Dina Away", "return", day(5)],
      ["request", "Waiting Wendy", "pickup", day(11)],
      ["reservation", "Dina Away", "return", day(12)],
    ]);
    assert.deepEqual(d.conflicts[0].ref, { loan: "recVACLOAN0000002" });
  });

  await t("vacations: public page carries current + upcoming ones only", async () => {
    DB.Gemachs.find(x => x.id === G.id).fields.Vacations = JSON.stringify([{ start: day(-8), end: day(-2) }, { start: day(-1), end: day(1) }, { start: day(10), end: day(14) }]);
    const p = await page();
    assert.deepEqual(p.gemach.vacations, [{ start: day(-1), end: day(1) }, { start: day(10), end: day(14) }]);
  });

  await t("vacations: a request can't pick up or return during one; around it is fine", async () => {
    DB.Gemachs.find(x => x.id === G.id).fields.Vacations = JSON.stringify([{ start: day(10), end: day(14) }]);
    __WHG_TEST__.clearMemo();
    let r = await ask({ neededFrom: day(12), neededUntil: day(20) });
    assert.equal(r.status, 400);
    let e = await r.json();
    assert.equal(e.vacation, true);
    assert.match(e.error, /^The gemach is on vacation \w{3}, \w{3} \d+ – \w{3}, \w{3} \d+, so a pickup on .* can't be scheduled then\. Please choose a different date\.$/);
    r = await ask({ neededFrom: day(8), neededUntil: day(14) });
    assert.equal(r.status, 400);
    assert.match((await r.json()).error, /a return on/);
    assert.equal((await ask({ neededFrom: day(8), neededUntil: day(16) })).status, 200, "spanning a vacation is fine");
    const ok = await (await ask({ neededFrom: day(15), openEnded: true })).json();
    assert.ok(ok.manageUrl);
    const tok = ok.manageUrl.split("/r/")[1];
    assert.equal((await (await call(`/public/manage/${tok}`)).json()).gemach.onVacation, false, "upcoming vacation: not on vacation yet");
    DB.Gemachs.find(x => x.id === G.id).fields.Vacations = JSON.stringify([{ start: day(-1), end: day(2) }, { start: day(10), end: day(14) }]);
    __WHG_TEST__.clearMemo();
    const m = await (await call(`/public/manage/${tok}`)).json();
    assert.equal(m.gemach.onVacation, true);
    assert.equal(m.gemach.vacations, undefined, "manage page gets yes / no, not the dates");
    DB.Gemachs.find(x => x.id === G.id).fields.Vacations = JSON.stringify([{ start: day(10), end: day(14) }]);
    __WHG_TEST__.clearMemo();
  });

  await t("vacations: Event style checks the worked-out pickup and return days", async () => {
    const gf = DB.Gemachs.find(x => x.id === G.id).fields;
    Object.assign(gf, { "Request Style": "Event", "Pickup Days Before": 1, "Return Days After": 1, "Shabbos Adjust": false });
    __WHG_TEST__.clearMemo();
    let r = await ask({ eventDate: day(15) }); // return day(16) fine, pickup day(14) in the vacation
    assert.equal(r.status, 400);
    assert.match((await r.json()).error, /a pickup on/);
    assert.equal((await ask({ eventDate: day(20) })).status, 200);
    Object.assign(gf, { "Request Style": "Dates", Vacations: null });
    __WHG_TEST__.clearMemo();
  });
}


await t("pickup photos: upload to the private bucket, link page data, email embeds them, delete, other gemach can't", async () => {
  const H = { ...auth(tokenA), "X-Gemach": A.slug };
  const sc = { Gemach: [A.id], "Gemach Slug": [A.slug] };
  DB.Borrowers.push(rec("recBORRPIC0000001", { Name: "Pic Person", Email: "pic@example.com", ...sc }));
  DB.Requests.push(rec("recREQPIC00000001", { "Request ID": "R-901", Name: "Pic Person", Status: "Converted", ...sc }));
  DB.Loans.push(rec("recLOANPIC0000001", { "Loan ID": "L-901", Status: "Reserved", Borrower: ["recBORRPIC0000001"], "Item to Reserve": ["recTYPEA000000001"], "Source Request": ["recREQPIC00000001"], ...sc }),
    rec("recLOANPIC0000002", { "Loan ID": "L-902", Status: "Reserved", Borrower: ["recBORRPIC0000001"], "Item to Reserve": ["recTYPEA000000002"], "Source Request": ["recREQPIC00000001"], ...sc }),
    rec("recLOANPIC0000003", { "Loan ID": "L-903", Status: "Returned", Borrower: ["recBORRPIC0000001"], "Item to Reserve": ["recTYPEA000000002"], ...sc }));
  const jpg = new Uint8Array([0xFF, 0xD8, 0xFF, 0xE0, 1, 2, 3, 4, 5, 6, 7, 8]);
  const up = (loan, set, bytes = jpg, headers = H) => { const fd = new FormData(); fd.append("photo", new Blob([bytes], { type: "image/jpeg" }), "a.jpg"); if (set) fd.append("set", set); return call(`/admin/loans/${loan}/pickup-photo`, { method: "POST", headers, body: fd }); };
  let r = await up("recLOANPIC0000001");
  assert.equal(r.status, 200, await r.clone().text());
  const j = await r.json();
  assert.match(j.set, /^[A-Za-z0-9_-]{22}$/); assert.equal(j.url, `https://whgemachs.org/p/${j.set}`); assert.equal(j.photos.length, 1);
  const first = PICKUP.get(`${j.set}/${j.name}`);
  assert.ok(first, "stored in the private bucket"); assert.equal(first.opts.customMetadata.gemachId, A.id);
  assert.deepEqual(first.opts.customMetadata.loans.split(",").sort(), ["recLOANPIC0000001", "recLOANPIC0000002"], "every loan of the booking");
  assert.equal(R2.some(x => x.key.includes(j.set)), false, "never in the public photo bucket");
  // add two more to the same set; a fourth is refused
  assert.equal((await up("recLOANPIC0000001", j.set)).status, 200);
  r = await up("recLOANPIC0000001", j.set); assert.equal(r.status, 200);
  const three = (await r.json()).photos; assert.equal(three.length, 3);
  assert.equal((await up("recLOANPIC0000001", j.set)).status, 400, "max 3");
  // not an image / closed loan / other gemach / someone else's set
  assert.equal((await up("recLOANPIC0000001", null, new TextEncoder().encode("<svg onload=x>"))).status, 400);
  assert.equal((await up("recLOANPIC0000003")).status, 409, "returned loan");
  assert.equal((await up("recLOANPIC0000001", null, jpg, { ...auth(tokenA), "X-Gemach": B.slug })).status >= 400, true);
  const tokenB = await sign({ email: "b@example.com", name: "Bee", role: "Manager", gemachs: [{ id: B.id, slug: B.slug, name: "B" }] });
  DB.Loans.push(rec("recLOANPICB000001", { "Loan ID": "L-904", Status: "Reserved", Gemach: [B.id], "Gemach Slug": [B.slug] }));
  assert.equal((await up("recLOANPICB000001", j.set, jpg, { ...auth(tokenB), "X-Gemach": B.slug })).status, 404, "can't add to another gemach's set");
  assert.equal((await call(`/admin/pickup-photos/${j.set}`, { method: "DELETE", headers: { ...auth(tokenB), "X-Gemach": B.slug } })).status, 404, "can't delete another gemach's set");
  // public: set data + image, no login
  r = await call(`/public/pickup-photos/${j.set}`);
  assert.equal(r.status, 200); assert.equal(r.headers.get("X-Robots-Tag"), "noindex, nofollow");
  const pub = await r.json();
  assert.equal(pub.gemach, "West Hempstead Medical Gemach"); assert.deepEqual(pub.photos, three);
  r = await call(`/public/pickup-photo/${j.set}/${three[0]}`);
  assert.equal(r.status, 200); assert.equal(r.headers.get("Content-Type"), "image/jpeg");
  assert.deepEqual(new Uint8Array(await r.arrayBuffer()), jpg);
  assert.equal((await call(`/public/pickup-photos/AAAAAAAAAAAAAAAAAAAAAA`)).status, 404);
  assert.equal((await call(`/public/pickup-photo/${j.set}/..%2Fx.jpg`)).status, 404);
  // email embeds them (inline attachments, cid: images); another gemach's set is ignored
  const n0 = resendCalls().length;
  r = await call("/admin/loans/recLOANPIC0000001/pickup-email", { method: "POST", headers: { ...H, "Content-Type": "application/json" }, body: JSON.stringify({ message: `Ready at the door.\n\nPickup photo: ${j.url}`, photos: j.set }) });
  assert.equal(r.status, 200, await r.clone().text()); assert.equal((await r.json()).photos, 3);
  const m = resendCalls().slice(n0).filter(x => x.to[0] !== "alerts@example.com")[0];
  assert.equal(m.attachments.length, 3); assert.ok(m.attachments.every(a => a.content_id && a.content && a.content_type === "image/jpeg"));
  assert.ok(m.attachments.every(a => m.html.includes(`cid:${a.content_id}`)));
  assert.ok(m.html.includes("Ready at the door"));
  // delete one, then the rest
  r = await call(`/admin/pickup-photos/${j.set}/${three[1]}`, { method: "DELETE", headers: H });
  assert.equal(r.status, 200); assert.equal((await r.json()).photos.length, 2);
  r = await call(`/admin/pickup-photos/${j.set}`, { method: "DELETE", headers: H });
  assert.equal(r.status, 200); assert.equal([...PICKUP.keys()].filter(k => k.startsWith(j.set)).length, 0);
  assert.equal((await call(`/public/pickup-photos/${j.set}`)).status, 404, "gone");
  DB.Loans = DB.Loans.filter(l => !/^recLOANPIC/.test(l.id));
});

await t("pickup photos: deleted 30 days after the last item comes back (cancelled / missing loans count from the upload)", async () => {
  const { pickupSetExpired, runPickupPhotoCleanup } = await import("../src/pickupphotos.js");
  const D = 86400000, now = Date.parse("2026-12-31T12:00:00Z"), up = now - 40 * D;
  const L = (status, ret) => ({ fields: { Status: status, ...(ret ? { "Date Returned": ret } : {}) } });
  assert.equal(pickupSetExpired({ uploadedMs: up, loans: [L("Active")], loanCount: 1, nowMs: now }), false, "still out");
  assert.equal(pickupSetExpired({ uploadedMs: up, loans: [L("Returned", "2026-12-20")], loanCount: 1, nowMs: now }), false, "back 11 days ago");
  assert.equal(pickupSetExpired({ uploadedMs: up, loans: [L("Returned", "2026-11-30")], loanCount: 1, nowMs: now }), true, "back 31 days ago");
  assert.equal(pickupSetExpired({ uploadedMs: up, loans: [L("Returned", "2026-11-20"), L("Returned", "2026-12-15")], loanCount: 2, nowMs: now }), false, "the last one counts");
  assert.equal(pickupSetExpired({ uploadedMs: up, loans: [L("Returned", "2026-11-20"), L("Reserved")], loanCount: 2, nowMs: now }), false);
  assert.equal(pickupSetExpired({ uploadedMs: up, loans: [L("Cancelled")], loanCount: 1, nowMs: now }), true, "cancelled: 30 days from upload");
  assert.equal(pickupSetExpired({ uploadedMs: now - 5 * D, loans: [], loanCount: 1, nowMs: now }), false, "loan missing, recent upload");
  assert.equal(pickupSetExpired({ uploadedMs: now - 31 * D, loans: [], loanCount: 1, nowMs: now }), true, "loan missing, old upload");
  assert.equal(pickupSetExpired({ uploadedMs: now - 366 * D, loans: [L("Active")], loanCount: 1, nowMs: now }), true, "a year at most");
  // the run: one set expired, one kept
  const sc = { Gemach: [A.id], "Gemach Slug": [A.slug] };
  DB.Loans.push(rec("recLOANCLEAN00001", { "Loan ID": "L-951", Status: "Returned", "Date Returned": "2026-11-01", ...sc }),
    rec("recLOANCLEAN00002", { "Loan ID": "L-952", Status: "Active", ...sc }));
  PICKUP.clear();
  const meta = loans => ({ customMetadata: { gemachId: A.id, loans, at: new Date(up).toISOString() } });
  await env.PICKUP_BUCKET.put("OLDOLDOLDOLDOLDOLDOLDO/1-abcdefgh.jpg", new Uint8Array([1]), meta("recLOANCLEAN00001"));
  await env.PICKUP_BUCKET.put("NEWNEWNEWNEWNEWNEWNEWN/1-abcdefgh.jpg", new Uint8Array([1]), meta("recLOANCLEAN00002"));
  d1Queries = 0;
  const res = await runPickupPhotoCleanup(env, __WHG_TEST__.makeDbForTest(env), now);
  assert.deepEqual(res, { sets: 2, deleted: 1 });
  assert.ok(d1Queries <= 2, `${d1Queries} queries`);
  assert.deepEqual([...PICKUP.keys()], ["NEWNEWNEWNEWNEWNEWNEWN/1-abcdefgh.jpg"]);
  PICKUP.clear();
  DB.Loans = DB.Loans.filter(l => !/^recLOANCLEAN/.test(l.id));
});

// ─── Sent emails (Nov 9, 2026): a copy of every borrower email, opened from History ("View email") ─────
await t("sent emails: confirm / decline / receipt keep a copy linked to their History event; every role can open it; other gemach can't", async () => {
  const H = { ...auth(tokenA), "X-Gemach": A.slug, "Content-Type": "application/json" };
  const sc = { Gemach: [A.id], "Gemach Slug": [A.slug] };
  const LOG = () => DB["tblC3PY7f5sXQDMJK"];
  DB.Requests.push(rec("recREQMAIL0000001", { "Request ID": "R-981", Name: "Copy Person", Email: "copy@example.com", Status: "New", "Items Requested": ["recTYPEA000000003"], "Needed From": "2027-03-01", "Needed Until": "2027-03-05", ...sc }),
    rec("recREQMAIL0000002", { "Request ID": "R-982", Name: "Decline Person", Email: "decline@example.com", Status: "New", "Items Requested": ["recTYPEA000000003"], ...sc }),
    rec("recREQMAIL0000003", { "Request ID": "R-983", Name: "Quiet Person", Email: "quiet@example.com", Status: "New", "Items Requested": ["recTYPEA000000003"], ...sc }));
  let r = await call("/admin/requests/recREQMAIL0000001/confirm", { method: "POST", headers: H, body: JSON.stringify({ sendMessage: true, message: "Hi Copy, your Shower Chair is reserved." }) });
  assert.equal(r.status, 200, await r.clone().text());
  await Promise.allSettled(waits);
  const ev = LOG().find(l => l.fields["Event Type"] === "Request Confirmed" && l.fields["Loan ID"] === "R-981");
  assert.ok(ev?.fields["Email ID"], "the event links the email");
  const copy = DB["Sent Emails"].find(x => x.id === ev.fields["Email ID"]);
  assert.equal(copy.fields.To, "copy@example.com"); assert.equal(copy.fields.Kind, "confirm"); assert.equal(copy.fields.Status, "Sent");
  assert.deepEqual(copy.fields.Gemach, [A.id]);
  assert.ok(!LOG().some(l => l.fields["Event Type"] === "Item Reserved" && l.fields["Email ID"]), "only the summary entry links it");
  // the viewer: every admin role of the gemach
  for (const tok of [tokenA, tokenVol]) {
    r = await call(`/admin/emails/${copy.id}`, { headers: { ...auth(tok), "X-Gemach": A.slug } });
    assert.equal(r.status, 200, await r.clone().text());
  }
  const v = await r.json();
  assert.equal(v.to, "copy@example.com"); assert.match(v.subject, /Request — Confirmed/); assert.match(v.text, /^Hi Copy, your Shower Chair is reserved\./);
  assert.ok(v.html.includes("your Shower Chair is reserved")); assert.equal(v.status, "Sent");
  const tokenB = await sign({ email: "b@example.com", name: "Bee", role: "Manager", gemachs: [{ id: B.id, slug: B.slug, name: "B" }] });
  assert.equal((await call(`/admin/emails/${copy.id}`, { headers: { ...auth(tokenB), "X-Gemach": B.slug } })).status, 404, "other gemach can't");
  assert.equal((await call(`/admin/emails/nope`, { headers: H })).status, 404);
  // History carries the link and the status
  const hist = await (await call("/admin/history?search=R-981", { headers: H })).json();
  const row = hist.records.find(x => x.eventType === "Request Confirmed");
  assert.equal(row.emailId, copy.id); assert.equal(row.emailStatus, "Sent");
  // a failed decline is kept (Failed) and still linked
  resendFail = true;
  r = await call("/admin/requests/recREQMAIL0000002/decline", { method: "POST", headers: H, body: JSON.stringify({ sendMessage: true, message: "Sorry, none free." }) });
  resendFail = false;
  assert.equal(r.status, 200); assert.equal((await r.json()).emailSent, false);
  await Promise.allSettled(waits);
  const dev = LOG().find(l => l.fields["Event Type"] === "Request Declined" && l.fields["Loan ID"] === "R-982");
  const dcopy = DB["Sent Emails"].find(x => x.id === dev.fields["Email ID"]);
  assert.equal(dcopy.fields.Status, "Failed"); assert.equal(dcopy.fields.Kind, "decline"); assert.match(dcopy.fields.Text, /^Sorry, none free\./);
  // "Don't send": nothing kept, nothing linked
  const n = DB["Sent Emails"].length;
  r = await call("/admin/requests/recREQMAIL0000003/decline", { method: "POST", headers: H, body: JSON.stringify({ sendMessage: false, message: "x" }) });
  assert.equal(r.status, 200);
  await Promise.allSettled(waits);
  assert.equal(DB["Sent Emails"].length, n);
  assert.ok(!LOG().find(l => l.fields["Loan ID"] === "R-983" && l.fields["Event Type"] === "Request Declined").fields["Email ID"]);
  // the "We got your request" receipt: linked to "Request Received" once it has gone out
  r = await call(`/submit-request`, { method: "POST", body: JSON.stringify({ name: "Receipt Person", email: "receipt.person@example.com", neededFrom: SOON, itemsRequested: ["recTYPEA000000003"] }) });
  assert.equal(r.status, 200, await r.clone().text());
  const rid = (await r.json()).requestId;
  await Promise.allSettled(waits); await Promise.allSettled(waits);
  const rev = LOG().find(l => l.fields["Event Type"] === "Request Received" && l.fields["Loan ID"] === rid);
  const rcopy = DB["Sent Emails"].find(x => x.id === rev?.fields["Email ID"]);
  assert.ok(rcopy, "receipt linked"); assert.equal(rcopy.fields.Kind, "receipt"); assert.match(rcopy.fields.Subject, /^We got your request/);
  assert.equal(rcopy.fields.To, "receipt.person@example.com");
  DB.Requests = DB.Requests.filter(x => !/^recREQMAIL/.test(x.id) && x.fields["Request ID"] !== rid);
  DB.Loans = DB.Loans.filter(l => !(l.fields["Source Request"] || []).includes("recREQMAIL0000001"));
});

await t("sent emails: pickup info is logged (email, WhatsApp with or without a copy, failed); photos noted, not shown in the copy", async () => {
  const H = { ...auth(tokenA), "X-Gemach": A.slug, "Content-Type": "application/json" };
  const sc = { Gemach: [A.id], "Gemach Slug": [A.slug] };
  const LOG = () => DB["tblC3PY7f5sXQDMJK"];
  DB.Borrowers.push(rec("recBORRPU00000001", { Name: "Pick Up", Email: "pick@example.com", ...sc }), rec("recBORRPU00000002", { Name: "No Mail", Phone: "5165551212", ...sc }));
  DB.Loans.push(rec("recLOANPU00000001", { "Loan ID": "L-971", Status: "Reserved", Borrower: ["recBORRPU00000001"], "Item to Reserve": ["recTYPEA000000003"], ...sc }),
    rec("recLOANPU00000002", { "Loan ID": "L-972", Status: "Reserved", Borrower: ["recBORRPU00000002"], "Item to Reserve": ["recTYPEA000000003"], ...sc }));
  const events = id => LOG().filter(l => l.fields["Loan ID"] === id && /^Pickup Info/.test(l.fields["Event Type"]));
  // older admin page: no via = email
  let r = await call("/admin/loans/recLOANPU00000001/pickup-email", { method: "POST", headers: H, body: JSON.stringify({ message: "Ready at the side door." }) });
  assert.equal(r.status, 200, await r.clone().text());
  await Promise.allSettled(waits);
  let e = events("L-971").at(-1);
  assert.equal(e.fields["Event Type"], "Pickup Info Sent"); assert.equal(e.fields.Notes, "Sent by email"); assert.equal(e.fields["Item Type"], "Shower Chair");
  assert.equal(DB["Sent Emails"].find(x => x.id === e.fields["Email ID"]).fields.Kind, "pickup");
  // WhatsApp + copy
  r = await call("/admin/loans/recLOANPU00000001/pickup-email", { method: "POST", headers: H, body: JSON.stringify({ via: "whatsapp", emailCopy: true, message: "Ready (WhatsApp)." }) });
  assert.equal(r.status, 200); assert.equal((await r.json()).emailSent, true);
  await Promise.allSettled(waits);
  e = events("L-971").at(-1);
  assert.equal(e.fields.Notes, "Sent by WhatsApp (copy emailed)"); assert.ok(e.fields["Email ID"]);
  // WhatsApp, borrower has no email: still logged, nothing emailed, no link
  const n0 = resendCalls().length;
  r = await call("/admin/loans/recLOANPU00000002/pickup-email", { method: "POST", headers: H, body: JSON.stringify({ via: "sms", emailCopy: true, message: "Ready (text)." }) });
  assert.equal(r.status, 200, await r.clone().text());
  await Promise.allSettled(waits);
  assert.equal(resendCalls().length, n0);
  e = events("L-972").at(-1);
  assert.equal(e.fields["Event Type"], "Pickup Info Sent"); assert.equal(e.fields.Notes, "Sent by text message"); assert.ok(!e.fields["Email ID"]);
  // email fails: "Pickup Info Not Sent" with the copy (Failed); the admin is told
  resendFail = true;
  r = await call("/admin/loans/recLOANPU00000001/pickup-email", { method: "POST", headers: H, body: JSON.stringify({ via: "email", message: "Try this." }) });
  resendFail = false;
  assert.equal(r.status, 422);
  await Promise.allSettled(waits);
  e = events("L-971").at(-1);
  assert.equal(e.fields["Event Type"], "Pickup Info Not Sent");
  assert.equal(DB["Sent Emails"].find(x => x.id === e.fields["Email ID"]).fields.Status, "Failed");
  // empty email message: refused, nothing logged
  const before = LOG().length;
  assert.equal((await call("/admin/loans/recLOANPU00000001/pickup-email", { method: "POST", headers: H, body: JSON.stringify({ message: " " }) })).status, 400);
  await Promise.allSettled(waits);
  assert.equal(LOG().length, before);
  // embedded photos aren't kept: the viewer drops cid: images and says how many there were
  DB["Sent Emails"].push(rec("recSENTPHOTO00001", { "Sent At": new Date().toISOString(), To: "pick@example.com", Subject: "Pickup details", Text: "Ready", Kind: "pickup", Status: "Sent",
    HTML: '<p>Ready</p><img src="cid:p1" alt="Pickup photo 1"><img src="cid:p2">', Attachments: JSON.stringify([{ photo: true }, { photo: true }]), ...sc }));
  const v = await (await call("/admin/emails/recSENTPHOTO00001", { headers: H })).json();
  assert.equal(v.photos, 2); assert.ok(!v.html.includes("cid:")); assert.ok(v.html.includes("<p>Ready</p>"));
  DB.Loans = DB.Loans.filter(l => !/^recLOANPU/.test(l.id));
});

await t("sent emails: return reminder / thank-you / walk-in link their copies; automatic reminders saved together", async () => {
  const H = { ...auth(tokenA), "X-Gemach": A.slug, "Content-Type": "application/json" };
  const sc = { Gemach: [A.id], "Gemach Slug": [A.slug] };
  const LOG = () => DB["tblC3PY7f5sXQDMJK"];
  const kindOf = ev => DB["Sent Emails"].find(x => x.id === ev?.fields["Email ID"])?.fields.Kind;
  DB.Borrowers.push(rec("recBORRSE00000001", { Name: "Seth Email", Email: "seth@example.com", ...sc }));
  DB.Loans.push(rec("recLOANSE00000001", { "Loan ID": "L-961", Status: "Active", Borrower: ["recBORRSE00000001"], "Item to Reserve": ["recTYPEA000000003"], "Date Borrowed": "2026-10-01", ...sc }));
  let r = await call("/admin/loans/recLOANSE00000001/reminder", { method: "POST", headers: H, body: JSON.stringify({ via: "email", message: "Please bring it back." }) });
  assert.equal(r.status, 200, await r.clone().text());
  await Promise.allSettled(waits);
  assert.equal(kindOf(LOG().filter(l => l.fields["Loan ID"] === "L-961" && l.fields["Event Type"] === "Return Reminder Sent").at(-1)), "reminder");
  resendFail = true;
  r = await call("/admin/loans/recLOANSE00000001/reminder", { method: "POST", headers: H, body: JSON.stringify({ via: "email", message: "Again." }) });
  resendFail = false;
  assert.equal(r.status, 422);
  await Promise.allSettled(waits);
  assert.equal(kindOf(LOG().filter(l => l.fields["Loan ID"] === "L-961" && l.fields["Event Type"] === "Return Reminder Failed").at(-1)), "reminder");
  setG(A.id, { "Returned Message On": true });
  r = await call("/admin/loans/recLOANSE00000001/return", { method: "POST", headers: H, body: JSON.stringify({ via: "email", message: "Thank you!" }) });
  assert.equal(r.status, 200, await r.clone().text());
  await Promise.allSettled(waits);
  assert.equal(kindOf(LOG().filter(l => l.fields["Loan ID"] === "L-961" && l.fields["Event Type"] === "Item Returned").at(-1)), "returned");
  setG(A.id, { "Returned Message On": false });
  // walk-in: every item's entry links the one email
  DB["Item Types"].push(rec("recSEWALKTYPE0001", { Name: "Knee Scooter", Active: true, ...sc }));
  DB.Items.push(rec("recSEWALKITEM0001", { "Item ID": "KS-001", "Item Type": ["recSEWALKTYPE0001"], Active: true, ...sc }));
  r = await call("/admin/loans", { method: "POST", headers: H, body: JSON.stringify({ borrower: { name: "Walk In", email: "walk@example.com" }, items: [{ itemTypeId: "recSEWALKTYPE0001", itemId: "recSEWALKITEM0001" }], sendMessage: true, message: "Here's what you borrowed." }) });
  assert.equal(r.status, 200, await r.clone().text());
  const walkLoans = (await r.json()).loans.map(l => l.loanId);
  await Promise.allSettled(waits);
  const wevs = LOG().filter(l => walkLoans.includes(l.fields["Loan ID"]) && l.fields.Borrower === "Walk In");
  assert.ok(wevs.length && wevs.every(x => kindOf(x) === "checkout"), "walk-in entries link the email");
  DB.Loans = DB.Loans.filter(l => !walkLoans.includes(l.fields["Loan ID"]));
  // automatic reminders: copies saved in one go and linked
  const R = await import("../src/reminders.js");
  const G = { id: "recSEGEMACH000001", slug: "se-gemach" };
  const gs = { Gemach: [G.id], "Gemach Slug": [G.slug] };
  DB.Gemachs.push(rec(G.id, { Name: "SE Gemach", Slug: G.slug, Active: true, Mode: "Full", "Auto Reminders": true, "Reminder Days Before": 2, "Reminder Repeat Days": 7 }));
  DB["Item Types"].push(rec("recSETYPE00000001", { Name: "Cane", Active: true, ...gs }));
  DB.Borrowers.push(rec("recSEBORROW000001", { Name: "Auto One", Email: "auto1@example.com", ...gs }));
  DB.Loans.push(rec("recSELOAN00000001", { "Loan ID": "L-SE1", Status: "Active", Borrower: ["recSEBORROW000001"], "Item to Reserve": ["recSETYPE00000001"], "Date Borrowed": "2026-09-20", "Expected Return": "2026-10-07", ...gs }));
  await R.runReminders(env, ctx, { now: Date.parse("2026-10-05T14:00:00Z") });
  await Promise.allSettled(waits);
  const aev = LOG().find(l => l.fields["Loan ID"] === "L-SE1" && l.fields["Event Type"] === "Return Reminder Sent");
  assert.equal(kindOf(aev), "reminder");
  DB.Loans = DB.Loans.filter(l => !/^recLOANSE|^recSELOAN/.test(l.id));
});

await t("sent emails: copies are deleted after a year; History then says Gone", async () => {
  const H = { ...auth(tokenA), "X-Gemach": A.slug };
  const sc = { Gemach: [A.id], "Gemach Slug": [A.slug] };
  const { runSentEmailCleanup } = await import("../src/sentemails.js");
  const old = new Date(Date.now() - 366 * 86400000).toISOString();
  DB["Sent Emails"].push(rec("recSENTOLD0000001", { "Sent At": old, To: "x@example.com", Subject: "Old", Text: "old", Status: "Sent", ...sc }),
    rec("recSENTNEW0000001", { "Sent At": new Date().toISOString(), To: "x@example.com", Subject: "New", Text: "new", Status: "Sent", ...sc }));
  DB["tblC3PY7f5sXQDMJK"].push(rec("recLOGSENTOLD0001", { Timestamp: old, "Event Type": "Pickup Info Sent", "Loan ID": "L-OLDMAIL", "Email ID": "recSENTOLD0000001", ...sc }));
  d1Queries = 0;
  const n = await runSentEmailCleanup(__WHG_TEST__.makeDbForTest(env));
  assert.ok(n >= 1); assert.ok(d1Queries <= 2, `${d1Queries} queries`);
  assert.ok(!DB["Sent Emails"].some(x => x.id === "recSENTOLD0000001")); assert.ok(DB["Sent Emails"].some(x => x.id === "recSENTNEW0000001"));
  assert.equal((await call("/admin/emails/recSENTOLD0000001", { headers: H })).status, 404);
  const hist = await (await call(`/admin/history?search=L-OLDMAIL&dateFrom=${old.slice(0, 10)}&dateTo=${old.slice(0, 10)}`, { headers: H })).json();
  const row = hist.records.find(x => x.loanId === "L-OLDMAIL");
  assert.equal(row.emailId, "recSENTOLD0000001"); assert.equal(row.emailStatus, "Gone");
});

await t("history filters: several types at once (groups) and since = an exact moment", async () => {
  const H = { ...auth(tokenA), "X-Gemach": A.slug };
  const sc = { Gemach: [A.id], "Gemach Slug": [A.slug] };
  const LOG = DB["tblC3PY7f5sXQDMJK"];
  LOG.push(rec("recLOGHF000000001", { Timestamp: "2026-11-09T04:30:00.000Z", "Event Type": "Request Received", "Loan ID": "R-HF1", ...sc }),
    rec("recLOGHF000000002", { Timestamp: "2026-11-09T05:30:00.000Z", "Event Type": "Request Declined", "Loan ID": "R-HF2", ...sc }),
    rec("recLOGHF000000003", { Timestamp: "2026-11-09T06:30:00.000Z", "Event Type": "Item Returned", "Loan ID": "L-HF3", ...sc }));
  const ids = async q => (await (await call(`/admin/history?search=HF&dateFrom=2026-11-08&dateTo=2026-11-09&${q}`, { headers: H })).json()).records.map(r => r.loanId).sort();
  assert.deepEqual(await ids("eventType=" + encodeURIComponent("Request Received,Request Declined")), ["R-HF1", "R-HF2"]);
  assert.deepEqual(await ids("eventType=Item%20Returned"), ["L-HF3"]);
  assert.deepEqual(await ids("eventType=" + encodeURIComponent(" Request Declined , ,Request Declined")), ["R-HF2"], "blanks and repeats ignored");
  // since: from 05:00 UTC on (a New York midnight), inclusive
  const s = async q => (await (await call(`/admin/history?search=HF&dateTo=2026-11-09&${q}`, { headers: H })).json()).records.map(r => r.loanId).sort();
  assert.deepEqual(await s("since=2026-11-09T05:30:00.000Z"), ["L-HF3", "R-HF2"]);
  assert.deepEqual(await s("since=not-a-date"), ["L-HF3", "R-HF1", "R-HF2"], "a bad since is ignored");
});

{
  await t("D1: no request used more than 50 queries (Free plan limit per request)", async () => {
    console.log(`  busiest request: ${d1Busiest.n} queries (${d1Busiest.path})`);
    assert.ok(d1Busiest.n <= 50, `${d1Busiest.path} used ${d1Busiest.n}`);
  });
  if (d1.skipped.size) console.log("  fixture fields with no D1 column (ignored):", [...d1.skipped].join(", "));
}
console.log(`${pass} passed`);
