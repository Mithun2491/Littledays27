import {create} from 'zustand'
import {persist} from 'zustand/middleware'

export const fonts = ['Caveat','Kalam','Manrope','DM Sans','Instrument Serif','Fraunces','Space Grotesk','Noto Sans KR','Noto Sans Tamil'] as const
export type Font = typeof fonts[number]
export type Role = 'heading' | 'body' | 'handwriting'
type TypeStyle = {font:Font; size:number; weight:number; spacing:number; lineHeight:number}
export const typographyRoles = ['heading','body','handwriting'] as const satisfies readonly Role[]

export function fontWeights(font: Font) {
  if (font === 'Instrument Serif') return [400] as const
  if (font === 'Kalam') return [400, 700] as const
  return [400, 500, 600, 700] as const
}

export function effectiveWeight(font: Font, weight: number) {
  return fontWeights(font).reduce<number>((nearest, available) =>
    Math.abs(available - weight) < Math.abs(nearest - weight) ? available : nearest, 400)
}

export function typographyVariables(typography: Record<Role,TypeStyle>) {
  const variables: Record<string, string | number> = {}
  for (const role of typographyRoles) {
    const {font:preferred, size, weight, spacing, lineHeight} = typography[role]
    const font = role==='heading'&&(preferred==='Caveat'||preferred==='Kalam') ? 'Instrument Serif' : preferred
    const family = font === 'Instrument Serif' || font === 'Kalam' ? font : font + ' Variable'
    variables[`--${role}`] = `"${family}"`
    variables[`--${role}-scale`] = size / 100
    variables[`--${role}-weight`] = effectiveWeight(font, weight)
    variables[`--${role}-spacing`] = `${spacing}px`
    variables[`--${role}-line`] = lineHeight
  }
  return variables
}
const defaultTypography: Record<Role,TypeStyle> = {
  heading:{font:'Instrument Serif',size:100,weight:400,spacing:0,lineHeight:1.05},
  body:{font:'Manrope',size:100,weight:400,spacing:0,lineHeight:1.55},
  handwriting:{font:'Caveat',size:100,weight:400,spacing:0,lineHeight:1.2},
}
export const usePreferences = create(persist<{theme:number; accent:string; compact:boolean; typography:Record<Role,TypeStyle>; setTheme:(theme:number)=>void; setAccent:(accent:string)=>void; toggleSidebar:()=>void; setType:(role:Role,style:Partial<TypeStyle>)=>void; reset:()=>void}>((set)=>({
  theme:0,accent:'',compact:false,typography:defaultTypography,
  setTheme:(theme)=>set({theme}),
  setAccent:(accent)=>set({accent}),
  toggleSidebar:()=>set(state=>({compact:!state.compact})),
  setType:(role,style)=>set(state=>({typography:{...state.typography,[role]:{...state.typography[role],...style}}})),
  reset:()=>set({theme:0,accent:'',typography:defaultTypography}),
}),{name:'little-days-appearance-v1'}))
