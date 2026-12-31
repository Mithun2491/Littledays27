import {useEffect,useRef,useState} from 'react'
import {Heart,Music2,Pause,Play} from 'lucide-react'
import {playCollectionAudio,releaseCollectionAudio,useSounds} from './sound'

const localInstrumentals:Record<string,string>=import.meta.env.DEV?{
  'GO':'/local-audio/go.mp3',
  'Yeah Yeah Yeah':'/local-audio/yeah-yeah-yeah.mp3',
}:{}

const collections=[
  {name:'BLACKPINK Hits',tracks:['DDU-DU DDU-DU','Kill This Love','How You Like That','Pink Venom','Shut Down','BOOMBAYAH',"As If It's Your Last"]},
  {name:'Soft & Emotional',tracks:['Stay','Hope Not','The Happiest Girl']},
  {name:'Instrumentals',tracks:Object.keys(localInstrumentals)},
  {name:'Solo Artists',tracks:['JISOO','JENNIE','ROSÉ','LISA']},
] as const

function timestamp(seconds:number) {
  return Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0')
}

export function BlackpinkSounds() {
  const {masterMuted,musicVolume,setMusicVolume}=useSounds()
  const [collectionIndex,setCollectionIndex]=useState(0)
  const collection=collections[collectionIndex]
  const [selected,setSelected]=useState<string>(collections[0].tracks[0])
  const [files,setFiles]=useState<Record<string,File>>({})
  const file=files[selected]
  const localSource=localInstrumentals[selected]
  const audio=useRef<HTMLAudioElement>(null)
  const [playing,setPlaying]=useState(false)
  const [duration,setDuration]=useState(0)
  const [position,setPosition]=useState(0)
  const [error,setError]=useState('')

  useEffect(()=>{
    const element=audio.current!
    setDuration(0)
    setPosition(0)
    setError('')
    const url=file?URL.createObjectURL(file):localSource
    if(!url)return
    element.src=url
    return ()=>{
      element.pause()
      element.removeAttribute('src')
      element.load()
      if(file)URL.revokeObjectURL(url)
    }
  },[file,localSource])
  useEffect(()=>releaseCollectionAudio,[])

  async function togglePlayback() {
    const element=audio.current
    if(!element||(!file&&!localSource))return
    if(!element.paused){element.pause();return}
    setError('')
    try {await playCollectionAudio(element)}
    catch {setError('This audio file could not play. Try an MP3 or WAV file.')}
  }

  return <section className="sound-cat blackpink-sounds" aria-labelledby="blackpink-sounds-title">
    <div className="blackpink-sounds-heading">
      <img src="/blackpink-blossom.webp" alt="" loading="lazy"/>
      <h3 id="blackpink-sounds-title">BLACKPINK 🖤💗</h3>
    </div>
    <div className="blackpink-collections" role="group" aria-label="BLACKPINK collections">
      {collections.map(({name,tracks},index)=><button className="secondary" type="button" key={name} aria-pressed={index===collectionIndex} onClick={()=>{
        setCollectionIndex(index)
        setSelected(tracks[0]??name)
      }}><span aria-hidden="true">{index===1?<Heart size={15}/>:<Music2 size={15}/>}</span>{name}</button>)}
    </div>
    {collection.tracks.length>0?<label>Track or artist
      <select value={selected} onChange={event=>setSelected(event.target.value)}>
        {collection.tracks.map(track=><option key={track}>{track}</option>)}
      </select>
    </label>:<p className="muted">Add a file of an officially released instrumental from your library.</p>}
    <div className="blackpink-audio-file">
      <label>{file||localSource?'Choose a different audio file':'Add audio file'}<input type="file" accept="audio/*,.mp3,.wav,.m4a,.flac,.ogg" onChange={event=>{
        const next=event.target.files?.[0]
        if(next)setFiles(previous=>({...previous,[selected]:next}))
        event.target.value=''
      }}/></label>
      <p className="muted">{file?.name??(localSource?'Local MP3':'Audio unavailable until you add a file.')}</p>
    </div>
    <audio ref={audio} preload="metadata" onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>setPlaying(false)}
      onLoadedMetadata={event=>{const length=event.currentTarget.duration;setDuration(Number.isFinite(length)?length:0)}}
      onTimeUpdate={event=>setPosition(event.currentTarget.currentTime)}
      onError={()=>{if(file||localSource)setError('This audio file could not be opened.')}}/>
    <div className="sound-row blackpink-transport">
      <button className="secondary" type="button" data-sound-preview disabled={(!file&&!localSource)||masterMuted} onClick={()=>void togglePlayback()}>
        {playing?<Pause size={15}/>:<Play size={15}/>} {playing?'Pause':'Play'}
      </button>
      <input type="range" aria-label="Music progress" min={0} max={duration||1} step={0.1} value={Math.min(position,duration)} disabled={!duration}
        onChange={event=>{const next=Number(event.target.value);if(audio.current)audio.current.currentTime=next;setPosition(next)}}/>
      <span className="meta">{timestamp(position)} / {timestamp(duration)}</span>
    </div>
    <div className="sound-row"><span className="meta">Volume</span><input type="range" aria-label="Music volume" min={0} max={1} step={0.05} value={musicVolume} onChange={event=>setMusicVolume(Number(event.target.value))}/></div>
    {error&&<p role="alert">{error}</p>}
  </section>
}
