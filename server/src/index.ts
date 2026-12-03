import { app } from './app.ts'
import { config } from './lib/config.ts'

app.listen(config.PORT, (error) => {
  if (error) throw error
  console.log(`Server listening on http://localhost:${config.PORT}`)
})
