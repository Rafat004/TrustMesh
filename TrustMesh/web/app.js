const $ = (id) => document.getElementById(id);
const safe = (v) =>
  String(v)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const stamp = (t) =>
  new Date(t * 1000).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
let state,
  last = "",
  busy = false;
const cases = {
  impersonation: "Impersonation",
  "fake-reviews": "Fake reviews",
  "bad-work": "Bad work & recall",
};
const results = {};
async function api(path, body) {
  const r = await fetch(
    "/api/" + path,
    body
      ? {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Receipts": "teacher",
          },
          body: JSON.stringify(body),
        }
      : {},
  );
  const data = await r.json();
  if (r.status === 401 && path !== "login") {
    if (state) location.reload();
    if (!$("auth").open) $("auth").showModal();
  }
  if (!r.ok) throw Error(data.detail || "Service unavailable");
  return data;
}
function button(attr, label, cls = "") {
  return `<button class="${cls}" ${attr}>${label}</button>`;
}
function eventRow(e) {
  return `<div class="event">${palette[e.actor] ? robot(e.actor) : icon("spark")}<small><time>${stamp(e.stamp)}</time>${safe(e.actor)} · ${e.run ? "Run " + e.run : "Network"}</small><b>${safe(e.title)}</b><p>${safe(e.reason)}</p></div>`;
}
function quizRow(r) {
  if (r.options.document) return assessmentRow(r);
  const job = state.jobs.find((j) => j.run === r.id && j.status === "Open");
  return `<article class="item"><div><b>#${r.id} · ${safe(r.options.theme)} quiz</b><p>${new Date(r.created * 1000).toLocaleString()} · ${r.options.model ? "AI rewrite" : "Offline"}${r.options.peer ? " · Peer review" : ""}</p>${r.status === "Running" ? "<p>" + safe(job ? "Assigned to " + job.worker : "Finding partners") + "</p>" : ""}</div><span class="tag ${["Held", "Stopped"].includes(r.status) ? "bad" : ""}">${safe(r.status)}</span>${button('data-quiz="' + r.id + '"', r.result ? "View quiz" : "Details")}</article>`;
}
function render() {
  const current = latestRun();
  $("connection").textContent = state.paused
    ? "Paused"
    : state.hosted
      ? "Online"
      : "Local hub";
  $("logout").hidden = !state.hosted;
  $("demoInfo").hidden = !state.demo;
  if (state.demo && !state.paused) $("connection").textContent = "Demo";
  const remote = state.provider === "openrouter";
  $("provider").textContent = remote ? "OpenRouter" : "Local AI";
  $("engine").textContent = remote ? "Free models only" : "Qwen 3 · 4B";
  $("privacy").textContent = remote
    ? "Generating sends selected passages and instructions to OpenRouter and its model providers. Use fictional material only."
    : "Text stays on this computer. Review the wording before sharing.";
  $("connection").className = "pill" + (state.paused ? " bad" : "");
  $("pause").innerHTML =
    icon(state.paused ? "play" : "stop") +
    (state.paused ? "Resume all" : "Stop all");
  $("pause").disabled = false;
  $("paused").hidden = !state.paused;
  $("totals").textContent =
    state.receipts.length +
    " verified receipts · " +
    state.faults.length +
    " confirmed faults";
  $("run").innerHTML = current ? assessmentRow(current) : "";
  library();
  showNetwork();
}
function library() {
  if (!state) return;
  const q = $("search").value.trim().toLowerCase();
  $("library").innerHTML =
    state.runs
      .filter((r) =>
        (r.options.theme + " " + r.status + " #" + r.id)
          .toLowerCase()
          .includes(q),
      )
      .map(quizRow)
      .join("") ||
    '<article class="item">' +
      (q
        ? "No matching assessments."
        : 'No assessments yet. <button data-go="studio">Create one →</button>') +
      "</article>";
}
let seq = 0;
async function refresh() {
  if ($("auth").open) return;
  const id = ++seq;
  try {
    const data = await api("state");
    if (id !== seq) return;
    const json = JSON.stringify(data);
    if (json !== last) {
      last = json;
      state = data;
      if ($("notice").textContent === "Connection lost. Retrying…")
        $("notice").textContent = "";
      render();
      if (window.studioRender) studioRender();
    }
  } catch (e) {
    last = "";
    $("connection").textContent = "Offline";
    $("notice").textContent = "Connection lost. Retrying…";
    $("generate").disabled = true;
    $("pause").disabled = true;
  }
}
function openDetails(html) {
  $("details").innerHTML = html;
  $("dialog").showModal();
  $("dialog").scrollTop = 0;
}
function profile(n) {
  const c = state.cards[n],
    receipts = state.receipts.filter((r) => r.worker === n || r.buyer === n);
  openDetails(
    avatar(n) +
      `<h2>${c.role} · ${c.owner}</h2><p>${{ Quill: "Question writing", Nova: "Question writing", Sigma: "Independent reading", Euler: "Safety Lab calibration" }[n] || c.skill} · ${c.permissions.join(" / ")}</p>
 <p>Identity · ${c.id.slice(0, 18)}…</p>` +
      (n === "Atlas"
        ? "<p>Approved coordinator. Excluded from worker rankings.</p>"
        : `<div class="stats">${[
            ["Trust", c.score],
            ["Exam", c.exam],
            ["Direct", c.direct],
            ["Peer", c.bonus],
            ["Faults", c.faults],
          ]
            .map(([k, v]) => "<div>" + k + "<strong>" + v + "</strong></div>")
            .join(
              "",
            )}</div><p>Direct jobs earn 10 each up to 30. A sponsor shares only direct credit. Each confirmed fault halves the total.</p><p>${Object.entries(
            c.sponsors,
          )
            .map(([a, v]) => a + " contributed " + v)
            .join(" · ")}</p>`) +
      button(
        'data-toggle="' + n + '"',
        c.stopped ? "Resume agent" : "Stop agent",
        c.stopped ? "primary" : "danger",
      ) +
      "<h2>Assignments</h2>" +
      (state.jobs
        .filter((j) => j.worker === n || j.buyer === n)
        .slice(0, 10)
        .map(
          (j) =>
            "<p>#" +
            j.run +
            " · " +
            safe(j.buyer) +
            " → " +
            safe(j.worker) +
            " · " +
            safe(j.action) +
            " · " +
            safe(j.status) +
            "</p>",
        )
        .join("") || "<p>No assignments yet.</p>") +
      "<h2>Work receipts</h2>" +
      (receipts
        .map(
          (r) =>
            "<p>" +
            safe(r.contract) +
            " · " +
            r.buyer +
            " → " +
            r.worker +
            "</p>",
        )
        .join("") || "<p>No completed jobs yet.</p>"),
  );
}
function showQuiz(id) {
  const r = state.runs.find((q) => q.id === id);
  if (r.options.document && r.result) return showAssessment(r);
  if (r.options.document)
    return openDetails(
      "<h2>" +
        safe(r.options.theme) +
        "</h2><p>" +
        safe(r.status) +
        "</p>" +
        state.events
          .filter((e) => e.run === id)
          .map(eventRow)
          .join(""),
    );
  const history = state.events
    .filter((e) => e.run === id)
    .reverse()
    .map(eventRow)
    .join("");
  openDetails(
    '<div class="eyebrow">Quiz ' +
      id +
      " · " +
      r.status +
      "</div><h2>" +
      safe(r.options.theme) +
      " equations</h2>" +
      (r.result
        ? "<ol>" +
          r.result.map((q) => "<li>" + safe(q.text) + "</li>").join("") +
          "</ol><details><summary>Teacher answer key</summary><ol>" +
          r.result
            .map(
              ({ q, key }) =>
                "<li>" +
                q[0] +
                "x + " +
                q[1] +
                " = " +
                q[2] +
                " · x = " +
                key +
                "</li>",
            )
            .join("") +
          '</ol></details><div class="row">' +
          button('data-download="' + id + '"', "Download with key", "primary") +
          button('id="print"', "Print") +
          "</div>"
        : "") +
      "<details " +
      (!r.result ? "open" : "") +
      "><summary>Decision history</summary>" +
      (history || "<p>Recent history unavailable.</p>") +
      "</details>",
  );
}
function download(id) {
  const r = state.runs.find((q) => q.id === id);
  const text =
    r.options.theme +
    " · Quiz " +
    id +
    "\n\n" +
    r.result.map((q, i) => i + 1 + ". " + q.text).join("\n\n") +
    "\n\nTeacher key\n" +
    r.result.map((q, i) => i + 1 + ". " + q.key).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([text], { type: "text/plain;charset=utf-8" }),
  );
  a.download = "quiz-" + id + ".txt";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function renderCases() {
  $("cases").innerHTML = Object.entries(cases)
    .map(([key, title]) => {
      const r = results[key];
      return (
        '<article class="item"><div><h3>' +
        title +
        "</h3>" +
        (r
          ? "<p>" +
            safe(r.tried) +
            "</p><p>" +
            safe(r.response) +
            "</p><b>Echo · " +
            r.before +
            " → " +
            r.after +
            '</b> <span class="tag">' +
            (r.passed ? "Passed" : "Review") +
            "</span>" +
            (r.timeline
              ? "<details><summary>Two-quiz timeline</summary>" +
                r.timeline.map(eventRow).join("") +
                "</details>"
              : "")
          : "<p>" +
            {
              impersonation: "See how a mismatched identity is rejected.",
              "fake-reviews":
                "Can 1,000 unearned endorsements inflate a score?",
              "bad-work":
                "Track a wrong answer and the withdrawal of peer credit.",
            }[key] +
            "</p>") +
        "</div>" +
        button('data-case="' + key + '"', r ? "Run again" : "Run check") +
        "</article>"
      );
    })
    .join("");
}
document.addEventListener("click", async (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const d = b.dataset;
  if (d.tab || d.go) return go(d.tab || d.go);
  if (b.hasAttribute("data-resume")) return $("pause").click();
  if (
    !d.case &&
    !d.toggle &&
    !["pause", "close", "print"].includes(b.id) &&
    !d.download &&
    !d.quiz &&
    !d.agent
  )
    return;
  if (b.id === "close") return $("dialog").close();
  if (b.id === "print") return window.print();
  if (d.download) return download(+d.download);
  if (d.quiz) return showQuiz(+d.quiz);
  if (d.agent) return profile(d.agent);
  if (busy) return;
  busy = true;
  $("notice").textContent = "";
  try {
    if (d.case) {
      b.textContent = "Running…";
      for (const key of d.case === "all" ? Object.keys(cases) : [d.case])
        results[key] = await api("case/" + key, {});
      renderCases();
    } else if (b.id === "pause" || d.toggle) {
      const name = d.toggle || "All",
        resume = d.toggle ? state.cards[name].stopped : state.paused;
      $("dialog").close();
      await api("control/" + name + "/" + (resume ? "resume" : "stop"), {});
    }
    await refresh();
  } catch (error) {
    $("notice").textContent = error.message;
  } finally {
    busy = false;
    if (d.case) {
      renderCases();
      if (d.case === "all") b.textContent = "Run all checks";
    }
  }
});
$("auth").oncancel = (e) => e.preventDefault();
$("reveal").onclick = () => {
  const show = $("password").type === "password";
  $("password").type = show ? "text" : "password";
  $("reveal").textContent = show ? "Hide" : "Show";
  $("reveal").setAttribute(
    "aria-label",
    show ? "Hide password" : "Show password",
  );
};
$("mode").onclick = () => {
  const demo = !$("privateFields").hidden;
  $("privateFields").hidden = demo;
  $("password").value = "";
  $("password").disabled = demo;
  $("password").required = !demo;
  if ($("password").type === "text") $("reveal").click();
  $("welcomeTitle").textContent = demo ? "Try TrustMesh" : "Welcome back!";
  $("welcomeText").textContent = demo
    ? "Open a fresh, one-hour demo. No password or email verification needed."
    : "Sign in to your saved classroom.";
  $("email").autocomplete = demo ? "off" : "username";
  $("email").value = demo ? "teacher@gmail.com" : "";
  $("emailLabel").textContent = demo ? "Demo email" : "Email";
  $("authError").textContent = "";
  $("signin").querySelector("[type=submit]").textContent = demo
    ? "Open demo"
    : "Sign in";
  $("mode").textContent = demo ? "Private teacher sign-in" : "Back to demo";
  $("email").focus();
};
$("signin").onsubmit = async (e) => {
  e.preventDefault();
  const submit = $("signin").querySelector("[type=submit]");
  if (submit.disabled) return;
  const demo = $("privateFields").hidden;
  submit.disabled = $("mode").disabled = true;
  submit.textContent = demo ? "Opening demo…" : "Signing in…";
  $("authError").textContent = "";
  try {
    const email = $("email").value.trim();
    if (demo) await api("demo", { email });
    else await api("login", { email, password: $("password").value });
    location.reload();
  } catch (error) {
    $("authError").textContent = error.message;
  } finally {
    $("password").value = "";
    if ($("password").type === "text") $("reveal").click();
    submit.disabled = $("mode").disabled = false;
    submit.textContent = demo ? "Open demo" : "Sign in";
  }
};
$("logout").onclick = async () => {
  await api("logout", {});
  location.reload();
};
prepare();
renderCases();
async function poll() {
  if (!document.hidden) await refresh();
  setTimeout(poll, 2000);
}
poll();
