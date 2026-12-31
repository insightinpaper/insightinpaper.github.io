// Tests every permanent address on the live website. Only an address that opens the right page, with no redirect, is approved for print.
// Run after the website is online: npm run approve
import { loadSite } from "./lib/content.mjs";
import { readLinks, saveLinks } from "./lib/links.mjs";
import { spawnSync } from "node:child_process";
const site = loadSite(), reg = readLinks(), host = site.origin + site.base; let bad = 0;
if (!reg.links.length) { console.error("There are no addresses yet. Run: npm run qr"); process.exit(1); }
for (let i = 0; i < reg.links.length; i += 6) await Promise.all(reg.links.slice(i, i + 6).map(async (l) => {
  const url = host + l.path; let why = "";
  try {
    const r = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(15000) });
    if (r.status !== 200) why = `the server answered ${r.status}`;
    else { const id = l.path.replace(/^\/|\/$/g, ""), t = await r.text(); if (!t.includes(`<meta name="insight:page" content="${id}">`)) why = "a different page opened"; }
  } catch (e) { why = `it did not open (${e.cause?.code || e.name})`; }
  if (why) { bad++; l.approved = null; console.log(`NOT OK  ${url}: ${why}`); } else l.approved = url;
}));
saveLinks(reg); console.log(`${reg.links.length - bad} of ${reg.links.length} addresses are approved for print.`);
spawnSync(process.execPath, [new URL("./qr.mjs", import.meta.url).pathname.replace(/%20/g, " ")], { stdio: "inherit" }); process.exit(bad ? 1 : 0);
