// Writes the portals' WebGL shader from their code: node scripts/portal-shader.mjs [--check]
// The part of components/pigchicken/draw/portal-shade.ts between its two marks uses only what both languages have.
import { readFile, writeFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import { dirname, resolve } from "node:path"

const draw = resolve(dirname(fileURLToPath(import.meta.url)), "../components/pigchicken/draw")
const out = resolve(draw, "gl/portal-shader.ts")

export function toShader(source) {
  const part = source.split("/* shader:begin */")[1]?.split("/* shader:end */")[0]
  if (!part) throw new Error("portal-shade.ts lost its marks")
  return part
    .replace(/\/\/.*$/gm, "")
    .replace(/export /g, "")
    .replace(/function (\w+)\(([^)]*)\): (number|void) \{/g, (_, name, args, gives) => `${gives === "void" ? "void" : "float"} ${name}(${args.replace(/(\w+): number/g, "float $1")}) {`)
    .replace(/\b(const|let) /g, "float ")
    .replace(/===/g, "==")
    .replace(/(?<![\w.])(\d+)(?![\w.])/g, "$1.0")
    // a statement to a line: each ends in ; in the shader
    .replace(/^(\s*)(?!\s*$)(.*[^{}\s;])[ \t]*$/gm, "$1$2;")
    .replace(/([^{};\s]) \}/g, "$1; }")
    .replace(/\n\s*\n/g, "\n").replace(/^ +/gm, "").trim()
}
export const shaderFile = source => `// Written by \`node scripts/portal-shader.mjs\` from ../portal-shade.ts: change that one.
export const PORTAL_SHADE = \`${toShader(source)}\`
`
export const isCurrent = async () => await readFile(out, "utf8").catch(() => "") === shaderFile(await readFile(resolve(draw, "portal-shade.ts"), "utf8"))

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes("--check")) { if (!await isCurrent()) { console.error("gl/portal-shader.ts is behind portal-shade.ts: node scripts/portal-shader.mjs"); process.exit(1) } }
  else await writeFile(out, shaderFile(await readFile(resolve(draw, "portal-shade.ts"), "utf8")))
}
