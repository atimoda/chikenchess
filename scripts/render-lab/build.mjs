// Builds the Laboratório de desenho into one page: node scripts/render-lab/build.mjs [output.html]
import { build } from "esbuild"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, "../..")
const out = resolve(process.argv[2] ?? resolve(root, ".artifacts/render-lab.html"))
// (the game's texts in other languages and its fonts have no use here)
const without = { name: "without", setup(b) {
  b.onResolve({ filter: /locales\/generated\/|^next\/font\// }, a => ({ path: a.path, namespace: "without" }))
  b.onLoad({ filter: /.*/, namespace: "without" }, a => a.path.startsWith("next") ? { contents: "const font = () => ({ className: '', variable: '', style: { fontFamily: 'sans-serif' } }); export default font; export const Cabin_Sketch = font", loader: "js" } : { contents: "{}", loader: "json" })
} }
const { outputFiles } = await build({
  plugins: [without],
  entryPoints: [resolve(here, "lab.tsx")], outdir: "lab", bundle: true, write: false, minify: true, format: "iife", target: "es2022", jsx: "automatic",
  tsconfig: resolve(root, "tsconfig.json"), define: { "process.env.NODE_ENV": '"production"', "process.env": "{}" }, logLevel: "error",
})
const text = ext => outputFiles.find(f => f.path.endsWith(ext)).text
await mkdir(dirname(out), { recursive: true })
await writeFile(out, `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><title>Laboratório de desenho</title>
<meta name="claude:search" content="Compara as mesmas cenas do Pátio do ChicKenChess desenhadas como hoje (Canvas 2D, HTML e SVG) e em WebGL. Escolha a cena e a carga, veja os quadros por segundo e rode a medição neste aparelho. Benchmark de desempenho gráfico em tela cheia, com hordas de zumbis, chuva e a rua de Dortmund.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>${await readFile(resolve(here, "page.css"), "utf8")}${text(".css")}</style></head>
<body><div id="lab"></div><script>${text(".js").replaceAll("</script", "<\\/script")}</script></body></html>`)
console.log(out)
