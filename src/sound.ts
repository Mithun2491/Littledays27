import {create} from 'zustand'
import {persist} from 'zustand/middleware'

export type TypingSound='Mechanical'|'Soft'|'Typewriter'|'Taps'|'Pencil'
export type AmbienceSound='Rain'|'Forest'|'Birds'|'Ocean'|'Water'|'Wind'
export type InteractionSound='Click'|'Pop'|'Chime'
export const typingSounds=['Mechanical','Soft','Typewriter','Taps','Pencil'] as const
export const ambienceSounds=['Rain','Forest','Birds','Ocean','Water','Wind'] as const
export const interactionSounds=['Click','Pop','Chime'] as const

export type SoundCategory<T extends string>={enabled:boolean;sound:T;volume:number}

type SoundsState={
  masterMuted:boolean
  musicVolume:number
  typing:SoundCategory<TypingSound>
  ambience:SoundCategory<AmbienceSound>
  interaction:SoundCategory<InteractionSound>
  setMaster:(muted:boolean)=>void
  setMusicVolume:(volume:number)=>void
  setTyping:(patch:Partial<SoundCategory<TypingSound>>)=>void
  setAmbience:(patch:Partial<SoundCategory<AmbienceSound>>)=>void
  setInteraction:(patch:Partial<SoundCategory<InteractionSound>>)=>void
}

export const useSounds=create<SoundsState>()(persist((set)=>({
  masterMuted:false,
  musicVolume:0.5,
  typing:{enabled:false,sound:'Mechanical',volume:0.5},
  ambience:{enabled:false,sound:'Rain',volume:0.4},
  interaction:{enabled:false,sound:'Click',volume:0.5},
  setMaster:(masterMuted)=>set({masterMuted}),
  setMusicVolume:(musicVolume)=>set({musicVolume}),
  setTyping:(patch)=>set(state=>({typing:{...state.typing,...patch}})),
  setAmbience:(patch)=>set(state=>({ambience:{...state.ambience,...patch}})),
  setInteraction:(patch)=>set(state=>({interaction:{...state.interaction,...patch}})),
}),{name:'little-days-sounds-v1'}))

type AmbienceHandle={stop:()=>void}

let ctx:AudioContext|null=null
let gestureSeen=false
let noise:AudioBuffer|null=null
let ambienceHandle:AmbienceHandle|null=null
let previewHandle:AmbienceHandle|null=null
let previewTimeout:number|undefined
let typingAt=0
let interactionAt=0
let activeAmbiencePage:'focus'|'journal'|null=null
let focusAmbience=false
let collectionAudio:HTMLAudioElement|null=null
let collectionOutput:GainNode|null=null

declare global{interface Window{__ldSoundArmed?:boolean}}

function ensureCtx():AudioContext|null{
  if(!gestureSeen||typeof window==='undefined') return null
  if(!ctx){
    const AC=window.AudioContext||(window as unknown as{webkitAudioContext?:typeof AudioContext}).webkitAudioContext
    if(!AC) return null
    try{ctx=new AC()}catch{return null}
    window.__ldSoundArmed=true
  }
  if(ctx.state==='suspended') void ctx.resume().catch(()=>{})
  return ctx
}

function getNoise(c:AudioContext){
  if(!noise){
    const length=Math.floor(c.sampleRate*2)
    noise=c.createBuffer(1,length,c.sampleRate)
    const data=noise.getChannelData(0)
    for(let i=0;i<length;i++) data[i]=Math.random()*2-1
  }
  return noise
}

function blip(c:AudioContext,dest:AudioNode,options:{type?:OscillatorType;from:number;to?:number;dur:number;peak:number;attack?:number}){
  const osc=c.createOscillator()
  const gain=c.createGain()
  const t=c.currentTime
  osc.type=options.type??'sine'
  osc.frequency.setValueAtTime(options.from,t)
  if(options.to!==undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(1,options.to),t+options.dur)
  gain.gain.setValueAtTime(0,t)
  gain.gain.linearRampToValueAtTime(options.peak,t+(options.attack??0.004))
  gain.gain.exponentialRampToValueAtTime(0.0001,t+options.dur)
  osc.connect(gain)
  gain.connect(dest)
  osc.start(t)
  osc.stop(t+options.dur+0.03)
}

