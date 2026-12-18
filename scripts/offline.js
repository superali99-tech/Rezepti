// Run after Vite. Each build has an isolated cache, so the index always matches
// the recipe chunks a tab has already fetched.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const files = readdirSync("dist", {
  recursive: true,
  withFileTypes: true,
}).filter((x) => x.isFile());
const hash = createHash("sha256");
const assets = [];
for (const file of files) {
  const path = file.parentPath + "/" + file.name;
  hash.update(path).update(readFileSync(path));
  const url = path.replace(/^dist\//, "./");
  if (!url.startsWith("./data/") && !url.includes("vietnamese"))
    assets.push(url);
}
const source = readFileSync("scripts/worker.js", "utf8");
const version = hash.update(source).digest("hex").slice(0, 16);
writeFileSync(
  "dist/sw.js",
  `const version='${version}',assets=${JSON.stringify(assets)};\n` + source,
);
