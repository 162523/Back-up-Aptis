/**
 * GreenPrep API Test Suite
 * Run with: node test/api.test.js
 */
const https = require("https");

const BASE = "https://127.0.0.1:3010/api";
const agent = new https.Agent({ rejectUnauthorized: false });

let pass = 0, fail = 0;
const results = [];

function ok(label)  { pass++; results.push(`  ✅ PASS  ${label}`); }
function err(label, reason) { fail++; results.push(`  ❌ FAIL  ${label} — ${reason}`); }

function request(method, path, { headers = {}, body } = {}) {
  return new Promise((resolve) => {
    const url = new URL(path.startsWith("http") ? path : BASE + path);
    const opts = {
      hostname: url.hostname, port: url.port, path: url.pathname + url.search,
      method, headers: { "Content-Type": "application/json", ...headers },
      agent,
    };
    const req = https.request(opts, (res) => {
      let data = "";
      res.on("data", (c) => (data += c));
      res.on("end", () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
        catch { resolve({ status: res.statusCode, body: data }); }
      });
    });
    req.on("error", (e) => resolve({ status: 0, body: String(e) }));
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function run() {
  console.log("\n=====================================================");
  console.log("  GreenPrep API Test Suite");
  console.log("=====================================================\n");

  // ─── 1. AUTH ────────────────────────────────────────────
  console.log("[1] AUTH");

  let r = await request("POST", "/users/login", { body: { email: "admin@greenprep.com", password: "greenprep@2025" } });
  const adminToken = r.body?.data?.access_token;
  const adminId    = r.body?.data?.user?.id;
  adminToken ? ok("POST /users/login (admin) → HTTP 200 + JWT") : err("POST /users/login (admin)", `status=${r.status}`);

  r = await request("POST", "/users/login", { body: { email: "teacher@greenprep.com", password: "greenprep@2025" } });
  const teacherToken = r.body?.data?.access_token;
  teacherToken ? ok("POST /users/login (teacher) → HTTP 200 + JWT") : err("POST /users/login (teacher)", `status=${r.status}`);

  r = await request("POST", "/users/login", { body: { email: "student@greenprep.com", password: "greenprep@2025" } });
  const studentToken = r.body?.data?.access_token;
  studentToken ? ok("POST /users/login (student) → HTTP 200 + JWT") : err("POST /users/login (student)", `status=${r.status}`);

  r = await request("POST", "/users/login", { body: { email: "admin@greenprep.com", password: "wrongpass" } });
  r.status === 400 ? ok(`POST /users/login (wrong password) → HTTP 400`) : err("POST /users/login (wrong password)", `expected 400, got ${r.status}`);

  r = await request("POST", "/users/login", { body: { email: "nobody@nowhere.com", password: "x" } });
  r.status === 400 ? ok(`POST /users/login (unknown email) → HTTP 400`) : err("POST /users/login (unknown email)", `expected 400, got ${r.status}`);

  const auth = { Authorization: `Bearer ${adminToken}` };

  // ─── 2. USERS ───────────────────────────────────────────
  console.log("\n[2] USERS");

  r = await request("GET", "/users/teachers", { headers: auth });
  const teachersList = r.body?.data?.teachers;
  Array.isArray(teachersList) ? ok(`GET /users/teachers → HTTP ${r.status}, ${teachersList.length} teachers`) : err("GET /users/teachers", `status=${r.status}, body=${JSON.stringify(r.body).slice(0,80)}`);

  r = await request("GET", `/users/${adminId}`, { headers: auth });
  r.body?.email === "admin@greenprep.com" ? ok(`GET /users/:userId → HTTP ${r.status}`) : err("GET /users/:userId", `status=${r.status}, email=${r.body?.email}`);

  // ─── 3. CLASSES ─────────────────────────────────────────
  console.log("\n[3] CLASSES");

  r = await request("GET", "/classes", { headers: auth });
  const classes = r.body?.data;
  Array.isArray(classes) ? ok(`GET /classes → HTTP ${r.status}, ${classes.length} classes`) : err("GET /classes", `status=${r.status}`);
  const classId = classes?.[0]?.id;

  // ─── 4. SESSIONS ────────────────────────────────────────
  console.log("\n[4] SESSIONS");

  r = await request("GET", "/sessions/all", { headers: auth });
  const sessions = r.body?.data;
  Array.isArray(sessions) ? ok(`GET /sessions/all → HTTP ${r.status}, ${sessions.length} sessions`) : err("GET /sessions/all", `status=${r.status}`);
  const sessionId = sessions?.[0]?.id;

  if (sessionId) {
    r = await request("GET", `/sessions/${sessionId}`, { headers: auth });
    r.body?.data?.id ? ok(`GET /sessions/:sessionId → HTTP ${r.status}`) : err("GET /sessions/:sessionId", `status=${r.status}`);

    r = await request("GET", `/session-requests/${sessionId}`, { headers: auth });
    Array.isArray(r.body?.data) ? ok(`GET /session-requests/:sessionId → HTTP ${r.status}, ${r.body.data.length} items`) : err("GET /session-requests/:sessionId", `status=${r.status}`);

    r = await request("GET", `/session-participants/${sessionId}`, { headers: auth });
    Array.isArray(r.body?.data) ? ok(`GET /session-participants/:sessionId → HTTP ${r.status}, ${r.body.data.length} items`) : err("GET /session-participants/:sessionId", `status=${r.status}`);
  }

  // ─── 5. TOPICS ──────────────────────────────────────────
  console.log("\n[5] TOPICS");

  r = await request("GET", "/topics", { headers: auth });
  const topics = r.body?.data;
  Array.isArray(topics) ? ok(`GET /topics → HTTP ${r.status}, ${topics.length} topics`) : err("GET /topics", `status=${r.status}`);
  const topicId = topics?.[0]?.ID;

  if (topicId) {
    r = await request("GET", `/topics/${topicId}`, { headers: auth });
    r.body?.ID ? ok(`GET /topics/:id → HTTP ${r.status}`) : err("GET /topics/:id", `status=${r.status}, ID=${r.body?.ID}`);
  }

  // ─── 6. QUESTIONS ───────────────────────────────────────
  console.log("\n[6] QUESTIONS");
  r = await request("GET", "/questions", { headers: auth });
  const questionsList = r.body?.data?.items;
  Array.isArray(questionsList) ? ok(`GET /questions → HTTP ${r.status}, ${questionsList.length} questions`) : err("GET /questions", `status=${r.status}`);

  // ─── 7. SECTIONS ────────────────────────────────────────
  console.log("\n[7] SECTIONS");
  r = await request("GET", "/sections", { headers: auth });
  Array.isArray(r.body?.data) ? ok(`GET /sections → HTTP ${r.status}, ${r.body.data.length} sections`) : err("GET /sections", `status=${r.status}`);

  // ─── 8. PARTS ───────────────────────────────────────────
  console.log("\n[8] PARTS");
  r = await request("GET", "/parts", { headers: auth });
  Array.isArray(r.body?.data) ? ok(`GET /parts → HTTP ${r.status}, ${r.body.data.length} parts`) : err("GET /parts", `status=${r.status}`);

  // ─── 9. SWAGGER ─────────────────────────────────────────
  console.log("\n[9] SWAGGER DOCS");
  r = await request("GET", "https://127.0.0.1:3010/api-docs/");
  r.status === 200 ? ok(`GET /api-docs/ → HTTP 200`) : err("GET /api-docs/", `expected 200, got ${r.status}`);

  // ─── SUMMARY ────────────────────────────────────────────
  const total = pass + fail;
  console.log("\n" + results.join("\n"));
  console.log("\n=====================================================");
  console.log(`  Results: ${pass}/${total} passed  |  ${fail} failed`);
  console.log("=====================================================");
  console.log(fail === 0 ? "  🎉 All tests PASSED!" : "  ⚠️  Some tests FAILED.");
  console.log("");
  process.exit(fail > 0 ? 1 : 0);
}

run();