function hiss(c:AudioContext,dest:AudioNode,options:{dur:number;peak:number;type:BiquadFilterType;freq:number;q?:number}){
  const src=c.createBufferSource()
  src.buffer=getNoise(c)
  const filter=c.createBiquadFilter()
  filter.type=options.type
  filter.frequency.value=options.freq
  if(options.q!==undefined) filter.Q.value=options.q
  const gain=c.createGain()
  const t=c.currentTime
  src.connect(filter)
  filter.connect(gain)
  gain.connect(dest)
  gain.gain.setValueAtTime(0,t)
  gain.gain.linearRampToValueAtTime(options.peak,t+0.006)
  gain.gain.exponentialRampToValueAtTime(0.0001,t+options.dur)
  src.start(t,Math.random()*1.5)
  src.stop(t+options.dur+0.04)
}

function chirp(c:AudioContext,dest:AudioNode,from:number,to:number,peak:number){
  const osc=c.createOscillator()
  const gain=c.createGain()
  const t=c.currentTime
  osc.type='sine'
  osc.frequency.setValueAtTime(from,t)
  osc.frequency.exponentialRampToValueAtTime(to,t+0.06)
  osc.frequency.exponentialRampToValueAtTime(Math.max(80,from*0.9),t+0.13)
  gain.gain.setValueAtTime(0,t)
  gain.gain.linearRampToValueAtTime(peak,t+0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001,t+0.16)
  osc.connect(gain)
  gain.connect(dest)
  osc.start(t)
  osc.stop(t+0.2)
}

export function playTyping(force=false){
  const state=useSounds.getState()
  if(state.masterMuted||state.typing.volume===0||(!force&&!state.typing.enabled)) return
  const now=performance.now()
  if(now-typingAt<55) return
  typingAt=now
  const c=ensureCtx()
  if(!c) return
  const out=c.createGain()
  out.gain.value=Math.min(1,state.typing.volume)
  out.connect(c.destination)
  switch(state.typing.sound){
    case'Mechanical':
      hiss(c,out,{dur:0.05,peak:0.45,type:'bandpass',freq:2100,q:1.2})
      blip(c,out,{from:190,to:120,dur:0.03,peak:0.22,type:'square'})
      break
    case'Soft':
      blip(c,out,{from:660,to:520,dur:0.08,peak:0.35})
      break
    case'Typewriter':
      hiss(c,out,{dur:0.035,peak:0.4,type:'highpass',freq:3200})
      blip(c,out,{from:2400,dur:0.07,peak:0.16})
      break
    case'Taps':
      blip(c,out,{from:170,to:95,dur:0.06,peak:0.5})
      break
    case'Pencil':
      hiss(c,out,{dur:0.1,peak:0.38,type:'bandpass',freq:3400,q:0.7})
      break
  }
}

type Cue='click'|'page'|'completion'|'timer-start'|'timer-end'
export function playInteraction(cue:Cue='click',force=false){
  const state=useSounds.getState()
  if(state.masterMuted||state.interaction.volume===0||(!force&&!state.interaction.enabled)) return
  const now=performance.now()
  if(now-interactionAt<80) return
  interactionAt=now
  const c=ensureCtx()
  if(!c) return
  const out=c.createGain()
  out.gain.value=Math.min(1,state.interaction.volume)
  out.connect(c.destination)
  if(cue==='page'){
    hiss(c,out,{dur:0.15,peak:0.22,type:'bandpass',freq:1800})
    return
  }
  if(cue==='completion'||cue==='timer-end'){
    blip(c,out,{from:cue==='completion'?880:660,dur:0.19,peak:0.28})
    blip(c,out,{from:cue==='completion'?1174.66:880,dur:0.27,peak:0.17,attack:0.03})
    return
  }
  if(cue==='timer-start'){
    blip(c,out,{from:440,to:660,dur:0.12,peak:0.26})
    return
  }
  switch(state.interaction.sound){
    case'Click':
      blip(c,out,{from:920,to:620,dur:0.05,peak:0.4,type:'triangle'})
      break
    case'Pop':
      blip(c,out,{from:520,to:170,dur:0.09,peak:0.5})
      break
    case'Chime':
      blip(c,out,{from:1318.5,dur:0.32,peak:0.28})
      blip(c,out,{from:1760,dur:0.38,peak:0.2})
      break
  }
}

