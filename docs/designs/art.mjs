// Original, resolution-independent artwork for the Studyline design study.
let seed=47
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const times=(count,draw)=>Array.from({length:count},(_,i)=>draw(i)).join('')
const n=value=>Number(value.toFixed(1))
const point=(x,y)=>n(x)+' '+n(y)
function skyline(){
  return times(78,i=>{
    const x=i*16, y=380-rand()*20-20*Math.abs(Math.cos(i/9))
    const width=10+rand()*25
    return `<g fill="#383959"><path d="M${point(x,y)}h${n(width)}v${n(394-y)}h-${n(width)}Z"/><path d="M${point(x+5,y)}v-${n(rand()*14)}" stroke="#383959"/>
    ${times(8,j=>`<rect x="${n(x+2+(j%3)*5)}" y="${n(y+3+Math.floor(j/3)*7)}" width="3" height="3.2" fill="${rand()>.56?'#ffca88':'#626083'}"/>`)}</g>`
  })
}
function ridge(base,h,fill,phase){
  let y=0
  const path=times(123,i=>{
    y=y*.84+(rand()-.5)*8
    return 'L'+point(i*10,base-h*(Math.abs(Math.cos(i/23+phase))*.65+.18*Math.sin(i/7+phase)+.14*Math.sin(i/4+phase))+y)
  })
  return `<path fill="${fill}" d="M0 418${path}V418Z"/>`
}
function foliage(x,y,scale,fill){
  return `<g transform="translate(${x} ${y}) scale(${scale})" fill="${fill}">${times(75,()=>{
    const a=rand()*Math.PI*2,r=Math.sqrt(rand()),cx=Math.cos(a)*r*50,cy=Math.sin(a)*r*19
    return `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rand()*8+3)}" ry="${n(rand()*5+1)}" transform="rotate(${n(rand()*80-40)} ${point(cx,cy)})"/>`
  })}</g>`
}
const pole=`<path d="M0 425L3 0H9L16 425ZM-38 14H48V19H-38ZM-32 45H47V49H-32ZM-23 56H1V94H-23Z" fill="#1a203a"/>
<path d="M-32 18L6 51 42 18 M-22 57L9 39M-12 89Q-54 150 10 129M43 54Q19 104 10 68" stroke="#1a203a" stroke-width="2" fill="none"/>
${[-32,-17,22,39].map(x=>`<path d="M${x} 15V4m-4 4h8m-8 4h8" stroke="#1a203a" stroke-width="3"/>`).join('')}`
export function dusk(){
  return `<svg class="art dusk" viewBox="0 0 1200 720" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
  <defs>
  <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#161c43"/><stop offset=".34" stop-color="#4c5486"/><stop offset=".63" stop-color="#ad7997"/><stop offset=".83" stop-color="#e79589"/><stop offset="1" stop-color="#ffcc91"/></linearGradient>
  <linearGradient id="pool" x2="0" y2="1"><stop stop-color="#c6818b"/><stop offset=".22" stop-color="#796086"/><stop offset=".66" stop-color="#353960"/><stop offset="1" stop-color="#171e39"/></linearGradient>
  <radialGradient id="aura"><stop stop-color="#ffcb8a" stop-opacity=".85"/><stop offset="1" stop-color="#ffc083" stop-opacity="0"/></radialGradient>
  <linearGradient id="shade" x2="0" y2="1"><stop stop-color="#12172d" stop-opacity="0"/><stop offset="1" stop-color="#0c1326" stop-opacity=".98"/></linearGradient>
  </defs>
  <path fill="url(#sky)" d="M0 0H1200V410H0Z"/>
  ${times(145,()=>`<circle cx="${n(rand()*1200)}" cy="${n(190*rand())}" r="${n(.3+rand()*.9)}" fill="#fff7df" opacity="${n(.35+rand()*.6)}"/>`)}
  <g fill="#fffadc"><path d="M227 83q2 9 9 10-8 1-9 9-1-9-9-9 8-1 9-10M951 149q1 7 7 8-6 1-7 7-2-6-7-7 6-1 7-8"/></g>
  <ellipse cx="869" cy="325" rx="281" ry="157" fill="url(#aura)"/>
  <circle cx="869" cy="325" r="38" fill="#ffedbc"/>
  <g fill="#e59499" opacity=".68"><path d="M0 168Q67 162 103 181L168 183Q209 194 253 192L337 199H0Z"/>
  <path d="M1200 179L1070 189Q1043 190 1029 198L945 201 858 211H1200Z"/><path d="M777 288l42-3 28 1 23-3 62 5z"/></g>
  <g fill="#ffd0a9" opacity=".67">${times(28,()=>{const x=rand()*1200,y=236+rand()*112;const l=rand()*105+12;return `<path d="M${point(x,y)}l${point(l*.5,-1-rand()*3)} ${point(l*.5,2)}Z"/>`})}</g>
  ${ridge(393,114,'#88617a',.67)}${ridge(409,100,'#604e74',-.3)}${ridge(404,84,'#454265',1.1)}
  ${skyline()}
  <path d="M0 391H1200V720H0Z" fill="url(#pool)"/>
  ${times(540,()=>{const x=rand()*1200,y=391+rand()*187;return `<path d="M${point(x,y)}h${n(rand()*43+3)}" stroke="${rand()>.55?'#ffc1ad':'#322e60'}" stroke-opacity="${n(.08+rand()*.31)}" stroke-width="${n(.4+rand()*1.4)}"/>`})}
  ${times(81,i=>`<path d="M${point(824+rand()*88-i*.46,393+i*1.9)}h${n(rand()*45+10)}" stroke="#ffcf8d" stroke-width="1.9" opacity="${n(.85-i/112)}"/>`)}
  <path fill="#232943" d="M0 341L85 366 145 396 315 423 170 428 291 472 0 494ZM1200 347L1057 383 988 414 1137 420 1060 443 1200 463Z"/>
  <g fill="none" stroke="#1c213a" stroke-width="2"><path d="M-15 32Q89 125 167 141Q247 251 351 289 M-12 59Q58 131 182 137Q270 254 345 292 M-15 84Q72 163 212 146Q280 250 362 292 M-34 167Q39 190 237 182Q278 267 365 307 M-30 180Q36 214 170 186Q259 300 350 303"/></g>
  <g transform="translate(198 132) rotate(2)">${pole}</g><g transform="translate(351 285) scale(.5)">${pole}</g>
  <path fill="#161d35" d="M0 382L49 362 71 366 130 346 183 385 256 407 303 403 432 458 558 515 739 558 967 550 1034 510 1200 481V720H0Z"/>
  <g fill="#12192d"><path d="M1210 149Q1133 246 1103 339T984 499L1013 501Q1136 390 1143 303T1210 211ZM1107 348Q1100 245 1039 226Q1115 247 1122 336Z"/>
  <path d="M1200 248Q1138 292 1042 275Q1109 304 1200 286ZM1198 323Q1136 318 1009 397Q1135 343 1198 350Z"/></g>
  ${[[1173,194,2],[1122,218,1.65],[1170,255,1.95],[1065,219,1.35],[1035,265,1.4],[1084,278,1.1],[1181,317,2],[1141,359,1.7],[1035,383,1.24],[1196,401,2.4],[1026,433,1.7],[1158,463,3],[71,340,2.1],[40,395,1.6],[307,430,1.65]].map(p=>foliage(...p,'#161d35')).join('')}
  <g fill="#0e162b"><path d="M0 484L1200 545V555L0 494Z"/>${times(28,i=>`<path d="M${point(i*46,487+i*2.3)}v151h6V${n(487+i*2.3)}Z"/>`)}<path d="M0 628L1200 558V720H0Z"/></g>
  <path d="M0 445H1200V720H0Z" fill="url(#shade)"/></svg>`
}
function leaf(x,y,angle,scale,light=false){
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">
  <path d="M0 0Q-36-30-15-73Q-5-87 0-108Q41-49 0 0" fill="${light?'#748462':'#355b46'}" stroke="#254835" stroke-width="1.3"/>
  <g fill="none" stroke="#e3dcb2" opacity=".84" stroke-linecap="round"><path d="M0 0Q-3-40 0-104" stroke-width="1.4"/>
  ${times(18,i=>{const y=-7-i*4.9,w=Math.sin((i+1)/20*Math.PI)*16;return `<path d="M-1 ${n(y)}q${point(-w*.25,-7)} ${point(-w*.96,-15)} M-1 ${n(y-2)}q${point(w*.45,-2)} ${point(w*.96,-15)}" stroke-width=".8"/>`})}</g></g>`
}
export function fruit(){
 return `<svg class="fruit" viewBox="0 0 390 270" xmlns="http://www.w3.org/2000/svg">
 <path d="M23 235Q115 221 172 132Q204 78 340 51M90 208Q138 155 117 101M169 138Q239 132 290 206M248 82Q257 64 255 39" fill="none" stroke="#314b36" stroke-width="3.4"/>
 ${[[92,200,-21,.93],[109,187,67,.9],[121,154,-49,.88],[116,122,-12,.87],[167,139,-24,1.12],[189,114,72,1.26],[203,97,19,.87],[244,84,6,.72],[275,70,67,.95],[305,58,24,.58],[256,160,102,1.03],[273,179,133,.91],[233,146,161,.88],[65,222,104,.71],[158,159,141,.56],[307,61,110,.69]].map((v,i)=>leaf(...v,i%3===1)).join('')}
 ${[[188,175,47],[288,110,37],[97,185,32]].map(([x,y,r])=>`<g transform="translate(${x} ${y}) scale(${r/45})"><path d="M-3-43C22-52 47-26 46 3S26 47 2 47-45 39-46 6-27-48-3-43" fill="#d87032" stroke="#92411e" stroke-width="1.1"/>
 ${times(174,()=>{const a=rand()*6.28,r=rand()**.43*42;return `<circle cx="${n(Math.cos(a)*r)}" cy="${n(Math.sin(a)*r)}" r="${n(.45+rand()*.82)}" fill="${rand()>.45?'#9d451c':'#ffcd76'}" opacity=".72"/>`})}
 <path d="M-5-42L-16-47 -11-39 -19-35 -7-36 -1-29 1-37 11-43 0-42 -3-51Z" fill="#263f2f"/></g>`).join('')}</svg>`
}
export function cat(){
 return `<svg class="cat" viewBox="0 0 490 330" xmlns="http://www.w3.org/2000/svg">
 <ellipse cx="256" cy="287" rx="188" ry="16" fill="#7baf81" opacity=".5"/>
 <g stroke="#372d2d" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
 <path d="M325 225C401 242 383 164 416 170 461 177 429 276 335 266" fill="#ffa24a"/>
 <path d="M403 190q15-6 29 8M396 210q10 3 17 22" fill="none" stroke="#c5662a" stroke-width="9"/>
 <path d="M141 208Q146 172 181 158H305Q351 171 357 234L353 278H135Z" fill="#f49a44"/>
 <path d="M187 199Q234 178 307 211L319 261H183Z" fill="#fff2d2" stroke="none"/>
 <path d="M135 95Q147 7 159 9Q167 4 215 48C235 42 262 42 280 49Q328 9 336 16Q343 18 348 102C373 148 356 199 307 211Q246 232 176 207C126 192 105 148 135 95Z" fill="#ffad53"/>
 <path d="M151 74L161 33 191 56ZM302 57L325 37 330 79Z" fill="#ff837d" stroke="none"/>
 <path d="M182 54Q233 4 300 57" fill="none" stroke-width="16"/><path d="M182 54Q233 4 300 57" fill="none" stroke="#718de3" stroke-width="8"/>
 <path d="M216 49l5 16M240 47l-1 26M265 49l-5 16M133 105l25 10M129 124l23 3M342 105l-19 10M349 124l-21 3" fill="none" stroke="#da732f" stroke-width="10"/>
 <path d="M178 178Q185 130 240 143Q290 130 306 178Q309 212 244 213Q178 212 178 178Z" fill="#fff1cf" stroke="none"/>
 <path d="M184 133q10 12 22 0M276 133q11 12 22 0M240 157q-7 15-19 6M240 157q7 15 19 6" fill="none"/>
 <path d="M234 150h12l-6 6Z" fill="#713a33" stroke-width="3"/>
 <g fill="#ff8070" stroke="none"><ellipse cx="175" cy="152" rx="14" ry="7"/><ellipse cx="306" cy="152" rx="14" ry="7"/></g>
 <g fill="#758fe9"><rect x="108" y="99" width="36" height="69" rx="16" transform="rotate(-10 126 133)"/><rect x="338" y="99" width="36" height="69" rx="16" transform="rotate(10 356 133)"/></g>
 <path d="M107 119q-14 17 5 34M374 119q14 17-5 34" fill="#ffdf8e"/>
 <path d="M65 256H390L426 292H94Z" fill="#6995d7"/><path d="M80 238L220 249Q249 245 269 237L373 229 402 276Q302 265 246 287Q178 267 93 279Z" fill="#fff6dd"/>
 <path d="M85 217Q165 203 242 229Q321 202 373 215L390 266Q317 256 245 281Q173 257 97 269Z" fill="#fffaf0"/>
 <path d="M242 229L245 281" fill="none" stroke-width="3"/>
 <path d="M148 213Q162 179 192 207Q208 232 188 237C172 245 139 240 148 213 M316 205Q329 191 347 201C366 210 361 230 345 234C305 244 301 220 316 205Z" fill="#ffbb64"/>
 <path d="M166 234l1-7M181 234l1-8M325 232l-2-7M339 231l-2-7" fill="none" stroke-width="3"/>
 <path d="M107 238l78 7M109 247l97 10M266 251l64-10M271 259l79-11" fill="none" stroke="#b6ab97" stroke-width="2"/>
 <path d="M124 191L203 256 210 270 193 264 114 199Z" fill="#e77b73" stroke-width="3"/>
 <path d="M66 250H36Q20 250 22 231T48 223" fill="none"/><path d="M39 214H93L89 268Q69 277 44 267Z" fill="#ffe57a"/>
 <path d="M54 197Q45 187 54 179M73 193Q63 184 73 175" fill="none" stroke="white" stroke-width="4"/>
 <g fill="#ffe271" stroke-width="3"><path d="M54 116l5 14 13 4-13 6-5 14-5-14-13-6 13-4Z"/><path d="M409 62l6 15 16 7-16 6-6 17-6-17-16-6 16-7Z"/></g>
 </g></svg>`
}
export function meadow(){
 return `<svg class="field" viewBox="0 0 720 330" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
 <g fill="#fffef3"><path d="M0 107Q10 68 57 75C60 38 134 44 135 81Q182 66 199 108Z"/><path d="M503 94Q516 79 531 81Q546 37 592 59C600 17 685 3 686 65Q715 63 720 85V94Z"/></g>
 <path fill="#9bcc83" d="M0 228Q130 154 275 221T568 202Q679 168 720 198V330H0Z"/>
 <path fill="#78bb8b" d="M0 265Q170 209 335 267Q520 221 720 240V330H0Z"/>
 <path fill="#c5e59b" d="M0 275Q163 239 353 273Q542 233 720 271V330H0Z"/>
 ${times(65,i=>{const x=i*11,y=276+rand()*49;return i%5===0?`<g transform="translate(${point(x,y)})"><path d="M0 0v-15" stroke="#4d9868" stroke-width="2"/><path d="M0-15c-15 6-12-10-4-4-7-9 10-10 5 0 8-6 12 8 0 4 7 10-7 10-1 0" fill="#fff"/><circle cy="-16" r="3" fill="#ffb700"/></g>`:`<path d="M${point(x,y)}q-1-5-5-8m5 8l4-8" fill="none" stroke="#82b670" stroke-width="2" stroke-linecap="round"/>`})}</svg>`
}

