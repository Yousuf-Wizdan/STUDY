import {readFileSync, writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {buildSync} from 'esbuild'
import * as icons from 'lucide-react'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read = path => readFileSync(path,'utf8')
const assets = '../../designs/assets/'
const fonts = ['manrope','fraunces','nunito','space-grotesk','jetbrains-mono']
const type = fonts.map(name => `@font-face{font-family:${name};font-weight:100 1000;src:url(data:font/woff2;base64,${readFileSync(assets+name+'.woff2').toString('base64')})}`).join('')
const license = ['../../../node_modules/lucide-react/LICENSE',...fonts.map(f=>assets+f.replace('-','')+'-OFL.txt')].map(read).join('\n')
const svg = (component, props) => renderToStaticMarkup(createElement(component,props))
const names = 'Search Plus ArrowRight ArrowUpRight ChevronDown ChevronLeft ChevronRight Play Pause Square Check Maximize Minimize2 X PencilLine BookOpen ChartNoAxesColumn Settings Settings2 Coffee NotebookPen Clock3 Ellipsis CalendarDays CalendarRange CircleCheck Sun SunMedium Cloud Copy ClipboardList AlarmClock PanelTop PanelsTopLeft Columns2 GraduationCap Timer ListFilter ListChecks LayoutGrid Target Flag Command ArrowLeft Layers3 CheckCheck RotateCcw SkipForward MoreHorizontal SlidersHorizontal CircleDot ChevronsUpDown PictureInPicture2 PanelLeft LibraryBig CalendarCheck2 BarChart3 Monitor Focus CornerDownLeft Keyboard Palette ArrowUpDown ArrowDown Sparkles ShieldCheck BookOpenCheck Undo2 ArrowDownRight PlusCircle Dot List'.split(' ')
const glyphs = Object.fromEntries(names.map(n=>[n,svg(icons[n],{size:18,strokeWidth:1.75,'aria-hidden':true})]))
// Only the static artwork enters the file. Crop out the skyline for a small portrait.
const mod = buildSync({entryPoints:['../../../src/renderer/companions.tsx'],write:false,format:'esm',jsx:'automatic',bundle:false}).outputFiles[0].text
const {CompanionArt, scenes} = await import('data:text/javascript;base64,'+Buffer.from(mod.replace(/from "([^"]+)"/g,(_,name)=>'from "'+import.meta.resolve(name)+'"')).toString('base64'))
const portraits = Object.entries(scenes).map(([scene,{name}])=>{
  const art = Object.fromEntries(['idle','studying','paused','break','happy'].map(mood=>{
    const source=svg(CompanionArt,{scene,mood})
    const body=source.slice(source.indexOf('<g transform="translate(300 0)"'))
    if(!body.startsWith('<g')) throw Error('Portrait not found')
    return [mood,source.slice(0,source.indexOf('</defs>')+7).replace('-250 0 1100 206','135 0 330 206').replace('xMidYMid slice','xMidYMax meet')+body]
  }))
  return {name,art}
})
const book=read('../../../resources/icon.svg').replace(/<rect.*\/>/,'').replace('#ee4148','currentColor').replace('#171719','var(--paper)').replace('<svg ','<svg aria-hidden="true" ')
const app = ['study.js','views.js','dialogs.js','actions.js'].map(read).join('\n')
writeFileSync('Studyline.html',`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data:; form-action 'none'; base-uri 'none'">
<title>Studyline · Design review</title><style>${type}\n${read('design.css')}</style></head>
<body><div id="app"></div><dialog></dialog><div id="notice" role="status"></div><div id="announce" role="status"></div>
<script>const I=${JSON.stringify(glyphs)},portraits=${JSON.stringify(portraits)},book=${JSON.stringify(book)}
${app}</script><!-- ${license.replaceAll('--','—').replace(/[ \t]+$/gm,'')} --></body></html>`)
