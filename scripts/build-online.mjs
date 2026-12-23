import { build } from "esbuild";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

// Each city's starting key/scale and sections, worked out here so the Functions do not carry every kit.
async function contextTables() {
  const folder = await mkdtemp(join(tmpdir(), "chicken-online-"));
  try {
    const outfile = join(folder, "tonality.mjs");
    await build({ entryPoints: [resolve(root, "lib/online/match-tonality.ts")], outfile, bundle: true, format: "esm", platform: "node", target: "es2022", define: { window: "undefined" }, logLevel: "error" });
    const { contextTonalities, contextSections } = await import(pathToFileURL(outfile).href);
    return { tonalities: JSON.stringify(contextTonalities()), sections: JSON.stringify(contextSections()) };
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}
const { tonalities, sections } = await contextTables();

for (const [source, output] of [
  ["lib/online/match-command.ts", "supabase/functions/match-command/domain.js"],
  ["lib/online/piece-params-command.ts", "supabase/functions/piece-params/params.js"],
]) {
  await build({
    entryPoints: [resolve(root, source)],
    outfile: resolve(root, output),
    bundle: true,
    format: "esm",
    platform: "neutral",
    mainFields: ["module", "main"],
    target: "es2022",
    // Edge Functions use source texts and never load the browser's locale catalogs.
    define: { window: "undefined", "process.env.NODE_ENV": '"production"', __MATCH_TONALITIES__: tonalities, __MATCH_SECTIONS__: sections },
    minify: true,
    legalComments: "none",
  });
  process.stdout.write(`Built ${output}\n`);
}
