import {readFileSync as read, writeFileSync} from 'node:fs'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import * as icons from 'lucide-react'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const file=p=>read(p,'utf8')
const fonts=['manrope','fraunces','nunito','space-grotesk','jetbrains-mono','outfit']
const type=fonts.map(f=>'@font-face{font-family:'+f+';font-weight:100 1000;src:url(data:font/woff2;base64,'+read('../designs/assets/'+f+'.woff2').toString('base64')+')}').join('')
const glyphs=Object.fromEntries('TrainFront LibraryBig Orbit Sprout LayoutDashboard Timer CalendarDays Search Plus ArrowRight ChevronLeft ChevronRight Play Pause Square Check Maximize2 Minimize2 X PencilLine BookOpen ChartColumn Settings2 Focus NotebookPen PanelTop Flower2 Star Clock3 ArrowUpRight RotateCcw CircleCheck ListChecks Sun Leaf Telescope Menu BookMarked Network Database Cpu Binary MoreHorizontal'.split(' ').map(n=>[n,renderToStaticMarkup(createElement(icons[n],{size:19,strokeWidth:1.8,'aria-hidden':true}))]))
const spider=file('../../extension/core/peter.svg').replace('class="companion-art"','class="art companion-art"')
const licenses=[file('../../node_modules/lucide-react/LICENSE'),...fonts.map(f=>file('../designs/assets/'+f.replace('-','')+'-OFL.txt'))].join('\n')
for(const patch of [false,true]) writeFileSync(patch?'Patch.html':'Studyline.html',`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Studyline · ${patch?'Patch colors':'Desktop prototypes'}</title>
<style>${type}\n${file('styles.css')}${patch?file('patch.css'):''}</style><body><div id="app"></div><nav id="bar" aria-label="Prototype comparison"></nav><dialog></dialog><span role="status" class="sr"></span>
<script>const I=${JSON.stringify(glyphs)},spider=${JSON.stringify(spider)},palettes=${patch?JSON.stringify(['Carbon','Poppy','Honey','Merlot','Volt']):'null'}
${file('illustrations.js')}
${file('study.js')}</script><!-- ${licenses.replace(/[ \t]+(?=\r?$)/gm,'').replaceAll('--','—')} --></body></html>`)
