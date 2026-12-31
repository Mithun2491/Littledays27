import {z} from 'zod'
import type {JSONContent} from '@tiptap/core'
import {isEdition} from './calendar'
import {papers,shapes} from './notes/model'
import {categories,type PlannerData} from './planner-store'
import {emptyPhase4} from './phase4/model'
import {dailyStickerSchema,phaseSchema,taskSchema} from './phase4/schema'

const id=z.string().min(1).max(100)
const label=z.string().max(240)
const text=z.string().max(12000)
const photo=z.string().max(1900000).refine(value=>!value||/^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(value))
const date=z.string().refine(isEdition)
const time=z.string().regex(/^$|^(?:[01]\d|2[0-3]):[0-5]\d$/)
const color=z.string().regex(/^#[a-f0-9]{6}$/i)
const fields=z.record(z.string().max(100),text)
const item=z.object({id,label,done:z.boolean()})
const url=z.string().max(2000).refine(value=>/^https?:\/\//i.test(value))
const points=z.array(z.object({x:z.number().min(0).max(1),y:z.number().min(0).max(1)})).min(1).max(2400)
const frame=z.object({id,x:z.number().min(0).max(800),y:z.number().min(0).max(15000),width:z.number().positive().max(900),height:z.number().positive().max(15000),rotation:z.number().min(0).max(360),locked:z.boolean()})
const art=z.discriminatedUnion('kind',[
  frame.extend({kind:z.literal('stroke'),points,color,weight:z.number().min(1).max(100),highlight:z.boolean()}),
  frame.extend({kind:z.literal('shape'),points,shape:z.enum(shapes),color,weight:z.number().min(1).max(25)}),
  frame.extend({kind:z.literal('image'),src:photo.refine(Boolean),crop:z.number().min(0).max(40),cropX:z.number().min(0).max(100),cropY:z.number().min(0).max(100),caption:label}),
  frame.extend({kind:z.literal('sticker'),symbol:z.string().min(1).max(32)}),
])
const nodeTypes=new Set(['doc','paragraph','text','heading','blockquote','hardBreak','horizontalRule','codeBlock','bulletList','orderedList','listItem','taskList','taskItem','table','tableRow','tableHeader','tableCell'])
const markTypes=new Set(['bold','italic','underline','strike','code','link','highlight','textStyle'])
function attrs(value:unknown):boolean {
  if(value===undefined) return true
  if(!value||typeof value!=='object'||Array.isArray(value)) return false
  return Object.entries(value).every(([key,attr])=>{
    if(attr===null) return true
    if(key==='href') return typeof attr==='string'&&/^https?:\/\//i.test(attr)&&attr.length<=2000
    if(['target','rel','class','language'].includes(key))return typeof attr==='string'&&/^[\w -]{0,100}$/.test(attr)
    if(key==='type')return ['a','A','i','I','1'].includes(attr)
    if(key==='textAlign')return ['left','center','right','justify'].includes(attr)
    if(key==='checked')return typeof attr==='boolean'
    if(['level','start','colspan','rowspan'].includes(key))return Number.isInteger(attr)&&attr>0&&attr<100000
    if(key==='colwidth')return Array.isArray(attr)&&attr.length<100&&attr.every(x=>Number.isInteger(x)&&x>=0&&x<=8000)
    if(key==='fontFamily')return typeof attr==='string'&&/^[\p{L}\p{N} ,"'.-]{1,100}$/u.test(attr)
    if(key==='fontSize'||key==='lineHeight')return typeof attr==='string'&&/^\d{1,3}(?:\.\d{1,2})?(?:px|rem|em|%)?$/.test(attr)
    if(key==='color'||key==='backgroundColor')return typeof attr==='string'&&/^(?:#[0-9a-f]{3,8}|[a-z]{1,30}|(?:rgba?|hsla?)\([0-9., %/]+\))$/i.test(attr)
    return false
  })
}
function allowedNode(input:unknown,depth=0):boolean {
  if(depth>30||!input||typeof input!=='object'||Array.isArray(input)) return false
  const node=input as JSONContent
  return typeof node.type==='string'&&nodeTypes.has(node.type)&&attrs(node.attrs)
    &&(node.text===undefined||typeof node.text==='string')
    &&(node.content===undefined||Array.isArray(node.content)&&node.content.every(child=>allowedNode(child,depth+1)))
    &&(node.marks===undefined||Array.isArray(node.marks)&&node.marks.every(mark=>mark&&markTypes.has(mark.type)&&attrs(mark.attrs)))
}
const documentSchema=z.custom<JSONContent>(value=>allowedNode(value)&&(value as JSONContent).type==='doc')
const notes=z.object({
  notebooks:z.array(z.object({id,title:label})),
  pages:z.array(z.object({id,notebookId:id,title:label,tags:z.array(label),pinned:z.boolean(),paper:z.enum(papers),
    paperColor:color,ruleColor:color,backgroundImage:photo.optional(),text:documentSchema,art:z.array(art),updatedAt:z.number().nonnegative()})),
}).refine(data=>new Set(data.notebooks.map(item=>item.id)).size===data.notebooks.length
  &&new Set(data.pages.map(item=>item.id)).size===data.pages.length
  &&data.pages.every(page=>data.notebooks.some(book=>book.id===page.notebookId)&&new Set(page.art.map(item=>item.id)).size===page.art.length))

const planner=z.object({
  cover:z.object({title:label,owner:label,year:z.number().int().min(1900).max(2200),photo}),
  profile:z.object({fields,photo,custom:z.array(z.object({id,label,value:label})),privateFields:z.boolean()}),
  contacts:z.array(z.object({id,category:z.enum(categories),name:label,photo,favorite:z.boolean(),createdAt:z.number().nonnegative(),fields,
    links:z.array(z.object({label,url}))})),
  events:z.array(z.object({id,date,title:label,time,kind:z.enum(['event','appointment','reminder']),repeat:z.enum(['none','daily','weekly','monthly','yearly']),until:z.union([z.literal(''),date]),reminder:z.enum(['','0','5','15','60'])})),
  tasks:z.array(taskSchema),
  days:z.record(date,z.object({priorities:z.array(item),habits:z.array(item),notes:text,mood:label,water:z.number().int().nonnegative(),
    schedule:z.record(time,label),photos:z.array(z.object({id,src:photo})),stickers:z.array(dailyStickerSchema)})),
  monthAccents:z.record(z.string().regex(/^(?:[0-9]|1[01])$/),color),
  dismissed:z.array(z.string().max(400)),
  notes,
  phase4:phaseSchema(documentSchema).default(emptyPhase4),
})
const packet=z.object({format:z.literal('little-days-planner'),version:z.literal(1),data:planner})

export async function readBackup(file:File):Promise<PlannerData> {
  if(file.size>8*1024*1024) throw new Error('Choose a Little Days backup under 8 MB.')
  let input:unknown
  try {input=JSON.parse(await file.text())} catch {throw new Error('This file is not valid JSON.')}
  const parsed=packet.safeParse(input)
  if(!parsed.success) throw new Error('This file does not match the Little Days planner backup format.')
  return parsed.data.data
}
