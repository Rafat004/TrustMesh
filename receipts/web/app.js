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
const colors = {
  Scholar: ["#dfefff", "#3266be"],
  Sentinel: ["#c2f5df", "#126849"],
  Mentor: ["#ffedd9", "#ac4c14"],
  Atlas: ["#dae1ff", "#4555da"],
  Quill: ["#ffead2", "#b66114"],
  Nova: ["#f0deff", "#8a44bd"],
  Euler: ["#d0f4eb", "#0b8275"],
  Sigma: ["#ffe0e9", "#bf426c"],
};
function avatar(n) {
  const [bg, fg] = colors[n];
  const i = Object.keys(colors).indexOf(n) % 5;
  return `<span class="avatar"><svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="12" fill="${bg}"/><path d="M20 7v6" stroke="${fg}" stroke-width="2"/><circle cx="20" cy="8" r="2" fill="${fg}"/><rect x="7" y="12" width="26" height="19" rx="${[6, 3, 10, 8, 5][i]}" fill="${fg}"/><path d="M15 19v4m10-4v4" stroke="white" stroke-linecap="round" stroke-width="3"/><path d="M17 27h6" stroke="white" stroke-width="1.4"/></svg>${n}</span>`;
}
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
  return `<div class="event"><i class="dot"></i><small><time>${stamp(e.stamp)}</time>${safe(e.actor)} · ${e.run ? "Quiz " + e.run : "Network"}</small><b>${safe(e.title)}</b><p>${safe(e.reason)}</p></div>`;
}
function quizRow(r) {
  if (r.options.document) return assessmentRow(r);
  const job = state.jobs.find((j) => j.run === r.id && j.status === "Open");
  return `<article class="item"><div><b>#${r.id} · ${safe(r.options.theme)} quiz</b><p>${new Date(r.created * 1000).toLocaleString()} · ${r.options.model ? "AI rewrite" : "Offline"}${r.options.peer ? " · Peer review" : ""}</p>${r.status === "Running" ? "<p>" + safe(job ? "Assigned to " + job.worker : "Finding partners") + "</p>" : ""}</div><span class="tag ${["Held", "Stopped"].includes(r.status) ? "bad" : ""}">${safe(r.status)}</span>${button('data-quiz="' + r.id + '"', r.result ? "View quiz" : "Details")}</article>`;
}
function render() {
  const cards = Object.values(state.cards),
    current = state.runs[0],
    running = current?.status === "Running";
  const active = cards.filter((c) => !c.stopped && !state.paused).length;
  $("connection").textContent = state.paused
    ? "Paused"
    : state.hosted
      ? "Online"
      : "Local hub";
  $("logout").hidden = !state.hosted;
  const remote = state.provider === "openrouter";
  $("provider").textContent = remote ? "OpenRouter" : "Local AI";
  $("engine").textContent = remote ? "Free models only" : "Qwen 3 · 4B";
  $("privacy").textContent = remote
    ? "Generating sends selected passages and instructions to OpenRouter and its model providers. Use fictional material only."
    : "Text stays on this computer. Review the wording before sharing.";
  $("connection").className = "pill" + (state.paused ? " bad" : "");
  $("pause").textContent = state.paused ? "Resume all" : "Stop all";
  $("pause").disabled = false;
  $("start").disabled = running || state.paused || state.cards.Atlas.stopped;
  $("start").textContent = running
    ? "Working…"
    : state.paused
      ? "Paused"
      : "Run quiz  →";
  $("modelLabel").hidden = !state.model;
  $("count").textContent = active + " of " + cards.length + " active";
  $("totals").textContent =
    state.receipts.length +
    " verified receipts  ·  " +
    state.faults.length +
    " confirmed faults";
  $("run").innerHTML = current ? quizRow(current) : "";
  $("library").innerHTML =
    state.runs.map(quizRow).join("") ||
    '<article class="item">No quizzes yet. Start a quiz from Network.</article>';
  $("cards").innerHTML =
    '<div class="colhead"><span>Agent</span><span>Role</span><span class="owner">Owner</span><span>Trust</span></div>' +
    cards
      .map((c) =>
        button(
          'data-agent="' + c.name + '"',
          avatar(c.name) +
            "<span>" +
            c.role +
            '</span><span class="owner">' +
            c.owner +
            "</span><strong>" +
            (c.stopped || state.paused
              ? "Stopped"
              : c.name === "Atlas"
                ? "—"
                : c.score) +
            '</strong><span class="arrow">›</span>',
          "agent",
        ),
      )
      .join("");
  $("events").innerHTML =
    state.events.map(eventRow).join("") ||
    [
      [
        "Hub ready",
        "Eight agent identities registered. Select a profile to see permissions.",
      ],
      [
        "Assessments complete",
        "Writers and solvers earn starting credit from a maths assessment.",
      ],
      [
        "Waiting for a quiz",
        "Pick a theme and run a quiz. Selection reasons and receipts will appear here.",
      ],
    ]
      .map(
        ([a, b]) =>
          '<div class="event"><i class="dot"></i><b>' +
          a +
          "</b><p>" +
          b +
          "</p></div>",
      )
      .join("");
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
      render();
      if (window.studioRender) studioRender();
    }
  } catch (e) {
    last = "";
    $("connection").textContent = "Offline";
    $("start").disabled = true;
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
      `<h2>${c.role} · ${c.owner}</h2><p>${c.skill} · ${c.permissions.join(" / ")}</p>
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
          : "<p>Ready to run in isolation</p>") +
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
  if (d.tab) {
    document.querySelectorAll("nav button").forEach((t) => {
      t.classList.toggle("selected", t === b);
      $(t.dataset.tab).hidden = t !== b;
    });
    return;
  }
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
    } else if (b.id === "start") {
      await api("quiz", {
        theme: $("theme").value,
        peer: $("peer").checked,
        model: $("model").checked,
      });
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
$("signin").onsubmit = async (e) => {
  e.preventDefault();
  try {
    await api("login", {
      email: $("email").value,
      password: $("password").value,
    });
    location.reload();
  } catch (error) {
    $("authError").textContent = error.message;
  } finally {
    $("password").value = "";
  }
};
$("logout").onclick = async () => {
  await api("logout", {});
  location.reload();
};
renderCases();
refresh();
setInterval(() => {
  if (!document.hidden) refresh();
}, 2000);