function startAmbience(sound:AmbienceSound,vol:number):AmbienceHandle|null{
  const c=ensureCtx()
  if(!c) return null
  const out=c.createGain()
  out.gain.value=vol
  out.connect(c.destination)
  const src=c.createBufferSource()
  src.buffer=getNoise(c)
  src.loop=true
  const timers:number[]=[]
  const stoppers:(()=>void)[]=[]
  switch(sound){
    case'Rain':{
      const highpass=c.createBiquadFilter()
      highpass.type='highpass'
      highpass.frequency.value=480
      const lowpass=c.createBiquadFilter()
      lowpass.type='lowpass'
      lowpass.frequency.value=1500
      src.connect(highpass)
      highpass.connect(lowpass)
      lowpass.connect(out)
      break
    }
    case'Forest':{
      const lowpass=c.createBiquadFilter()
      lowpass.type='lowpass'
      lowpass.frequency.value=620
      const bed=c.createGain()
      bed.gain.value=0.5
      src.connect(lowpass)
      lowpass.connect(bed)
      bed.connect(out)
      timers.push(window.setInterval(()=>{
        if(Math.random()<0.6) chirp(c,out,900+Math.random()*900,1300+Math.random()*1400,0.05)
      },2600))
      break
    }
    case'Birds':{
      const lowpass=c.createBiquadFilter()
      lowpass.type='lowpass'
      lowpass.frequency.value=900
      const bed=c.createGain()
      bed.gain.value=0.25
      src.connect(lowpass)
      lowpass.connect(bed)
      bed.connect(out)
      timers.push(window.setInterval(()=>{
        if(Math.random()<0.75) chirp(c,out,1500+Math.random()*1200,2400+Math.random()*1600,0.07)
      },1500))
      break
    }
    case'Ocean':{
      const lowpass=c.createBiquadFilter()
      lowpass.type='lowpass'
      lowpass.frequency.value=520
      const lfo=c.createOscillator()
      lfo.frequency.value=0.11
      const lfoGain=c.createGain()
      lfoGain.gain.value=220
      lfo.connect(lfoGain)
      lfoGain.connect(lowpass.frequency)
      lfo.start()
      const bed=c.createGain()
      bed.gain.value=0.85
      src.connect(lowpass)
      lowpass.connect(bed)
      bed.connect(out)
      stoppers.push(()=>lfo.stop())
      break
    }
    case'Water':{
      const lowpass=c.createBiquadFilter()
      lowpass.type='lowpass'
      lowpass.frequency.value=850
      const bed=c.createGain()
      bed.gain.value=0.3
      src.connect(lowpass)
      lowpass.connect(bed)
      bed.connect(out)
      timers.push(window.setInterval(()=>{
        blip(c,out,{from:300+Math.random()*600,to:240+Math.random()*300,dur:0.07,peak:0.15})
      },1700))
      break
    }
    case'Wind':{
      const band=c.createBiquadFilter()
      band.type='bandpass'
      band.frequency.value=430
      band.Q.value=0.6
      const lfo=c.createOscillator()
      lfo.frequency.value=0.07
      const lfoGain=c.createGain()
      lfoGain.gain.value=180
      lfo.connect(lfoGain)
      lfoGain.connect(band.frequency)
      lfo.start()
      const bed=c.createGain()
      bed.gain.value=1.1
      src.connect(band)
      band.connect(bed)
      bed.connect(out)
      stoppers.push(()=>lfo.stop())
      break
    }
  }
  if(sound==='Birds') chirp(c,out,1750,2900,0.11)
  if(sound==='Forest') chirp(c,out,850,1400,0.08)
  if(sound==='Water') blip(c,out,{from:640,to:310,dur:0.1,peak:0.13})
  src.start()
  return{
    stop(){
      timers.forEach(id=>clearInterval(id))
      stoppers.forEach(stop=>{try{stop()}catch{}})
      try{src.stop()}catch{}
      src.disconnect()
      out.disconnect()
    }
  }
}

