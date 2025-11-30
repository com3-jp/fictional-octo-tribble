import { Hono } from 'hono'
import { logger } from 'hono/logger'
import { basicAuth } from 'hono/basic-auth'
import { prettyJSON } from 'hono/pretty-json'

const app = new Hono()
  .basePath('/api/')
  .use(logger())
  .use(basicAuth({
    username: 'admin',
    password: 'password'
  }))
  .use(prettyJSON())

app.get('/', (c) => {
  const userAgent = c.req.header('User-Agent')
  console.log(userAgent)

  c.status(201)
  return c.json({ message: 'Hello Hono!' })
})

// Get /hello with path parameter name
app
  .get('/hello/:name', (c) => {
    const name = c.req.param('name')
    return c.text(`Hello ${name}!`)
  })
  .post((c) => {
    const name = c.req.param('name')
    return c.text(`Hello ${name}!`)
  })

// get /greet/:time/who/:name with path parameters time and name
app.get('/greet/:time/who/:name', (c) => {
  const time = c.req.param('time')
  const name = c.req.param('name')
  return c.text(`Hello ${name}! at ${time}`)
})

app.notFound((c) => {
  return c.text('Not Found', 404)
})

app.onError((err, c) => {
  console.error(err)
  return c.text('Internal Server Error', 500)
})

app.get('/error', () => {
  throw new Error('test')
})

export default app
