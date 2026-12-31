import {useLayoutEffect, useRef, useState, type PointerEvent} from 'react'
import {bounds, frame, normalizedDegrees, pageWidth, type ArtObject, type Point, type Shape} from './model'

export type Tool='type'|'select'|'pen'|'highlighter'|'eraser'|'shape'
type Gesture =
  | {kind:'draw';points:Point[];shape:Shape;tool:'pen'|'highlighter'|'shape';color:string;weight:number}
  | {kind:'transform';origin:Point;original:ArtObject;current:ArtObject;control:'move'|'resize'|'rotate'}
  | {kind:'erase';ids:Set<string>}

function geometry(object:Extract<ArtObject,{kind:'shape'}>) {
  const {width,height,shape,weight}=object
  const start=object.points[0]??{x:0,y:0}
  const end=object.points.at(-1)??{x:1,y:1}
  const x=-width/2
  const y=-height/2
  const color={stroke:object.color,strokeWidth:weight,fill:'none'}
  if(shape==='Rectangle') return <rect x={x} y={y} width={width} height={height} rx="2" {...color}/>
  if(shape==='Ellipse') return <ellipse rx={width/2} ry={height/2} {...color}/>
  const a={x:x+start.x*width,y:y+start.y*height}
  const b={x:x+end.x*width,y:y+end.y*height}
  const angle=Math.atan2(b.y-a.y,b.x-a.x)
  const tip=Math.min(Math.hypot(b.x-a.x,b.y-a.y)/2,Math.max(12,weight*4))
  return <g {...color} strokeLinecap="round" strokeLinejoin="round">
    <line x1={a.x} y1={a.y} x2={b.x} y2={b.y}/>
    {shape==='Arrow'&&<path d={`M ${b.x-tip*Math.cos(angle-.52)} ${b.y-tip*Math.sin(angle-.52)} L ${b.x} ${b.y} L ${b.x-tip*Math.cos(angle+.52)} ${b.y-tip*Math.sin(angle+.52)}`}/>}
  </g>
}
function ArtGraphic({object}:{object:ArtObject}) {
  const {width,height}=object
  if(object.kind==='shape') return geometry(object)
  if(object.kind==='stroke') {
    const points=object.points.map(point=>[point.x*width-width/2,point.y*height-height/2])
    const [firstX,firstY]=points[0]??[0,0]
    return <g opacity={object.highlight ? 0.34 : 1}>
      {points.length<2?<circle cx={firstX} cy={firstY} r={object.weight/2} fill={object.color}/>:
        <polyline fill="none" stroke={object.color} strokeWidth={object.weight} strokeLinecap="round" strokeLinejoin="round" points={points.map(point=>point.join(',')).join(' ')}/>}
    </g>
  }
  if(object.kind==='sticker') return <text textAnchor="middle" dominantBaseline="central" fontSize={Math.min(width,height)*.8}>{object.symbol}</text>
  const inset=object.crop*20
  const span=1000-inset
  return <>
    <svg x={-width/2} y={-height/2} width={width} height={height} viewBox={`${inset*object.cropX/100} ${inset*object.cropY/100} ${span} ${span}`} preserveAspectRatio="none" overflow="hidden">
      <image href={object.src} width="1000" height="1000" preserveAspectRatio="none"/>
    </svg>
    {object.caption&&<text className="art-caption" y={height/2+23} textAnchor="middle" fontSize="19">{object.caption}</text>}
  </>
}

function provisional(gesture:Extract<Gesture,{kind:'draw'}>):ArtObject {
  const {points,tool,color,weight,shape}=gesture
  const trail=tool==='shape'?[points[0],points.at(-1)!]:points
  const box=bounds(trail)
  const position={id:'preview',x:box.x,y:box.y,width:box.width,height:box.height,rotation:0,locked:false}
  if(tool==='shape') return {...position,kind:'shape',shape,points:box.points,color,weight}
  return {...position,kind:'stroke',points:box.points,color,weight:tool==='highlighter'?weight*4:weight,highlight:tool==='highlighter'}
}

