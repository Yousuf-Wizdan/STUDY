import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import * as icons from 'lucide-react'
import { dusk, fruit, cat, meadow } from './art.mjs'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const text=file=>readFileSync(file,'utf8')
const base64=file=>readFileSync('assets/'+file).toString('base64')
const names='BookOpen Waves BookOpenText AudioLines Cat MountainSnow ArrowRight ArrowUpRight Pause Play Maximize2 Minimize2 Check ChevronDown ChevronRight Clock3 CalendarDays ListChecks ChartNoAxesColumn Settings2 CircleCheck Circle X Plus Network Cpu Database Binary Sun Moon Layers3 Flame Target SkipForward Headphones Eye PanelRight SlidersHorizontal AlignLeft Gauge Grid2X2 ArrowLeft CirclePlay CirclePause CircleStop ChartNoAxesCombined Sparkle Music2 ChevronLeft Leaf NotebookPen Timer Radio CircleDot Activity BookMarked PencilLine RotateCcw Bookmark Flag CheckCheck CalendarCheck2 Award CloudSun Compass Route TreePine'.split(' ')
const glyphs=Object.fromEntries(names.map(name=>[name,renderToStaticMarkup(createElement(icons[name],{size:22,strokeWidth:1.75,'aria-hidden':true}))]))
const fonts=['manrope','nunito','fraunces','jetbrains-mono','space-grotesk','outfit'].map(name=>"@font-face{font-family:'"+name+"';font-weight:100 1000;font-display:swap;src:url(data:font/woff2;base64,"+base64(name+'.woff2')+") format('woff2')}").join('')
const photos={peak:'data:image/jpeg;base64,'+base64('peak.jpg')}
const graphics={dusk:dusk(),fruit:fruit(),cat:cat(),meadow:meadow(),...photos}
const notices=['manrope','nunito','fraunces','jetbrainsmono','spacegrotesk','outfit'].map(name=>text('assets/'+name+'-OFL.txt')).join('\n')
const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Studyline · Five desktop directions</title><style>${fonts}${text('gallery.css')}</style></head>
<body><nav id="choices" aria-label="Choose a design"></nav><header id="summary"></header><div id="gallery"></div>
<footer id="hint">Interactive concept · Sample study day · Press 1–5 to switch designs</footer>
<script>const glyphs=${JSON.stringify(glyphs)},art=${JSON.stringify(graphics)};\n${text('gallery.js')}</script>
<!-- ${text('../../node_modules/lucide-react/LICENSE').replaceAll('--','—')} -->
<!-- Summit photograph https://images.unsplash.com/photo-1454496522488-7a8e488e8606
${notices.replaceAll('--','—')} -->
</body></html>`
writeFileSync('Studyline.html',html)
console.log('Built the standalone design gallery',html.length)

