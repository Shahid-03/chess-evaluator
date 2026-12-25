import "@fontsource-variable/inter/index.css";
import "@lichess-org/chessground/assets/chessground.base.css";
import "@lichess-org/chessground/assets/chessground.brown.css";
import "@lichess-org/chessground/assets/chessground.cburnett.css";
import "./style.css";
import { Chessground } from "@lichess-org/chessground";
import { Chess, DEFAULT_POSITION } from "chess.js";
import {
  createIcons,
  Plus,
  Import,
  ArrowDownUp,
  Link2,
  Copy,
  Cpu,
  SlidersHorizontal,
  Layers,
  List,
  CircleHelp,
  ChevronsLeft,
  ChevronLeft,
  ChevronRight,
  ChevronsRight,
  X,
} from "lucide";
import { parse, grade, node, odds } from "./review";
import { engine } from "./engine";
createIcons({
  icons: {
    Plus,
    Import,
    ArrowDownUp,
    Link2,
    Copy,
    Cpu,
    SlidersHorizontal,
    Layers,
    List,
    CircleHelp,
    ChevronsLeft,
    ChevronLeft,
    ChevronRight,
    ChevronsRight,
    X,
  },
});
const $ = (id) => document.getElementById(id);
const book = new Map();
for (const data of Object.values(
  import.meta.glob("./data/*.tsv", {
    query: "?raw",
    import: "default",
    eager: true,
  }),
)) {
  for (const row of data.trim().split("\n").slice(1)) {
    const [eco, name, pgn] = row.split("\t");
    const path = pgn
      .trim()
      .replace(/\d+\. */g, "")
      .split(/\s+/);
    for (let i = 1; i < path.length; i++) {
      const key = path.slice(0, i).join(" ");
      if (!book.has(key)) book.set(key, "Opening theory");
    }
    book.set(path.join(" "), eco + " · " + name);
  }
}
const ratings = {
  Brilliant: [
    "!!",
    "#48e1cf",
    "Strong move offering material to a cheaper piece",
  ],
  Great: ["!", "#66b2ff", "Best move with a large gap to second place"],
  Book: ["▤", "#e0b67e", "In the opening database"],
  Best: ["★", "#95db75", "First engine choice"],
  Excellent: ["✓", "#70ce9c", "Very close to best"],
  Good: ["✓", "#afc1a4", "Small evaluation loss"],
  Inaccuracy: ["?!", "#ffd25d", "Noticeable loss"],
  Mistake: ["?", "#ff9757", "Significant loss"],
  Miss: ["×", "#ed8393", "Missed a winning chance"],
  Blunder: ["??", "#ff6369", "Major loss"],
  Forced: ["□", "#c1b5eb", "Only legal move"],
};
const sample =
  "1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8#";
let root,
  current,
  line,
  flipped = false,
  target = 14,
  count = 3,
  arrows = true,
  frame,
  timer;
