import { useId } from 'react'
import { Check } from 'lucide-react'
import type { Settings } from '../shared/model'

export type Scene = NonNullable<Settings['scene']> | 'volt'
export type Mood = 'idle' | 'studying' | 'paused' | 'break' | 'happy'

export const scenes = {
  volt: { name: 'Peter Parker', place: 'Queens at sunset', sky: '#ef9875', shade: '#492d49', suit: '#e63f41', trim: '#101827' },
  meadow: { name: 'Miles Morales', place: 'Brooklyn after dark', sky: '#eb6577', shade: '#332039', suit: '#202032', trim: '#ff354b' },
  moonlit: { name: 'Symbiote Spider-Man', place: 'Midnight skyline', sky: '#ada6da', shade: '#26223e', suit: '#161529', trim: '#121122' },
  nook: { name: 'Spider-Man 2099', place: 'Nueva York', sky: '#5bd2dc', shade: '#11375c', suit: '#17386a', trim: '#ff424c' },
  gwen: { name: 'Ghost-Spider', place: 'Gwen Stacy at dawn', sky: '#f7b2ca', shade: '#593963', suit: '#fdf7ff', trim: '#d72970' }
} satisfies Record<Scene, Record<string,string>>

const mask = 'M0 17C-41 17-62 46-56 88Q-53 112-29 135Q-16 149 0 149T29 135Q53 112 56 88C62 46 41 17 0 17Z'
const skyline = 'M0 180V93h24V72h17v8h8v42h9V97h17v-8h7V60h8V47h5V26h2v21h5v13h7v57h12V86h29v19h27V76h12v-8h11v46h31V95h18v85Z'

