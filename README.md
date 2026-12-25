# Chess Evaluator

Review a completed game or explore a position in your browser. No login, API keys, database, or engine server. Your moves stay in the tab. Use **Copy PGN** before closing it to save your selected line.

![Sample game review with Stockfish lines and move ratings](docs/review.png)

## Run locally

Use Node 22.12 or newer and npm.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. For a static build, run `npm run build` and serve `dist/` over HTTP or HTTPS. The build copies the single-threaded Stockfish Lite worker and its WebAssembly module from the pinned npm package. Serve the .wasm file as application/wasm.

## Review a game

- Play moves, import a PGN or FEN, or try the sample game. Import reads a single main line. Existing PGN variations and annotations are not preserved.
- Use the arrow keys to step, Home and End to jump, and F to flip. Play a different move to branch. Use the Lines buttons to switch continuations.
- Click an engine line to play its first move. The score is in pawns from White's perspective. M indicates mate. Choose Deeper to add four plies up to depth 26.
- Copy the selected line as PGN or the position as FEN. The share button copies a position link. Localhost links require the same local server.

## How ratings work

Stockfish 19 Lite runs in a Web Worker with three candidate lines. The current position and preceding move take priority over a depth-9 pass through the game. The default interactive target is depth 14. Positions retain their searches in the current move tree.

[review.js](review.js) maps centipawns to a win probability estimate using a logistic curve. The mover's drop in estimated winning chances determines the rating. The thresholds are in percentage points.

| Rating     | Rule                                                                                            |
| ---------- | ----------------------------------------------------------------------------------------------- |
| Book       | Exact opening sequence or prefix in the bundled tables                                          |
| Forced     | Only legal move outside the book                                                                |
| Brilliant  | Best or nearly best move offering a piece to a cheaper attacker, with position and loss filters |
| Great      | Top choice with a gap over 15 points to the second choice and over 35% estimated chances        |
| Best       | Other top engine choice                                                                         |
| Excellent  | Under 2.5 points lost                                                                           |
| Good       | Under 5                                                                                         |
| Inaccuracy | Under 10                                                                                        |
| Mistake    | Under 20                                                                                        |
| Blunder    | At least 20                                                                                     |
| Miss       | A winning chance above 72% falls into the 35–55% range, overriding ordinary loss ratings        |

These are independent heuristics. Depth changes can alter a rating. Brilliant detects a potential material offer and cannot prove that the sacrifice was necessary. Opening recognition follows move order and may miss transpositions. Use for study after play.

## Verify

`npm test` runs the rules tests. With Chrome installed and the dev server running, `npm run smoke` exercises the browser UI. Set URL to test another build.

## Sources and licensing

Project code is GPL-3.0-or-later. See [LICENSE](LICENSE). Keep upstream notices and provide corresponding source when redistributing builds.

- [Chessground](https://github.com/lichess-org/chessground) from Lichess, GPL-3.0-or-later, including the bundled Cburnett chess pieces by Colin M.L. Burnett.
- [Lichess opening tables](https://github.com/lichess-org/chess-openings), CC0. The five TSV files in data/ are bundled locally.
- [Stockfish.js](https://github.com/nmrugg/stockfish.js) and [Stockfish](https://github.com/official-stockfish/Stockfish), GPLv3. See package-lock.json for the exact distribution.
- [chess.js](https://github.com/jhlywa/chess.js), BSD-2-Clause, handles rules and notation.
- [Inter](https://github.com/rsms/inter), SIL OFL 1.1, and [Lucide](https://lucide.dev/license), ISC and MIT.
