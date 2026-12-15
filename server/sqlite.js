import { DatabaseSync } from 'node:sqlite'
import { randomUUID } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

function normalizeSql(sql) {
  return String(sql)
    .replace(/\bnow\(\)/gi, 'CURRENT_TIMESTAMP')
    .replace(/::\s*(int|integer|bigint|smallint|text|uuid|decimal|numeric|boolean)\b/gi, '')
}

function prepare(sql, values) {
  const ordered = []
  const text = normalizeSql(sql).replace(/\$(\d+)/g, (_match, index) => {
    ordered.push(values[Number(index) - 1])
    return '?'
  })
  return { text, ordered }
}

export function createSqlitePool(databaseFile) {
  const file = databaseFile || path.join(__dirname, 'data', 'lms.sqlite')
  if (file !== ':memory:') mkdirSync(path.dirname(file), { recursive: true })

  const db = new DatabaseSync(file)
  db.exec('PRAGMA foreign_keys = ON')
  db.function('gen_random_uuid', () => randomUUID())

  const query = (sql, values = []) => {
    const { text, ordered } = prepare(sql, values)
    const statement = db.prepare(text)

    if (/^\s*(select|with|pragma)\b/i.test(text) || /\breturning\b/i.test(text)) {
      const rows = ordered.length ? statement.all(...ordered) : statement.all()
      return { rows, rowCount: rows.length }
    }

    const info = ordered.length ? statement.run(...ordered) : statement.run()
    return { rows: [], rowCount: Number(info.changes || 0) }
  }

  return {
    driver: 'sqlite',
    query,
    async connect() {
      return {
        query,
        release() {}
      }
    },
    async end() {
      db.close()
    }
  }
}