function syncAmbience(){
  ambienceHandle?.stop()
  ambienceHandle=null
  const {masterMuted,ambience}=useSounds.getState()
  if(!gestureSeen||masterMuted||!ambience.enabled||ambience.volume===0||document.hidden) return
  if(activeAmbiencePage==='journal'||activeAmbiencePage==='focus'&&focusAmbience) {
    ambienceHandle=startAmbience(ambience.sound,ambience.volume)
  }
}

export function setFocusAmbience(active:boolean){
  if(focusAmbience===active) return
  focusAmbience=active
  syncAmbience()
}

useSounds.subscribe((state,previous)=>{
  if(state.masterMuted) collectionAudio?.pause()
  if(collectionOutput) collectionOutput.gain.value=state.masterMuted?0:state.musicVolume
  if(state.masterMuted||state.ambience!==previous.ambience) stopPreview()
  if(state.ambience!==previous.ambience||state.masterMuted!==previous.masterMuted) syncAmbience()
})

function stopPreview(){
  window.clearTimeout(previewTimeout)
  previewHandle?.stop()
  previewHandle=null
}

export function previewSound(category:'typing'|'ambience'|'interaction'){
  stopPreview()
  const state=useSounds.getState()
  if(state.masterMuted||state[category].volume===0)return
  collectionAudio?.pause()
  if(category==='typing') playTyping(true)
  else if(category==='interaction') playInteraction('click',true)
  else {
    previewHandle=startAmbience(state.ambience.sound,state.ambience.volume)
    previewTimeout=window.setTimeout(stopPreview,4200)
  }
}

export async function playCollectionAudio(audio:HTMLAudioElement) {
  const state=useSounds.getState()
  if(state.masterMuted)return
  const context=ensureCtx()
  if(!context)throw new Error('Audio playback is unavailable.')
  stopPreview()
  if(collectionAudio!==audio) {
    releaseCollectionAudio()
    const source=context.createMediaElementSource(audio)
    collectionOutput=context.createGain()
    source.connect(collectionOutput)
    collectionOutput.connect(context.destination)
    collectionAudio=audio
  }
  collectionOutput!.gain.value=state.musicVolume
  await audio.play()
}

export function releaseCollectionAudio(){
  collectionAudio?.pause()
  collectionOutput?.disconnect()
  collectionAudio=null
  collectionOutput=null
}

let installed=false
export function installSoundWiring(){
  if(installed||typeof window==='undefined') return
  installed=true
  const mark=(event:Event)=>{
    if(!event.isTrusted) return
    gestureSeen=true
    const route=location.hash.slice(1).split('/')[0]
    if((route==='focus'||route==='journal')&&event.target instanceof Element&&event.target.closest('main')&&activeAmbiencePage!==route) {
      activeAmbiencePage=route
      syncAmbience()
    }
  }
  window.addEventListener('pointerdown',mark,{capture:true})
  window.addEventListener('keydown',mark,{capture:true})
  window.addEventListener('hashchange',()=>{
    stopPreview()
    activeAmbiencePage=null
    syncAmbience()
  })
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden) stopPreview()
    syncAmbience()
  })
  document.addEventListener('click',event=>{
    if(!event.isTrusted||!(event.target instanceof Element)) return
    if(event.target.closest('[data-sound-preview]')) return
    const action=event.target.closest('button,a[href],[role=button]')
    if(action?.matches('[data-sound=page]')) playInteraction('page')
    else if(action?.matches('button:not(:disabled),[role=button]')) playInteraction()
  })
  document.addEventListener('keydown',event=>{
    if(!event.isTrusted||event.isComposing||event.ctrlKey||event.metaKey||event.altKey) return
    if(!(event.target instanceof Element)||!event.target.closest('.note-prose[contenteditable=true]')) return
    if(event.key.length===1||event.key==='Backspace'||event.key==='Enter') playTyping()
  })
  document.addEventListener('input',event=>{
    if(!event.isTrusted||!(event instanceof InputEvent)||!(event.target instanceof Element)) return
    if(event.target.closest('.note-prose[contenteditable=true]')&&/^(insertText|insertCompositionText|deleteContentBackward)$/.test(event.inputType)) playTyping()
  })
}
