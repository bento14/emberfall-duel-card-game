// Emberfall Duel v2 — entry program (Node 22, standard library only).
// Hands the game in: copies game/ and screenshots/ from beside this file to
// /output (MAKEFUN_OUTPUT_DIR outside the grader) and writes dossier.json
// with buildDossier from the kit's vendor/makefun-game.ts, unchanged.
// v2 adds rotating lane sigils, a live clash forecast, telegraphed Warden
// intent, momentum, three modes and a card codex — all inside game/.
// Play it by serving game/ statically and opening index.html in desktop
// Chrome; it makes no network requests and loads no external assets.
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, type DossierCaps } from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Fail loudly rather than hand in a table with no cover screenshot: the
// judge reads the screenshots first, so a missing one is a broken entry.
const shots = existsSync(join(here, "screenshots"))
  ? readdirSync(join(here, "screenshots")).filter((f) => /\.(png|jpe?g)$/i.test(f))
  : [];
if (shots.length < 3 || shots.length > 4) {
  console.error(`Emberfall Duel: screenshots/ must hold 3-4 images, found ${shots.length}`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, "dossier.json"), dossier);
  console.log(`Emberfall Duel v2: game/, ${shots.length} screenshots and dossier.json (${dossier.length} bytes) written to`, out);
} catch (err) {
  console.error("Emberfall Duel: dossier refused:", err instanceof Error ? err.message : err);
  process.exitCode = 1;
}
