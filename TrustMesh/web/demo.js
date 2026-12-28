/* Motion design reference and timeline helper credit: Bang Motion
https://github.com/bangtutorial/bang-motion
MIT License

Copyright (c) 2026 Bang Tutorial

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/
// TrustMesh • A question of trust. All drawing and hit testing use the same clock.
(() => {
  const $ = (id) => document.getElementById(id),
    canvas = document.querySelector("canvas"),
    g = canvas.getContext("2d"),
    W = 1280,
    H = 720,
    D = 150;
  const chapters = [
    [0, "The team"],
    [20, "One question"],
    [60, "Impersonation"],
    [85, "Fake reviews"],
    [105, "Bad work"],
    [135, "Results"],
  ];
  const lines = [
    "Can a teacher trust a question written by AI?",
    "Let’s turn a chapter about Luma Island into an assessment.",
    "Atlas checks which agents have permission to do each job.",
    "Fewer faults come first. Then trust helps Atlas choose.",
    "Scholar finds a passage on page one about collecting rain.",
    "A mesh screen keeps leaves away from the narrow drain.",
    "Nova writes a question. Sigma gets it without the answer key.",
    "Sigma reads the passage. Both answers match the source.",
    "Mentor adds a study tip. The team still has zero new points.",
    "The teacher checks the quote and can stop the team.",
    "Approval releases the assessment and records four verified jobs.",
    "Each worker earns ten points, up to thirty from direct jobs.",
    "Now Echo joins three separate tests in the Safety Lab.",
    "Echo sends a document that claims Quill wrote it.",
    "The signature does not match Quill’s registered identity.",
    "The network rejects the document. Nobody earns credit.",
    "Both scores stay at ten. The claim cannot prove who acted.",
    "Next, a thousand fictional accounts endorse Echo.",
    "None has earned credit by completing jobs for Atlas.",
    "Only direct credit can fund endorsements. Borrowed points stop here.",
    "A thousand endorsements add zero points. Echo stays at ten.",
    "In the last test, Echo hires Sigma for a peer check.",
    "That job succeeds. Both agents now have twenty points.",
    "Then Echo signs a wrong answer. The correct value is twenty-one.",
    "The referee confirms the fault. Echo loses half its score.",
    "Trust Recall removes Echo’s endorsement. Sigma loses ten bonus points.",
    "Atlas picks Nova to replace Echo. The new work passes.",
    "All three checks passed. You can repeat them in Safety Lab.",
    "On real textbook questions, disagreement holds the draft without punishment.",
    "Explore the agents, check the evidence, and make the final decision.",
  ];
  const roles = {
    Atlas: [
      "Planner",
      "Checks permissions and ownership, then hires the team.",
    ],
    Scholar: ["Researcher", "Finds passages and keeps their page numbers."],
    Nova: [
      "Writer",
      "Drafts source-based questions and supplies the proposed key.",
    ],
    Sigma: [
      "Verifier",
      "Reads without seeing the key. In the last test, Sigma reviews work for Echo.",
    ],
    Mentor: ["Coach", "Adds a revision prompt that points back to the source."],
    Echo: [
      "Test agent",
      "A fictional guest used only in isolated Safety Lab tests.",
    ],
    Quill: [
      "Writer",
      "The first test checks whether a document really belongs to Quill.",
    ],
  };
  palette.Echo = ["#ff9885", "#ed465f", "#9c264d"];
  const ink = "#172952",
    blue = "#354ff4",
    teal = "#047769",
    red = "#c33052",
    white = "#ffffff",
    muted = "#4a6184",
    mint = "#65f2d2";
  const { sin, cos, PI } = Math,
    clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v),
    lerp = (a, b, p) => a + (b - a) * p;
  const smooth = (v) => ((v = clamp(v)), v * v * (3 - 2 * v));
  let t = 0,
    hits = [],
    hover = "",
    bit = -1,
    part = -1,
    playing = true,
    rate = 1,
    voice = false,
    inspect = false,
    prior = true;
  const u = (start, len = 1) => clamp((t - start) / len),
    ease = (s, d) => smooth(u(s, d));
  function pop(s, d = 0.65) {
    const v = u(s, d) - 1;
    return 1 + 2.6 * v * v * v + 1.6 * v * v;
  }
  function group(x, y, z, rot, draw) {
    if (z < 0.001) return;
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    g.scale(z, z);
    draw();
    g.restore();
  }
  function fade(a, f) {
    if (a <= 0) return;
    g.save();
    g.globalAlpha *= clamp(a);
    f();
    g.restore();
  }
  function box(x, y, w, h, c, r = 18, line = "", sw = 2) {
    if (w <= 0 || h <= 0) return;
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fillStyle = c;
    g.fill();
    if (line) {
      g.lineWidth = sw;
      g.strokeStyle = line;
      g.stroke();
    }
  }
  function dot(x, y, r, c) {
    if (r <= 0) return;
    g.fillStyle = c;
    g.beginPath();
    g.arc(x, y, r, 0, PI * 2);
    g.fill();
  }
  function type(
    s,
    x,
    y,
    size,
    c = ink,
    weight = 900,
    max = 1150,
    align = "center",
  ) {
    g.font = weight + " " + size + "px Nunito, sans-serif";
    g.fillStyle = c;
    g.textAlign = align;
    g.textBaseline = "middle";
    g.fillText(String(s), x, y, max);
  }
  function panel(x, y, w, h) {
    box(x - w / 2, y - h / 2 + 9, w, h, "#4155b62b", 30);
    box(x - w / 2, y - h / 2, w, h, "#ffffffed", 30, white, 3);
  }
  function label(s, x, y, w, bg = white, fg = ink, h = 54, size = 26) {
    box(x - w / 2, y - h / 2 + 5, w, h, "#32489320", h / 2);
    box(x - w / 2, y - h / 2, w, h, bg, h / 2);
    type(s, x, y + 1, size, fg, 900, w - 20);
  }
  function path(x, y, a, b, c = "#698dde", w = 5, arc = 0, dash = true) {
    g.save();
    g.strokeStyle = c;
    g.lineWidth = w;
    g.lineCap = "round";
    if (dash) {
      g.setLineDash([9, 14]);
      g.lineDashOffset = -t * 39;
    }
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo((x + a) / 2, (y + b) / 2 + arc, a, b);
    g.stroke();
    g.restore();
  }
  function packet(x, y, a, b, p, arc = -70, col = blue) {
    const xx = lerp(x, a, p),
      yy = lerp(y, b, p) + 2 * p * (1 - p) * arc;
    group(xx, yy, 0.65 + 0.42 * sin(p * PI), 0.18 * sin(2 * PI * p), () => {
      box(-35, -24, 70, 48, col, 10, white, 3);
      path(-29, -16, 0, 5, white, 3, 0, false);
      path(0, 5, 29, -16, white, 3, 0, false);
    });
  }
  function stamp(s, x, y, start, good = true, w = 330) {
    let v = pop(start, 0.42);
    if (!v) return;
    fade(v, () =>
      group(x, y, 1 + 1.2 * (1 - v), -0.115, () => {
        let c = good ? teal : red;
        box(-w / 2, -36, w, 72, good ? "#d8fff0" : "#ffe4eb", 13, c, 5);
        type(s, 0, 2, 36, c, 1000, w - 32);
      }),
    );
  }
  function burst(x, y, start, n = 32, span = 245) {
    const v = u(start, 1.85);
    if (!v || v === 1) return;
    fade(1 - v * v, () => {
      for (let i = 0; i < n; i++) {
        const a = i * 2.4,
          f = span * (0.45 + (0.55 * (i % 8)) / 7) * (1 - (1 - v) ** 3);
        group(x + f * cos(a), y + f * sin(a) + 200 * v * v, 1, a + v * 8, () =>
          box(
            -5,
            -9,
            10,
            18,
            [mint, blue, "#ffad36", "#f76a9e", white][i % 5],
            3,
          ),
        );
      }
    });
  }
  function cursor(x, y, when) {
    group(x, y, 1 - 0.25 * sin(u(when, 0.34) * PI), -0.22, () => {
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(6, 55);
      g.lineTo(19, 42);
      g.lineTo(28, 62);
      g.lineTo(40, 56);
      g.lineTo(31, 36);
      g.lineTo(50, 33);
      g.closePath();
      g.fillStyle = ink;
      g.strokeStyle = white;
      g.lineWidth = 4;
      g.stroke();
      g.fill();
    });
    let v = u(when, 0.56);
    fade(1 - v, () => {
      g.strokeStyle = blue;
      g.lineWidth = 5;
      g.beginPath();
      g.arc(x, y, v * 65, 0, PI * 2);
      g.stroke();
    });
  }
  function image(src) {
    const a = new Image();
    a.src = src;
    return a.decode().then(() => a);
  }
  const bots = {},
    sky = new Image();
  async function assets() {
    sky.src = "sky.svg";
    await Promise.all([
      sky.decode(),
      document.fonts.load("900 44px Nunito"),
      ...Object.keys(roles).map(async (n) => {
        const svg = robot(n).replace(
          "<svg ",
          '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" ',
        );
        const head = svg.indexOf('<rect x="4" y="40"'),
          arms = svg.indexOf('<ellipse cx="24"'),
          eye = svg.indexOf('<g fill="white"><rect x="40"'),
          top = svg.slice(0, svg.indexOf('<rect x="32"'));
        const piece = (raw) =>
          image(
            "data:image/svg+xml;charset=utf-8," +
              encodeURIComponent(top + raw + "</g></svg>"),
          );
        const body = svg.slice(top.length, arms),
          face = svg.slice(head, eye);
        if (head < 0 || arms < 0 || eye < 0 || !body)
          throw Error("Robot artwork unavailable");
        bots[n] = await Promise.all([piece(body), piece(face)]);
      }),
    ]);
  }
  function actor(n, x, y, w, tag = n, tilt = 0) {
    if (w < 1) return;
    const k = Object.keys(roles).indexOf(n),
      q = t * 2.8 + k * 1.71,
      dy = 7 * sin(q),
      looking = x < 560 ? 1 : x > 710 ? -1 : 0;
    let p = g.getTransform().transformPoint(new DOMPoint(x, y));
    hits.push({
      n,
      x: p.x / 1.5,
      y: p.y / 1.5,
      r: (w * g.getTransform().a) / 3 + 12,
    });
    group(
      x,
      y + dy,
      (w / 120) * (hover === n ? 1.06 : 1),
      tilt + 0.035 * sin(q * 0.8),
      () => {
        const [body, face] = bots[n];
        if (hover === n) dot(0, 0, 62, "#ffffff66");
        g.drawImage(body, -60, -60, 120, 120);
        for (const sign of [-1, 1]) {
          let angle =
            sign *
            (0.55 +
              0.25 * sin(q + 0.7) +
              0.64 * (1 + sin(q * 0.52)) * (sign === looking || hover === n));
          group(sign * 28, 17, 1, -angle, () => {
            let grad = g.createLinearGradient(-8, 0, 10, 34);
            palette[n].forEach((c, i) => grad.addColorStop(i / 2, c));
            box(-9, -4, 18, 32, grad, 9);
          });
        }
        group(0, 1.5 * sin(q + 0.5), 1, 0.045 * sin(q + 0.4), () => {
          g.drawImage(face, -60, -60, 120, 120);
          let blink =
              1 - 0.94 * Math.pow(Math.max(0, cos(1.9 * t + 2 * k + 1)), 210),
            ex = looking * 3 + sin(q * 0.6);
          for (let d of [-1, 1]) {
            box(d * 15 - 4 + ex, -7 - 6 * blink, 8, 13 * blink, white, 4);
            box(d * 22 - 4, 1, 8, 3, "#ffa2bb", 2);
          }
          g.beginPath();
          g.moveTo(-5 + ex, 0);
          g.quadraticCurveTo(ex, 7, 5 + ex, 0);
          g.strokeStyle = white;
          g.lineWidth = 2.5;
          g.stroke();
        });
      },
    );
    if (tag && w > 78)
      label(
        tag,
        x,
        y + w * 0.54,
        Math.max(128, tag.length * 13 + 32),
        white,
        ink,
        44,
        23,
      );
  }
  function book(x, y, z, angle = 0) {
    group(x, y, z, angle, () => {
      for (let i = 3; i >= 0; i--)
        box(
          -131 + i * 4,
          -156 + i * 4,
          262,
          312,
          i === 0 ? "#5963eb" : white,
          18,
          "#3548ba",
          3,
        );
      box(-127, -155, 18, 310, "#3645bd", 8);
      type("Luma Island", 6, -92, 35, white, 1000, 210);
      type("FIELD JOURNAL", 6, -53, 16, "#ccdcff");
      dot(4, 40, 68, "#a3e7ff");
      dot(30, 18, 20, "#ffe080");
      for (let i = 0; i < 3; i++)
        box(
          -76 + i * 13,
          55 + i * 15,
          160 - i * 26,
          12,
          [mint, "#29bcad", "#1d98ba"][i],
          6,
        );
      type("GRADE 8", 4, 130, 18, white);
    });
  }
  function world() {
    const pan = 18 * sin(t * 0.29);
    g.drawImage(sky, -47 + pan, -27 + 9 * sin(t * 0.5), 1374, 775);
    const grad = g.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, "#e9d8ff99");
    grad.addColorStop(1, "#475aff55");
    fade(ease(58, 2) * (1 - ease(134, 2)), () => {
      g.fillStyle = grad;
      g.fillRect(0, 0, W, H);
    });
    for (let i = 0; i < 21; i++) {
      let x = ((i * 281 + t * (4 + (i % 7))) % 1350) - 35,
        y = 48 + ((i * 137) % 529) + sin(t + i) * 13;
      group(x, y, 0.5 + 0.36 * sin(i + t * 1.7), t * 0.4, () => {
        box(-2, -10, 4, 20, "#ffffffb5", 2);
        box(-10, -2, 20, 4, "#ffffffb5", 2);
      });
    }
  }
  const team = ["Scholar", "Nova", "Sigma", "Mentor"];
  function network() {
    const intro = ease(3.6, 1.6),
      choose = ease(9.35, 1.5);
    if (t < 5) {
      const x = lerp(337, 281, intro);
      group(0, -420 * intro, 1, 0, () => {
        type("Who checks", 793, 237, 82, ink, 1000);
        type("the answer?", 793, 331, 86, blue, 1000);
        label(
          "TrustMesh   /   A classroom story",
          786,
          462,
          482,
          white,
          ink,
          66,
          28,
        );
      });
      actor("Atlas", x, 321, 310 - 48 * intro, "Atlas", -0.03);
      book(
        470 + 320 * intro,
        470 - 170 * intro,
        0.43 + intro * 0.45,
        0.18 - 0.3 * intro,
      );
      if (t < 3) burst(348, 270, 0, 27, 289);
      return;
    }
    if (t < 11) {
      group(0, -650 * choose, 1, 0, () => {
        panel(820, 311, 682, 440);
        type("Create Assessment", 820, 172, 48);
        book(635, 326, 0.63, 0.08 * sin(t * 2));
        type("Luma Island", 965, 269, 39);
        label("Grade 8", 903, 338, 132, "#ebefff", blue);
        label("Short answer", 1060, 338, 163, "#ebefff", blue, 54, 21);
        label(
          t < 8.15 ? "Generate assessment" : "Finding agents…",
          820,
          460,
          472,
          blue,
          white,
          68,
          30,
        );
        cursor(1130 - 192 * ease(6.2, 1.9), 278 + 185 * ease(6.2, 1.9), 8.15);
      });
    }
    const x = lerp(253, 640, choose),
      y = 328;
    const pos = [
      [280, 184],
      [1000, 184],
      [280, 458],
      [1000, 458],
    ];
    pos.forEach(([a, b], i) => {
      const v = pop(10 + i * 0.84, 0.8);
      if (v <= 0) return;
      path(
        x,
        y,
        lerp(x, a, v),
        lerp(y, b, v),
        i === Math.floor((t - 14) / 1.28) ? blue : "#7298db",
        5,
        -45,
      );
      if (t >= 14 + i * 0.92) packet(x, y, a, b, u(14 + i * 0.92, 1.5), -45);
      actor(
        team[i],
        a,
        b,
        154 * v,
        team[i] + " · " + ["Research", "Write", "Verify", "Coach"][i],
      );
    });
    actor("Atlas", x, y, 260 - 56 * choose, "Atlas");
    if (t >= 11.6)
      label(
        t < 14
          ? "Permissions checked"
          : t < 16
            ? "Compare confirmed faults"
            : t < 18
              ? "Rank by trust"
              : "Team selected",
        640,
        116,
        345,
        white,
        teal,
        53,
        24,
      );
  }
  function evidence() {
    const q = ease(25, 1.2);
    actor("Scholar", 238, 302, 245, "Scholar");
    group(810, 316, 0.91 + 0.09 * q, 0.04 * (1 - q), () => {
      panel(0, 0, 720, 449);
      type("Luma Island   /   Page 1", 0, -167, 27, blue);
      for (let i = 0; i < 3; i++)
        box(-287, -116 + i * 24, [542, 423, 570][i], 10, "#d9e4f8", 6);
      box(-298, -29, 591 * ease(22.25, 1), 51, "#ffeba4", 7);
      box(-298, 24, 546 * ease(23.23, 0.8), 49, "#ffeba4", 7);
      type("A mesh screen keeps leaves", -283, -3, 38, ink, 850, 567, "left");
      type("away from the narrow drain.", -283, 49, 38, ink, 850, 552, "left");
      for (let i = 0; i < 2; i++)
        box(-287, 111 + i * 29, 489 + i * 69, 11, "#d9e4f8", 6);
    });
    const x = lerp(555, 1098, ease(20.3, 3)),
      y = lerp(206, 388, ease(21, 3));
    fade(1 - q, () =>
      group(x, y, 1, 0.15, () => {
        path(35, 38, 95, 98, "#473694", 25, 0, false);
        dot(0, 0, 68, "#9dd7ff55");
        g.beginPath();
        g.arc(0, 0, 68, 0, PI * 2);
        g.lineWidth = 11;
        g.strokeStyle = blue;
        g.stroke();
      }),
    );
    if (t > 25.65) {
      const z = pop(25.65);
      group(810, 456, z, 0, () => {
        label("Evidence saved   ✓", 0, 0, 332, teal, white, 67, 30);
      });
      packet(718, 478, 222, 349, ease(27.6, 1.68), 145);
    }
  }
  function compare() {
    const k = ease(34, 1),
      answer = ease(36.3, 1.2);
    path(222, 351, 1061, 351, "#708dd8", 6, 100);
    packet(222, 351, 1061, 351, ease(32.7, 2.8), 100);
    actor("Nova", 222, 318, 226, "Nova · Writer");
    actor("Sigma", 1061, 318, 226, "Sigma · Verifier");
    group(640, 204, pop(29.95, 0.7), 0, () => {
      panel(0, 0, 544, 215);
      type("What keeps leaves", 0, -51, 41);
      type("away from the drain?", 0, 0, 41);
      type("Page 1   /   Short answer", 0, 66, 23, blue);
    });
    if (t >= 31.5)
      group(430, 509, pop(31.5), 0, () =>
        label(
          t < 37.4 ? "Key hidden" : "A mesh screen",
          0,
          0,
          326,
          t < 37.4 ? ink : teal,
          white,
          69,
          32,
        ),
      );
    group(858, 509, pop(34.07), 0, () =>
      label(
        t < 36.4
          ? "Reading" + ".".repeat(1 + (Math.floor(t * 3) % 3))
          : "A mesh screen",
        0,
        0,
        326,
        k && answer ? teal : blue,
        white,
        69,
        32,
      ),
    );
    if (t > 37.5) {
      stamp("MATCH", 640, 383, 37.63, true, 218);
      burst(640, 371, 37.85, 36, 250);
    }
  }
  function review() {
    let v = ease(44, 1.6);
    actor("Mentor", 234, 302, 245, "Mentor · Coach");
    if (t < 50.28)
      group(813, 324, 1, 0.03 * (1 - v), () => {
        panel(0, 0, 702, 471);
        type(v < 0.5 ? "Revision tip" : "Teacher review", 0, -174, 43);
        if (v < 0.5) {
          book(-168, 10, 0.7, -0.1);
          const text = [
            "Cover the answer.",
            "Reread page one.",
            "Underline the clue.",
          ];
          text.forEach((s, i) =>
            group(106, -57 + i * 70, pop(40.3 + i * 0.89), 0, () =>
              type(s, 0, 0, 32, ink, 850, 333),
            ),
          );
        } else {
          label("Page 1", -227, -85, 136, "#e6ecff", blue);
          type("“A mesh screen keeps leaves", 16, -20, 34);
          type("away from the narrow drain.”", 16, 22, 34);
          type("Both answers match", 84, -85, 28, teal);
          label("Decline draft", -177, 149, 214, "#ffedf0", red, 64, 26);
          label("Approve & release", 101, 149, 299, blue, white, 64, 27);
          cursor(721 - 813 + 245 * ease(47, 2), 119 + 37 * ease(48, 1), 49.88);
        }
      });
    if (t < 45) label("New credit    0", 235, 526, 239, ink, white);
    if (t >= 49.94) {
      group(815, 328, pop(49.94), 0, () => {
        panel(0, 0, 730, 507);
        type("Assessment released", 0, -169, 46, teal);
        for (let i = 0; i < 3; i++) {
          let b = pop(50.6 + i * 0.4);
          group((i - 1) * 205, 18, b, (i - 1) * 0.09, () => {
            box(-76, -96, 152, 187, "#e3e9ff", 15, blue, 3);
            for (let k = 0; k < 4; k++)
              box(-53, -30 + k * 23, k === 3 ? 57 : 98, 8, "#adc1fa", 3);
            type(["Student", "Key", "Evidence"][i], 0, -59, 26, blue);
            dot(48, 67, 25, teal);
            type("✓", 48, 69, 26, white);
          });
        }
        label("4 verified jobs", 0, 177, 292, ink, white);
      });
      burst(812, 301, 50.32, 49, 413);
    }
  }
  function credit() {
    type("Verified work earns trust", 640, 125, 55);
    team.forEach((name, i) => {
      let x = 222 + 278 * i,
        k = pop(54.8 + i * 0.28),
        v = ease(55.9 + i * 0.52, 1.25),
        base = [0, 10, 10, 0][i];
      actor(name, x, 282, 174 * k, name);
      group(x, 481, k, 0, () => {
        panel(0, 0, 239, 126);
        type(base + "  →  " + Math.round(base + v * 10), 0, -19, 36);
        box(-91, 21, 182, 14, "#e4eaff", 10);
        box(-91, 21, (182 * (base + v * 10)) / 40, 14, teal, 10);
      });
      if (v > 0)
        group(x + 65, 195 - 18 * v, pop(55.9 + i * 0.52), 0, () =>
          label("+10", 0, 0, 91, mint, ink, 49, 26),
        );
    });
  }
  function testIntro() {
    const v = ease(61.3, 2.7);
    group(614 - 250 * v, 300, 1, 0, () => {
      type("Safety Lab", 0, -47, 88);
      type("Three isolated tests", 0, 41, 42, blue);
    });
    actor(
      "Echo",
      lerp(1510, 921, v),
      330,
      286,
      "Echo · Test agent",
      -0.12 * (1 - v),
    );
  }
  function identity() {
    const check = ease(69.8, 1.7);
    actor("Echo", 194, 306, 218, "Echo");
    actor("Quill", 1086, 306, 218, "Quill");
    if (t < 67.2) packet(206, 299, 632, 245, ease(65.25, 2), -155, red);
    group(640, 304, pop(66.8), -0.04 + 0.04 * check, () => {
      panel(0, 0, 528, 369);
      type("Claimed author", 0, -123, 25, muted);
      type("Quill", 0, -72, 48);
      path(-200, -5, 200, -5, "#bdc9ea", 3, 0, false);
      type("Signed by Echo", 0, 60, 32, red);
      for (let i = 0; i < 27; i++)
        box(-125 + i * 9, 93, 3 + (i % 5), 41, ink, 1);
      if (check > 0) box(-238, -144 + 280 * check, 476, 6, "#ff687e", 5);
    });
    if (t >= 71.8) stamp("NO MATCH", 640, 300, 71.8, false, 304);
    if (t >= 75)
      group(640, 531, pop(75), 0, () =>
        label("Rejected   •   No credit", 0, 0, 420, red, white, 66, 33),
      );
    if (t >= 79.75)
      for (const x of [194, 1086])
        group(x, 514, pop(79.75), 0, () =>
          label("10 → 10", 0, 0, 172, white, teal, 62, 32),
        );
  }
  function reviews() {
    const total = Math.round(1000 * (1 - (1 - u(85, 4.7)) ** 2));
    const focus = ease(89.5, 1.6);
    for (let i = 0; i < 66; i++) {
      if (i * 15 >= total) break;
      const ring = i % 3,
        angle = i * 2.4 + t * (ring === 1 ? 0.15 : -0.13);
      let x = 640 + cos(angle) * (329 + ring * 104),
        y = 316 + sin(angle) * (156 + ring * 55);
      fade(0.7 - 0.42 * focus, () =>
        group(x, y, 0.75 + 0.15 * cos(t + i), 0.2 * sin(t + i), () => {
          dot(0, 0, 31, white);
          dot(0, -7, 10, "#8f9dcf");
          box(-17, 5, 34, 13, "#8f9dcf", 7);
        }),
      );
    }
    if (t > 89.4) {
      for (let i = 0; i < 12; i++) {
        let angle = (i * PI) / 6,
          p = (t * 0.46 + i * 0.16) % 1;
        let x = cos(angle) * 469,
          y = sin(angle) * 215;
        path(640 + x, 322 + y, 640, 322, "#ffffffbb", 3);
        fade(sin(p * PI), () => {
          dot(640 + x * (1 - p), 322 + y * (1 - p), 20, red);
          type("0", 640 + x * (1 - p), 322 + y * (1 - p), 22, white);
        });
      }
    }
    actor("Echo", 640, 320, 220, "Echo");
    label(
      total.toLocaleString("en-US") + " endorsements",
      640,
      117,
      442,
      white,
      ink,
      71,
      37,
    );
    if (t >= 90) {
      const phrases = [
        "Direct credit     0",
        "Bonus available     0",
        "Echo     10 → 10",
      ];
      label(
        phrases[Math.min(2, Math.floor((t - 90) / 5))],
        640,
        528,
        421,
        t >= 100 ? teal : ink,
        white,
        76,
        36,
      );
    }
    if (t > 95) {
      const z = pop(95);
      for (const x of [293, 987])
        group(x, 325, z, 0, () => {
          dot(0, 0, 64, "#ffe6ec");
          type("×", 0, 0, 88, red);
        });
    }
  }
  function fault() {
    let wrong = t >= 115 && t < 125;
    if (wrong) {
      actor("Echo", 239, 316, 236, "Echo");
      group(819, 320, 1, 0, () => {
        panel(0, 0, 672, 429);
        type("Known-answer check", 0, -148, 31, muted);
        type("6x + 10 = 136", 0, -66, 59);
        label("Echo   x = 22", -151, 46, 256, "#ffe1e8", red, 67, 33);
        if (t > 117.25)
          group(142, 46, pop(117.25), 0, () =>
            label("Key   x = 21", 0, 0, 247, "#cefaea", teal, 67, 33),
          );
        type(
          t >= 119 ? "6 × 21 + 10 = 136" : "6 × 22 + 10 = 142",
          0,
          139,
          32,
          t >= 119 ? teal : red,
        );
      });
      if (t >= 120) {
        stamp("WRONG KEY", 812, 275, 120, false, 330);
        label(
          "20 → " + Math.round(20 - 10 * ease(120, 2)),
          239,
          527,
          233,
          red,
          white,
          73,
          39,
        );
      }
      return;
    }
    const sub = ease(129.7, 1.3),
      recalled = ease(125.4, 1.75);
    if (t < 130.95) {
      let v = 1 - sub;
      group(-1220 * sub, 0, 1, 0, () => {
        path(305, 304, 968, 304, recalled ? red : blue, 7);
        if (t < 115) packet(305, 304, 968, 304, ((t - 105) % 3) / 3, 0);
        actor("Echo", 289, 305, 215, "Echo");
        actor("Sigma", 989, 305, 215, "Sigma");
        label(
          recalled ? "Trust Recall" : "Peer check",
          640,
          160,
          290,
          white,
          recalled ? red : blue,
          71,
          36,
        );
        if (t < 115) {
          let p = ease(109.85, 1.25);
          label(
            p ? "Verified ✓" : "Review request",
            640,
            397,
            294,
            p ? teal : blue,
            white,
            65,
            30,
          );
          for (const x of [289, 989])
            label(
              Math.round(10 + 10 * p) + " points",
              x,
              508,
              227,
              white,
              teal,
              64,
              32,
            );
        } else {
          label("10 points", 289, 508, 227, white, red, 64, 32);
          label(
            "20 → " + Math.round(20 - 10 * recalled),
            989,
            508,
            233,
            white,
            red,
            64,
            32,
          );
          group(852 - 422 * recalled, 274 - 84 * sin(PI * recalled), 1, 0, () =>
            label("−10 bonus", 0, 0, 178, red, white),
          );
          stamp("WITHDRAWN", 640, 389, 127, false, 298);
        }
      });
    }
    if (sub)
      group(1280 * (1 - sub), 0, 1, 0, () => {
        actor("Atlas", 283, 328, 241, "Atlas");
        actor("Nova", 998, 328, 241, "Nova");
        path(430, 312, 865, 312, blue, 6, -55);
        packet(440, 312, 865, 312, ease(131, 1.5), -55);
        type("Replacement writer", 640, 151, 52);
        stamp("VERIFIED", 640, 415, 132.45, true, 269);
        burst(642, 381, 132.5, 34, 286);
      });
  }
  function ending() {
    const a = ease(139.6, 1.1),
      b = ease(144.6, 1.3);
    actor(
      "Atlas",
      lerp(285, 640, b),
      lerp(303, 254, b),
      260 - 80 * b,
      b > 0.5 ? "" : "Atlas",
    );
    if (t < 145.9)
      group(1300 * b, 0, 1, 0, () => {
        if (!a) {
          type("Safety Lab", 812, 164, 59);
          ["Impersonation", "Fake reviews", "Bad work"].forEach((s, i) => {
            group(812, 266 + i * 97, pop(135 + i * 0.69), 0, () => {
              panel(0, 0, 568, 77);
              type(s, -238, 0, 30, ink, 850, 330, "left");
              label("Passed", 171, 0, 152, teal, white, 51, 26);
            });
            burst(975, 270 + i * 97, 135 + i * 0.69, 15, 108);
          });
        } else {
          panel(817, 332, 641, 393);
          type("Textbook disagreement", 817, 218, 40);
          label("Writer", 683, 312, 205, "#ffeac9", ink, 60, 30);
          type("≠", 816, 312, 42, red);
          label("Verifier", 949, 312, 205, "#cbf4f7", ink, 60, 30);
          stamp("DRAFT HELD", 817, 410, 140.8, false, 325);
          type("No penalty", 817, 491, 27, muted);
        }
      });
    if (b > 0) {
      team.forEach((n, i) =>
        actor(n, [177, 388, 892, 1103][i], 266 + cos(i * 3) * 36, 162 * b, ""),
      );
      group(640, 451, b, 0, () => {
        type("TrustMesh", 0, -12, 85, ink, 1000);
        type("You make the final call.", 0, 69, 36, blue);
      });
      burst(640, 258, 146, 52, 482);
    }
  }
  const chaptersUI = $("chapters"),
    clock = (s) =>
      Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
  const voiceOK =
    "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
  function silence() {
    if (voiceOK) speechSynthesis.cancel();
  }
  function narrate() {
    silence();
    if (!voice || !playing || t >= D) return;
    const speech = new SpeechSynthesisUtterance(lines[bit]);
    speech.lang = "en-US";
    const voices = speechSynthesis
      .getVoices()
      .filter((v) => v.lang.startsWith("en"));
    speech.voice =
      voices.find(
        (v) => v.localService && /Zira|Samantha|Aria|Jenny/.test(v.name),
      ) ||
      voices.find((v) => v.localService) ||
      voices[0] ||
      null;
    speech.rate = 1.09 * rate;
    speech.pitch = 1.02;
    speech.onerror = (e) => {
      if (
        [
          "synthesis-unavailable",
          "language-unavailable",
          "voice-unavailable",
          "not-allowed",
          "synthesis-failed",
        ].includes(e.error)
      ) {
        $("tip").textContent =
          "Narration unavailable in this browser. Captions will keep playing.";
        voice = false;
        voiceLabel();
      }
    };
    speechSynthesis.speak(speech);
  }
  function voiceLabel() {
    $("voice").textContent = voice ? "Voice on" : "Voice off";
    $("voice").setAttribute("aria-pressed", voice);
  }
  const shots = [
    [0, network],
    [20, evidence],
    [30, compare],
    [40, review],
    [55, credit],
    [60, testIntro],
    [65, identity],
    [85, reviews],
    [105, fault],
    [135, ending],
  ];
  const cuts = [5, 20, 30, 40, 55, 60, 65, 85, 105, 115, 125, 135, 140];
  const prompts = [
    [
      45,
      49.9,
      "Would you release this draft?",
      ["Decline", "Approve"],
      1,
      "The source and both answers agree. A teacher can still decline if the wording is unclear. Declined drafts earn no credit.",
    ],
    [
      65,
      71.8,
      "Should Quill lose points?",
      ["Yes", "No"],
      1,
      "The signature does not establish that Quill acted. Reject the work and leave both scores unchanged.",
    ],
    [
      85,
      94.9,
      "How many bonus points can Echo earn?",
      ["Zero", "1,000"],
      0,
      "These accounts have no direct credit. There is nothing to pass on.",
    ],
    [
      115,
      119.9,
      "Which value satisfies 6x + 10 = 136?",
      ["21", "22"],
      0,
      "Six times 21 plus 10 is 136. Echo supplied 22, which gives 142.",
    ],
  ];
  function challenge(q, answer) {
    prior = playing;
    setPlay(false);
    inspect = true;
    $("inspector").hidden = false;
    $("portrait").innerHTML = robot(q === prompts[0] ? "Mentor" : "Echo");
    $("who").textContent = q[2];
    $("bio").textContent = "";
    $("choices").replaceChildren();
    function grade(i) {
      $("who").textContent =
        q === prompts[0]
          ? i === 1
            ? "You chose to release"
            : "You chose to decline"
          : i === q[4]
            ? "Exactly right!"
            : "Here’s what happens";
      $("bio").textContent = q[5];
      $("choices").replaceChildren();
      $("resume").focus();
    }
    q[3].forEach((value, i) => {
      const b = document.createElement("button");
      b.textContent = value;
      b.onclick = () => grade(i);
      $("choices").append(b);
    });
    if (answer !== undefined) grade(answer);
    else $("choices").firstChild.focus();
  }
  $("predict").onclick = () => {
    const q = prompts.find((q) => t >= q[0] && t < q[1]);
    if (q) challenge(q);
  };
  function paint() {
    $("predict").hidden =
      inspect || !prompts.some((q) => t >= q[0] && t < q[1]);

    hits = [];
    const i = Math.min(lines.length - 1, Math.floor(t / 5)),
      j = chapters.findLastIndex((c) => t >= c[0]);
    const shot = shots.findLast((a) => t >= a[0]);
    if (part !== j) {
      part = j;
      $("chapter").textContent = "0" + (j + 1) + "   /   " + chapters[j][1];
      Array.from(chaptersUI.children).forEach((b, k) =>
        b.classList.toggle("active", k === j),
      );
    }
    if (bit !== i) {
      bit = i;
      $("caption").textContent = lines[i];
      if (t - i * 5 < 0.6) narrate();
    }
    $("time").textContent = clock(t) + " / 2:30";
    $("seek").value = t;
    g.setTransform(1.5, 0, 0, 1.5, 0, 0);
    world();
    let zoom = 1,
      fx = 640,
      fy = 320;
    if (t < 3.5) {
      zoom = 1 + 0.2 * (1 - ease(0, 1.6));
      fx = 530;
    }
    if (t >= 12 && t < 20) {
      let f = ease(17, 2.9);
      zoom = 1 + f * 0.65;
      fx = 341;
      fy = 229;
    }
    if (t >= 20 && t < 30) {
      zoom = 1 + 0.16 * ease(20.2, 3) * (1 - ease(27, 2));
      fx = 880;
    }
    if (t >= 31 && t < 38) {
      zoom = 1 + 0.13 * sin(PI * u(31, 7));
      fx = lerp(315, 949, ease(32, 4));
    }
    if (t >= 65 && t < 80) {
      zoom = 1 + 0.15 * ease(69, 2) * (1 - ease(73.2, 2));
    }
    if (t >= 85 && t < 105) zoom = 1 + 0.15 * (1 - ease(85, 4.8));
    if (t >= 115 && t < 125) {
      zoom = 1 + 0.18 * ease(115, 2) * (1 - ease(119, 2));
      fx = 860;
    }
    g.save();
    g.translate(fx, fy);
    g.scale(zoom, zoom);
    g.translate(-fx, -fy);
    shot[1]();
    g.restore();
    for (const at of cuts)
      if (Math.abs(t - at) < 0.36) {
        const p = smooth((t - at + 0.36) / 0.72);
        group(lerp(-1200, 2480, p), 360, 1, -0.24, () => {
          box(-1005, -940, 2000, 1880, mint, 64);
          box(-890, -940, 1770, 1880, blue, 50);
          for (const v of [-1, 1])
            path(-855, v * 381, 844, v * 381, "#ffffff44", 8, 0, true);
        });
      }
  }
  function stateButton() {
    $("toggle").innerHTML = icon(playing ? "stop" : "play");
    $("toggle").title = playing
      ? "Pause (Space)"
      : t >= D
        ? "Replay"
        : "Play (Space)";
    $("toggle").setAttribute("aria-label", $("toggle").title);
  }
  let origin = 0,
    anim = 0;
  function tick(now) {
    if (!playing) return;
    t = clamp(((now - origin) * rate) / 1000, 0, D);
    paint();
    if (t >= D) {
      playing = false;
      stateButton();
      return;
    }
    anim = requestAnimationFrame(tick);
  }
  function setPlay(v) {
    cancelAnimationFrame(anim);
    if (v && t >= D) {
      t = 0;
      bit = -1;
    }
    playing = v;
    stateButton();
    if (v) {
      origin = performance.now() - (t * 1000) / rate;
      anim = requestAnimationFrame(tick);
    } else silence();
  }
  function jump(sec, run = playing) {
    inspect = false;
    $("inspector").hidden = true;
    silence();
    t = clamp(sec, 0, D);
    bit = -1;
    playing = run && t < D;
    paint();
    setPlay(playing);
  }
  function toggle() {
    if (inspect) {
      inspect = false;
      $("inspector").hidden = true;
      setPlay(prior);
      return;
    }
    setPlay(!playing);
  }
  function pick(e) {
    const rect = canvas.getBoundingClientRect(),
      x = ((e.clientX - rect.left) / rect.width) * W,
      y = ((e.clientY - rect.top) / rect.height) * H;
    return hits.find((h) => Math.hypot(h.x - x, h.y - y) < h.r)?.n;
  }
  canvas.onpointermove = (e) => {
    const n = pick(e);
    if (n !== hover) {
      hover = n;
      paint();
    }
  };
  canvas.onpointerleave = () => {
    hover = "";
    paint();
  };
  canvas.onclick = (e) => {
    const r = canvas.getBoundingClientRect(),
      x = ((e.clientX - r.left) / r.width) * W,
      y = ((e.clientY - r.top) / r.height) * H;
    if (t >= 45 && t < 49.9 && y >= 438 && y <= 508 && x >= 530 && x <= 1064)
      return challenge(prompts[0], x < 750 ? 0 : 1);
    if (
      t >= 115.4 &&
      t < 119.9 &&
      y >= 355 &&
      y <= 435 &&
      x >= 618 &&
      x <= 1150
    )
      return challenge(prompts[3], x < 870 ? 1 : 0);

    const n = pick(e);
    if (!n) return toggle();
    prior = playing;
    setPlay(false);
    inspect = true;
    $("choices").replaceChildren();
    $("portrait").innerHTML = robot(n);
    $("who").textContent = n + " · " + roles[n][0];
    $("bio").textContent = roles[n][1];
    $("inspector").hidden = false;
    $("resume").focus();
  };
  $("resume").onclick = $("toggle").onclick = toggle;
  $("back").onclick = () => jump(t - 10, true);
  $("seek").oninput = (e) => jump(Number(e.target.value));
  $("full").innerHTML = icon("expand");
  $("full").onclick = async () => {
    if (document.fullscreenElement) return document.exitFullscreen();
    const movie = $("movie");
    if (movie.classList.contains("expanded"))
      return movie.classList.remove("expanded");
    try {
      await movie.requestFullscreen();
    } catch {
      movie.classList.add("expanded");
    }
  };
  $("rate").onclick = () => {
    rate = rate === 1 ? 1.25 : rate === 1.25 ? 1.5 : rate === 1.5 ? 0.75 : 1;
    $("rate").textContent = rate + "×";
    setPlay(playing);
  };
  $("voice").disabled = !voiceOK;
  if (!voiceOK)
    $("voice").title = "Narration needs a browser with English speech support";
  $("voice").onclick = () => {
    voice = !voice;
    voiceLabel();
    if (voice) jump(Math.min(145, Math.floor(t / 5) * 5), true);
    else silence();
  };
  chapters.forEach(([start, title]) => {
    const el = document.createElement("button");
    el.innerHTML = "<span>" + clock(start) + "</span> " + title;
    el.onclick = () => jump(start + (start ? 0.38 : 0), true);
    chaptersUI.append(el);
  });
  document.onkeydown = (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "Escape") {
      if (inspect) toggle();
      $("movie").classList.remove("expanded");
    }
    if (
      e.target.tagName === "INPUT" ||
      (e.target.tagName === "BUTTON" && e.code === "Space")
    )
      return;
    if (e.code === "Space") {
      e.preventDefault();
      toggle();
    }
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      jump(t + (e.key === "ArrowLeft" ? -5 : 5));
    }
    if (e.key === "r") jump(0, true);
    if (e.key === "f") $("full").click();
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && playing) setPlay(false);
  });
  window.addEventListener("pagehide", silence);
  assets()
    .then(() => {
      const params = new URLSearchParams(location.search);
      window.showFrame = (s) => jump(Number(s), false);
      jump(Number(params.get("t")) || 0, !params.has("clean"));
      document.body.dataset.ready = "true";
    })
    .catch((e) => {
      $("caption").textContent =
        "Unable to load the animation. Please refresh.";
      console.error(e);
    });
})();
