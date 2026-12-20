// Draws the sample camera-trap photos and heatmaps in public/media. Run with: npm run media
// The scenes are SVG, so a Chromium browser turns them into JPG and PNG. Set BROWSER to use another one.
import { execFileSync } from "node:child_process"
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { pathToFileURL } from "node:url"

const W = 960
const H = 640
const OUT = new URL("../public/media/", import.meta.url)

let seed = 7
const random = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) | 0
  return (seed >>> 0) / 4294967296
}
const range = (low, high) => low + random() * (high - low)
const times = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join("")

/* Setting */

const DAY = { sky: "#b9c9ae", far: "#5f7a5c", mid: "#34502f", near: "#14240f", leaf: ["#2f5223", "#45702f", "#5d8a3c", "#24421c"], bark: "#3a3226" }
const MIST = { sky: "#cfd8d3", far: "#8fa39a", mid: "#556d5c", near: "#1d2f22", leaf: ["#375443", "#4c6b50", "#68845f", "#2a4234"], bark: "#3f3a32" }
const SLOPE = { sky: "#d5dcd8", far: "#9db08f", mid: "#8b9a5d", near: "#4d5a2c", leaf: ["#7d8c48", "#96a25a", "#b0b26c", "#5f6d35"], bark: "#6d675a" }
const NIGHT = { sky: "#2b2b2b", far: "#3a3a3a", mid: "#4d4d4d", near: "#8a8a8a", leaf: ["#6a6a6a", "#858585", "#a0a0a0", "#565656"], bark: "#5e5e5e" }

const blade = (x, y, length, lean, fill) =>
  `<path d="M${x - 4} ${y} Q${x + lean * 0.3} ${y - length * 0.6} ${x + lean} ${y - length} Q${x + lean * 0.4 + 6} ${y - length * 0.5} ${x + 5} ${y}Z" fill="${fill}"/>`
const leaf = (x, y, size, turn, fill) =>
  `<path transform="translate(${x} ${y}) rotate(${turn}) scale(${size})" d="M0 0C8 -14 30 -16 46 0C30 12 10 12 0 0Z" fill="${fill}"/>`
const any = (items) => items[Math.floor(random() * items.length)]

function background(c, open) {
  return `
    <rect width="${W}" height="${H}" fill="url(#sky)"/>
    <g filter="url(#far)">
      ${open ? `<path d="M0 300Q240 210 470 270T960 190V640H0Z" fill="${c.far}"/><path d="M0 420Q300 340 560 400T960 350V640H0Z" fill="${c.mid}"/>` : times(60, () => `<circle cx="${range(0, W)}" cy="${range(-20, 420)}" r="${range(30, 90)}" fill="${any([c.far, c.mid, c.far, c.sky])}" opacity="${range(0.25, 0.7)}"/>`) + times(7, () => `<rect x="${range(0, W)}" y="-10" width="${range(14, 44)}" height="520" fill="${c.bark}" opacity="${range(0.4, 0.8)}"/>`)}
      ${open ? "" : times(26, () => `<circle cx="${range(0, W)}" cy="${range(0, 300)}" r="${range(5, 17)}" fill="${c.sky}" opacity="${range(0.25, 0.65)}"/>`)}
    </g>
    <g filter="url(#mid)">${times(open ? 60 : 110, () => (open ? blade(range(0, W), range(430, 560), range(30, 80), range(-20, 20), any(c.leaf)) : leaf(range(-20, W), range(260, 560), range(0.7, 1.7), range(0, 360), any(c.leaf))))}</g>
    <path d="M0 ${open ? 520 : 545}Q260 ${open ? 490 : 520} 500 ${open ? 525 : 550}T960 530V640H0Z" fill="${c.near}" filter="url(#mid)"/>`
}

const foreground = (c, open) =>
  `<g filter="url(#near)">${times(open ? 70 : 34, () => blade(range(-10, W + 10), 660, range(40, open ? 130 : 105), range(-46, 46), any(c.leaf)))}</g>`

/* Animals. Each faces right and is drawn around its own origin. */

