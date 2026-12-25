import { Chess } from "chess.js";
export const values = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
export const odds = (cp) => 1 / (1 + Math.exp(-0.00368 * cp));
export function grade(n) {
  if (n.book) return "Book";
  const pre = n.parent.lines?.[0],
    post = n.lines?.[0];
  if (!pre || !post) return;
  const sign = n.move.color === "w" ? 1 : -1;
  const before = odds(sign * pre.cp),
    after = odds(sign * post.cp);
  const loss = before - after;
  const best = pre.pv[0] === n.move.lan;
  if (n.forced) return "Forced";
  if (best || loss < 0.025) {
    if (n.offer && after > 0.42 && before < 0.92 && loss < 0.04)
      return "Brilliant";
    const alt = n.parent.lines[1];
    if (best && alt && before - odds(sign * alt.cp) > 0.15 && before > 0.35)
      return "Great";
    return best ? "Best" : "Excellent";
  }
  if (before > 0.72 && after < 0.55 && after > 0.35) return "Miss";
  return loss < 0.05
    ? "Good"
    : loss < 0.1
      ? "Inaccuracy"
      : loss < 0.2
        ? "Mistake"
        : "Blunder";
}
export function node(game, parent, move, forced) {
  const fen = game.fen();
  const path = parent ? [...parent.path, move.san] : [];
  const end = game.isCheckmate()
    ? "Checkmate"
    : game.isStalemate()
      ? "Stalemate"
      : game.isDraw()
        ? "Draw"
        : "";
  const offer =
    move &&
    values[move.piece] >= 3 &&
    move.piece !== "k" &&
    game
      .moves({ verbose: true })
      .some(
        (m) =>
          m.to === move.to &&
          values[m.piece] + (values[move.captured] || 0) < values[move.piece],
      );
  const n = {
    fen,
    parent,
    move,
    path,
    forced,
    offer,
    end,
    children: [],
    depth: 0,
  };
  if (end) {
    n.depth = Infinity;
    n.lines = [
      {
        cp: end === "Checkmate" ? (game.turn() === "w" ? -10000 : 10000) : 0,
        pv: [],
      },
    ];
  }
  return n;
}
export function parse(input) {
  const game = new Chess();
  if (input.trim().split(/\s/)[0].split("/").length === 8) {
    game.load(input.trim());
    if (
      game.isAttacked(
        game.findPiece({
          type: "k",
          color: game.turn() === "w" ? "b" : "w",
        })[0],
        game.turn(),
      )
    )
      throw Error("The side that just moved is in check.");
  } else game.loadPgn(input.trim());
  const moves = game.history();
  while (game.undo()) {}
  const root = node(game);
  let last = root;
  for (const san of moves) {
    const forced = game.moves().length === 1;
    const next = node(game, last, game.move(san), forced);
    last.children.push(next);
    last = next;
  }
  return { root, last };
}