type Props={objects:ArtObject[];tool:Tool;shape:Shape;color:string;weight:number;selected:string;
  select:(id:string)=>void;commit:(objects:ArtObject[])=>void;onDelete:(object:ArtObject)=>void;onHeight:(height:number)=>void}

export function ArtLayer({objects,tool,shape,color,weight,selected,select,commit,onDelete,onHeight}:Props) {
  const svg=useRef<SVGSVGElement>(null)
  const gesture=useRef<Gesture|null>(null)
  const [preview,setPreview]=useState<Gesture|null>(null)
  const [height,setHeight]=useState(1050)
  const [grip,setGrip]=useState(12)

  useLayoutEffect(()=>{
    const target=svg.current
    if(!target) return
    const observer=new ResizeObserver(([entry])=>{
      const {width,height}=entry.contentRect
      if(width>0) {
        const logicalHeight=height*pageWidth/width
        setHeight(logicalHeight)
        setGrip(Math.max(12,11*pageWidth/width))
        onHeight(logicalHeight)
      }
    })
    observer.observe(target)
    return ()=>observer.disconnect()
  },[onHeight])

  function location(event:PointerEvent<SVGSVGElement>):Point {
    const matrix=svg.current?.getScreenCTM()
    const point=new DOMPoint(event.clientX,event.clientY)
    return matrix?point.matrixTransform(matrix.inverse()):point
  }
  function update(next:Gesture|null) {gesture.current=next;setPreview(next)}
  function capture(event:PointerEvent<SVGSVGElement>) {event.currentTarget.setPointerCapture(event.pointerId)}
  function objectAt(target:Element|null) {
    const id=target?.closest('[data-art-id]')?.getAttribute('data-art-id')
    return objects.find(item=>item.id===id)
  }
  function start(event:PointerEvent<SVGSVGElement>) {
    if(tool==='type'||event.button!==0||!event.isPrimary||gesture.current) return
    const point=location(event)
    const target=event.target instanceof Element?event.target:null
    const object=objectAt(target)
    if(tool==='select') {
      select(object?.id??'')
      if(!object||object.locked) return
      const control=target?.closest('[data-art-grip]')?.getAttribute('data-art-grip')
      update({kind:'transform',origin:point,original:object,current:object,control:control==='resize'||control==='rotate'?control:'move'})
    } else if(tool==='eraser') {
      update({kind:'erase',ids:new Set(object&&!object.locked?[object.id]:[])})
    } else {
      select('')
      update({kind:'draw',points:[point],shape,tool,color,weight})
    }
    event.preventDefault()
    capture(event)
  }
  function drag(event:PointerEvent<SVGSVGElement>) {
    const current=gesture.current
    if(!current||!event.isPrimary) return
    const point=location(event)
    if(current.kind==='draw') {
      const previous=current.points.at(-1)!
      if(Math.hypot(point.x-previous.x,point.y-previous.y)<.9) return
      const sampled=current.points.length>=2300?current.points.filter((_,index)=>index%2===0):current.points
      const points=current.tool==='shape'?[current.points[0],point]:[...sampled,point]
      update({...current,points})
    }
    if(current.kind==='erase') {
      const object=objectAt(document.elementFromPoint(event.clientX,event.clientY))
      if(object&&!object.locked&&!current.ids.has(object.id)) update({...current,ids:new Set([...current.ids,object.id])})
    }
    if(current.kind==='transform') {
      const {original,origin,control}=current
      const startAngle=Math.atan2(origin.y-original.y,origin.x-original.x)
      const nextAngle=Math.atan2(point.y-original.y,point.x-original.x)
      const ratio=Math.max(.12,Math.min(12,Math.hypot(point.x-original.x,point.y-original.y)/Math.max(1,Math.hypot(origin.x-original.x,origin.y-original.y))))
      let next:ArtObject
      switch(control) {
        case 'rotate': next={...original,rotation:normalizedDegrees(original.rotation+(nextAngle-startAngle)*180/Math.PI)};break
        case 'resize': next={...original,width:Math.min(800,Math.max(8,original.width*ratio)),height:Math.min(1600,Math.max(8,original.height*ratio))};break
        default: next={...original,x:Math.min(pageWidth,Math.max(0,original.x+point.x-origin.x)),y:Math.min(12000,Math.max(0,original.y+point.y-origin.y))}
      }
      update({...current,current:next})
    }
  }
  function finish(event:PointerEvent<SVGSVGElement>) {
    if(!event.isPrimary) return
    const current=gesture.current
    if(!current) return
    if(current.kind==='draw'&&(current.tool!=='shape'||current.points.length>1)) {
      commit([...objects,{...provisional(current),id:crypto.randomUUID()}])
    }
    if(current.kind==='transform'&&current.current!==current.original) {
      commit(objects.map(item=>item.id===current.current.id?current.current:item))
    }
    if(current.kind==='erase'&&current.ids.size) commit(objects.filter(item=>!current.ids.has(item.id)))
    update(null)
  }
  const displayed=objects.flatMap(object=>{
    if(preview?.kind==='erase'&&preview.ids.has(object.id)) return []
    if(preview?.kind==='transform'&&preview.current.id===object.id) return [preview.current]
    return [object]
  })
  if(preview?.kind==='draw') displayed.push(provisional(preview))

  return <svg ref={svg} className="notes-art" data-tool={tool} aria-label="Drawing layer" role="group" tabIndex={tool==='select'?0:-1} viewBox={`0 0 ${pageWidth} ${height}`} preserveAspectRatio="xMinYMin meet"
    onPointerDown={start} onPointerMove={drag} onPointerUp={finish} onPointerCancel={()=>update(null)} onLostPointerCapture={()=>{if(gesture.current)update(null)}}
    onKeyDown={event=>{
      if(event.key==='Escape') {select('');return}
      const object=objects.find(item=>item.id===selected&&!item.locked)
      if(!object) return
      if(event.key==='Delete'||event.key==='Backspace') {event.preventDefault();onDelete(object);return}
      const moves:Record<string,Point>={ArrowLeft:{x:-1,y:0},ArrowRight:{x:1,y:0},ArrowUp:{x:0,y:-1},ArrowDown:{x:0,y:1}}
      const move=moves[event.key]
      if(!move) return
      event.preventDefault()
      const distance=event.shiftKey?10:1
      commit(objects.map(item=>item.id===object.id?{...item,x:Math.min(pageWidth,Math.max(0,item.x+move.x*distance)),y:Math.min(12000,Math.max(0,item.y+move.y*distance))}:item))
    }}>
    {displayed.map(object=>{
      const active=tool==='select'&&object.id===selected
      return <g key={object.id} data-art-id={object.id} transform={`translate(${object.x} ${object.y}) rotate(${object.rotation})`}>
        {object.id!=='preview'&&<rect className="art-hit" x={-object.width/2-4} y={-object.height/2-4} width={object.width+8} height={object.height+8} fill="transparent"/>}
        <ArtGraphic object={object}/>
        {active&&<g className="art-selection no-print" data-export-ignore="true">
          <rect x={-object.width/2} y={-object.height/2} width={object.width} height={object.height} fill="none" strokeDasharray={object.locked?'5 4':undefined}/>
          {!object.locked&&<>
            <line x1={0} y1={-object.height/2} x2={0} y2={-object.height/2-grip*2}/>
            <circle data-art-grip="rotate" cx={0} cy={-object.height/2-grip*2} r={grip}/>
            <circle data-art-grip="resize" cx={object.width/2} cy={object.height/2} r={grip}/>
          </>}
        </g>}
      </g>
    })}
  </svg>
}
