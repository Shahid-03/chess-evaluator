import test from "node:test";
import assert from "node:assert/strict";
import { parse, grade } from "./review.js";
test("import a finished game and recognize checkmate", () => {
  const { last } = parse("1. f3 e5 2. g4 Qh4#");
  assert.equal(last.end, "Checkmate");
  assert.equal(last.lines[0].cp, -10000);
  assert.equal(last.parent.move.san, "g4");
});
test("custom positions and bad input", () => {
  assert.equal(parse("4k3/8/8/8/8/8/8/4K3 b - - 0 20").last.end, "Draw");
  assert.throws(() => parse("invalid"));
  assert.throws(() => parse("4k3/8/8/8/8/8/8/4R1K1 w - - 0 1"));
});
test("ratings from either perspective", () => {
  for (const color of ["w", "b"]) {
    const n = {
      move: { color, lan: "a2a3" },
      parent: { lines: [{ pv: ["e2e4"], cp: 0 }] },
    };
    assert.equal(grade(n), undefined);
    for (const [loss, expected] of [
      [0, "Excellent"],
      [40, "Good"],
      [80, "Inaccuracy"],
      [160, "Mistake"],
      [400, "Blunder"],
    ]) {
      n.lines = [{ cp: color === "w" ? -loss : loss }];
      assert.equal(grade(n), expected);
    }
    n.lines = [{ cp: 0 }];
    n.move.lan = "e2e4";
    assert.equal(grade(n), "Best");
    n.parent.lines.push({ cp: color === "w" ? -300 : 300 });
    assert.equal(grade(n), "Great");
    n.offer = true;
    assert.equal(grade(n), "Brilliant");
    n.forced = true;
    assert.equal(grade(n), "Forced");
    n.book = "Opening";
    assert.equal(grade(n), "Book");
  }
});
test("missed win", () => {
  assert.equal(
    grade({
      move: { color: "w", lan: "a2a3" },
      parent: { lines: [{ pv: ["e2e4"], cp: 350 }] },
      lines: [{ cp: 0 }],
    }),
    "Miss",
  );
});
