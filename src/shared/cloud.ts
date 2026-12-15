import { z } from 'zod'
const uuid=z.uuid()
const credentials={email:z.email().max(254),password:z.string().min(8).max(256)}
const group=z.object({id:uuid,name:z.string(),public:z.boolean(),goal_minutes:z.number(),owner:uuid})
const member=z.object({user_id:uuid,display_name:z.string(),share_totals:z.boolean(),share_live:z.boolean(),share_subject:z.boolean()})
const log=z.object({user_id:uuid,day:z.iso.date(),seconds:z.number(),longest:z.number()})
const presence=z.object({user_id:uuid,active:z.boolean(),subject:z.string().nullable(),elapsed:z.number(),updated_at:z.string()})
const message=z.object({id:uuid,user_id:uuid,text:z.string(),created_at:z.string()})
export const cloudResult=z.object({configured:z.boolean(),user:z.object({id:uuid,email:z.string()}).nullable(),groups:z.array(group),selected:group.nullable(),members:z.array(member),logs:z.array(log),presence:z.array(presence),messages:z.array(message),invite:z.string().nullable(),notice:z.string(),updated:z.number()})
export const cloudInput=z.discriminatedUnion('kind',[
 z.object({kind:z.literal('read')}),z.object({kind:z.literal('signin'),...credentials}),z.object({kind:z.literal('signup'),...credentials}),z.object({kind:z.literal('signout')}),
 z.object({kind:z.literal('create'),name:z.string().trim().min(1).max(80),public:z.boolean(),goal:z.number().int().min(0).max(1440)}),
 z.object({kind:z.literal('select'),id:uuid}),z.object({kind:z.literal('join'),key:z.string().trim().min(6).max(80)}),
 z.object({kind:z.literal('leave')}),z.object({kind:z.literal('invite')}),
 z.object({kind:z.literal('share'),name:z.string().trim().min(1).max(80),totals:z.boolean(),live:z.boolean(),subject:z.boolean()}),
 z.object({kind:z.literal('message'),text:z.string().trim().min(1).max(1000)}),
 z.object({kind:z.literal('upload')}),z.object({kind:z.literal('download')}),z.object({kind:z.literal('erase')})
])
export type CloudState=z.infer<typeof cloudResult>
export type CloudCommand=z.infer<typeof cloudInput>

