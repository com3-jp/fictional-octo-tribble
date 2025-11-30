import { drizzle } from 'drizzle-orm/node-postgres'
import { pool } from './postgres'
import * as schema from './drizzle-schema'

// ===================
// Drizzle ORM接続
// ===================

export const db = drizzle(pool, { schema })

export { schema }

