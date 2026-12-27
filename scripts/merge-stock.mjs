import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Un mot par ligne : une classe Tailwind ajoutée par shadcn se fusionne dans une liste de
// classes que le kit a déjà modifiée, là où une fusion par lignes verrait un conflit.
const toWords = (code) =>
  code
    .split(/(?<=\s)(?=\S)/)
    .map((word) => `${JSON.stringify(word)}\n`)
    .join("");
const fromWords = (words) =>
  words
    .split("\n")
    .filter(Boolean)
    .map((word) => JSON.parse(word))
    .join("");

export const sameCode = (a, b) =>
  a.replace(/\s+/g, "") === b.replace(/\s+/g, "");

/**
 * Reporte dans `local` ce qui a changé entre `base` et `stock`, deux versions de shadcn.
 * `null` si les deux ont touché le même endroit : trancher mot par mot mélangerait les
 * anciennes classes et les nouvelles, sans que rien ne le montre.
 */
export function mergeStock({ base, local, stock }) {
  const dir = mkdtempSync(join(tmpdir(), "merge-stock-"));
  try {
    for (const [name, code] of Object.entries({ local, base, stock })) {
      writeFileSync(join(dir, name), toWords(code));
    }
    // Le code de sortie est le nombre de conflits, une erreur au-delà de 127.
    const { status, stdout, stderr } = spawnSync(
      "git",
      ["merge-file", "-p", "local", "base", "stock"],
      { cwd: dir, encoding: "utf8" },
    );
    if (status === null || status > 127) throw new Error(stderr);
    return status === 0 ? fromWords(stdout) : null;
  } finally {
    rmSync(dir, { recursive: true });
  }
}
