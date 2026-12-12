// A small ring gauge for the desktop app: gradient arc, soft glow, and a
// spark that runs along the filled part. Rests under "reduce motion".

const HOT = ['#fb7185', '#f97316']

function lighten(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16)
  const ch = (v: number) => Math.round(v + (255 - v) * k)
  return `#${((ch((n >> 16) & 255) << 16) | (ch((n >> 8) & 255) << 8) | ch(n & 255)).toString(16).padStart(6, '0')}`
}

export function ringSvg(pct: number | null, color: string, hot: boolean, delay: number): string {
  const S = 36
  const r = 13
  const c = 2 * Math.PI * r
  const p = Math.max(0, Math.min(100, pct ?? 0))
  const len = (c * p) / 100
  const [a, b] = hot ? HOT : [lighten(color, 0.35), color]
  const spark = 7
  const dur = hot ? 1.3 : 2.6
  const runs = len > spark + 2
  const css =
    `.tr{stroke:rgba(255,255,255,.12)}@media (prefers-color-scheme:light){.tr{stroke:rgba(0,0,0,.1)}}` +
    `.sp{animation:run ${dur}s cubic-bezier(.45,0,.25,1) ${delay}s infinite}` +
    `@keyframes run{0%{stroke-dashoffset:0;opacity:0}12%{opacity:1}70%{opacity:1}82%,100%{stroke-dashoffset:${-(len - spark)};opacity:0}}` +
    `.gl{animation:gl ${hot ? 1.2 : 3}s ease-in-out infinite}@keyframes gl{0%,100%{opacity:.25}50%{opacity:.7}}` +
    `@media (prefers-reduced-motion:reduce){.sp{animation:none;opacity:0}.gl{animation:none}}`
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">` +
    `<style>${css}</style>` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>` +
    `<filter id="b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2"/></filter></defs>` +
    `<g transform="rotate(-90 ${S / 2} ${S / 2})" fill="none" stroke-linecap="round">` +
    `<circle class="tr" cx="${S / 2}" cy="${S / 2}" r="${r}" stroke-width="5"/>` +
    (len > 0
      ? `<circle class="gl" cx="${S / 2}" cy="${S / 2}" r="${r}" stroke="${b}" stroke-width="6" stroke-dasharray="${len} ${c}" filter="url(#b)"/>` +
        `<circle cx="${S / 2}" cy="${S / 2}" r="${r}" stroke="url(#g)" stroke-width="5" stroke-dasharray="${len} ${c}"/>` +
        (runs
          ? `<circle class="sp" cx="${S / 2}" cy="${S / 2}" r="${r}" stroke="#fff" stroke-opacity=".85" stroke-width="3" stroke-dasharray="${spark} ${c}"/>`
          : '')
      : '') +
    `</g></svg>`
  )
}
