// Whether both technologies show the same picture: the same instant of each scene, side by side, and how far apart their
// pixels are. node scripts/render-lab/compare.cjs <page.html> <folder> [scene,scene] [webgl|tuned|game|planes|back] [desktop|phone]
/* global require, process, console, window, document */
const { chromium } = require("playwright"), path = require("node:path")
;(async () => {
  const [page = ".artifacts/render-lab.html", out = "/tmp", only, other = "webgl", screen = "desktop"] = process.argv.slice(2)
  const browser = await chromium.launch(), tab = await browser.newPage({ ...(screen === "phone" ? { viewport: { width: 392, height: 756 }, deviceScaleFactor: 2.8, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } }) })
  tab.on("pageerror", e => console.log("ERROR", e.message))
  await tab.goto("file://" + path.resolve(page))
  await tab.waitForFunction(() => window.lab)
  await tab.addStyleTag({ content: "select, select ~ * { visibility: hidden } div:has(> select) { background: none !important }" })
  // (dolls: always the last, since it stops the page's clock)
  for (const scene of (only ?? "horde,blood,notes,aliens,rain,street,zoom,all,dolls").split(",")) {
    const shots = []
    for (const tech of ["today", other]) {
      await tab.evaluate(async ([scene, tech]) => {
        const { lab } = window, next = window.nativeFrame ??= window.requestAnimationFrame.bind(window), load = { dolls: 24, horde: 40, notes: 20, blood: 6, aliens: 60, rain: 100, all: 25 }[scene] ?? 0
        await lab.show(scene, tech, load)
        // (the characters move by themselves: they walk for a while and stop, for good, on their first picture)
        if (scene === "dolls" && tech === "today") { await new Promise(r => setTimeout(r, 3000)); window.requestAnimationFrame = () => 0 }
        lab.hold(3.2)
        // (the figures' pictures arrive by themselves)
        for (let i = 0; i < 6; i++) { await new Promise(r => setTimeout(r, 120)); lab.draw() }
        // (theirs are painted a few at each frame)
        if (scene === "dolls" && tech === "webgl") { for (let i = 0; i < 400 && lab.dolls.drawn < load; i++) { lab.dolls.paint(); await new Promise(r => setTimeout(r, 10)) } if (lab.dolls.drawn < load) throw new Error(`only ${lab.dolls.drawn} characters in WebGL`) }
        await new Promise(r => next(() => next(r)))
      }, [scene, tech])
      shots.push((await tab.screenshot({ path: path.join(out, `${scene}-${tech}.png`) })).toString("base64"))
    }
    const off = await tab.evaluate(async shots => {
      const px = await Promise.all(shots.map(async s => { const i = new Image(); i.src = "data:image/png;base64," + s; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const x = c.getContext("2d"); x.drawImage(i, 0, 0); return x.getImageData(0, 0, c.width, c.height).data }))
      let sum = 0, far = 0
      for (let i = 0; i < px[0].length; i += 4) { const d = (Math.abs(px[0][i] - px[1][i]) + Math.abs(px[0][i + 1] - px[1][i + 1]) + Math.abs(px[0][i + 2] - px[1][i + 2])) / 3; sum += d; if (d > 40) far++ }
      return { mean: sum / (px[0].length / 4), far: far / (px[0].length / 4) * 100 }
    }, shots)
    console.log(`${scene}: mean difference ${off.mean.toFixed(2)} of 255, ${off.far.toFixed(2)}% of the pixels far apart`)
  }
  await browser.close()
})()