const limb = (d, color, width) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`

function bird({ back, belly, head = back, wing = back, tail = back, bill = "#2a2420", billSize = 1, brow, bulk = 1, cap }) {
  return `
    <g transform="scale(1 ${bulk})">
      <path d="M-78 88C-40 74 10 60 60 58L66 96C20 102 -40 104 -76 100Z" fill="${tail}"/>
      <path d="M36 82C44 50 92 30 132 26C150 24 166 40 160 64C154 98 116 122 82 118C56 114 40 102 36 82Z" fill="${back}"/>
      <path d="M62 108C90 122 140 112 156 74C160 60 156 50 150 46C136 70 104 92 62 108Z" fill="${belly}"/>
      <path d="M118 40C118 16 138 0 160 2C182 4 194 18 192 34C190 54 166 66 144 62C128 60 118 52 118 40Z" fill="${head}"/>
      ${cap ? `<path d="M122 26C128 8 146 0 162 2C176 4 186 10 190 20C168 14 142 16 122 26Z" fill="${cap}"/>` : ""}
      <path d="M-6 92C30 60 78 46 116 54C128 58 130 70 120 80C88 100 40 102 -6 92Z" fill="${wing}"/>
      ${times(5, (i) => `<path d="M${4 + i * 14} ${90 - i * 3}Q${50 + i * 10} ${80 - i * 5} ${104 + i * 3} ${70 - i * 3}" stroke="#000" stroke-opacity=".22" stroke-width="2" fill="none"/>`)}
      ${brow ? `<path d="M150 20Q168 12 186 20" stroke="${brow}" stroke-width="5" fill="none" stroke-linecap="round"/>` : ""}
    </g>
    <g transform="translate(190 ${30 * bulk}) scale(${billSize})"><path d="M-4 -8Q16 -8 ${billSize > 1.5 ? "34 10" : "30 4"}Q12 8 -4 8Z" fill="${bill}"/></g>
    <circle cx="170" cy="${29 * bulk}" r="6" fill="#0c0a08"/><circle cx="172" cy="${27 * bulk}" r="1.8" fill="#fff"/>
    ${limb(`M92 ${116 * bulk}L96 ${140 * bulk}M112 ${114 * bulk}L118 ${140 * bulk}`, "#5a4636", 5)}`
}

const leg = (x, top, color, sock, w) =>
  `<path d="M${x - 13 * w} ${top}C${x - 10 * w} ${top + 34} ${x - 8 * w} 132 ${x - 5 * w} 146L${x - 4 * w} 190H${x + 5 * w}L${x + 5 * w} 146C${x + 9 * w} 128 ${x + 13 * w} ${top + 30} ${x + 15 * w} ${top}Z" fill="${color}"/><path d="M${x - 5 * w} 146L${x - 4 * w} 192H${x + 6 * w}L${x + 5 * w} 146Z" fill="${sock}"/>`

function hoofed({ coat, under = coat, legs = coat, stocky = 1, horns, eye = "#0c0a08" }) {
  const hornsPath = {
    tahr: limb("M232 -26C222 -44 208 -50 196 -44", "#2c261f", 10),
    gaur: limb("M226 -22C236 -44 258 -48 262 -66", "#b0b0b0", 10) + limb("M214 -22C204 -44 190 -46 190 -64", "#c6c6c6", 10),
    antlers: limb("M222 -32C212 -70 226 -100 220 -128M216 -62L242 -84M220 -100L240 -122", "#8a8a8a", 7) + limb("M232 -32C240 -68 258 -90 256 -118M242 -66L264 -78", "#9c9c9c", 7),
  }[horns]
  return `
    ${leg(48, 70, under, legs, stocky)}${leg(182, 66, under, legs, stocky)}
    <path d="M14 46C12 10 50 0 92 ${-4 * stocky}C134 ${-16 * stocky} 172 ${-14 * stocky} 196 4C212 18 206 60 184 ${76 * stocky}C150 ${94 * stocky} 84 ${80 * stocky} 46 ${78 * stocky}C20 76 14 66 14 46Z" fill="${coat}"/>
    <path d="M150 2C176 -8 196 -36 222 -36C240 -34 258 -16 276 2C280 12 272 19 260 16C244 13 230 12 222 22C212 44 204 62 184 70Z" fill="${coat}"/>
    <path d="M214 -24C200 -36 188 -34 180 -26C190 -16 204 -14 214 -18Z" fill="${coat}"/>
    ${hornsPath ?? ""}
    ${leg(32, 60, coat, legs, stocky)}${leg(164, 62, coat, legs, stocky)}
    ${limb("M18 32C6 44 6 58 9 70", coat, 7)}
    <circle cx="240" cy="-10" r="5" fill="${eye}"/>`
}

const squirrel = `
  ${limb("M30 70C-30 70 -62 110 -58 190C-56 220 -44 236 -34 244", "#2a1714", 40)}
  <path d="M20 84C18 40 60 18 100 22C140 24 158 52 148 82C130 104 50 108 20 84Z" fill="#5d2418"/>
  <path d="M48 96C84 106 130 98 148 74C154 92 140 104 112 108C84 110 60 106 48 96Z" fill="#d8b98c"/>
  <path d="M130 34C134 8 156 -4 176 0C196 6 206 22 204 32C196 44 172 52 150 52Z" fill="#7a3421"/>
  <path d="M148 6L144 -16L162 -2Z" fill="#4a1b12"/><path d="M176 30C188 34 200 34 204 32C198 44 180 50 164 50Z" fill="#d8b98c"/>
  ${limb("M60 98L70 112M124 96L136 112", "#3a1712", 15)}
  <circle cx="180" cy="18" r="6" fill="#0c0a08"/><circle cx="182" cy="16" r="1.8" fill="#fff"/>`

const langur = `
  ${limb("M34 116C-12 130 -34 180 -26 250", "#16130f", 13)}
  <path d="M30 130C18 70 48 14 92 12C130 12 142 50 138 88C136 120 128 136 110 140C80 146 46 144 30 130Z" fill="#191613"/>
  ${limb("M54 132C82 96 120 92 128 132M120 60C142 84 148 110 140 136", "#14110e", 24)}
  <circle cx="122" cy="-6" r="38" fill="#7d5d3a"/><circle cx="130" cy="0" r="27" fill="#15120f"/>
  <circle cx="126" cy="-5" r="3.4" fill="#a9763a"/><circle cx="143" cy="-5" r="3.4" fill="#a9763a"/>
  <path d="M128 14Q136 18 144 13" stroke="#4a4038" stroke-width="2.5" fill="none"/>`

const branch = (c) =>
  `<g filter="url(#soft)">${limb("M-40 470C200 430 420 452 620 440S900 396 1000 404", c.bark, 26)}${limb("M-40 463C200 423 420 445 620 433S900 389 1000 397", "#ffffff22", 5)}${limb("M640 438C700 400 720 350 770 316", c.bark, 13)}${times(16, () => leaf(range(650, 860), range(290, 440), range(0.8, 1.5), range(0, 360), any(c.leaf)))}</g>`

/* Where the animal stands, and where the model looked: [x, y, spread, weight] in photo pixels. */

const perched = (art, scene = DAY, scale = 1.75) => ({
  scene,
  perch: true,
  art: `<g transform="translate(280 ${446 - 138 * scale}) scale(${scale})">${art}</g>`,
  focus: [[280 + 160 * scale, 446 - 106 * scale, 78, 1], [280 + 96 * scale, 446 - 66 * scale, 110, 0.62]],
})
const standing = (art, scene, scale = 1.7, open = false) => ({
  scene,
  open,
  fur: 4,
  art: `<g transform="translate(250 ${556 - 194 * scale}) scale(${scale})">${art}</g>`,
  focus: [[250 + 228 * scale, 556 - 208 * scale, 84, 1], [250 + 120 * scale, 556 - 150 * scale, 130, 0.6]],
})

const SCENES = {
  "nilgiri-laughingthrush": perched(bird({ back: "#5d5238", belly: "#9c5a30", head: "#6c6656", wing: "#4b4530", cap: "#3c3b3c", brow: "#eceadf" }), MIST),
  "malabar-whistling-thrush": perched(bird({ back: "#141c38", belly: "#0e1428", head: "#101730", wing: "#22346e", cap: "#2c4fae" })),
  "nilgiri-flycatcher": perched(bird({ back: "#35588c", belly: "#8d9db4", head: "#2d4f86", wing: "#2a4470" }), MIST, 1.5),
  "white-bellied-shortwing": perched(bird({ back: "#2f4660", belly: "#dcdcd2", head: "#2a3f58", wing: "#263a50", brow: "#b9c7d6" }), MIST, 1.5),
  "black-and-orange-flycatcher": perched(bird({ back: "#c8641a", belly: "#e08a35", head: "#15120f", wing: "#15120f", tail: "#b95a16" }), MIST, 1.45),
  "nilgiri-wood-pigeon": perched(bird({ back: "#5a4a58", belly: "#8f8d9b", head: "#9aa0ad", wing: "#4c3c44", bill: "#c9a27a", bulk: 1.16 }), DAY, 1.8),
  "malabar-grey-hornbill": perched(bird({ back: "#6d6f70", belly: "#a5a6a2", head: "#7d7f7f", wing: "#4b4d4e", bill: "#d39a3e", billSize: 2.2, brow: "#d8d8d2" })),
  "indian-scimitar-babbler": perched(bird({ back: "#5d5547", belly: "#e6e2d6", head: "#4a453c", wing: "#544c3e", bill: "#e2b33c", billSize: 1.7, brow: "#f2efe6" })),
  "himalayan-monal": perched(bird({ back: "#1f5c62", belly: "#16201f", head: "#1f6b4c", wing: "#2a3f86", tail: "#a8632c", cap: "#2f8a6a", bulk: 1.15 }), MIST, 1.8),
  "nilgiri-tahr": standing(hoofed({ coat: "#5c4a35", under: "#83705a", legs: "#3c2f22", horns: "tahr" }), SLOPE, 1.6, true),
  "indian-gaur": standing(hoofed({ coat: "#3c3c3c", under: "#313131", legs: "#b4b4b4", stocky: 1.25, horns: "gaur", eye: "#f4f4f4" }), NIGHT, 1.75),
  sambar: standing(hoofed({ coat: "#7e7e7e", under: "#9a9a9a", legs: "#8c8c8c", horns: "antlers", eye: "#fafafa" }), NIGHT),
  "malabar-giant-squirrel": { ...perched(squirrel, DAY, 1.55), art: `<g transform="translate(300 271) scale(1.55)">${squirrel}</g>` },
  "nilgiri-langur": { ...perched(langur, DAY, 1.6), art: `<g transform="translate(330 222) scale(1.6)">${langur}</g>`, focus: [[530, 214, 82, 1], [470, 360, 115, 0.55]] },
  empty: { scene: DAY, art: "", focus: [[700, 520, 100, 0.5], [180, 560, 80, 0.35], [470, 300, 130, 0.22]] },
}

function svg({ scene, art, perch, open, fur = 10 }, blurred) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
    <defs>
      <linearGradient id="sky" x2="0" y2="1"><stop stop-color="${scene.sky}"/><stop offset=".7" stop-color="${scene.mid}"/></linearGradient>
      <radialGradient id="vignette" r=".75"><stop offset=".45" stop-opacity="0"/><stop offset="1" stop-opacity=".62"/></radialGradient>
      <linearGradient id="light" x2=".3" y2="1"><stop stop-color="#fff" stop-opacity=".34"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-opacity=".5"/></linearGradient>
      <filter id="far"><feGaussianBlur stdDeviation="15"/></filter>
      <filter id="mid"><feGaussianBlur stdDeviation="5"/></filter>
      <filter id="near"><feGaussianBlur stdDeviation="3.2"/></filter>
      <filter id="soft"><feGaussianBlur stdDeviation="1.2"/></filter>
      <filter id="coat" x="-10%" y="-20%" width="120%" height="140%">
        <feTurbulence type="fractalNoise" baseFrequency=".05 .16" numOctaves="4" seed="3" result="grain"/>
        <feDisplacementMap in="SourceGraphic" in2="grain" scale="${fur}" result="fur"/>
        <feColorMatrix in="grain" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.5 0 0 0 -.5" result="dark"/>
        <feComposite in="dark" in2="fur" operator="in" result="texture"/>
        <feFlood flood-color="#fff" flood-opacity=".9" result="white"/>
        <feMorphology in="fur" operator="erode" radius="1"/><feGaussianBlur stdDeviation="12" result="core"/>
        <feOffset in="core" dy="16" result="lower"/>
        <feComposite in="fur" in2="lower" operator="out" result="top"/>
        <feComposite in="white" in2="top" operator="in"/><feGaussianBlur stdDeviation="3"/><feComposite in2="fur" operator="in" result="rim"/>
        <feComponentTransfer in="rim" result="rimlight"><feFuncA type="linear" slope=".3"/></feComponentTransfer>
        <feOffset in="core" dy="-20" result="upper"/>
        <feComposite in="fur" in2="upper" operator="out"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .6 0"/><feGaussianBlur stdDeviation="5"/><feComposite in2="fur" operator="in" result="shade"/>
        <feMerge result="lit"><feMergeNode in="fur"/><feMergeNode in="texture"/><feMergeNode in="shade"/><feMergeNode in="rimlight"/></feMerge>
        <feGaussianBlur in="lit" stdDeviation="${blurred ? "15 2.5" : "1"}"/>
      </filter>
      <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="5"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  .9 0 0 0 -.22"/></filter>
    </defs>
    ${background(scene, open)}
    ${perch ? branch(scene) : art ? `<ellipse cx="470" cy="560" rx="250" ry="26" opacity=".5" filter="url(#mid)"/>` : ""}
    ${art ? `<g filter="url(#coat)">${art}</g>` : ""}
    ${foreground(scene, open)}
    <rect width="${W}" height="${H}" fill="url(#vignette)"/>
    <rect width="${W}" height="${H}" filter="url(#grain)" opacity="${scene === NIGHT || blurred ? 0.5 : 0.26}"/>
  </svg>`
}

