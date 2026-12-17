const times=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const svg=(box,body,cls='art')=>`<svg class="${cls}" aria-hidden="true" viewBox="0 0 ${box}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`
function train(){
 const trees=(x,y,n,c)=>times(n,i=>`<path transform="translate(${x+i*13} ${y+Math.sin(i*4)*10}) scale(${.5+(i*13%9)/10})" fill="${c}" d="M0 0l-9 25h4l-9 15h5l-10 20H19L9 40h5L5 25h4Z"/>`)
 return svg('570 280',`<circle cx="353" cy="100" r="74" fill="#ff8650"/>
 <path fill="#fff9e9" d="M112 64h194q-4-10-29-9-20-27-50-6-23-7-32 10ZM373 86h200V64l-61 3q-6-13-34-7-27-32-60 8l-35 5h68Z"/>
 <path fill="#aecbc0" d="M50 215l159-84 28 7 68-51 12 7 16-11 111 79 126-66v184H60Z"/>
 <path fill="#f6f1dd" d="M253 126l52-39 12 7 16-11 51 36-45-17-7 10-21-8-15 11-5-7Z"/>
 <path fill="#74ada0" d="M100 224Q200 110 344 165L570 84v196H60Z"/>
 <path fill="#45847a" d="M28 280Q106 167 244 180T570 108v172Z"/>${trees(440,116,12,'#275d57')}
 <path fill="#153b40" fill-rule="evenodd" d="M134 201H570V280H134Z ${times(5,i=>'M'+(151+87*i)+' 281v-27a35 35 0 0 1 70 0v27Z')}"/>
 <path fill="#50766a" d="M134 206h436v6H134Z"/>
 <g stroke="#24484a" fill="none"><path d="M160 137Q330 159 447 128l123 9M160 120Q300 148 447 111l123 5"/><path stroke-width="3" d="M160 203v-90m287-10v100M151 125h44m241-9h44"/></g>
 <g transform="translate(212 155)"><path d="M0 40l16-28Q24 0 47 0h320v45H0Z" fill="#fff9e9" stroke="#18343a" stroke-width="3"/>
 <path fill="#18343a" d="M19 12l21-4-13 19H9Z"/><path fill="#ee552b" d="M6 30h360v8H2Z"/>
 ${times(3,i=>`<g transform="translate(${42+120*i} 5)"><path fill="#204754" d="M0 2h14v31H0Zm100 0h14v31h-14Z"/>${times(4,j=>'<rect x="'+(19+20*j)+'" y="3" width="16" height="15" rx="2" fill="#24545b"/>')}<path stroke="#18343a" stroke-width="3" d="M117-5v45M20-7h55"/></g>`)}
 </g><path d="M0 280Q72 209 150 219T288 280" fill="#275d57"/>${trees(93,194,8,'#275d57')}${trees(495,192,8,'#133b3d')}
 <g stroke="#143e43" fill="none" stroke-width="2"><path d="M158 85q9-2 15 5 2-9 13-10m-60 20q7-1 10 3 4-7 10-7m31 12q8-1 11 4 4-8 10-7"/></g>`)
}
function library(){
 return svg('340 165',`<g fill="none" stroke="currentColor"><circle cx="178" cy="86" r="75" fill="#b6301e" stroke="none"/>
 ${times(32,i=>'<path stroke="#f8f5eb" d="M92 '+(14+3*i)+'h170"/>')}
 <g fill="#faf6ec" stroke-width="2"><path d="M10 141V81H330v60Z"/>${times(16,i=>'<path fill="currentColor" d="M'+(17+i*20)+' 137v-33a5 5 0 1 1 10 0v33Z"/>')}
 <path d="M5 81h330v6H5ZM74 72l96-53 96 53v5H74Z"/><path d="M91 69l79-43 79 43Z" fill="currentColor"/><circle cx="170" cy="53" r="12"/><path d="M170 45v8l6 3"/>
 <path fill="currentColor" d="M84 78h172v64H84Z"/>${times(8,i=>'<path d="M'+(84+i*23)+' 84h13l-2 4v48l3 5H-1Z" />'.replace('H-1','h-15'))}
 <path d="M79 77h182v8H79ZM76 141h188v5H76Zm-6 5h200v5H70Zm-6 5h212v5H64Z"/></g>
 ${times(8,i=>'<path d="M'+(89+i*23)+' 90v45m3-45v45"/>')}
 <path stroke-width="3" d="M0 143h340M20 156h298"/></g>`)
}
function orbit(){
 return svg('420 420',`<g fill="#e8d096">${times(110,i=>`<circle cx="${(i*97)%417}" cy="${i*i*47%419}" r="${i%4*.4+.35}" opacity=".6"/>`)}</g>
 <g fill="none" stroke="#586281"><circle cx="210" cy="210" r="184"/><circle cx="210" cy="210" r="153" stroke-dasharray="2 5"/><circle cx="210" cy="210" r="124"/>
 <ellipse cx="210" cy="210" rx="203" ry="138" transform="rotate(-30 210 210)"/>
 ${times(120,i=>`<path transform="rotate(${3*i} 210 210)" d="M210 27v${i%5?5:14}" stroke="${i%5?'#727d9b':'#ebce90'}"/>`)}
 <circle class="arc" pathLength="100" cx="210" cy="210" r="165" transform="rotate(-90 210 210)" stroke="#f4d694" stroke-width="4" stroke-dasharray="50 100"/>
 <circle cx="210" cy="45" r="7" fill="#ffdf92" stroke="#ffdf92"/><g transform="translate(347 308) rotate(-25)"><circle r="20" fill="#b3b5ff" stroke="none"/><ellipse rx="34" ry="7" stroke="#edeaff" stroke-width="3"/></g>
 <path d="M66 77l4 14 14 4-14 4-4 14-4-14-14-4 14-4Z" fill="#ffe7ad" stroke="none"/></g>`,'orbit')
}
function garden(){
 const leaf=(x,y,a,s,c)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><path d="M0 0Q-41-19 0-77Q36-39 0 0" fill="${c}"/><path d="M0 0V-57M0-20l-11-16M0-31l10-15" stroke="#f4fced" opacity=".65" fill="none"/></g>`
 const pot=(x,y,s,k)=>`<g transform="translate(${x} ${y}) scale(${s})"><ellipse rx="48" ry="13" fill="#005f48" opacity=".19"/><path d="M-34-47l8 42q26 14 52 0l8-42" fill="${k?'#e89d58':'#fef9df'}"/><ellipse cy="-47" rx="34" ry="10" fill="#885540"/>
 ${times(7,i=>leaf(0,-45,i*26-78,.8+Math.sin(i*.55)*.72,['#08644d','#43a669','#98c64a','#13795b'][(i+k)%4]))}</g>`
 return svg('420 335',`<path fill="#b4ddc8" d="M0 248L200 155 420 231 215 335Z"/><path fill="#4b9380" d="M15 228L204 146 407 226 214 317Z"/><path fill="#176552" d="M15 228l199 89v13L15 241Z"/><path fill="#37816a" d="M214 317l193-91v13l-193 91Z"/>
 <path fill="#eafff6" d="M32 220V104L205 32l184 78v111l-175 80Z"/>
 <g fill="#c6efdf" stroke="#548e7b" stroke-width="3" stroke-linejoin="round"><path d="M32 220V104l175 74v122ZM207 178l182-68v111l-182 79Z"/><path d="M32 104l85-89 175 70-85 93Z" fill="#fafffb"/><path d="M117 15l179-12 93 107-97-25Z" fill="#ddf9eb"/></g>
 ${pot(172,195,.88,1)}${pot(300,218,1,0)}${pot(103,236,.69,0)}${pot(215,275,.82,1)}
 <g fill="none" stroke="#eafff3" stroke-width="6" stroke-linejoin="round"><path d="M32 222V104l175 74v122M117 15v128m175-58v96M207 178l85-93 97 25v111M80 124l85-90m-25 116l85-91"/></g>
 <g fill="#ffaf43">${times(5,i=>`<circle cx="${215+12*Math.cos(i*1.26)}" cy="${129+12*Math.sin(i*1.26)}" r="10"/>`)}</g><circle cx="215" cy="129" r="8" fill="#fffacd"/>`)
}
