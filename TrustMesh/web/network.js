const icons = {
  network: "M12 7v4m-7 5v-5h14v5M9 2h6v5H9zM2 16h6v6H2zm14 0h6v6h-6z",
  studio:
    "M14 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-9M9 15l1-4 9-9 3 3-9 9z",
  quizzes: "M3 4v16M7 4v16M11 4v16M15 5l6 14",
  trust: "M12 2l9 4v5q0 7-9 11-9-4-9-11V6zM8 12l3 3 5-6",
  checks: "M8 3h8m-6 0v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M7 15h10",
  logout: "M10 3H4v18h6m-1-9h12m-5-5 5 5-5 5",
  expand: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  shrink: "M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2",
  stop: "M8 5v14m8-14v14",
  play: "M6 4l13 8-13 8z",
  spark: "M12 2Q12 12 2 12Q12 12 12 22Q12 12 22 12Q12 12 12 2Z",
};
function icon(id) {
  return (
    '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
    icons[id] +
    '"/></svg>'
  );
}
const palette = {
  Atlas: ["#66d6ff", "#3560ef", "#2939aa"],
  Scholar: ["#d6a4ff", "#9753eb", "#6434bb"],
  Nova: ["#ffd55f", "#fa8641", "#cd5024"],
  Quill: ["#fff18a", "#ffab27", "#c16b13"],
  Sentinel: ["#68f4cb", "#09b696", "#087779"],
  Sigma: ["#63ecfa", "#099abb", "#146998"],
  Mentor: ["#ffb9cb", "#ff6995", "#d54079"],
  Euler: ["#97e6ff", "#6289e8", "#3e56aa"],
};
let figure = 0;
function robot(name) {
  const [light, main, shade] = palette[name] || palette.Atlas,
    id = "bot" + figure++,
    fill = "url(#" + id + ")";
  const hat = {
    Atlas:
      '<path d="M60 33V16" stroke="#2749aa" stroke-width="5"/><circle cx="60" cy="13" r="8" fill="#ffbc32"/><circle cx="58" cy="10" r="3" fill="#fff4b5"/>',
    Scholar:
      '<path d="M20 17 60 3l40 14-40 15z" fill="#433382"/><path d="M36 20v12q23-7 48 0V20L60 27Z" fill="#6440b8"/><path d="M60 15 96 19V36" fill="none" stroke="#ffc451" stroke-width="3"/><circle cx="96" cy="37" r="4" fill="#ffc451"/>',
    Mentor:
      '<path d="M60 32Q28 33 32 7 54 6 60 27 64 5 87 6 88 28 60 32" fill="#32bc93"/><circle cx="60" cy="28" r="7" fill="#ffd76b"/>',
    Nova: '<path d="M38 30Q30 20 36 10L51 22 59 4 69 22 86 11 82 32Z" fill="#ff8b31"/><path d="M52 30 59 16 67 30" fill="#ffdc6d"/>',
    Quill: '<path d="M54 28Q63 1 91 6L77 16H85Q76 31 54 28" fill="#ec8320"/>',
    Sentinel:
      '<path d="M60 8 75 14Q74 29 60 35 46 29 45 14Z" fill="#087c80" stroke="#9affde" stroke-width="2"/><path d="m54 20 4 4 8-9" fill="none" stroke="white" stroke-width="3"/>',
  };
  return `<svg class="robot" viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="${id}" x1=".3" y1="0" x2=".65" y2="1"><stop stop-color="${light}"/><stop offset=".66" stop-color="${main}"/><stop offset="1" stop-color="${shade}"/></linearGradient></defs>
 <g fill="${fill}"><rect x="32" y="68" width="56" height="44" rx="22"/><ellipse cx="60" cy="91" rx="17" ry="14" fill="#ffffffcf"/><path d="m60 82 3 6 6 3-6 3-3 6-3-6-6-3 6-3Z" fill="${main}"/>
 <ellipse cx="24" cy="87" rx="9" ry="16" transform="rotate(32 24 87)"/><ellipse cx="96" cy="87" rx="9" ry="16" transform="rotate(-32 96 87)"/>
 <rect x="4" y="40" width="112" height="30" rx="13" fill="${shade}"/><rect x="12" y="22" width="96" height="62" rx="29"/>
 <path d="M24 40Q32 26 54 28" fill="none" stroke="#ffffff99" stroke-width="5" stroke-linecap="round"/>
 <rect x="20" y="34" width="80" height="43" rx="21" fill="#f7fcff"/><rect x="25" y="38" width="70" height="35" rx="17" fill="#172852"/>
 <path d="M34 47Q56 36 86 46Q55 44 32 61Z" fill="#ffffff14"/>
 ${hat[name] || ""}
 <g fill="white"><rect x="40" y="47" width="9" height="14" rx="5"/><rect x="71" y="47" width="9" height="14" rx="5"/></g>
 <path d="M55 60q5 6 10 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
 <g fill="#ff99ab"><ellipse cx="38" cy="63" rx="4" ry="2"/><ellipse cx="82" cy="63" rx="4" ry="2"/></g>
 </g></svg>`;
}
function avatar(n) {
  return '<span class="avatar">' + robot(n) + safe(n) + "</span>";
}
const roles = ["plan", "extract", "write", "verify", "coach"];
const titles = ["Planner", "Researcher", "Writer", "Verifier", "Coach"];
const hints = [
  "Chooses available agents by permissions, trust and completed jobs.",
  "Finds passages that match your topic and records their page numbers.",
  "Drafts questions and answers from the selected passages.",
  "Answers without seeing the writer’s key so the system can compare both answers.",
  "Adds a revision tip for each question before teacher review.",
];
const latestRun = () => state.runs.find((r) => r.options.document);
const unavailable = () =>
  state.paused ||
  state.cards.Atlas.stopped ||
  Object.values(state.preview).some((n) => !n);
