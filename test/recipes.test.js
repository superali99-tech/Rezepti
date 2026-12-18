import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import {
  scale,
  startOfWeek,
  dateKey,
  addDays,
  fromIndex,
  indexRecipe,
  findRecipes,
  empty,
  time,
} from "../src/model.js";
import { featured } from "../src/featured.js";
const read = (name) => readFileSync("public/data/" + name);
const index = JSON.parse(read("index.json"));
const all = [...featured.map(indexRecipe), ...index.map(fromIndex)];
test("Index, Karten und Archiv passen zusammen", () => {
  assert.ok(all.length > 10000);
  assert.equal(new Set(all.map((r) => r.id)).size, all.length);
  assert.deepEqual(gunzipSync(read("index.bin")), read("index.json"));
  const files = new Map();
  for (const r of all) {
    assert.ok(r.title);
    let lines;
    if (r.ingredients) {
      assert.ok(existsSync("public/images/" + r.photo + ".webp"));
      lines = [r.ingredients, r.steps];
    } else {
      if (!files.has(r.chunk))
        files.set(r.chunk, JSON.parse(read(r.chunk + ".json")));
      lines = files.get(r.chunk)[r.id];
    }
    for (const part of lines.slice(0, 2))
      assert.ok(
        part.some((line) => line.trim() && !line.startsWith("@")),
        r.title,
      );
  }
});
test("Suche kombiniert Küche, Zutaten, Zeit und Schwierigkeit", () => {
  const matches = findRecipes(all, {
    ...empty,
    query: "tomaten, parmesan",
    kitchen: "Italienische Küche",
    level: "Einfach",
    max: 60,
  });
  assert.ok(matches.length);
  assert.ok(
    matches.every(
      (r) =>
        r.minutes <= 60 &&
        r.minutes > 0 &&
        r.level === "Einfach" &&
        r.kitchens.includes("Italienische Küche"),
    ),
  );
  assert.equal(
    findRecipes(all, { ...empty, query: "falafel" })[0].title,
    "Falafel",
  );
  assert.equal(findRecipes(all, { ...empty, query: "lachs poke" })[0].id, "r1");
  assert.ok(
    findRecipes(all, { ...empty, query: "kurbis", diet: "Vegan" }).length,
  );
});
test("Sortierung und unbekannte Zeitangaben", () => {
  const sorted = findRecipes(all, empty, "Zeit");
  assert.ok(sorted[0].minutes > 0);
  assert.equal(sorted.at(-1).minutes, 0);
  assert.equal(time(1550), "1 Tag 1 Std. 50 Min.");
});
test("Portionen mit Brüchen, Kommazahlen und Bereichen", () => {
  assert.equal(scale("1 1/2 EL Öl", 2), "3 EL Öl");
  assert.equal(scale("1/2 TL Zucker", 0.5), "0,25 TL Zucker");
  assert.equal(scale("1,5 l Wasser", 2), "3 l Wasser");
  assert.equal(scale("2–3 Eier", 2), "4–6 Eier");
  assert.equal(scale("1 bis 2 EL Wasser", 2), "2 bis 4 EL Wasser");
  assert.equal(scale("Salz", 2), "Salz");
});
test("Wochen beginnen am Montag, auch beim Jahreswechsel", () => {
  const week = startOfWeek(new Date(2027, 0, 3));
  assert.equal(dateKey(week), "2026-12-28");
  assert.equal(dateKey(addDays(week, 7)), "2027-01-04");
});
