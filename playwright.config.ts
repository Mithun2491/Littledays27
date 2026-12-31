import {defineConfig} from '@playwright/test'

const existingServer=process.env.PLANNER_TEST_URL
const baseURL=existingServer??'http://127.0.0.1:4173'
export default defineConfig({
  testDir:'./tests',
  use:{baseURL,channel:process.env.PLANNER_BROWSER_CHANNEL},
  webServer:existingServer?undefined:{
    command:'npm run dev -- --host 127.0.0.1 --port 4173 --strictPort',
    url:baseURL,
    reuseExistingServer:!process.env.CI,
  },
})
