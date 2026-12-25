// Serialize UCI searches. Drain bestmove before switching positions.
export function engine(update, fail) {
  const worker = new Worker("./stockfish-19-lite-single.js");
  const send = (s) => worker.postMessage(s);
  let ready = false,
    job,
    queue = [];
  function run() {
    if (!ready || job) return;
    while (queue.length) {
      const [n, target] = queue.shift();
      if (n.depth >= target) continue;
      job = { n, target, lines: [] };
      send("position fen " + n.fen);
      send("go depth " + target);
      return;
    }
  }
  worker.onerror = fail;
  worker.onmessage = ({ data }) => {
    if (data === "uciok") {
      send("setoption name MultiPV value 3");
      send("isready");
    }
    if (data === "readyok") {
      ready = true;
      run();
    }
    if (!job) return;
    if (data.startsWith("bestmove")) {
      job = null;
      run();
      return;
    }
    if (job.stop) return;
    const m = data.match(
      /^info depth (\d+).* multipv (\d+) score (cp|mate) (-?\d+).* pv (.+)$/,
    );
    if (!m) return;
    const [, depth, index, type, value, pv] = m;
    const n = job.n,
      sign = n.fen.split(" ")[1] === "w" ? 1 : -1;
    if (index === "1") job.lines = [];
    job.lines[index - 1] = {
      depth: +depth,
      cp: sign * (type === "cp" ? +value : Math.sign(+value) * 10000),
      mate: type === "mate" ? sign * value : 0,
      pv: pv.trim().split(" "),
    };
    if (+depth >= n.depth) {
      n.depth = +depth;
      n.lines = job.lines;
      update(n);
    }
  };
  send("uci");
  return (n, line, target) => {
    queue = [
      [n, Math.min(10, target)],
      [n.parent, 10],
      [n, target],
      ...line.map((x) => [x, 9]),
    ].filter(([x, d]) => x && x.depth < d);
    if (job && !job.stop && job.n !== n) {
      job.stop = true;
      send("stop");
    }
    run();
  };
}