function team(run) {
  return roles.map((role, i) =>
    i
      ? run
        ? state.jobs.find((j) => j.run === run.id && j.action === role)?.worker
        : state.preview[role]
      : "Atlas",
  );
}
function miniature() {
  const who = team();
  return (
    '<article class="panel book"><div class="sectionTitle"><h3>Next team</h3><button data-go="network">Explore →</button></div><div class="mini">' +
    who
      .map((n, i) =>
        n
          ? button(
              'data-agent="' + n + '"',
              robot(n) + n + "<small>" + titles[i] + "</small>",
            )
          : "<span>Unavailable</span>",
      )
      .join("") +
    '</div><div class="pad">' +
    (unavailable()
      ? "Resume the network or stopped agents to fill the required roles."
      : "Atlas assigns four workers. Review the evidence before releasing the assessment.") +
    "</div></article>"
  );
}
let step = -1,
  timer,
  historyRows = [],
  tour = false;
function stopReplay() {
  clearInterval(timer);
  timer = null;
  step = -1;
}
function showNetwork() {
  const run = latestRun(),
    who = team(run),
    running = run?.status === "Running";
  const events = state.events.filter((e) => e.run === run?.id).reverse();
  tour = !events.length && !run;
  historyRows = tour
    ? who.map((actor, i) => ({ actor, title: titles[i], reason: hints[i] }))
    : events;
  if (step >= historyRows.length || running) stopReplay();
  const replay = step >= 0,
    event = replay ? historyRows[step] : events.at(-1);
  const actor =
    who.find((n) => n && event?.title.startsWith(n + " selected")) ||
    event?.actor;
  const lit = replay || running;
  $("mapLabel").innerHTML =
    '<span class="pill ' +
    (state.paused ? "bad" : "") +
    '">' +
    (replay
      ? tour
        ? "Guided tour"
        : "Replay"
      : state.paused
        ? "Paused"
        : run
          ? "Assessment #" + run.id + " · " + run.status
          : "Team preview") +
    "</span>";
  const spokes = [
    "M50 48 Q33 48 21 24",
    "M50 48 Q67 48 79 24",
    "M50 48 Q33 48 21 69",
    "M50 48 Q67 48 79 69",
  ];
  $("graph").innerHTML =
    '<svg class="links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
    spokes
      .map(
        (d, i) =>
          '<path class="' +
          (lit && who[i + 1] === actor ? "current" : "") +
          '" d="' +
          d +
          '"/>',
      )
      .join("") +
    "</svg>" +
    who
      .map((n, i) => {
        const on = lit && n && actor === n,
          off = n && (state.cards[n].stopped || state.paused);
        return button(
          n
            ? 'data-agent="' +
                n +
                '" aria-label="Inspect ' +
                n +
                ", " +
                titles[i] +
                '"'
            : "disabled",
          (n ? robot(n) : '<span class="ghost">?</span>') +
            '<span class="badge"><b>' +
            (n || (run ? (running ? "Pending" : "Unassigned") : "Needed")) +
            "</b><small>" +
            titles[i] +
            "</small></span>",
          "bot b" + i + (on ? " current" : "") + (off ? " off" : ""),
        );
      })
      .join("");
  $("caption").textContent = replay
    ? event.title
    : state.paused
      ? "Resume to start a new assessment"
      : running
        ? event?.title || "Selecting agents…"
        : run
          ? "Select a character to inspect their work"
          : "Select an agent to see their role and trust";
  $("streamTitle").innerHTML =
    icon(replay ? "play" : "clock") +
    (replay ? (tour ? "Meet the team" : "Decision replay") : "Live activity");
  $("replay").hidden = replay || running || !historyRows.length;
  $("replay").textContent = tour ? "Take a tour" : "Replay";
  $("player").hidden = !replay;
  if (replay) {
    $("position").textContent = step + 1 + " / " + historyRows.length;
    $("prev").disabled = step === 0;
    $("next").disabled = step === historyRows.length - 1;
    $("play").textContent = timer ? "Pause" : "Play";
    $("events").innerHTML =
      '<div class="focus">' +
      (palette[actor] ? robot(actor) : icon("spark")) +
      "<h3>" +
      safe(actor || "Unavailable") +
      "</h3><b>" +
      safe(event.title) +
      "</b><p>" +
      safe(event.reason) +
      "</p></div>";
  } else {
    $("events").innerHTML =
      state.events.map(eventRow).join("") ||
      '<div class="empty"><div class="orbit">' +
        robot("Atlas") +
        '</div><h3>Ready when you are!</h3><p>Start an assessment to follow your agents’ decisions here.</p><button data-go="studio">Choose a chapter →</button></div>';
  }
  roster();
}
function roster() {
  if (!state) return;
  const who = team(latestRun());
  const cards = Object.values(state.cards),
    active = (c) => !state.paused && !c.stopped;
  $("count").textContent =
    cards.filter(active).length + " of " + cards.length + " available";
  $("cards").innerHTML =
    cards
      .filter(
        (c) =>
          [true, who.includes(c.name), active(c), !active(c)][
            $("filter").selectedIndex
          ],
      )
      .map((c) => {
        const i = who.indexOf(c.name);
        return button(
          'data-agent="' + c.name + '"',
          robot(c.name) +
            "<span><b>" +
            c.name +
            "</b><small>" +
            (i >= 0
              ? titles[i]
              : c.name === "Euler"
                ? "Safety tests"
                : c.role) +
            "</small></span><strong>" +
            (!active(c)
              ? "Stopped"
              : c.name === "Atlas"
                ? "Lead"
                : c.score + " pts") +
            "</strong>",
          "agent",
        );
      })
      .join("") || "<p>No agents match this filter.</p>";
}
function go(tab) {
  if (!$("network").hidden && tab !== "network") {
    stopReplay();
    if ($("land").classList.contains("wide")) $("expand").click();
  }
  document.querySelectorAll("nav button").forEach((t) => {
    const active = t.dataset.tab === tab;
    t.classList.toggle("selected", active);
    t.setAttribute("aria-current", active ? "page" : "false");
    $(t.dataset.tab).hidden = !active;
  });
  if (tab === "network" && state) showNetwork();
  window.scrollTo(0, 0);
}
function prepare() {
  document
    .querySelectorAll("nav button")
    .forEach((t) => t.insertAdjacentHTML("afterbegin", icon(t.dataset.tab)));
  $("logout").innerHTML = icon("logout");
  $("friends").innerHTML = robot("Scholar") + robot("Atlas") + robot("Nova");
  $("filter").onchange = roster;
  $("search").oninput = library;
  $("expand").innerHTML = icon("expand");
  $("expand").onclick = () => {
    const wide = $("land").classList.toggle("wide");
    $("expand").innerHTML = icon(wide ? "shrink" : "expand");
    $("expand").title = wide ? "Restore network" : "Expand network";
    $("expand").setAttribute("aria-label", $("expand").title);
  };
  document.addEventListener("keydown", (e) => {
    if (
      e.key === "Escape" &&
      !$("dialog").open &&
      $("land").classList.contains("wide")
    )
      $("expand").click();
  });
  $("exit").onclick = () => {
    stopReplay();
    showNetwork();
  };
  $("replay").onclick = () => {
    step = 0;
    showNetwork();
  };
  for (const id of ["prev", "next"])
    $(id).onclick = () => {
      clearInterval(timer);
      timer = null;
      step += id === "next" ? 1 : -1;
      showNetwork();
    };
  $("play").onclick = () => {
    if (timer) {
      clearInterval(timer);
      timer = null;
    } else {
      if (step === historyRows.length - 1) step = 0;
      timer = setInterval(() => {
        if (step < historyRows.length - 1) step++;
        if (step === historyRows.length - 1) {
          clearInterval(timer);
          timer = null;
        }
        showNetwork();
      }, 3000);
    }
    showNetwork();
  };
}