const board = Chessground($("board"), {
  animation: { duration: 150 },
  premovable: { enabled: false },
  movable: { free: false, events: { after: play } },
});
const analyze = engine(
  () => {
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = null;
        render();
      });
  },
  () => {
    $("depth").textContent = "Engine unavailable";
  },
);
function toast(msg) {
  $("toast").textContent = msg;
  clearTimeout(timer);
  timer = setTimeout(() => ($("toast").textContent = ""), 2200);
}
function dialog(title, body) {
  $("title").textContent = title;
  $("body").innerHTML = body;
  $("modal").showModal();
}
function load(input) {
  const result = parse(input);
  root = result.root;
  go(result.last);
}
function gameAt(n) {
  const g = new Chess(root.fen);
  for (const san of n.path) g.move(san);
  return g;
}
function play(from, to, promotion) {
  const game = gameAt(current);
  const legal = game.moves({ verbose: true });
  if (
    !promotion &&
    legal.some((m) => m.from === from && m.to === to && m.promotion)
  ) {
    dialog(
      "Promote to",
      ["Queen", "Rook", "Bishop", "Knight"]
        .map(
          (p, i) => '<button data-piece="' + "qrbn"[i] + '">' + p + "</button>",
        )
        .join(""),
    );
    $("body")
      .querySelectorAll("button")
      .forEach(
        (b) =>
          (b.onclick = () => {
            $("modal").close();
            play(from, to, b.dataset.piece);
          }),
      );
    return;
  }
  const move = game.move({ from, to, promotion });
  let child = current.children.find((x) => x.move.lan === move.lan);
  if (!child) {
    child = node(game, current, move, legal.length === 1);
    current.children.push(child);
  }
  current.selected = child;
  go(child);
}
function go(n) {
  if (!n) return;
  current = n;
  line = [];
  for (let x = root; x; x = x.selected || x.children[0]) {
    if (root.fen === DEFAULT_POSITION) x.book = book.get(x.path.join(" "));
    line.push(x);
  }
  const g = new Chess(n.fen),
    dests = new Map();
  if (!n.end)
    for (const m of g.moves({ verbose: true })) {
      if (!dests.has(m.from)) dests.set(m.from, []);
      dests.get(m.from).push(m.to);
    }
  const turn = g.turn() === "w" ? "white" : "black";
  board.set({
    fen: n.fen,
    orientation: flipped ? "black" : "white",
    turnColor: turn,
    check: g.inCheck(),
    lastMove: n.move ? [n.move.from, n.move.to] : undefined,
    movable: { color: turn, dests },
  });
  board.setShapes([]);
  for (const id of ["top", "bottom"]) {
    const side = (id === "top") === flipped ? "white" : "black";
    $(id).innerHTML =
      '<span class="piece ' +
      side +
      '"></span>' +
      side +
      (turn === side && !n.end ? "<small>To move</small>" : "");
  }
  $("bar").classList.toggle("flip", flipped);
  for (const id of ["prev", "first"]) $(id).disabled = n === root;
  for (const id of ["next", "last"]) $(id).disabled = !n.children.length;
  render();
  const list = $("moves"),
    active = list.querySelector(".active");
  if (active)
    list.scrollTop =
      active.offsetTop - list.offsetTop - list.clientHeight / 2 + 19;
  analyze(n, line, target);
}
function score(l) {
  return l.mate
    ? (l.mate > 0 ? "+" : "−") + "M" + Math.abs(l.mate)
    : (l.cp > 0 ? "+" : "") + (l.cp / 100).toFixed(2);
}
function variation(n, l) {
  if (l.san) return l.san;
  const g = new Chess(n.fen),
    moves = [];
  for (const u of l.pv.slice(0, 7)) {
    try {
      moves.push(g.move(u).san);
    } catch {
      break;
    }
  }
  return (l.san = moves);
}
function token(r) {
  return r
    ? '<em style="background:' + ratings[r][1] + '">' + ratings[r][0] + "</em>"
    : "";
}
function render() {
  const n = current,
    a = n.lines?.[0],
    r = n.parent && grade(n);
  $("score").textContent = n.end
    ? a.cp > 0
      ? "1–0"
      : a.cp < 0
        ? "0–1"
        : "½–½"
    : a
      ? score(a)
      : "–";
  $("fill").style.height = (a ? 100 * odds(a.cp) : 50) + "%";
  $("depth").textContent = n.end ? "Finished" : "Depth " + (n.depth || "…");
  $("verdict").textContent =
    n.end ||
    (!a
      ? "Evaluating"
      : Math.abs(a.cp) < 40
        ? "Equal position"
        : (a.cp > 0 ? "White" : "Black") +
          (a.mate
            ? " mates in " + Math.abs(a.mate)
            : Math.abs(a.cp) < 110
              ? " is slightly better"
              : " is winning"));
  $("best").textContent =
    a && !n.end
      ? "Best move  ·  " + variation(n, a)[0]
      : n.end
        ? "Game over"
        : "Searching…";
  $("deep").disabled = !!n.end || target >= 26;
  $("lines").innerHTML = (n.lines || [])
    .slice(0, count)
    .map((l, i) =>
      n.end
        ? ""
        : '<button data-line="' +
          i +
          '"><b>' +
          score(l) +
          "</b><span>" +
          variation(n, l).join("  ") +
          "</span></button>",
    )
    .join("");
  const u = a?.pv[0];
  board.setAutoShapes(
    arrows && u
      ? [{ orig: u.slice(0, 2), dest: u.slice(2, 4), brush: "blue" }]
      : [],
  );
  const b = $("badge");
  b.innerHTML = token(r);
  if (r) {
    let x = n.move.to.charCodeAt(0) - 97,
      y = 8 - Number(n.move.to[1]);
    if (flipped) {
      x = 7 - x;
      y = 7 - y;
    }
    b.style.left = (x + 0.89) * 12.5 + "%";
    b.style.top = (y + 0.1) * 12.5 + "%";
  }
  const prev = n.parent?.lines?.[0];
  $("feedback").innerHTML = r
    ? token(r) +
      '<b style="color:' +
      ratings[r][1] +
      '">' +
      r +
      "</b><span>" +
      (n.book ||
        (!prev
          ? ratings[r][2]
          : prev.pv[0] === n.move.lan
            ? "Top engine choice"
            : "Best was " + variation(n.parent, prev)[0])) +
      "</span>"
    : n.parent
      ? "Reviewing " + n.move.san + "…"
      : root.fen === DEFAULT_POSITION
        ? "Starting position"
        : "Imported position";
  const box = $("moves");
  if (line.length === 1) {
    box.lastMarkup = null;
    box.innerHTML =
      '<div class="empty"><div class="tiles">▦</div><b>Make a move to start</b><p>Play on the board or import a game<br>to see each move rated.</p><button id="sample">Try a sample game →</button></div>';
    $("sample").onclick = () => {
      load(sample);
      go(line[11]);
    };
    return;
  }
  let html = "";
  for (const [i, x] of line.entries()) {
    if (x.children.length > 1)
      html +=
        '<div class="branches">Lines ' +
        x.children
          .map(
            (c, j) =>
              '<button data-parent="' +
              i +
              '" data-child="' +
              j +
              '" class="' +
              (c === line[i + 1] ? "chosen" : "") +
              '">' +
              c.move.san +
              "</button>",
          )
          .join("") +
        "</div>";
    const c = line[i + 1];
    if (!c) break;
    const white = c.move.color === "w";
    if (white || !i || x.children.length > 1)
      html += "<small>" + x.fen.split(" ")[5] + ".</small>";
    if (!white && (!i || x.children.length > 1)) html += "<span>…</span>";
    html +=
      '<button data-i="' +
      (i + 1) +
      '" class="' +
      (n === c ? "active" : "") +
      '">' +
      c.move.san +
      token(grade(c)) +
      "</button>";
  }
  if (box.lastMarkup !== html) {
    box.innerHTML = html;
    box.lastMarkup = html;
  }
}
$("lines").onclick = (e) => {
  const i = e.target.closest("button")?.dataset.line;
  if (i !== undefined) {
    const u = current.lines[i].pv[0];
    play(u.slice(0, 2), u.slice(2, 4), u[4]);
  }
};
$("moves").onclick = (e) => {
  const d = e.target.closest("button")?.dataset;
  if (d?.i) go(line[d.i]);
  if (d?.parent) {
    const x = line[d.parent];
    x.selected = x.children[d.child];
    go(x.selected);
  }
};
$("flip").onclick = () => {
  flipped = !flipped;
  go(current);
};
$("prev").onclick = () => go(current.parent);
$("next").onclick = () => go(line[current.path.length + 1]);
$("first").onclick = () => go(root);
$("last").onclick = () => go(line.at(-1));
document.onkeydown = (e) => {
  if ($("modal").open || e.metaKey || e.ctrlKey || e.altKey) return;
  const id = {
    ArrowLeft: "prev",
    ArrowRight: "next",
    Home: "first",
    End: "last",
    f: "flip",
  }[e.key];
  if (id) {
    e.preventDefault();
    $(id).click();
  }
};
$("modal").onclose = () => go(current);
$("reset").onclick = () => {
  if (line.length === 1) return load(DEFAULT_POSITION);
  dialog(
    "New board",
    '<p>This clears the current game and its variations.</p><button class="primary" id="clear">Start fresh</button>',
  );
  $("clear").onclick = () => {
    load(DEFAULT_POSITION);
    $("modal").close();
  };
};
$("load").onclick = () => {
  dialog(
    "Import game",
    '<p>Paste a PGN game or FEN position.</p><textarea aria-label="PGN or FEN" placeholder="1. e4 e5 2. Nf3 Nc6 …"></textarea><p id="error"></p><button class="primary" id="submit">Analyze</button>',
  );
  const field = document.querySelector("textarea");
  field.focus();
  $("submit").onclick = () => {
    try {
      if (!field.value.trim()) throw Error();
      load(field.value);
      $("modal").close();
    } catch {
      $("error").textContent = "Check your PGN or FEN and try again.";
    }
  };
};
$("guide").onclick = () =>
  dialog(
    "Move ratings",
    Object.entries(ratings)
      .map(
        ([k, v]) =>
          '<p class="rating">' + token(k) + "<b>" + k + "</b>" + v[2] + "</p>",
      )
      .join("") +
      "<small>Estimates based on local analysis. Ratings can change with depth.</small>",
  );
