import 'dotenv/config'
import { getPool } from './db.js'
import { ensureDemoCourses } from './demoCourses.js'

const TEACHER_ID = '11111111-1111-4111-8111-111111111111'

const pool = getPool()

try {
  const created = await ensureDemoCourses(pool, TEACHER_ID)
  if (created.length) {
    console.log(`Добавлены курсы: ${created.join(', ')}`)
  } else {
    console.log('Курсы уже есть в базе — ничего не меняли.')
  }
} finally {
  await pool.end()
}