export function CompanionArt({scene,mood='idle'}:{scene:Scene;mood?:Mood}){
  const id=useId()
  const {sky,shade,suit,trim}=scenes[scene]
  const classic=scene==='volt', miles=scene==='meadow', black=scene==='moonlit', future=scene==='nook', gwen=scene==='gwen'
  const ink='#101326'
  const resting=mood==='paused'||mood==='break'
  const lens=black?'M6 97Q16 78 45 60L54 47Q55 83 39 107Q18 123 6 97Z'
    :future?'M10 92L51 62L38 96L17 103Z'
    :resting?'M8 95Q27 94 48 80Q36 119 8 95Z'
    :'M7 94Q22 78 48 60Q46 91 33 103Q18 113 7 94Z'
  return <svg className="companion-art" viewBox="-250 0 1100 206" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id={id+'sky'} x2="0" y2="1">
        <stop stopColor={shade}/><stop offset=".82" stopColor={sky}/>
      </linearGradient>
      <pattern id={id+'print'} width="5" height="5" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="2" r=".9" fill={ink}/>
      </pattern>
      <pattern id={id+'windows'} width="14" height="17" patternUnits="userSpaceOnUse">
        <path d="M3 3h3v5H3zm7 0h2v5h-2Z" fill={sky} opacity=".42"/>
      </pattern>
      <clipPath id={id+'mask'}><path d={mask}/></clipPath>
    </defs>
    <path fill={'url(#'+id+'sky)'} d="M-250 0h1100v206H-250z"/>
    <path fill={'url(#'+id+'print)'} opacity=".32" d="M-250 0h1100v120H-250z"/>
    <circle fill={classic?'#ffdb94':'#fff6e4'} cx={future?174:420} cy="77" r={black?66:50} opacity=".93"/>
    <path fill="#fff" opacity=".35" d="M18 44l147-6 25 4 60 2zm324 24 103-5 26 3 112 2zM97 82l74-4 70 4z"/>
    {[0,1].map(side=><g key={side} transform={side?'translate(600 0) scale(-1 1)':'translate(0 6)'}>
      <path d={skyline} fill={shade} transform="translate(-248 22)"/>
      <path d={skyline} fill={'url(#'+id+'windows)'} transform="translate(-248 22)"/>
      <path d={skyline} fill={shade} opacity=".55" transform="translate(53 4)"/>
      <path d={skyline} fill={shade} transform="translate(0 40)"/>
      <path d={skyline} fill={'url(#'+id+'windows)'} transform="translate(0 43)"/>
      {future&&<path fill={shade} d="M34 202V52L46 7l6 80 12-17v132zm111 0V94l9-61 4 18v151Z"/>}
      {miles&&<path d="M68 186V72h22v114M0 114Q51 103 69 68Q107 128 270 151M0 132l260 30" stroke={ink} strokeWidth="5" fill="none"/>}
      <path d="M-250 171h282v-14h48v17h38v-31h18v-6h19v28h44v-27h36v68H-250Z" fill={ink}/>
    </g>)}
    <g transform="translate(300 0)" stroke={ink} strokeLinejoin="round" strokeWidth="4">
      <path fill={gwen||classic||future?suit:ink} d="M-110 206Q-101 150-78 146L-34 127L-28 96H28L34 127L78 146Q101 150 110 206Z"/>
      {[-1,1].map(side=><g key={side} transform={'scale('+side+' 1)'}>
        <path fill={classic?'#23518e':gwen?'#27253e':shade} d="M50 206L63 159L86 150Q98 151 110 206Z"/>
        <path fill={black?'white':future||miles?trim:ink} stroke="none" d="M0 157l9 4 36-19-31 24 40-11-40 18 28 9 10 24-18-19-24-5-10 19Z"/>
      </g>)}
      {gwen&&<path fill="white" d="M-85 148Q-74 3 0 5Q74 3 85 148L40 171L0 139L-40 171Z"/>}
      {gwen&&<path fill={trim} d="M-74 135Q-63 44 0 23Q63 44 74 135L37 157H-37Z"/>}
      <g transform={mood==='studying'?'translate(0 12)':mood==='happy'?'rotate(-10 0 90)':'rotate(5 0 90)'}>
        <path d={mask} fill={suit}/>
        <g clipPath={'url(#'+id+'mask)'}>
          <path fill={black?'#555275':'white'} stroke="none" opacity=".45" d="M-59 95Q-47 5 41 30L0 4H-60Z"/>
          <path fill={ink} opacity=".28" stroke="none" d="M-45 134Q39 151 42 24L80 48V154H-35Z"/>
          <path fill={'url(#'+id+'print)'} opacity=".45" stroke="none" d="M-50 115Q22 151 55 61V155H-52Z"/>
          {(classic||miles)&&<path fill="none" stroke={miles?trim:ink} opacity={miles ? .7 : .78} strokeWidth="1.6" d="M0 16V150M-36 20L0 94L36 20M-57 37L0 94L57 37M-59 79L0 94L59 79M-54 115L0 94L54 115M-27 144L0 94L27 144M-53 51Q-38 50-32 38Q-15 43 0 32Q15 43 32 38Q38 50 53 51M-58 73Q-41 66-36 58Q-25 60-20 53Q-10 58 0 50Q10 58 20 53Q25 60 36 58Q41 66 58 73M-33 77Q-15 78-11 71Q-5 74 0 68Q5 74 11 71Q15 78 33 77M-46 121Q-29 117-19 128Q-4 123 0 130Q4 123 19 128Q29 117 46 121M-28 111Q-14 108-10 114Q-4 111 0 116Q4 111 10 114Q14 108 28 111"/>}
          {[-1,1].map(side=><g key={side} transform={'scale('+side+' 1)'}>
            {future&&<path fill={trim} stroke="none" d="M0 84L30 27 23 62 55 40 51 90 33 114 29 142 17 120 18 107 0 101Z"/>}
            <path fill="#fffdf5" d={lens} stroke={future?ink:trim} strokeWidth={black?1:future?4:7}/>
          </g>)}
        </g>
      </g>
      {miles&&<path fill={ink} d="M-66 80Q-67 10 0 10T66 80H61Q58 17 0 17T-61 80ZM-67 71h13v36h-13q-11-18 0-36M67 71H54v36h13q11-18 0-36"/>}
      {mood==='studying'&&<path fill="#fff0d3" d="M-101 162Q-55 153 0 182Q55 153 101 162L92 208H-92ZM0 182v25"/>}
      {mood==='break'&&<path fill="#fff4e3" d="M-103 168h-16q-18 24 16 24m-3-29h40l-5 42h-30Zm13-9q-8-7 0-17m11 17q-8-7 0-17"/>}
      {mood==='happy'&&[-1,1].map(side=><path key={side} transform={'scale('+side+' 1)'} stroke="none" fill="#fff2a1" d="M102 35l6 23 18 6-18 6-6 23-6-23-18-6 18-6zm42 56 4 11 11 4-11 4-4 11-4-11-11-4 11-4Z"/>)}
    </g>
  </svg>
}

export function SceneChoices({scene,onSelect}:{scene:Scene;onSelect:(key:Scene)=>void}){
  return <div className="scene-choices" role="group" aria-label="Timer themes">
    {(Object.keys(scenes) as Scene[]).map(key=><button type="button" key={key} aria-pressed={scene===key} aria-label={scenes[key].name} onClick={()=>onSelect(key)}>
      <CompanionArt scene={key}/>
      <span>{scenes[key].name}<small>{scenes[key].place}</small></span>
      {scene===key&&<Check aria-hidden="true"/>}
    </button>)}
  </div>
}
