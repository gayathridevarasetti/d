import { createApp } from './app.js'
import { checkDatabaseHealth } from './config/db.js'
import { env } from './config/env.js'

async function start() {
  const app = createApp()
  const dbHealth = await checkDatabaseHealth()

  if (dbHealth.ok) {
    console.log('[st.QUEST] MySQL connection verified.')
  } else {
    console.warn(
      `[st.QUEST] MySQL not connected yet (${dbHealth.error}). Configure backend/.env and run schema.sql + seed.sql.`,
    )
  }

  app.listen(env.port, () => {
    console.log(`[st.QUEST] Backend API listening at http://127.0.0.1:${env.port}/api/v1`)
  })
}

start()
