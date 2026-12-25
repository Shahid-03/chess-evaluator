import { mkdirSync, copyFileSync } from "node:fs";
mkdirSync("public", { recursive: true });
for (const ext of ["js", "wasm"]) {
  const name = "stockfish-19-lite-single." + ext;
  copyFileSync("node_modules/stockfish/bin/" + name, "public/" + name);
}
for (const pkg of [
  "@fontsource-variable/inter",
  "lucide",
  "chess.js",
  "@lichess-org/chessground",
])
  copyFileSync(
    "node_modules/" + pkg + "/LICENSE",
    "public/" + pkg.split("/").pop() + "-LICENSE.txt",
  );
copyFileSync(
  "node_modules/stockfish/Copying.txt",
  "public/stockfish-LICENSE.txt",
);
