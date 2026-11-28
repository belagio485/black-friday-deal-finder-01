// DealScope hand-in program: copies the static site and its screenshots to the
// output directory and writes the dossier with the kit's frontend library.
// Runs twice in the grader and must write the same bytes both times, so it
// copies files in sorted order and writes nothing time-based.
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const root = process.cwd();
const out = process.env.MAKEFUN_OUTPUT_DIR || "/output";

function copyTree(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  for (const name of readdirSync(from).sort()) {
    cpSync(join(from, name), join(to, name), { recursive: true });
  }
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
copyTree(join(root, "app"), join(out, "app"));
copyTree(join(root, "screenshots"), join(out, "screenshots"));

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});
writeFileSync(join(out, "dossier.json"), dossier);
const appFiles = readdirSync(join(out, "app")).sort().join(", ");
const shots = readdirSync(join(out, "screenshots")).sort().join(", ");
console.log("DealScope handed in to " + out);
console.log("app files: " + appFiles);
console.log("screenshots: " + shots);
console.log("dossier bytes: " + dossier.length);
