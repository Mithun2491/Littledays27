import { defineConfig, loadEnv } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import planDay from './api/ai/plan-day.ts'
import breakdown from './api/ai/breakdown.ts'
import explain_day from './api/ai/explain-day.ts'
import reshuffle from './api/ai/reshuffle.ts'
import weekly_review from './api/ai/weekly-review.ts'
import parse_task from './api/ai/parse-task.ts'

export default defineConfig(({mode})=>{
  const env=loadEnv(mode,process.cwd(),'OPENROUTER_')
  for(const name of ['OPENROUTER_API_KEY','OPENROUTER_MODEL']) {
    if(process.env[name]===undefined&&env[name]!==undefined)process.env[name]=env[name]
  }
  const routes={
    '/api/ai/plan-day':planDay,'/api/ai/breakdown':breakdown,'/api/ai/parse-task':parse_task,
    '/api/ai/weekly-review':weekly_review,'/api/ai/reshuffle':reshuffle,'/api/ai/explain-day':explain_day,
  }
  return {
    plugins: [tailwindcss(),{
      name:'local-plan-day',
      configureServer(server) {
        server.middlewares.use((req,res,next)=>{
          const path=req.url?.split('?')[0]
          const handler=path&&Object.hasOwn(routes,path)?routes[path as keyof typeof routes]:undefined
          if(!handler)return next()
          void handler(req,res).catch(next)
        })
      },
    }],
    css: {postcss: {plugins: []}},
    optimizeDeps: {include: ['zod','html-to-image']},
  }
})
