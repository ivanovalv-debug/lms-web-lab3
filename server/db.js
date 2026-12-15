import 'dotenv/config'
import pg from 'pg'
import { createSqlitePool } from './sqlite.js'

const { Pool } = pg

const DRIVER = process.env.DB_DRIVER || 'sqlite'

let pool = null

export function getPool() {
  if (!pool) {
    if (DRIVER === 'postgres') {
      pool = new Pool({
        connectionString: process.env.DATABASE_URL || 'postgres://lms:lms@localhost:5432/lms'
      })
      pool.driver = 'postgres'
    } else {
      pool = createSqlitePool(process.env.SQLITE_FILE)
    }
  }

  return pool
}

export const dbDriver = DRIVER
