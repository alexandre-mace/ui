import assert from "node:assert/strict";
import { test } from "node:test";
import { mergeStock, sameCode } from "./merge-stock.mjs";

const badge = (outline, rest = "") =>
  `const badge = cva("h-5 px-2", {\n  outline: "${outline}",\n})\n${rest}`;

test("what shadcn adds comes in, what the kit changed stays, in the same class list", () => {
  const code = mergeStock({
    base: badge("border-border text-foreground hover:bg-muted"),
    local: badge("border-border bg-white text-foreground hover:bg-muted"),
    stock: badge("border-border text-foreground hover:bg-muted focus:ring-3"),
  });
  assert.equal(
    code,
    badge("border-border bg-white text-foreground hover:bg-muted focus:ring-3"),
  );
});

test("nothing is merged where both changed the same place", () => {
  assert.equal(
    mergeStock({
      base: badge("border ring-ring/50 outline-none"),
      local: badge("border ring-ring/25 outline-none"),
      stock: badge("border ring-ring/40 outline-none"),
    }),
    null,
  );
});

test("a block of classes rewritten around a change of the kit's is not half merged", () => {
  assert.equal(
    mergeStock({
      base: badge("border has-a:opacity-50 has-a:ring-50 has-a:border flex"),
      local: badge("border has-a:opacity-50 has-a:ring-25 has-a:border flex"),
      stock: badge("border flex has-b:opacity-50 has-b:ring-50 has-b:border"),
    }),
    null,
  );
});

test("without anything new, the kit's file comes back byte for byte", () => {
  const local = badge("bg-white  text-foreground", "\n\nexport { badge }\n");
  const base = badge("text-foreground");
  assert.equal(mergeStock({ base, local, stock: base }), local);
});

test("a removal by shadcn is followed, and a component of the kit's own is kept", () => {
  const own = 'function LinkButton() { return "é \\" \\n" }\n';
  const code = mergeStock({
    base: badge("border text-foreground old-class"),
    local: badge("border text-foreground old-class", own),
    stock: badge("border text-foreground"),
  });
  // `old-class"` et `text-foreground"` portent le guillemet : le mot voisin suit.
  assert.equal(code, badge("border text-foreground", own));
});

test("a change of layout is not a change of code", () => {
  assert.equal(sameCode("<Check />", "<Check\n/>"), true);
  assert.equal(sameCode("<Check />", "<Cross />"), false);
});
