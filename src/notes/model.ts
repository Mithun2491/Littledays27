import type {JSONContent} from '@tiptap/core'

export const papers = ['Blank','Ruled','Dotted','Grid','Cornell','Checklist','Graph','Journal','Wide ruled','Narrow ruled','Music staff','Custom'] as const
export type Paper = typeof papers[number]
export const shapes = ['Rectangle','Ellipse','Line','Arrow'] as const
export type Shape = typeof shapes[number]
export type Point = {x:number;y:number}
type Frame = {id:string;x:number;y:number;width:number;height:number;rotation:number;locked:boolean}
export type ArtObject = Frame & (
  {kind:'stroke';points:Point[];color:string;weight:number;highlight:boolean}
  | {kind:'shape';shape:Shape;points:Point[];color:string;weight:number}
  | {kind:'image';src:string;crop:number;cropX:number;cropY:number;caption:string}
  | {kind:'sticker';symbol:string}
)
export type NotePage = {
  id:string;notebookId:string;title:string;tags:string[];pinned:boolean;paper:Paper;
  paperColor:string;ruleColor:string;backgroundImage?:string;text:JSONContent;art:ArtObject[];updatedAt:number;
}
export type NotesData = {notebooks:{id:string;title:string}[];pages:NotePage[]}

export const pageWidth=800
export const blankDocument:JSONContent={type:'doc',content:[{type:'paragraph'}]}
export const stickers=['🌷','⭐','🌿','☕','📚','🌙','🐈','💌','🎈','🦋','🍓','✈️'] as const
export function newPage(notebookId:string,id=crypto.randomUUID() as string):NotePage {
  return {id,notebookId,title:'Untitled page',tags:[],pinned:false,paper:'Ruled',
    paperColor:'#ffffff',ruleColor:'#c9d8e7',text:blankDocument,art:[],updatedAt:0}
}
export const emptyNotes:NotesData={
  notebooks:[{id:'little-days-notebook',title:'My notebook'}],
  pages:[newPage('little-days-notebook','little-days-first-page')],
}
export function noteText(node:JSONContent):string {
  return [node.text??'',...(node.content??[]).map(noteText)].join(' ')
}
export function frame(x:number,y:number,width:number,height:number):Frame {
  return {id:crypto.randomUUID(),x,y,width,height,rotation:0,locked:false}
}
export function bounds(points:Point[]) {
  const xs=points.map(point=>point.x)
  const ys=points.map(point=>point.y)
  const left=Math.min(...xs)
  const top=Math.min(...ys)
  const width=Math.max(4,Math.max(...xs)-left)
  const height=Math.max(4,Math.max(...ys)-top)
  return {x:left+width/2,y:top+height/2,width,height,points:points.map(point=>({x:(point.x-left)/width,y:(point.y-top)/height}))}
}
export function normalizedDegrees(degrees:number) {return (Math.round(degrees)%360+360)%360}
export function cloneObject(object:ArtObject):ArtObject {
  return {...object,id:crypto.randomUUID(),x:Math.min(pageWidth-5,object.x+18),y:object.y+18,locked:false}
}
export function safeName(title:string) {return title.trim().replace(/[^\p{L}\p{N}._-]+/gu,'-').slice(0,80)||'little-days-note'}
