import type { FlowerId, GreenId, VaseId } from '../types/bouquet'
import { floristFlowerSvg, floristGreenSvg, floristVaseSvg } from './floristSvg'

const defs = (id: string, a: string, b: string, c = '#ffffff') => `
<defs>
  <radialGradient id="${id}" cx="42%" cy="35%" r="70%">
    <stop offset="0" stop-color="${c}" stop-opacity="0.95"/>
    <stop offset="0.38" stop-color="${a}" stop-opacity="0.92"/>
    <stop offset="1" stop-color="${b}" stop-opacity="0.96"/>
  </radialGradient>
  <filter id="${id}Soft" x="-20%" y="-20%" width="140%" height="140%">
    <feGaussianBlur stdDeviation="0.35"/>
  </filter>
</defs>`

const wrap = (body: string, viewBox = '0 0 120 120') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${body}</svg>`

function petals(count: number, rx: number, ry: number, distance: number, fill: string, opacity = 0.88, offset = 0) {
  return Array.from({ length: count }, (_, index) => {
    const angle = (360 / count) * index + offset
    return `<ellipse cx="60" cy="${60 - distance}" rx="${rx}" ry="${ry}" fill="${fill}" opacity="${opacity}" transform="rotate(${angle} 60 60)"/>`
  }).join('')
}

const flowerBodies: Partial<Record<FlowerId, string>> = {
  peony: `${defs('peony', '#ffc1d6', '#e9739f')}<g filter="url(#peonySoft)">${petals(12, 22, 31, 22, 'url(#peony)', 0.72)}${petals(9, 17, 24, 13, '#ffd9e6', 0.78, 18)}${petals(7, 11, 17, 6, '#ef8cb0', 0.78, 8)}<circle cx="60" cy="61" r="12" fill="#d85d8b" opacity="0.65"/><path d="M48 59c8-10 18-10 25 1M50 66c7 5 15 5 22-1" stroke="#fff3f6" stroke-width="2" fill="none" opacity="0.65"/></g>`,
  daisy: `${defs('daisy', '#ffffff', '#dfe6eb')}<g>${petals(22, 6, 31, 27, 'url(#daisy)', 0.96)}<circle cx="60" cy="60" r="18" fill="#f2b51f"/><circle cx="60" cy="60" r="11" fill="#d98c12" opacity="0.6"/><path d="M48 58h24M51 51l18 18M51 69l18-18" stroke="#ffe076" opacity="0.65"/></g>`,
  ranunculus: `${defs('ranunculus', '#ffc09c', '#ee7a62', '#fff1df')}<g>${[39, 31, 23, 15].map((r, i) => `<circle cx="60" cy="60" r="${r}" fill="${['url(#ranunculus)', '#f8a37f', '#ffd1b4', '#e7735f'][i]}" opacity="0.84"/>`).join('')}<path d="M34 61c12-25 39-28 53 0M42 66c10-18 28-19 37 0M50 65c6-8 15-9 21 1" fill="none" stroke="#fff0e5" stroke-width="2.4" opacity="0.8"/></g>`,
  sunflower: `${defs('sunflower', '#ffd84a', '#ec9a10', '#fff6a8')}<g>${petals(20, 8, 29, 29, 'url(#sunflower)', 0.94)}<circle cx="60" cy="60" r="22" fill="#6b3b13"/><circle cx="60" cy="60" r="15" fill="#a65f1b" opacity="0.6"/>${Array.from({ length: 18 }, (_, i) => `<circle cx="${60 + Math.cos(i) * (i % 3 + 4) * 3}" cy="${60 + Math.sin(i) * (i % 4 + 3) * 3}" r="1.5" fill="#f0a32a" opacity="0.65"/>`).join('')}</g>`,
  hydrangea: `${defs('hydrangea', '#9db7ff', '#6575ce', '#f1f4ff')}<g>${Array.from({ length: 23 }, (_, i) => {
    const angle = i * 2.4
    const distance = 7 + (i % 6) * 5
    const x = 60 + Math.cos(angle) * distance
    const y = 60 + Math.sin(angle) * distance
    return `<g transform="translate(${x} ${y}) rotate(${i * 21}) scale(0.62) translate(-60 -60)">${petals(4, 9, 14, 10, i % 3 ? 'url(#hydrangea)' : '#c8b8ff', 0.86)}<circle cx="60" cy="60" r="4" fill="#f3f0ff"/></g>`
  }).join('')}</g>`,
  rose: `${defs('rose', '#ff6f84', '#be213e', '#ffc0c8')}<g>${petals(9, 21, 29, 20, 'url(#rose)', 0.88)}<path d="M38 63c3-24 34-32 47-9 8 14-5 30-24 30-14 0-24-8-23-21z" fill="#d93250" opacity="0.88"/><path d="M47 62c3-14 22-18 29-4 4 9-4 17-15 17-9 0-14-5-14-13zM54 61c3-6 11-7 14-1" fill="none" stroke="#ffd1d7" stroke-width="2.4"/></g>`,
  tulip: `${defs('tulip', '#ffd0e2', '#ec6a9a', '#fff7fb')}<g><path d="M34 47c9 4 16 12 20 29-17-4-25-15-20-29z" fill="url(#tulip)"/><path d="M86 47c-9 4-16 12-20 29 17-4 25-15 20-29z" fill="url(#tulip)"/><path d="M42 39c9 9 15 22 18 42 3-20 9-33 18-42 6 22-1 43-18 47-17-4-24-25-18-47z" fill="#f58cb3"/><path d="M60 82V43" stroke="#fff1f7" stroke-width="2" opacity="0.7"/></g>`,
  lily: `${defs('lily', '#ffffff', '#f6a1c0', '#ffffff')}<g>${[0, 60, 120, 180, 240, 300].map(angle => `<path d="M60 60C47 43 50 20 60 9c10 11 13 34 0 51z" fill="url(#lily)" opacity="0.94" transform="rotate(${angle} 60 60)"/><path d="M60 54V23" stroke="#e45d8d" stroke-width="1.5" opacity="0.58" transform="rotate(${angle} 60 60)"/>`).join('')}<circle cx="60" cy="60" r="8" fill="#f8d2df"/>${[0, 72, 144, 216, 288].map(angle => `<path d="M60 60v-20" stroke="#8d5c24" stroke-width="1.2" transform="rotate(${angle} 60 60)"/><circle cx="60" cy="39" r="2.4" fill="#d1782a" transform="rotate(${angle} 60 60)"/>`).join('')}</g>`
}

const vaseBodies: Partial<Record<VaseId, string>> = {
  pinkRound: `${defs('vasePink', '#f7c7ca', '#d98f99', '#fff3f2')}<ellipse cx="80" cy="176" rx="54" ry="8" fill="#8d5d71" opacity="0.16"/><path d="M58 20h44c-5 17 0 25 13 38 25 25 26 74 4 99-12 14-25 18-39 18s-27-4-39-18C19 132 20 83 45 58c13-13 18-21 13-38z" fill="url(#vasePink)"/><path d="M57 20h46" stroke="#f3a9b3" stroke-width="7" stroke-linecap="round"/><path d="M47 86c-12 30-4 58 18 76" stroke="#fff" stroke-width="6" opacity="0.28" fill="none"/><path d="M92 63c17 18 22 49 8 75" stroke="#c97884" stroke-width="5" opacity="0.18" fill="none"/>`,
  celadon: `${defs('vaseCeladon', '#d8eadb', '#86a99a', '#fbfff8')}<ellipse cx="80" cy="176" rx="52" ry="8" fill="#315e52" opacity="0.15"/><path d="M42 18h76l-8 151H50z" fill="url(#vaseCeladon)"/><path d="M42 18h76" stroke="#b1cfbd" stroke-width="8" stroke-linecap="round"/><path d="M55 31c11 21-10 40 2 66 9 20 2 45-4 63M99 38c-14 25 12 39 0 60-12 20 4 42 6 63" fill="none" stroke="#698f7d" stroke-width="5" opacity="0.32"/>`,
  glassJar: `${defs('vaseGlass', '#f7fbff', '#c8d9de', '#ffffff')}<ellipse cx="80" cy="176" rx="50" ry="8" fill="#4d6670" opacity="0.13"/><path d="M48 25h64v16c13 10 20 26 20 48v58c0 15-10 25-25 25H53c-15 0-25-10-25-25V89c0-22 7-38 20-48z" fill="url(#vaseGlass)" opacity="0.76" stroke="#b8cbd0" stroke-width="3"/><path d="M45 21h70" stroke="#b9ccd2" stroke-width="9" stroke-linecap="round"/><path d="M48 52c35 12 47 0 64 0" stroke="#d7a465" stroke-width="5" fill="none"/><path d="M107 54l15 27-17-4z" fill="#f2d0a0" stroke="#bd8a50"/><path d="M50 84v65" stroke="#fff" stroke-width="7" opacity="0.48"/>`,
  blueBowl: `${defs('vaseBlue', '#c5dbef', '#6d93ba', '#f8fcff')}<ellipse cx="80" cy="176" rx="61" ry="8" fill="#2f4c6d" opacity="0.15"/><path d="M27 92h106c-4 46-26 77-53 77S31 138 27 92z" fill="url(#vaseBlue)"/><ellipse cx="80" cy="92" rx="54" ry="13" fill="#a8c7e3"/><ellipse cx="80" cy="92" rx="45" ry="7" fill="#577da5" opacity="0.45"/><path d="M45 113c18 15 49 18 70 0" stroke="#fff" stroke-width="5" opacity="0.35" fill="none"/>`
}

const leaf = (x: number, y: number, rotate: number, fill: string, scale = 1) =>
  `<ellipse cx="${x}" cy="${y}" rx="${8 * scale}" ry="${17 * scale}" transform="rotate(${rotate} ${x} ${y})" fill="${fill}" opacity="0.78"/>`

const greenBodies: Partial<Record<Exclude<GreenId, 'none'>, string>> = {
  eucalyptus: `<g fill="none" stroke="#66806d" stroke-width="3" opacity="0.8"><path d="M120 220C88 155 68 105 34 48M122 220c18-70 39-117 82-165M118 220c-8-65-11-120 4-178"/></g>${[[45,60,-35],[62,88,-50],[78,118,-30],[52,103,40],[94,145,-45],[187,72,35],[165,98,48],[148,126,32],[178,128,-35],[137,156,40],[122,56,0],[112,88,-35],[132,113,35]].map(([x, y, r], i) => leaf(x, y, r, i % 2 ? '#8eaa96' : '#b8cbbb', 1.35)).join('')}`,
  fern: `<g fill="none" stroke="#3f7d4a" stroke-width="3"><path d="M119 220C99 160 82 105 51 38M123 220c19-62 42-113 84-158"/></g>${Array.from({ length: 13 }, (_, i) => `<path d="M${55 + i * 5} ${45 + i * 13}l-25 ${-8 + i % 2 * 4}M${55 + i * 5} ${45 + i * 13}l23 ${-14 + i % 3 * 4}" stroke="${i % 2 ? '#5d9b58' : '#7caf64'}" stroke-width="6" stroke-linecap="round" opacity="0.78"/>`).join('')}${Array.from({ length: 12 }, (_, i) => `<path d="M${198 - i * 7} ${66 + i * 12}l26 ${-4 + i % 2 * 5}M${198 - i * 7} ${66 + i * 12}l-21 ${-15 + i % 3 * 3}" stroke="${i % 2 ? '#5b9555' : '#87b86d'}" stroke-width="6" stroke-linecap="round" opacity="0.76"/>`).join('')}`,
  rosemary: `<g fill="none" stroke="#617b5d" stroke-width="2.6"><path d="M119 220C97 151 84 102 63 35M121 220c12-75 32-126 66-174M120 220c0-66 3-116 15-175"/></g>${Array.from({ length: 36 }, (_, i) => {
    const branch = i % 3
    const t = Math.floor(i / 3)
    const x = branch === 0 ? 65 + t * 4.5 : branch === 1 ? 185 - t * 5.2 : 135 - t * 1.2
    const y = 43 + t * 14
    return `<path d="M${x} ${y}l${i % 2 ? 14 : -14} -9" stroke="${i % 4 ? '#80a07a' : '#a8bea0'}" stroke-width="3.2" stroke-linecap="round"/>`
  }).join('')}`
}

export function flowerSvg(id: FlowerId) {
  return floristFlowerSvg(id) || wrap(flowerBodies[id] || '')
}

export function vaseSvg(id: VaseId) {
  return floristVaseSvg(id) || wrap(vaseBodies[id] || '', '0 0 160 190')
}

export function greenSvg(id: GreenId) {
  if (id === 'none') return wrap('', '0 0 240 230')
  return floristGreenSvg(id) || wrap(greenBodies[id] || '', '0 0 240 230')
}

export function stemSvg() {
  return wrap('<path d="M10 0C7 34 13 70 10 120" stroke="#4f8b55" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M10 52C25 38 31 44 37 50 26 56 18 57 10 52z" fill="#79aa70" opacity="0.8"/>', '0 0 40 120')
}

export function svgDataUri(svg: string) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}