// The heatmap uses the app's own magma tokens.
const css = readFileSync(new URL("../src/index.css", import.meta.url), "utf8")
const MAGMA = Array.from({ length: 9 }, (_, i) => css.match(new RegExp(`--magma-${i}: #(\\w{6})`))[1].match(/../g).map((hex) => parseInt(hex, 16)))

const jobs = Object.entries(SCENES).flatMap(([name, scene]) => [
  { file: `${name}.jpg`, svg: svg(scene) },
  ...(scene.art ? [{ file: `${name}-blurred.jpg`, svg: svg(scene, true) }] : []),
  { file: `${name}_cam.png`, focus: scene.focus },
])

/** Runs in the browser. */
async function draw(jobs, MAGMA, W, H) {
  const results = []
  for (const { file, svg, focus } of jobs) {
    const canvas = document.createElement("canvas")
    canvas.width = svg ? W : W / 4
    canvas.height = svg ? H : H / 4
    const context = canvas.getContext("2d")
    if (svg) {
      const image = new Image()
      image.src = `data:image/svg+xml,${encodeURIComponent(svg)}`
      await image.decode()
      context.drawImage(image, 0, 0)
    } else {
      const pixels = context.createImageData(canvas.width, canvas.height)
      for (let i = 0; i < pixels.data.length; i += 4) {
        const x = ((i / 4) % canvas.width) * 4
        const y = Math.floor(i / 4 / canvas.width) * 4
        const heat = focus.reduce((sum, [fx, fy, spread, weight]) => sum + weight * Math.exp(-((x - fx) ** 2 + (y - fy) ** 2) / (2 * spread ** 2)), 0)
        const at = Math.min(0.06 + heat * 0.9, 0.999) * 8
        const low = Math.floor(at)
        for (let c = 0; c < 3; c++) pixels.data[i + c] = MAGMA[low][c] + (MAGMA[low + 1][c] - MAGMA[low][c]) * (at - low)
        pixels.data[i + 3] = 255
      }
      context.putImageData(pixels, 0, 0)
    }
    results.push(`${file}=${canvas.toDataURL(svg ? "image/jpeg" : "image/png", 0.82).split(",")[1]}`)
  }
  document.body.textContent = `BEGIN ${results.join(" ")} END`
}

const browser = [
  process.env.BROWSER,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].find((path) => path && existsSync(path))
if (!browser) throw new Error("No Chromium browser found. Set BROWSER to the path of Edge or Chrome.")

const work = mkdtempSync(join(tmpdir(), "canopyiq-photos-"))
try {
  const page = join(work, "page.html")
  const data = JSON.stringify(jobs).replaceAll("<", "\\u003c")
  writeFileSync(page, `<!doctype html><body><script>(${draw})(${data},${JSON.stringify(MAGMA)},${W},${H})</script>`)
  const html = execFileSync(
    browser,
    ["--headless", "--disable-gpu", "--no-first-run", `--user-data-dir=${join(work, "profile")}`, "--virtual-time-budget=60000", "--dump-dom", pathToFileURL(page).href],
    { encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"], timeout: 100_000 }
  )
  const body = html.match(/BEGIN ([\s\S]*) END/)?.[1]
  if (!body) throw new Error("The browser did not finish drawing.")
  for (const item of body.split(" ")) {
    const split = item.indexOf("=")
    writeFileSync(new URL(item.slice(0, split), OUT), Buffer.from(item.slice(split + 1), "base64"))
  }
  console.log(`${jobs.length} images written`)
} finally {
  rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
}
