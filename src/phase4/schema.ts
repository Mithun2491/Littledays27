import {z} from 'zod'
import {isEdition} from '../calendar'
import {priorities,repeats,stickerPacks} from './model'
import type {Phase4} from './model'
import type {JSONContent} from '@tiptap/core'

const id=z.string().min(1).max(100)
const title=z.string().max(240)
const note=z.string().max(12000)
const date=z.string().refine(isEdition)
const maybeDate=z.union([date,z.literal('')])
const money=z.number().int().min(0).max(9999999999)
const photo=z.string().max(1900000).refine(value=>/^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(value))
const month=z.string().regex(/^2027-(?:0[1-9]|1[0-2])$/)
const taskStep=z.object({id,label:title,done:z.boolean(),date:maybeDate})
export const taskSchema=z.object({id,label:title,done:z.boolean(),date:maybeDate,priority:z.enum(priorities).optional(),
  category:title.optional(),deadline:maybeDate.optional(),repeat:z.enum(repeats).optional(),until:maybeDate.optional(),completedDates:z.array(date).optional(),excludedDates:z.array(date).optional(),
  parentTaskId:id.optional(),description:z.string().max(2000).optional(),estimatedMinutes:z.number().int().min(1).max(720).optional(),
  scheduledTime:z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/).optional(),completedOn:date.optional()})
export const dailyStickerSchema=z.object({id,symbol:z.string().max(32),src:z.union([z.literal(''),photo]).optional(),label:title.optional()})
export function phaseSchema(documentSchema:z.ZodType<JSONContent>):z.ZodType<Phase4> {
  return z.object({
    legacyImported:z.boolean(),
    goals:z.array(z.object({id,title,notes:note,due:maybeDate,milestones:z.array(taskStep),weekly:z.array(taskStep)})),
    habits:z.array(z.object({id,title,start:date,days:z.array(z.number().int().min(0).max(6)).min(1).max(7),logs:z.record(date,z.enum(['done','skip']))})),
    journal:z.array(z.object({date,title,body:documentSchema,gratitude:note,tags:title,photos:z.array(z.object({id,src:photo}))})),
    focus:z.object({work:z.number().int().min(1).max(180),rest:z.number().int().min(1).max(180),longRest:z.number().int().min(1).max(180),ambient:z.boolean()}),
    focusHistory:z.array(z.object({id,mode:z.enum(['Focus','Short break','Long break']),minutes:z.number().int().min(1).max(180),finishedAt:z.number().nonnegative().max(8640000000000000)})),
    transactions:z.array(z.object({id,date,type:z.enum(['Expense','Income']),category:title,label:title,amount:money.positive()})),
    budgets:z.array(z.object({id,month,category:title,amount:money.positive()})),
    savings:z.array(z.object({id,title,target:money.positive(),saved:money})),
    albums:z.array(z.object({id,title,layout:z.enum(['Gallery','Scrapbook'])})),
    memories:z.array(z.object({id,albumId:id,date,caption:note,src:photo})),
    stickers:z.array(z.object({id,name:title,pack:z.enum(stickerPacks),symbol:z.string().max(32),src:photo})),
    favoriteStickers:z.array(id),
  })
}
