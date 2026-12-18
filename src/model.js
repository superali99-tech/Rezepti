export const categories = [
  ["Frühstück", 3],
  ["Pasta", 2],
  ["Salate", 4],
  ["Suppen", 5],
  ["Fleisch", 6],
  ["Fisch", 7],
  ["Vegetarisch", 12],
  ["Pizza", 11],
  ["Desserts", 8],
  ["Backen", 9],
  ["Getränke", 10],
  ["Curry", 0],
  ["Vegan", 12],
  ["Grillen", 6],
  ["Beilagen", 4],
];
export const format = (n) => n.toLocaleString("de-DE");
export const norm = (s) =>
  s.toLowerCase().replaceAll("ß", "ss").normalize("NFD").replace(/\p{M}/gu, "");
export const time = (n) =>
  !n
    ? ""
    : n < 60
      ? n + " Min."
      : n >= 1440
        ? Math.floor(n / 1440) +
          (n < 2880 ? " Tag" : " Tage") +
          (n % 1440 ? " " + time(n % 1440) : "")
        : Math.floor(n / 60) +
          " Std." +
          (n % 60 ? " " + (n % 60) + " Min." : "");
export const addDays = (d, n) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
export const dateKey = (d) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
export const startOfWeek = (d) => addDays(d, -((d.getDay() + 6) % 7));
export const empty = {
  query: "",
  category: "",
  kitchen: "",
  max: 0,
  level: "",
  diet: "",
};
export function indexRecipe(r) {
  const name = norm(r.title);
  const words = r.words ?? r.ingredients.join(" ");
  return {
    ...r,
    name,
    search: name + " " + norm([...r.tags, ...r.kitchens, words].join(" ")),
  };
}
export function fromIndex(
  [id, title, minutes, level, tags, kitchens, words, preview],
  i,
) {
  return indexRecipe({
    id: String(id),
    title,
    minutes,
    level,
    tags,
    kitchens,
    words,
    preview,
    chunk: Math.floor(i / 80),
  });
}
export function findRecipes(recipes, f, sort) {
  const q = norm(f.query.trim());
  const tokens = q.split(/[\s,]+/).filter(Boolean);
  const a = recipes.filter(
    (r) =>
      (!f.max || (r.minutes > 0 && r.minutes <= f.max)) &&
      (!f.level || f.level === r.level) &&
      (!f.category || r.tags.includes(f.category)) &&
      (!f.diet || r.tags.includes(f.diet)) &&
      (!f.kitchen || r.kitchens.includes(f.kitchen)) &&
      tokens.every((t) => r.search.includes(t)),
  );
  if (sort === "Zeit")
    a.sort((a, b) => (a.minutes || Infinity) - (b.minutes || Infinity));
  else if (sort === "Name")
    a.sort((a, b) => a.title.localeCompare(b.title, "de"));
  else if (q) {
    const score = (r) =>
      r.name === q
        ? 0
        : r.name.startsWith(q)
          ? 1
          : r.name.includes(q)
            ? 2
            : tokens.every((t) => r.name.includes(t))
              ? 3
              : 4;
    a.sort((a, b) => score(a) - score(b));
  }
  return a;
}
export async function fetchJSON(name) {
  if (name === "index" && "DecompressionStream" in globalThis) {
    try {
      const res = await fetch("./data/index.bin");
      if (res.ok)
        return await new Response(
          res.body.pipeThrough(new DecompressionStream("gzip")),
        ).json();
    } catch {
      /* Fall back to the uncompressed version. */
    }
  }
  const response = await fetch("./data/" + name + ".json");
  if (!response.ok) throw Error("Laden fehlgeschlagen");
  return response.json();
}
export async function details(recipe) {
  if (recipe.ingredients) return recipe;
  const [ingredients, steps, amount, duration, warning] = (
    await fetchJSON(recipe.chunk)
  )[recipe.id];
  const base =
    Number(amount.match(/^(\d+) (?:Personen?|Portionen?)$/i)?.[1]) || 0;
  return { ...recipe, ingredients, steps, amount, duration, warning, base };
}
function number(s) {
  if (s.includes(" "))
    return s
      .split(" ")
      .map(number)
      .reduce((a, b) => a + b);
  if (s.includes("/")) {
    const [a, b] = s.split("/");
    return a / b;
  }
  return Number(s.replace(",", "."));
}
export function scale(line, multiplier) {
  if (multiplier === 1) return line;
  return line.replace(
    /^(\d+ \d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?)(?:(\s*(?:–|-|bis)\s*)(\d+\/\d+|\d+(?:[.,]\d+)?))?(?=\s|$)/,
    (_, n, sep, end) => {
      const show = (s) => {
        const v = number(s) * multiplier;
        return Number.isFinite(v) && v >= 0.005
          ? v.toLocaleString("de-DE", {
              maximumFractionDigits: 2,
              useGrouping: false,
            })
          : s;
      };
      return show(n) + (end ? sep + show(end) : "");
    },
  );
}
