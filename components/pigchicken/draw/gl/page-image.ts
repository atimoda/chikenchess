// A piece of the page as an image, exactly as the browser draws it: the piece is cut out with the bare boxes around it
// (their filters and opacity), the page's own style rules that reach it and the files it shows, all inside one SVG.
// For the scenery in WebGL (scenery.ts). A browser that does not let such an image be read makes the canvas refuse it.
const XHTML = "http://www.w3.org/1999/xhtml"

const files = new Map<string, Promise<string>>()
/** A file of the page, as an address that carries it whole. */
export function fileOf(href: string) {
  let f = files.get(href)
  if (!f) {
    f = fetch(href).then(r => r.blob()).then(b => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.onerror = no; r.readAsDataURL(b) }))
    files.set(href, f)
  }
  return f
}
/** The gradients, clips and patterns some markup names, wherever in the page they are. */
export function defsOf(markup: string, had = new Set<string>()): string {
  let out = ""
  for (const [, id] of markup.matchAll(/(?:url\((?:["']|&quot;)?#|href="#)([^"')&]+)/g)) {
    if (had.has(id) || markup.includes(`id="${id}"`)) continue
    had.add(id)
    const el = document.getElementById(id)
    if (el) out += defsOf(el.outerHTML, had) + el.outerHTML
  }
  return out
}

type Rule = { test: string; css: string; font?: string; range?: [number, number][] }
let rules: Rule[] = [], sheets = -1, counted = -1
// every rule that draws, in order; what moves (keyframes) stays out: the image is the piece at rest
function read(list: CSSRuleList, wrap: (css: string) => string, out: Rule[], from: string) {
  for (const r of list) {
    if (r instanceof CSSStyleRule) {
      if (/:(hover|active|focus|before|after|:)/.test(r.selectorText) && !r.selectorText.includes(",")) continue
      // (a rule with others inside it: Tailwind's variants)
      const own = r.style.cssText
      if (own) out.push({ test: r.selectorText, css: wrap(`${r.selectorText}{${own}}`) })
      if (r.cssRules?.length) for (const inner of r.cssRules) if (inner instanceof CSSMediaRule && matchMedia(inner.conditionText).matches) for (const d of inner.cssRules) if ("style" in d) out.push({ test: r.selectorText, css: wrap(`${r.selectorText}{${(d as CSSStyleRule).style.cssText}}`) })
    } else if (r instanceof CSSMediaRule) { if (matchMedia(r.conditionText).matches) read(r.cssRules, wrap, out, from) }
    else if (r instanceof CSSFontFaceRule) out.push({ test: "", css: r.cssText.replace(/url\("(?!data:)([^"]+)"\)/g, (_, to) => `url("${new URL(to, from).href}")`), range: rangeOf(r.style.getPropertyValue("unicode-range")), font: r.style.getPropertyValue("font-family").replace(/["']/g, "").toLowerCase() })
    else if (r instanceof CSSSupportsRule) read(r.cssRules, wrap, out, from)
    else if (typeof CSSLayerBlockRule !== "undefined" && r instanceof CSSLayerBlockRule) read(r.cssRules, css => wrap(`@layer ${r.name || "x"}{${css}}`), out, from)
    else if (typeof CSSLayerStatementRule !== "undefined" && r instanceof CSSLayerStatementRule) out.push({ test: "*", css: r.cssText })
  }
}
/** The characters a font file has, as its rule says. */
const rangeOf = (said: string) => said ? said.split(",").map(r => { const [a, b] = r.trim().slice(2).split("-"); return [parseInt(a.replaceAll("?", "0"), 16), parseInt((b ?? a).replaceAll("?", "F"), 16)] as [number, number] }) : undefined
function pageRules() {
  let n = 0
  for (const s of document.styleSheets) { try { n += s.cssRules.length } catch { /* another site's */ } }
  if (sheets !== document.styleSheets.length || counted !== n) {
    rules = []; sheets = document.styleSheets.length; counted = n
    for (const s of document.styleSheets) { try { read(s.cssRules, css => css, rules, s.href ?? document.baseURI) } catch { /* another site's */ } }
  }
  return rules
}

const INHERITED = ["font-family", "font-size", "font-weight", "line-height", "color", "letter-spacing", "text-transform", "font-feature-settings", "-webkit-font-smoothing"]
/** What is common to the pieces of one root: worked out once for many of them. */
export type Setting = { style: string; read: (name: string) => string }
export function settingOf(root: Element): Setting {
  const all = getComputedStyle(root)
  return { style: INHERITED.map(k => `${k}:${all.getPropertyValue(k)}`).join(";").replaceAll('"', "'"), read: name => all.getPropertyValue(name).trim() }
}

export type Piece = { image: HTMLImageElement; w: number; h: number }
/**
 * nodes: what is shown, back to front, all inside `root`; x, y, w, h: the part of the root's own coordinates that is
 * wanted, with everything on the way standing where it was laid out (`still`: the boxes whose slide is undone).
 */
export async function pieceOf(nodes: Element[], root: Element, x: number, y: number, w: number, h: number, still: (el: Element) => boolean, setting: Setting): Promise<Piece> {
  const frame = document.createElement("div")
  const bare = (el: Element, deep: boolean) => {
    const copy = el.cloneNode(deep) as HTMLElement | SVGElement
    if (still(el)) copy.style.transform = "none"
    copy.style.willChange = ""
    return copy
  }
  for (const node of nodes) {
    let copy: Element = bare(node, true)
    for (let up = node.parentElement; up && up !== root; up = up.parentElement) { const shell = bare(up, false); shell.append(copy); copy = shell }
    frame.append(copy)
  }
  for (const el of frame.querySelectorAll("[data-gl]")) el.removeAttribute("data-gl")
  for (const el of frame.querySelectorAll("[data-patio-visible]")) el.setAttribute("data-patio-visible", "true")
  for (const el of frame.querySelectorAll("script, style, canvas")) el.remove()
  // the rules that reach it, each once
  const list = pageRules().filter(r => { if (r.font !== undefined) return false; if (r.test === "*" || r.test === ":root") return r.test === "*"; try { return frame.querySelector(r.test) !== null } catch { return false } }).map(r => r.css)
  let body = new XMLSerializer().serializeToString(frame), css = list.join("\n")
  // (the piece is a page of its own: what it names has to come along)
  const defs = defsOf(body)
  if (defs) body += `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute"><defs>${defs}</defs></svg>`
  const vars = new Map<string, string>()
  for (let look = body + css; look;) {
    let more = ""
    for (const [, name] of look.matchAll(/var\(\s*(--[\w-]+)/g)) if (!vars.has(name)) { const v = setting.read(name); vars.set(name, v); more += v }
    look = more
  }
  const words = frame.textContent?.trim()
  if (words) {
    const text = (setting.style + body + css + [...vars.values()].join()).toLowerCase(), used = [...new Set(words)].map(c => c.codePointAt(0)!)
    for (const r of rules) if (r.font && text.includes(r.font) && (!r.range || used.some(c => r.range!.some(([a, b]) => c >= a && c <= b)))) css += "\n" + r.css
  }
  const given = [...vars].filter(([, v]) => v).map(([k, v]) => `${k}:${v}`).join(";")
  for (const [all, q, href] of new Set([...(body + css).matchAll(/(?:url\((&quot;|["']?)|(?:xlink:)?href=")((?:https?:|blob:|\/)[^"')&]+)/g)].map(m => m))) {
    const file = await fileOf(href.startsWith("/") ? new URL(href, document.baseURI).href : href)
    void q
    body = body.replaceAll(all, all.replace(href, file)); css = css.replaceAll(all, all.replace(href, file))
  }
  const image = new Image()
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><style>${css.replace(/&/g, "&amp;").replace(/</g, "&lt;")}
*{animation:none!important;transition:none!important}</style><foreignObject width="${w}" height="${h}"><div xmlns="${XHTML}" style="position:absolute;left:${-x}px;top:${-y}px;width:${(root as HTMLElement).offsetWidth}px;height:${(root as HTMLElement).offsetHeight}px;${setting.style};${given.replaceAll('"', "'").replace(/&/g, "&amp;").replace(/</g, "&lt;")}">${body}</div></foreignObject></svg>`)}`
  await image.decode()
  return { image, w, h }
}
