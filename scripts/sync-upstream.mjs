/**
 * Reporte dans le kit les nouveautés des composants shadcn (style base-nova).
 *
 * `upstream/` garde la dernière version de shadcn déjà vue. Seul ce qui a changé depuis
 * entre dans nos copies, donc nos écarts restent sans avoir à être déclarés ici. Un
 * composant dont shadcn et le kit ont touché le même endroit n'est pas modifié : le script
 * le dit, et c'est à reporter à la main.
 *
 * Un composant ajouté à COMPONENTS commence par enregistrer sa version de référence :
 * le comparer à la main ce jour-là, la synchro ne signale que la suite.
 */
import { execSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { mergeStock, sameCode } from "./merge-stock.mjs";

const COMPONENTS = [
  "alert",
  "badge",
  "button",
  "checkbox",
  "command",
  "dialog",
  "input",
  "input-group",
  "separator",
  "slider",
  "switch",
  "tabs",
  "textarea",
  "toggle",
  "toggle-group",
];

const localPath = (name) => `src/components/alexandremace/${name}.tsx`;
// En .txt : ces fichiers servent à comparer, ni TypeScript ni Next ne doivent les compiler.
const seenPath = (name) => `upstream/${name}.tsx.txt`;

// La CLI installe des dépendances à côté des composants : dans une copie, pas dans le dépôt.
function fetchStock() {
  const project = mkdtempSync(join(tmpdir(), "sync-upstream-"));
  try {
    cpSync("fixtures/sync", project, { recursive: true });
    execSync(
      `npx shadcn@latest add -y -o -c "${project}" ${COMPONENTS.join(" ")}`,
      { stdio: "pipe" },
    );
    return COMPONENTS.map((name) => ({
      name,
      stock: readFileSync(
        join(project, `components/ui/${name}.tsx`),
        "utf8",
      ).replaceAll('from "@/components/ui/', 'from "./'),
    }));
  } finally {
    rmSync(project, { recursive: true });
  }
}

console.log("Lecture de la dernière version de shadcn…");
mkdirSync("upstream", { recursive: true });
const merged = [];
const byHand = [];

for (const { name, stock } of fetchStock()) {
  if (!existsSync(seenPath(name))) {
    writeFileSync(seenPath(name), stock);
    console.log(`+ ${name} : version de référence enregistrée`);
    continue;
  }
  const base = readFileSync(seenPath(name), "utf8");
  if (sameCode(base, stock)) continue;

  const local = readFileSync(localPath(name), "utf8");
  const code = mergeStock({ base, local, stock });
  if (code !== null) writeFileSync(localPath(name), code);
  (code === null ? byHand : merged).push(name);
  writeFileSync(seenPath(name), stock);
}

if (merged.length + byHand.length === 0) {
  console.log("Rien de nouveau chez shadcn.");
}
if (merged.length > 0) {
  console.log(`✓ Nouveautés reportées, à relire : ${merged.join(", ")}`);
  console.log("  git diff --word-diff src/components/alexandremace");
}
if (byHand.length > 0) {
  console.log(
    `! Le kit a son propre réglage au même endroit, à reporter à la main : ${byHand.join(", ")}`,
  );
  console.log(
    `  git diff --word-diff ${byHand.map((name) => seenPath(name)).join(" ")}`,
  );
}
