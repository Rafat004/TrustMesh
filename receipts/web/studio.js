function assessmentRow(r) {
  const label =
    r.status === "Running"
      ? "Generating…"
      : r.status === "Review"
        ? "Review needed"
        : r.status;
  return (
    '<article class="item"><div><b>#' +
    r.id +
    " · " +
    safe(r.options.theme) +
    "</b><p>Grade " +
    r.options.grade +
    " · " +
    r.options.count +
    " questions · " +
    r.options.format +
    '</p><span class="tag ' +
    (["Stopped", "Held"].includes(label) ? "bad" : "") +
    '">' +
    label +
    "</span></div>" +
    button(
      'data-quiz="' + r.id + '"',
      r.result ? "View assessment" : "Details",
      r.result ? "primary" : "",
    ) +
    "</article>"
  );
}

function studioRender() {
  renderHistory();
  const current = state.runs[0],
    running = current?.status === "Running";
  const chosen = $("doc").value;
  $("doc").innerHTML =
    '<option value="">Saved documents</option>' +
    state.documents
      .map(
        (d) =>
          '<option value="' +
          d.id +
          '">' +
          safe(d.title) +
          " · " +
          d.count +
          " pp.</option>",
      )
      .join("");
  $("doc").value = chosen || state.documents[0]?.id || "";
  $("doc").onchange();
  $("generate").disabled = running || state.paused || state.cards.Atlas.stopped;
  $("generate").textContent = running
    ? "Working…"
    : state.paused
      ? "Paused"
      : "Generate assessment →";
  $("progress").innerHTML = current ? quizRow(current) : "";
  const jobs = state.jobs.filter((j) => j.run === current?.id).reverse();
  const latest = state.events.find((e) => e.run === current?.id);
  const steps =
    current && !current.options.document
      ? ["write", "solve", ...(current.options.peer ? ["review"] : [])]
      : ["extract", "write", "verify", "coach"];
  const names = {
    extract: "Research",
    write: "Writer",
    solve: "Solver",
    review: "Peer",
    verify: "Verifier",
    coach: "Coach",
  };
  const nodes = ["plan", ...steps].map((act, i) => {
    const j = jobs.filter((j) => j.action === act).at(-1);
    const n = i ? j?.worker : "Atlas";
    const caption = i ? names[act] : "Planner";
    const active =
      running &&
      n &&
      (latest?.actor === n || latest?.title.startsWith(n + " selected"));
    return (
      '<div class="node ' +
      (active ? "pulse" : "") +
      '">' +
      (n
        ? button('data-agent="' + n + '"', avatar(n))
        : '<span class="ghost">?</span>') +
      "<small>" +
      caption +
      "</small></div>"
    );
  });
  $("graph").innerHTML =
    '<div class="chain">' +
    nodes.join("") +
    '</div><div class="netcaption">' +
    (running
      ? safe(latest?.title || "Planning")
      : current
        ? "Quiz " + current.id + " · " + current.status
        : "Atlas will choose the team when you start.") +
    "</div>";
  $("feed").innerHTML =
    state.events.map(eventRow).join("") ||
    '<div class="empty"><b>Ready to assemble your team</b><p>Choose a chapter, then generate a quiz. Watch each decision here, including any drafts that need revision.</p></div>';
}
function trouble(e) {
  $("notice").textContent = e.message;
  window.scrollTo(0, 0);
}
$("doc").onchange = () => {
  $("doclink").innerHTML = $("doc").value
    ? button('id="previewDoc"', "Read extracted pages ↗")
    : "";
};
async function importPDF(file) {
  $("notice").textContent = "";
  $("doclink").textContent = "Reading chapter…";
  try {
    let result;
    if (file) {
      if (file.size > 10485760) throw Error("Choose a PDF of 10 MB or less.");
      const r = await fetch(
        "/api/documents?title=" + encodeURIComponent(file.name),
        {
          method: "POST",
          body: file,
          headers: {
            "X-Receipts": "teacher",
            "Content-Type": "application/pdf",
          },
        },
      );
      result = await r.json();
      if (!r.ok) throw Error(result.detail);
    } else result = await api("sample", {});
    await refresh();
    if (!state.documents.some((d) => d.id === result.id)) await refresh();
    $("doc").value = result.id;
    $("doc").onchange();
  } catch (e) {
    $("doc").onchange();
    trouble(e);
  }
}
$("useSample").onclick = () => importPDF();
$("pdf").onchange = (e) => {
  if (e.target.files.length) importPDF(e.target.files[0]);
  e.target.value = "";
};
$("drop").ondragover = (e) => e.preventDefault();
$("drop").ondrop = (e) => {
  e.preventDefault();
  if (e.dataTransfer.files.length) importPDF(e.dataTransfer.files[0]);
};
$("maths").onclick = () => document.querySelector("[data-tab=network]").click();
function distribution() {
  $("medium").value = +$("num").value - $("easy").value - $("hard").value;
}
$("easy").oninput = $("hard").oninput = distribution;
$("num").oninput = () => {
  const n = +$("num").value;
  $("easy").value = Math.round(n * 0.4);
  $("hard").value = Math.round(n * 0.2);
  distribution();
};
$("generate").onclick = async () => {
  $("notice").textContent = "";
  const data = {
    document: $("doc").value,
    focus: $("focus").value.trim(),
    format: $("format").value,
    grade: +$("grade").value,
    count: +$("num").value,
    easy: +$("easy").value,
    hard: +$("hard").value,
  };
  try {
    if (!data.document)
      throw Error("Choose a PDF or select Use sample chapter.");
    if (
      ![data.grade, data.count, data.easy, data.hard].every(Number.isInteger) ||
      data.grade < 3 ||
      data.grade > 12 ||
      data.count < 1 ||
      data.count > 10 ||
      Math.min(data.easy, data.hard, +$("medium").value) < 0
    )
      throw Error(
        "Choose grade 3–12 and 1–10 questions. Difficulty counts must fit the total.",
      );
    $("generate").disabled = true;
    await api("assessment", data);
    await refresh();
    if (innerWidth < 850) $("graph").scrollIntoView({ behavior: "smooth" });
  } catch (e) {
    $("generate").disabled = false;
    trouble(e);
  }
};
$("doclink").onclick = async () => {
  try {
    const d = await api("documents/" + $("doc").value);
    openDetails(
      "<h2>" +
        safe(d.title) +
        "</h2>" +
        d.pages
          .map(
            (p, i) =>
              "<details><summary>Page " +
              (i + 1) +
              "</summary><p>" +
              safe(p) +
              "</p></details>",
          )
          .join(""),
    );
  } catch (e) {
    trouble(e);
  }
};
async function showAssessment(r) {
  try {
    const doc = await api("documents/" + r.options.document);
    const links =
      r.status === "Verified"
        ? ["student", "teacher", "evidence", "json"]
            .map(
              (k, i) =>
                '<a href="/api/export/' +
                r.id +
                "/" +
                k +
                '">' +
                ["Student PDF", "Answer key", "Evidence PDF", "JSON"][i] +
                "</a>",
            )
            .join("")
        : "";
    const items = r.result
      .map((q, i) => {
        const page = doc.pages[q.page - 1],
          pos = page.indexOf(q.quote);
        const source =
          pos < 0
            ? "Citation unavailable"
            : safe(page.slice(0, pos)) +
              "<mark>" +
              safe(q.quote) +
              "</mark>" +
              safe(page.slice(pos + q.quote.length));
        const options = q.choices
          .map((c) => "<li>" + safe(c) + "</li>")
          .join("");
        return (
          '<article class="question"><div class="eyebrow">Item ' +
          (i + 1) +
          " · " +
          q.difficulty +
          " target</div><h3>" +
          safe(q.text) +
          '</h3><ol type="A">' +
          options +
          "</ol>" +
          "<details " +
          (r.status === "Review" ? "open" : "") +
          "><summary>Answer & evidence · Page " +
          q.page +
          "</summary><p><b>" +
          safe(q.key) +
          "</b> · " +
          safe(q.explanation) +
          "</p>" +
          "<blockquote>" +
          safe(q.quote) +
          '</blockquote><div class="passport">' +
          q.writer +
          (q.writer_model ? " (" + safe(q.writer_model) + ")" : "") +
          " wrote it · " +
          q.verifier +
          (q.verifier_model ? " (" + safe(q.verifier_model) + ")" : "") +
          " answered “" +
          safe(q.blind) +
          "” without the key · " +
          q.attempts +
          " draft(s)</div>" +
          "<details><summary>Full source page</summary><p>" +
          source +
          "</p></details><p>" +
          safe(r.options.tips[i]) +
          "</p></details></article>"
        );
      })
      .join("");
    const controls =
      r.status === "Review"
        ? '<div class="row"><button class="primary" id="approve">Approve & release</button><button id="decline">Decline draft</button></div>'
        : "";
    openDetails(
      '<div class="eyebrow">Assessment ' +
        r.id +
        " · Grade " +
        r.options.grade +
        " · " +
        r.status +
        "</div><h2>" +
        safe(doc.title) +
        '</h2><div class="exports">' +
        links +
        "</div><p>The citation and blind answer matched. Both passes can still be wrong. Check the wording and explanation before release.</p>" +
        (r.options.requests
          ? "<p>" +
            r.options.requests +
            " OpenRouter requests · " +
            r.options.tokens +
            " reported tokens</p>"
          : "") +
        items +
        controls +
        "<details><summary>Decision history</summary>" +
        state.events
          .filter((e) => e.run === r.id)
          .reverse()
          .map(eventRow)
          .join("") +
        "</details>",
    );
    if (controls)
      for (const action of ["approve", "decline"])
        $(action).onclick = async () => {
          try {
            await api("decision/" + r.id + "/" + action, {});
            $("dialog").close();
            await refresh();
            const updated = state.runs.find((q) => q.id === r.id);
            if (updated?.status === "Verified") showAssessment(updated);
          } catch (e) {
            $("dialog").close();
            trouble(e);
          }
        };
  } catch (e) {
    trouble(e);
  }
}
function renderHistory() {
  const actor = $("actor"),
    old = actor.value;
  actor.innerHTML = [
    "All",
    ...Object.keys(state.cards),
    "Teacher",
    "Hub",
    "Referee",
  ]
    .map((a) => "<option>" + a + "</option>")
    .join("");
  actor.value = old || "All";
  actor.onchange = () => {
    $("audit").innerHTML =
      state.events
        .filter((e) => actor.value === "All" || actor.value === e.actor)
        .map(eventRow)
        .join("") || '<p class="empty">No decisions yet.</p>';
  };
  actor.onchange();
  $("scores").innerHTML =
    Object.values(state.cards)
      .filter((c) => c.role !== "Planner")
      .sort((a, b) => b.score - a.score)
      .map(
        (c) =>
          '<button class="score" data-agent="' +
          c.name +
          '">' +
          avatar(c.name) +
          '<span class="scale"><i style="width:' +
          c.score +
          '%"></i></span><b>' +
          c.score +
          "</b><small>" +
          c.jobs +
          " jobs</small></button>",
      )
      .join("") +
    "<p>Open a worker to trace their points. Direct work can fund peer credit. Recalled endorsements and exam points cannot.</p>" +
    (state.usage.length
      ? "<details><summary>Recent OpenRouter requests · " +
        state.usage.length +
        "</summary>" +
        state.usage
          .map(
            (u) =>
              "<p>#" +
              u.run +
              " · " +
              u.role +
              " · " +
              safe(u.model) +
              " · " +
              u.tokens +
              " reported tokens</p>",
          )
          .join("") +
        "</details>"
      : "");
  $("ledger").innerHTML =
    state.receipts
      .slice()
      .reverse()
      .map(
        (r) =>
          "<p><b>" +
          safe(r.contract) +
          "</b> · " +
          r.buyer +
          " → " +
          r.worker +
          "</p>",
      )
      .join("") ||
    "<p>No earned receipts yet. Generate an assessment and release it after review.</p>";
  $("books").innerHTML =
    state.documents
      .map(
        (d) =>
          '<button data-source="' +
          d.id +
          '">' +
          safe(d.title) +
          " · " +
          d.count +
          " pp. ↗</button>",
      )
      .join("") || "<p>Use the sample or upload a chapter under Create.</p>";
  $("books")
    .querySelectorAll("button")
    .forEach(
      (b) =>
        (b.onclick = () => {
          $("doc").value = b.dataset.source;
          $("doc").onchange();
          document.querySelector("[data-tab=studio]").click();
          $("doclink").click();
        }),
    );
}
if (state) studioRender();
