import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "./drizzle-schema";
import { pool } from "./postgres";

// ===================
// Drizzle ORM接続
// ===================

export const db = drizzle(pool, { schema });

export { schema };
