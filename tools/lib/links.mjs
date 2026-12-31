import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./content.mjs";
const FILE = join(ROOT, "permanent-links.json");
export const readLinks = () => existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : { about: "", links: [] };
export const saveLinks = (d) => writeFileSync(FILE, `{\n  "about": ${JSON.stringify(d.about)},\n  "links": [\n${d.links.map((l) => "    " + JSON.stringify(l)).join(",\n")}\n  ]\n}\n`);