$("settings").onclick = () => {
  dialog(
    "Engine settings",
    '<p>Analysis depth <select id="level">' +
      [10, 14, 18, 22, 26].map((i) => "<option>" + i + "</option>").join("") +
      '</select></p><p>Engine lines <select id="count"><option>1</option><option>2</option><option>3</option></select></p><label>Best move arrow <input id="arrow" type="checkbox"></label>',
  );
  $("level").value = target;
  $("count").value = count;
  $("arrow").checked = arrows;
  $("body").onchange = () => {
    target = +$("level").value;
    count = +$("count").value;
    arrows = $("arrow").checked;
    go(current);
  };
};
$("deep").onclick = () => {
  target = Math.min(26, target + 4);
  go(current);
  toast("Searching to depth " + target);
};
async function copy(s) {
  try {
    await navigator.clipboard.writeText(s);
    toast("Copied to clipboard");
  } catch {
    dialog("Copy text", "<textarea readonly></textarea>");
    document.querySelector("textarea").value = s;
  }
}
$("fen").onclick = () => copy(current.fen);
$("pgn").onclick = () => copy(gameAt(line.at(-1)).pgn());
$("share").onclick = () =>
  copy(
    location.href.split(/[?#]/)[0] + "#fen=" + encodeURIComponent(current.fen),
  );
try {
  load(
    new URLSearchParams(location.hash.slice(1)).get("fen") || DEFAULT_POSITION,
  );
} catch {
  load(DEFAULT_POSITION);
  toast("Invalid position link");
}
