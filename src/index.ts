import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import doctorRoutes from './Doctor/index.js'
import './db/index.js'

const app = new Hono()

app.route('/api/doctors', doctorRoutes)

serve({ 
  fetch: app.fetch,
  port: 3000
}, (info) => {
  console.log(`Server is running on http://localhost:${info.port}`)
})

