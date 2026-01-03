import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const skinsRoot = new URL("../public/skins", import.meta.url);
const entries = await readdir(skinsRoot, { withFileTypes: true });
const skins = [];

for (const entry of entries) {
  if (!entry.isDirectory()) continue;
  const skinPath = join(skinsRoot.pathname, entry.name, "skin.json");
  try {
    const raw = await readFile(skinPath, "utf-8");
    const skin = JSON.parse(raw);
    skins.push({
      id: skin.id ?? entry.name,
      name: skin.name ?? entry.name,
      path: `./skins/${entry.name}`,
    });
  } catch {
    continue;
  }
}

await writeFile(
  join(skinsRoot.pathname, "index.json"),
  JSON.stringify({ skins }, null, 2)
);
