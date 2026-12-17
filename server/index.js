import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { getPool } from './db.js'
import { hashPassword, verifyPassword } from './password.js'
import { createToken, readToken } from './token.js'
import { ensureLessonMediaColumns, ensureBillingTables, ensureTestItemExplanation } from './migrations.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PORT = Number(process.env.PORT || 3001)

const STATUS_CODES = {
  1: 'pending',
  2: 'draft',
  3: 'submitted',
  4: 'reviewed',
  5: 'rework'
}

const app = express()
app.use(cors({ origin: true }))
app.use(express.json())

const pool = getPool()

const asyncRoute = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next)
}

function publicUser(row, roles = ['student']) {
  const normalizedRoles = roles.length ? roles : ['student']
  return {
    id: row.id,
    name: row.full_name,
    email: row.email,
    login: row.login,
    role: normalizedRoles[0],
    roles: normalizedRoles,
    roleLabel: ROLE_LABELS[normalizedRoles[0]] || normalizedRoles[0]
  }
}

async function loadUserRoles(userId) {
  const result = await getPool().query(
    `SELECT r.name
     FROM user_roles ur
     JOIN role r ON r.id = ur.fk_role_id
     WHERE ur.fk_user_id = $1
     ORDER BY r.id`,
    [userId]
  )
  return result.rows.map(row => row.name)
}

function toIso(value) {
  if (!value) return null
  const text = value instanceof Date ? value.toISOString() : String(value)
  if (text.includes('T')) {
    return /Z$|[+-]\d{2}:\d{2}$/.test(text) ? text : `${text}Z`
  }
  return `${text.replace(' ', 'T')}Z`
}

function getBearerToken(req) {
  const header = req.headers.authorization || ''
  return header.startsWith('Bearer ') ? header.slice(7) : null
}

const requireAuth = asyncRoute(async (req, res, next) => {
  const payload = readToken(getBearerToken(req))
  if (!payload) {
    res.status(401).json({ error: 'Требуется вход в аккаунт.' })
    return
  }

  const result = await pool.query('SELECT * FROM "user" WHERE id = $1', [payload.sub])
  if (result.rowCount === 0) {
    res.status(401).json({ error: 'Пользователь не найден.' })
    return
  }

  req.user = result.rows[0]
  req.roles = await loadUserRoles(req.user.id)
  next()
})

const requireTeacher = (req, res, next) => {
  if (!req.roles?.includes('teacher') && !req.roles?.includes('admin')) {
    res.status(403).json({ error: 'Раздел доступен только преподавателю.' })
    return
  }
  next()
}

const requireAdmin = (req, res, next) => {
  if (!req.roles?.includes('admin')) {
    res.status(403).json({ error: 'Раздел доступен только администратору.' })
    return
  }
  next()
}

// Каталог доступен без входа, но авторизованному студенту полезно знать,
// записан ли он на курс. Поэтому токен читаем необязательно.
const optionalAuth = asyncRoute(async (req, _res, next) => {
  const payload = readToken(getBearerToken(req))
  if (payload) {
    const result = await pool.query('SELECT * FROM "user" WHERE id = $1', [payload.sub])
    if (result.rowCount > 0) {
      req.user = result.rows[0]
      req.roles = await loadUserRoles(req.user.id)
    }
  }
  next()
})

async function loadCurriculum(studentId, courseId) {
  const courseResult = await pool.query(
    `SELECT id, title, description, price, image_path, is_published
     FROM course WHERE id = $1`,
    [courseId]
  )

  if (courseResult.rowCount === 0) return null

  const modulesResult = await pool.query(
    `SELECT id, title, sort_order FROM module WHERE fk_course = $1 ORDER BY sort_order, id`,
    [courseId]
  )

  const lessonsResult = await pool.query(
    `SELECT l.id, l.fk_module AS module_id, l.title,
            l.lesson_type, l.video_url, l.content_text,
            lc.content_path AS summary,
            (v.id IS NOT NULL AND v.is_viewed) AS viewed
     FROM lesson l
     JOIN module m ON m.id = l.fk_module
     LEFT JOIN lesson_content lc ON lc.fk_lesson = l.id
     LEFT JOIN viewed_lessons v ON v.fk_lesson_id = l.id AND v.fk_student_id = $1
     WHERE m.fk_course = $2
     ORDER BY m.sort_order, l.id`,
    [studentId, courseId]
  )

  const lessons = lessonsResult.rows
  const firstUnviewed = lessons.find(lesson => !lesson.viewed)
  const currentLessonId = firstUnviewed ? firstUnviewed.id : lessons.at(-1)?.id ?? null

  const mappedLessons = lessons.map(lesson => ({
    id: Number(lesson.id),
    moduleId: Number(lesson.module_id),
    title: lesson.title,
    lessonType: lesson.lesson_type || 'text',
    videoUrl: lesson.video_url || '',
    contentText: lesson.content_text || '',
    summary: lesson.summary || '',
    status: lesson.viewed ? 'done' : lesson.id === currentLessonId ? 'active' : 'locked'
  }))

  const modules = modulesResult.rows.map(module => ({
    id: Number(module.id),
    title: module.title,
    sortOrder: module.sort_order,
    lessonIds: mappedLessons.filter(lesson => lesson.moduleId === Number(module.id)).map(lesson => lesson.id)
  }))

  const completed = mappedLessons.filter(lesson => lesson.status === 'done').length
  const total = mappedLessons.length

  return {
    course: {
      id: Number(courseResult.rows[0].id),
      title: courseResult.rows[0].title,
      description: courseResult.rows[0].description,
      price: Number(courseResult.rows[0].price),
      imagePath: courseResult.rows[0].image_path,
      isPublished: courseResult.rows[0].is_published
    },
    modules,
    lessons: mappedLessons,
    currentLessonId,
    progress: {
      completed,
      total,
      percent: total ? Math.round((completed / total) * 100) : 0
    }
  }
}

async function loadHomework(studentId, lessonId) {
  const result = await pool.query(
    `SELECT h.*, s.name AS status_name
     FROM homework h
     JOIN assignment_status s ON s.id = h.fk_status_id
     WHERE h.fk_lesson_id = $1 AND h.fk_student_id = $2`,
    [lessonId, studentId]
  )

  if (result.rowCount === 0) {
    return {
      id: null,
      lessonId: Number(lessonId),
      status: 'pending',
      statusName: STATUS_CODES[1],
      fileName: '',
      comment: '',
      teacherComment: '',
      grade: null,
      submittedAt: null
    }
  }

  const homework = result.rows[0]
  const feedback = await pool.query(
    `SELECT comment_text FROM feedback WHERE fk_homework_id = $1 ORDER BY created_at DESC LIMIT 1`,
    [homework.id]
  )

  return {
    id: Number(homework.id),
    lessonId: Number(homework.fk_lesson_id),
    status: STATUS_CODES[homework.fk_status_id] || 'pending',
    statusName: homework.status_name,
    fileName: homework.file_path || '',
    comment: homework.comment_text || '',
    teacherComment: feedback.rows[0]?.comment_text || '',
    grade: homework.grade === null ? null : Number(homework.grade),
    submittedAt: homework.submitted_at
  }
}

// ---------- Служебное ----------

app.get('/api/health', asyncRoute(async (_req, res) => {
  await pool.query('SELECT 1')
  res.json({ ok: true })
}))

// ---------- Авторизация ----------

app.post('/api/auth/register', asyncRoute(async (req, res) => {
  const name = String(req.body?.name || '').trim()
  const email = String(req.body?.email || '').trim().toLowerCase()
  const password = String(req.body?.password || '')

  if (!name || !email || !password) {
    res.status(400).json({ error: 'Заполните имя, электронную почту и пароль.' })
    return
  }
  if (!email.includes('@')) {
    res.status(400).json({ error: 'Проверьте формат электронной почты.' })
    return
  }
  if (password.length < 6) {
    res.status(400).json({ error: 'Пароль должен содержать минимум 6 символов.' })
    return
  }

  const client = await pool.connect()
  try {
    await client.query('BEGIN')

    const created = await client.query(
      `INSERT INTO "user" (id, login, password_hash, full_name, email)
       VALUES (gen_random_uuid(), $1, $2, $3, $4)
       RETURNING *`,
      [email, hashPassword(password), name, email]
    )
    const user = created.rows[0]

    await client.query(
      `INSERT INTO user_roles (fk_user_id, fk_role_id) VALUES ($1, 1)`,
      [user.id]
    )
    await client.query(
      `INSERT INTO user_courses (fk_student, fk_course)
       SELECT $1, id FROM course WHERE is_published ORDER BY id LIMIT 1`,
      [user.id]
    )
    await client.query(
      `INSERT INTO viewed_lessons (fk_student_id, fk_lesson_id, is_viewed)
       SELECT $1, id, true FROM lesson WHERE id <= 6
       ON CONFLICT (fk_student_id, fk_lesson_id) DO NOTHING`,
      [user.id]
    )

    await client.query('COMMIT')

    res.status(201).json({
      token: createToken({ sub: user.id, email: user.email }),
      user: publicUser(user, ['student'])
    })
  } catch (error) {
    await client.query('ROLLBACK')
    if (error.code === '23505' || /UNIQUE constraint failed/i.test(error.message || '')) {
      res.status(409).json({ error: 'Аккаунт с такой почтой уже существует.' })
      return
    }
    throw error
  } finally {
    client.release()
  }
}))

app.post('/api/auth/login', asyncRoute(async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase()
  const password = String(req.body?.password || '')

  if (!email || !password) {
    res.status(400).json({ error: 'Введите почту и пароль.' })
    return
  }

  const result = await pool.query(
    `SELECT * FROM "user" WHERE lower(email) = $1 OR lower(login) = $1`,
    [email]
  )
  const user = result.rows[0]

  if (!user || !verifyPassword(password, user.password_hash)) {
    res.status(401).json({ error: 'Неверная почта или пароль.' })
    return
  }

  res.json({
    token: createToken({ sub: user.id, email: user.email }),
    user: publicUser(user, await loadUserRoles(user.id))
  })
}))

app.get('/api/auth/me', requireAuth, asyncRoute(async (req, res) => {
  res.json({ user: publicUser(req.user, req.roles) })
}))

// ---------- Каталог и курс ----------

app.get('/api/courses', optionalAuth, asyncRoute(async (req, res) => {
  const studentId = req.user?.id || null
  const result = await pool.query(
    `SELECT c.*, uc.id AS enrollment_id, u.full_name AS teacher_name,
            (SELECT COUNT(*) FROM module m WHERE m.fk_course = c.id) AS modules_count,
            (SELECT COUNT(*) FROM lesson l
             JOIN module m ON m.id = l.fk_module
             WHERE m.fk_course = c.id) AS lessons_count
     FROM course c
     LEFT JOIN user_courses uc ON uc.fk_course = c.id AND uc.fk_student = $1
     LEFT JOIN "user" u ON u.id = c.created_by
     WHERE c.is_published
     ORDER BY c.id`,
    [studentId]
  )

  res.json({
    courses: result.rows.map(row => ({
      id: Number(row.id),
      title: row.title,
      description: row.description,
      price: Number(row.price),
      imagePath: row.image_path,
      teacherName: row.teacher_name || '',
      modulesCount: Number(row.modules_count || 0),
      lessonsCount: Number(row.lessons_count || 0),
      enrolled: Boolean(row.enrollment_id)
    }))
  })
}))

app.get('/api/courses/:id', optionalAuth, asyncRoute(async (req, res) => {
  const courseId = Number(req.params.id)
  const curriculum = await loadCurriculum(req.user?.id || null, courseId)
  if (!curriculum) {
    res.status(404).json({ error: 'Курс не найден.' })
    return
  }
  res.json(curriculum)
}))

// ---------- Уроки ----------

app.get('/api/lessons/:id', requireAuth, asyncRoute(async (req, res) => {
  const lessonId = Number(req.params.id)
  const result = await pool.query(
    `SELECT l.id, l.title, l.fk_module AS module_id, m.title AS module_title,
            m.fk_course AS course_id, c.title AS course_title,
            l.lesson_type, l.video_url, l.content_text,
            lc.content_path AS summary,
            (v.id IS NOT NULL AND v.is_viewed) AS viewed
     FROM lesson l
     JOIN module m ON m.id = l.fk_module
     JOIN course c ON c.id = m.fk_course
     LEFT JOIN lesson_content lc ON lc.fk_lesson = l.id
     LEFT JOIN viewed_lessons v ON v.fk_lesson_id = l.id AND v.fk_student_id = $1
     WHERE l.id = $2`,
    [req.user.id, lessonId]
  )

  if (result.rowCount === 0) {
    res.status(404).json({ error: 'Урок не найден.' })
    return
  }

  const lesson = result.rows[0]
  const testResult = await pool.query(
    'SELECT id FROM test WHERE fk_lesson_id = $1 ORDER BY id LIMIT 1',
    [lessonId]
  )

  res.json({
    lesson: {
      id: Number(lesson.id),
      title: lesson.title,
      moduleId: Number(lesson.module_id),
      moduleTitle: lesson.module_title,
      courseId: Number(lesson.course_id),
      courseTitle: lesson.course_title,
      lessonType: lesson.lesson_type || 'text',
      videoUrl: lesson.video_url || '',
      contentText: lesson.content_text || '',
      summary: lesson.summary || '',
      viewed: lesson.viewed
    },
    hasTest: testResult.rowCount > 0,
    homework: await loadHomework(req.user.id, lessonId)
  })
}))

app.post('/api/lessons/:id/view', requireAuth, asyncRoute(async (req, res) => {
  const lessonId = Number(req.params.id)

  const owned = await pool.query(
    `SELECT l.id, m.fk_course
     FROM lesson l
     JOIN module m ON m.id = l.fk_module
     JOIN user_courses uc ON uc.fk_course = m.fk_course AND uc.fk_student = $1
     WHERE l.id = $2`,
    [req.user.id, lessonId]
  )

  if (owned.rowCount === 0) {
    res.status(404).json({ error: 'Урок недоступен.' })
    return
  }

  await pool.query(
    `INSERT INTO viewed_lessons (fk_student_id, fk_lesson_id, is_viewed, "timestamp")
     VALUES ($1, $2, true, CURRENT_TIMESTAMP)
     ON CONFLICT (fk_student_id, fk_lesson_id)
     DO UPDATE SET is_viewed = true, "timestamp" = CURRENT_TIMESTAMP`,
    [req.user.id, lessonId]
  )

  res.json({ ok: true })
}))

// ---------- Тест ----------

app.get('/api/lessons/:id/test', requireAuth, asyncRoute(async (req, res) => {
  const lessonId = Number(req.params.id)
  const testResult = await pool.query(
    'SELECT * FROM test WHERE fk_lesson_id = $1 ORDER BY id LIMIT 1',
    [lessonId]
  )

  if (testResult.rowCount === 0) {
    res.status(404).json({ error: 'Для этого урока нет теста.' })
    return
  }

  const test = testResult.rows[0]
  const rows = await pool.query(
    `SELECT ti.id AS item_id, ti.title, ti.content, ti.explanation,
            tc.id AS choice_id, tc.content AS choice_content
     FROM test_item ti
     JOIN test_choice tc ON tc.fk_test_item = ti.id
     WHERE ti.fk_test = $1
     ORDER BY ti.id, tc.id`,
    [test.id]
  )

  const items = []
  for (const row of rows.rows) {
    let item = items.find(candidate => candidate.id === Number(row.item_id))
    if (!item) {
      item = {
        id: Number(row.item_id),
        title: row.title,
        text: row.content,
        explanation: row.explanation || '',
        options: []
      }
      items.push(item)
    }
    item.options.push({
      id: Number(row.choice_id),
      text: row.choice_content
    })
  }

  const previous = await pool.query(
    `SELECT COUNT(*) AS answered,
            COUNT(*) FILTER (WHERE tc.true_answer) AS score
     FROM answers a
     JOIN test_choice tc ON tc.id = a.fk_answer
     WHERE a.fk_student = $1
       AND tc.fk_test_item IN (SELECT id FROM test_item WHERE fk_test = $2)`,
    [req.user.id, test.id]
  )

  const answered = Number(previous.rows[0]?.answered || 0)
  const previousScore = Number(previous.rows[0]?.score || 0)

  res.json({
    test: {
      id: Number(test.id),
      lessonId,
      maxScore: items.length,
      questions: items
    },
    lastResult: answered > 0
      ? {
          score: previousScore,
          maxScore: items.length,
          passed: previousScore === items.length
        }
      : null
  })
}))

app.post('/api/lessons/:id/test/attempt', requireAuth, asyncRoute(async (req, res) => {
  const lessonId = Number(req.params.id)
  const choiceIds = Array.isArray(req.body?.choiceIds)
    ? req.body.choiceIds.map(Number).filter(Boolean)
    : []

  const testResult = await pool.query(
    'SELECT * FROM test WHERE fk_lesson_id = $1 ORDER BY id LIMIT 1',
    [lessonId]
  )
  if (testResult.rowCount === 0) {
    res.status(404).json({ error: 'Для этого урока нет теста.' })
    return
  }
  const test = testResult.rows[0]

  const choices = await pool.query(
    `SELECT tc.id, tc.fk_test_item, tc.true_answer
     FROM test_choice tc
     JOIN test_item ti ON ti.id = tc.fk_test_item
     WHERE ti.fk_test = $1`,
    [test.id]
  )

  const choiceById = new Map(choices.rows.map(row => [Number(row.id), row]))
  const selected = [...new Set(choiceIds)].filter(id => choiceById.has(id))

  if (selected.length === 0) {
    res.status(400).json({ error: 'Выберите ответ перед отправкой теста.' })
    return
  }

  const items = new Set(choices.rows.map(row => Number(row.fk_test_item)))
  const score = selected.reduce((sum, id) => sum + (choiceById.get(id).true_answer ? 1 : 0), 0)
  const maxScore = items.size
  const passed = score === maxScore

  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    await client.query(
      `DELETE FROM answers
       WHERE fk_student = $1
         AND fk_answer IN (
           SELECT tc.id FROM test_choice tc
           JOIN test_item ti ON ti.id = tc.fk_test_item
           WHERE ti.fk_test = $2
         )`,
      [req.user.id, test.id]
    )

    for (const id of selected) {
      await client.query(
        'INSERT INTO answers (fk_student, fk_answer) VALUES ($1, $2)',
        [req.user.id, id]
      )
    }

    await client.query(
      `UPDATE test SET score = $1, max_score = $2, passed = $3, attempt_date = CURRENT_TIMESTAMP
       WHERE id = $4`,
      [score, maxScore, passed, test.id]
    )

    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }

  res.json({
    result: {
      score,
      maxScore,
      passed,
      attemptDate: new Date().toISOString(),
      correctChoiceIds: choices.rows.filter(row => row.true_answer).map(row => Number(row.id))
    }
  })
}))

// ---------- Домашнее задание ----------

app.get('/api/lessons/:id/homework', requireAuth, asyncRoute(async (req, res) => {
  res.json({ homework: await loadHomework(req.user.id, Number(req.params.id)) })
}))

app.post('/api/homework', requireAuth, asyncRoute(async (req, res) => {
  const lessonId = Number(req.body?.lessonId)
  const fileName = String(req.body?.fileName || '').trim()
  const comment = String(req.body?.comment || '').trim()

  if (!lessonId || !fileName) {
    res.status(400).json({ error: 'Добавьте файл работы перед сохранением.' })
    return
  }

  const ownership = await pool.query(
    `SELECT l.id FROM lesson l
     JOIN module m ON m.id = l.fk_module
     JOIN user_courses uc ON uc.fk_course = m.fk_course AND uc.fk_student = $1
     WHERE l.id = $2`,
    [req.user.id, lessonId]
  )
  if (ownership.rowCount === 0) {
    res.status(404).json({ error: 'Урок недоступен.' })
    return
  }

  const saved = await pool.query(
    `INSERT INTO homework (fk_lesson_id, fk_student_id, file_path, comment_text, fk_status_id)
     VALUES ($1, $2, $3, $4, 2)
     ON CONFLICT (fk_lesson_id, fk_student_id)
     DO UPDATE SET file_path = EXCLUDED.file_path,
                   comment_text = EXCLUDED.comment_text,
                   fk_status_id = 2,
                   submitted_at = NULL,
                   grade = NULL,
                   fk_teacher_id = NULL
     RETURNING id`,
    [lessonId, req.user.id, fileName, comment]
  )

  await pool.query('DELETE FROM feedback WHERE fk_homework_id = $1', [saved.rows[0].id])

  res.status(201).json({ homework: await loadHomework(req.user.id, lessonId) })
}))

app.post('/api/homework/:id/submit', requireAuth, asyncRoute(async (req, res) => {
  const result = await pool.query(
    `UPDATE homework
     SET fk_status_id = 3, submitted_at = CURRENT_TIMESTAMP
     WHERE id = $1 AND fk_student_id = $2
     RETURNING fk_lesson_id`,
    [Number(req.params.id), req.user.id]
  )

  if (result.rowCount === 0) {
    res.status(404).json({ error: 'Работа не найдена.' })
    return
  }

  res.json({ homework: await loadHomework(req.user.id, Number(result.rows[0].fk_lesson_id)) })
}))

app.post('/api/homework/:id/review', requireAuth, asyncRoute(async (req, res) => {
  const homeworkId = Number(req.params.id)
  const comment = String(req.body?.comment || '').trim() ||
    'Заголовок сразу привлекает внимание, а дата и описание читаются во вторую очередь — иерархия работает. Хорошо, что вы ограничились одним акцентным цветом. На будущее: добавьте немного воздуха между датой и основным описанием.'

  const teacher = await pool.query(
    `SELECT u.id FROM "user" u
     JOIN user_roles ur ON ur.fk_user_id = u.id
     WHERE ur.fk_role_id = 2
     ORDER BY u.id
     LIMIT 1`
  )

  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const updated = await client.query(
      `UPDATE homework
       SET fk_status_id = 4, grade = 5, fk_teacher_id = $1
       WHERE id = $2 AND fk_student_id = $3
       RETURNING fk_lesson_id`,
      [teacher.rows[0]?.id || null, homeworkId, req.user.id]
    )

    if (updated.rowCount === 0) {
      await client.query('ROLLBACK')
      res.status(404).json({ error: 'Работа не найдена.' })
      return
    }

    await client.query(
      'INSERT INTO feedback (fk_homework_id, comment_text) VALUES ($1, $2)',
      [homeworkId, comment]
    )

    await client.query('COMMIT')

    res.json({ homework: await loadHomework(req.user.id, Number(updated.rows[0].fk_lesson_id)) })
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}))

app.delete('/api/homework/:id', requireAuth, asyncRoute(async (req, res) => {
  const result = await pool.query(
    'DELETE FROM homework WHERE id = $1 AND fk_student_id = $2 RETURNING fk_lesson_id',
    [Number(req.params.id), req.user.id]
  )

  if (result.rowCount === 0) {
    res.status(404).json({ error: 'Работа не найдена.' })
    return
  }

  res.json({ homework: await loadHomework(req.user.id, Number(result.rows[0].fk_lesson_id)) })
}))

// ---------- Кабинет преподавателя ----------

const roundOne = (value) => Math.round(Number(value || 0) * 10) / 10

function mapTeacherWork(row) {
  return {
    id: Number(row.id),
    fileName: row.file_path || '',
    comment: row.comment_text || '',
    teacherComment: row.teacher_comment || '',
    grade: row.grade === null || row.grade === undefined ? null : Number(row.grade),
    status: STATUS_CODES[row.fk_status_id] || 'submitted',
    statusName: row.status_name || STATUS_CODES[row.fk_status_id] || 'На проверке',
    submittedAt: toIso(row.submitted_at),
    student: {
      id: row.student_id,
      name: row.student_name,
      email: row.student_email
    },
    lesson: {
      id: Number(row.lesson_id),
      title: row.lesson_title
    },
    module: {
      id: Number(row.module_id),
      title: row.module_title
    },
    course: {
      id: Number(row.course_id),
      title: row.course_title
    }
  }
}

async function loadTeacherReviewRow(reviewId, teacherId) {
  const result = await pool.query(
    `SELECT h.id, h.file_path, h.comment_text, h.fk_status_id, h.submitted_at, h.grade,
            s.name AS status_name,
            u.id AS student_id, u.full_name AS student_name, u.email AS student_email,
            l.id AS lesson_id, l.title AS lesson_title,
            m.id AS module_id, m.title AS module_title,
            c.id AS course_id, c.title AS course_title,
            f.comment_text AS teacher_comment
     FROM homework h
     JOIN assignment_status s ON s.id = h.fk_status_id
     JOIN "user" u ON u.id = h.fk_student_id
     JOIN lesson l ON l.id = h.fk_lesson_id
     JOIN module m ON m.id = l.fk_module
     JOIN course c ON c.id = m.fk_course
     LEFT JOIN feedback f ON f.id = (
       SELECT id FROM feedback
       WHERE fk_homework_id = h.id
       ORDER BY created_at DESC, id DESC
       LIMIT 1
     )
     WHERE h.id = $1 AND c.created_by = $2`,
    [reviewId, teacherId]
  )

  return result.rowCount ? mapTeacherWork(result.rows[0]) : null
}

async function loadTeacherStudentsData(teacherId, requestedCourseId) {
  const coursesResult = await pool.query(
    `SELECT c.id, c.title, COUNT(uc.id) AS students_count
     FROM course c
     LEFT JOIN user_courses uc ON uc.fk_course = c.id
     WHERE c.created_by = $1
     GROUP BY c.id, c.title
     ORDER BY c.id`,
    [teacherId]
  )

  const courses = coursesResult.rows.map(row => ({
    id: Number(row.id),
    title: row.title,
    studentsCount: Number(row.students_count || 0)
  }))

  if (!courses.length) {
    return { courses: [], selectedCourseId: null, selectedCourseTitle: '', totalLessons: 0, students: [] }
  }

  const selected = courses.find(course => course.id === Number(requestedCourseId)) || courses[0]

  const lessonsResult = await pool.query(
    `SELECT COUNT(*) AS total
     FROM lesson l
     JOIN module m ON m.id = l.fk_module
     WHERE m.fk_course = $1`,
    [selected.id]
  )
  const totalLessons = Number(lessonsResult.rows[0]?.total || 0)

  const studentsResult = await pool.query(
    `SELECT u.id, u.full_name, u.email
     FROM user_courses uc
     JOIN "user" u ON u.id = uc.fk_student
     WHERE uc.fk_course = $1
     ORDER BY u.full_name, u.id`,
    [selected.id]
  )

  const progressResult = await pool.query(
    `SELECT v.fk_student_id,
            COUNT(DISTINCT v.fk_lesson_id) AS viewed_count,
            MAX(v."timestamp") AS last_view
     FROM viewed_lessons v
     JOIN lesson l ON l.id = v.fk_lesson_id
     JOIN module m ON m.id = l.fk_module
     WHERE m.fk_course = $1 AND v.is_viewed = true
     GROUP BY v.fk_student_id`,
    [selected.id]
  )

  const homeworkResult = await pool.query(
    `SELECT h.fk_student_id,
            AVG(CASE WHEN h.grade IS NOT NULL THEN h.grade END) AS avg_grade,
            MAX(h.submitted_at) AS last_submitted,
            SUM(CASE WHEN h.fk_status_id = 3 THEN 1 ELSE 0 END) AS pending_count,
            COUNT(*) AS works_count
     FROM homework h
     JOIN lesson l ON l.id = h.fk_lesson_id
     JOIN module m ON m.id = l.fk_module
     WHERE m.fk_course = $1
     GROUP BY h.fk_student_id`,
    [selected.id]
  )

  const progressByStudent = new Map(progressResult.rows.map(row => [row.fk_student_id, row]))
  const homeworkByStudent = new Map(homeworkResult.rows.map(row => [row.fk_student_id, row]))

  const students = studentsResult.rows.map(row => {
    const progress = progressByStudent.get(row.id)
    const homework = homeworkByStudent.get(row.id)
    const viewed = Number(progress?.viewed_count || 0)
    const lastView = progress?.last_view ? new Date(toIso(progress.last_view)).getTime() : 0
    const lastSubmitted = homework?.last_submitted ? new Date(toIso(homework.last_submitted)).getTime() : 0
    const lastActivityAt = Math.max(lastView, lastSubmitted)

    return {
      id: row.id,
      name: row.full_name,
      email: row.email,
      viewed,
      totalLessons,
      progress: totalLessons ? Math.round((viewed / totalLessons) * 100) : 0,
      averageGrade: homework?.avg_grade === null || homework?.avg_grade === undefined
        ? null
        : roundOne(homework.avg_grade),
      pendingWorks: Number(homework?.pending_count || 0),
      worksCount: Number(homework?.works_count || 0),
      lastActivity: lastActivityAt ? toIso(new Date(lastActivityAt)) : null
    }
  })

  return {
    courses,
    selectedCourseId: selected.id,
    selectedCourseTitle: selected.title,
    totalLessons,
    students
  }
}

app.get('/api/teacher/dashboard', requireAuth, requireTeacher, asyncRoute(async (req, res) => {
  const teacherId = req.user.id

  const pendingCountResult = await pool.query(
    `SELECT COUNT(*) AS count
     FROM homework h
     JOIN lesson l ON l.id = h.fk_lesson_id
     JOIN module m ON m.id = l.fk_module
     JOIN course c ON c.id = m.fk_course
     WHERE c.created_by = $1 AND h.fk_status_id = 3`,
    [teacherId]
  )

  const studentsCountResult = await pool.query(
    `SELECT COUNT(DISTINCT uc.fk_student) AS count
     FROM user_courses uc
     JOIN course c ON c.id = uc.fk_course
     WHERE c.created_by = $1`,
    [teacherId]
  )

  const averageResult = await pool.query(
    `SELECT AVG(h.grade) AS average
     FROM homework h
     JOIN lesson l ON l.id = h.fk_lesson_id
     JOIN module m ON m.id = l.fk_module
     JOIN course c ON c.id = m.fk_course
     WHERE c.created_by = $1 AND h.grade IS NOT NULL`,
    [teacherId]
  )

  const pendingWorksResult = await pool.query(
    `SELECT h.id, h.file_path, h.comment_text, h.fk_status_id, h.submitted_at, h.grade,
            s.name AS status_name,
            u.id AS student_id, u.full_name AS student_name, u.email AS student_email,
            l.id AS lesson_id, l.title AS lesson_title,
            m.id AS module_id, m.title AS module_title,
            c.id AS course_id, c.title AS course_title
     FROM homework h
     JOIN assignment_status s ON s.id = h.fk_status_id
     JOIN "user" u ON u.id = h.fk_student_id
     JOIN lesson l ON l.id = h.fk_lesson_id
     JOIN module m ON m.id = l.fk_module
     JOIN course c ON c.id = m.fk_course
     WHERE c.created_by = $1 AND h.fk_status_id = 3
     ORDER BY h.submitted_at DESC, h.id DESC
     LIMIT 5`,
    [teacherId]
  )

  const activityResult = await pool.query(
    `SELECT * FROM (
       SELECT 'homework' AS kind, h.id AS entity_id, h.submitted_at AS happened_at,
              h.grade AS grade, h.fk_status_id AS status_id,
              u.full_name AS student_name, l.title AS lesson_title, c.title AS course_title
       FROM homework h
       JOIN "user" u ON u.id = h.fk_student_id
       JOIN lesson l ON l.id = h.fk_lesson_id
       JOIN module m ON m.id = l.fk_module
       JOIN course c ON c.id = m.fk_course
       WHERE c.created_by = $1 AND h.submitted_at IS NOT NULL

       UNION ALL

       SELECT 'lesson' AS kind, v.id AS entity_id, v."timestamp" AS happened_at,
              NULL AS grade, NULL AS status_id,
              u.full_name AS student_name, l.title AS lesson_title, c.title AS course_title
       FROM viewed_lessons v
       JOIN "user" u ON u.id = v.fk_student_id
       JOIN lesson l ON l.id = v.fk_lesson_id
       JOIN module m ON m.id = l.fk_module
       JOIN course c ON c.id = m.fk_course
       WHERE c.created_by = $1 AND v.is_viewed = true
     ) activity
     ORDER BY happened_at DESC
     LIMIT 8`,
    [teacherId]
  )

  const activity = activityResult.rows.map(row => {
    const isHomework = row.kind === 'homework'
    let text = 'завершил(а) урок'

    if (isHomework && Number(row.status_id) === 3) text = 'сдал(а) домашнее задание'
    if (isHomework && Number(row.status_id) === 4) text = `получил(а) оценку ${roundOne(row.grade)}`
    if (isHomework && Number(row.status_id) === 5) text = 'получил(а) работу на доработку'

    return {
      id: `${row.kind}-${row.entity_id}`,
      kind: row.kind,
      studentName: row.student_name,
      text,
      lessonTitle: row.lesson_title,
      courseTitle: row.course_title,
      happenedAt: toIso(row.happened_at)
    }
  })

  res.json({
    pendingCount: Number(pendingCountResult.rows[0]?.count || 0),
    activeStudents: Number(studentsCountResult.rows[0]?.count || 0),
    averageGrade: roundOne(averageResult.rows[0]?.average),
    pendingWorks: pendingWorksResult.rows.map(mapTeacherWork),
    activity
  })
}))

app.get('/api/teacher/reviews', requireAuth, requireTeacher, asyncRoute(async (req, res) => {
  const teacherId = req.user.id
  const status = String(req.query.status || 'pending')
  const studentId = String(req.query.student || '')

  let statusCondition = 'h.fk_status_id = 3'
  if (status === 'reviewed') statusCondition = 'h.fk_status_id = 4'
  if (status === 'rework') statusCondition = 'h.fk_status_id = 5'
  if (status === 'all') statusCondition = 'h.fk_status_id IN (3, 4, 5)'

  const params = [teacherId]
  let studentCondition = ''
  if (studentId) {
    params.push(studentId)
    studentCondition = ` AND h.fk_student_id = $${params.length}`
  }

  const countsResult = await pool.query(
    `SELECT h.fk_status_id AS status_id, COUNT(*) AS count
     FROM homework h
     JOIN lesson l ON l.id = h.fk_lesson_id
     JOIN module m ON m.id = l.fk_module
     JOIN course c ON c.id = m.fk_course
     WHERE c.created_by = $1
     GROUP BY h.fk_status_id`,
    [teacherId]
  )

  const counts = { pending: 0, reviewed: 0, rework: 0, all: 0 }
  for (const row of countsResult.rows) {
    const count = Number(row.count || 0)
    const statusId = Number(row.status_id)
    if (statusId === 3) counts.pending += count
    if (statusId === 4) counts.reviewed += count
    if (statusId === 5) counts.rework += count
  }
  counts.all = counts.pending + counts.reviewed + counts.rework

  const result = await pool.query(
    `SELECT h.id, h.file_path, h.comment_text, h.fk_status_id, h.submitted_at, h.grade,
            s.name AS status_name,
            u.id AS student_id, u.full_name AS student_name, u.email AS student_email,
            l.id AS lesson_id, l.title AS lesson_title,
            m.id AS module_id, m.title AS module_title,
            c.id AS course_id, c.title AS course_title,
            f.comment_text AS teacher_comment
     FROM homework h
     JOIN assignment_status s ON s.id = h.fk_status_id
     JOIN "user" u ON u.id = h.fk_student_id
     JOIN lesson l ON l.id = h.fk_lesson_id
     JOIN module m ON m.id = l.fk_module
     JOIN course c ON c.id = m.fk_course
     LEFT JOIN feedback f ON f.id = (
       SELECT id FROM feedback
       WHERE fk_homework_id = h.id
       ORDER BY created_at DESC, id DESC
       LIMIT 1
     )
     WHERE c.created_by = $1 AND ${statusCondition}${studentCondition}
     ORDER BY CASE WHEN h.fk_status_id = 3 THEN 0 ELSE 1 END,
              h.submitted_at DESC, h.id DESC`,
    params
  )

  res.json({
    counts,
    items: result.rows.map(mapTeacherWork)
  })
}))

app.get('/api/teacher/reviews/:id', requireAuth, requireTeacher, asyncRoute(async (req, res) => {
  const review = await loadTeacherReviewRow(Number(req.params.id), req.user.id)
  if (!review) {
    res.status(404).json({ error: 'Работа не найдена.' })
    return
  }

  const historyResult = await pool.query(
    `SELECT h.id, h.file_path, h.fk_status_id, h.submitted_at, h.grade
     FROM homework h
     JOIN lesson l ON l.id = h.fk_lesson_id
     JOIN module m ON m.id = l.fk_module
     JOIN course c ON c.id = m.fk_course
     WHERE c.created_by = $1 AND h.fk_student_id = $2 AND h.id <> $3
     ORDER BY h.submitted_at DESC, h.id DESC
     LIMIT 5`,
    [req.user.id, review.student.id, review.id]
  )

  res.json({
    review,
    history: historyResult.rows.map(row => ({
      id: Number(row.id),
      fileName: row.file_path || '',
      status: STATUS_CODES[row.fk_status_id] || 'submitted',
      submittedAt: toIso(row.submitted_at),
      grade: row.grade === null ? null : Number(row.grade)
    }))
  })
}))

app.post('/api/teacher/reviews/:id', requireAuth, requireTeacher, asyncRoute(async (req, res) => {
  const reviewId = Number(req.params.id)
  const action = String(req.body?.action || 'reviewed')
  const comment = String(req.body?.comment || '').trim()
  const grade = req.body?.grade === null || req.body?.grade === undefined || req.body?.grade === ''
    ? null
    : Number(req.body.grade)

  if (!['reviewed', 'rework', 'comment'].includes(action)) {
    res.status(400).json({ error: 'Неизвестное действие.' })
    return
  }
  if ((action === 'reviewed' || action === 'rework') && !comment) {
    res.status(400).json({ error: 'Добавьте комментарий для студента.' })
    return
  }
  if (action === 'reviewed' && (!Number.isFinite(grade) || grade < 1 || grade > 5)) {
    res.status(400).json({ error: 'Поставьте оценку от 1 до 5.' })
    return
  }
  if (action === 'comment' && !comment) {
    res.status(400).json({ error: 'Введите комментарий.' })
    return
  }

  const existing = await pool.query(
    `SELECT h.id, h.fk_status_id
     FROM homework h
     JOIN lesson l ON l.id = h.fk_lesson_id
     JOIN module m ON m.id = l.fk_module
     JOIN course c ON c.id = m.fk_course
     WHERE h.id = $1 AND c.created_by = $2`,
    [reviewId, req.user.id]
  )

  if (!existing.rowCount) {
    res.status(404).json({ error: 'Работа не найдена.' })
    return
  }

  const statusId = action === 'reviewed' ? 4 : action === 'rework' ? 5 : Number(existing.rows[0].fk_status_id)
  const finalGrade = action === 'reviewed' ? grade : action === 'rework' ? null : null

  const client = await pool.connect()
  try {
    await client.query('BEGIN')

    if (action === 'comment') {
      await client.query(
        'UPDATE homework SET fk_teacher_id = $1 WHERE id = $2',
        [req.user.id, reviewId]
      )
    } else {
      await client.query(
        `UPDATE homework
         SET fk_status_id = $1, grade = $2, fk_teacher_id = $3
         WHERE id = $4`,
        [statusId, finalGrade, req.user.id, reviewId]
      )
    }

    await client.query(
      'INSERT INTO feedback (fk_homework_id, comment_text) VALUES ($1, $2)',
      [reviewId, comment]
    )

    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }

  res.json({ review: await loadTeacherReviewRow(reviewId, req.user.id) })
}))

app.get('/api/teacher/students', requireAuth, requireTeacher, asyncRoute(async (req, res) => {
  const data = await loadTeacherStudentsData(req.user.id, req.query.courseId)
  res.json(data)
}))

app.get('/api/teacher/courses', requireAuth, requireTeacher, asyncRoute(async (req, res) => {
  const coursesResult = await pool.query(
    `SELECT c.id, c.title, c.description, c.price, c.image_path, c.is_published,
            (SELECT COUNT(*) FROM user_courses uc WHERE uc.fk_course = c.id) AS students_count,
            (SELECT COUNT(*) FROM module m WHERE m.fk_course = c.id) AS modules_count,
            (SELECT COUNT(*) FROM lesson l
             JOIN module m ON m.id = l.fk_module
             WHERE m.fk_course = c.id) AS lessons_count,
            (SELECT COUNT(*) FROM homework h
             JOIN lesson l ON l.id = h.fk_lesson_id
             JOIN module m ON m.id = l.fk_module
             WHERE m.fk_course = c.id AND h.fk_status_id = 3) AS pending_count,
            (SELECT AVG(h.grade) FROM homework h
             JOIN lesson l ON l.id = h.fk_lesson_id
             JOIN module m ON m.id = l.fk_module
             WHERE m.fk_course = c.id AND h.grade IS NOT NULL) AS average_grade
     FROM course c
     WHERE c.created_by = $1
     ORDER BY c.id`,
    [req.user.id]
  )

  const courses = []
  for (const row of coursesResult.rows) {
    const modulesResult = await pool.query(
      `SELECT m.id AS module_id, m.title AS module_title,
              l.id AS lesson_id, l.title AS lesson_title
       FROM module m
       LEFT JOIN lesson l ON l.fk_module = m.id
       WHERE m.fk_course = $1
       ORDER BY m.sort_order, l.id`,
      [row.id]
    )

    const modules = []
    for (const item of modulesResult.rows) {
      let module = modules.find(entry => entry.id === Number(item.module_id))
      if (!module) {
        module = { id: Number(item.module_id), title: item.module_title, lessons: [] }
        modules.push(module)
      }
      if (item.lesson_id !== null) {
        module.lessons.push({ id: Number(item.lesson_id), title: item.lesson_title })
      }
    }

    courses.push({
      id: Number(row.id),
      title: row.title,
      description: row.description,
      price: Number(row.price),
      imagePath: row.image_path,
      isPublished: Boolean(row.is_published),
      studentsCount: Number(row.students_count || 0),
      modulesCount: Number(row.modules_count || 0),
      lessonsCount: Number(row.lessons_count || 0),
      pendingCount: Number(row.pending_count || 0),
      averageGrade: roundOne(row.average_grade),
      modules
    })
  }

  res.json({ courses })
}))

app.get('/api/teacher/analytics', requireAuth, requireTeacher, asyncRoute(async (req, res) => {
  const data = await loadTeacherStudentsData(req.user.id, req.query.courseId)
  const selectedCourseId = data.selectedCourseId

  if (!selectedCourseId) {
    res.json({
      courses: [],
      selectedCourseId: null,
      metrics: { students: 0, averageProgress: 0, averageGrade: 0, completionRate: 0, pending: 0 },
      distribution: [],
      activity: [],
      topStudents: []
    })
    return
  }

  const pending = data.students.reduce((sum, student) => sum + student.pendingWorks, 0)
  const graded = data.students.filter(student => student.averageGrade !== null)
  const averageGrade = graded.length
    ? roundOne(graded.reduce((sum, student) => sum + student.averageGrade, 0) / graded.length)
    : 0
  const averageProgress = data.students.length
    ? Math.round(data.students.reduce((sum, student) => sum + student.progress, 0) / data.students.length)
    : 0
  const completed = data.students.filter(student => student.progress === 100).length
  const completionRate = data.students.length ? Math.round((completed / data.students.length) * 100) : 0

  const distributionResult = await pool.query(
    `SELECT h.grade, COUNT(*) AS count
     FROM homework h
     JOIN lesson l ON l.id = h.fk_lesson_id
     JOIN module m ON m.id = l.fk_module
     JOIN course c ON c.id = m.fk_course
     WHERE c.created_by = $1 AND m.fk_course = $2 AND h.grade IS NOT NULL
     GROUP BY h.grade`,
    [req.user.id, selectedCourseId]
  )

  const distributionMap = new Map()
  for (const row of distributionResult.rows) {
    distributionMap.set(Math.round(Number(row.grade)), Number(row.count || 0))
  }
  const distribution = [5, 4, 3, 2, 1].map(grade => ({
    grade,
    count: distributionMap.get(grade) || 0
  }))

  const eventsResult = await pool.query(
    `SELECT happened_at FROM (
       SELECT h.submitted_at AS happened_at
       FROM homework h
       JOIN lesson l ON l.id = h.fk_lesson_id
       JOIN module m ON m.id = l.fk_module
       JOIN course c ON c.id = m.fk_course
       WHERE c.created_by = $1 AND m.fk_course = $2 AND h.submitted_at IS NOT NULL

       UNION ALL

       SELECT v."timestamp" AS happened_at
       FROM viewed_lessons v
       JOIN lesson l ON l.id = v.fk_lesson_id
       JOIN module m ON m.id = l.fk_module
       JOIN course c ON c.id = m.fk_course
       WHERE c.created_by = $1 AND m.fk_course = $2 AND v.is_viewed = true
     ) events
     WHERE happened_at IS NOT NULL
     ORDER BY happened_at DESC
     LIMIT 1000`,
    [req.user.id, selectedCourseId]
  )

  const dayFormatter = new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit' })
  const weekdayFormatter = new Intl.DateTimeFormat('ru-RU', { weekday: 'short' })
  const localDayKey = (date) => [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0')
  ].join('-')
  const days = []
  const today = new Date()
  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date(today)
    date.setHours(0, 0, 0, 0)
    date.setDate(date.getDate() - offset)
    days.push({
      key: localDayKey(date),
      label: dayFormatter.format(date),
      weekday: weekdayFormatter.format(date),
      count: 0
    })
  }

  const dayMap = new Map(days.map(day => [day.key, day]))
  for (const row of eventsResult.rows) {
    const date = new Date(toIso(row.happened_at))
    if (Number.isNaN(date.getTime())) continue
    const day = dayMap.get(localDayKey(date))
    if (day) day.count += 1
  }

  const topStudents = [...data.students]
    .sort((a, b) => b.progress - a.progress || (b.averageGrade || 0) - (a.averageGrade || 0))
    .slice(0, 5)

  res.json({
    courses: data.courses,
    selectedCourseId,
    selectedCourseTitle: data.selectedCourseTitle,
    metrics: {
      students: data.students.length,
      averageProgress,
      averageGrade,
      completionRate,
      pending
    },
    distribution,
    activity: days,
    topStudents
  })
}))

app.patch('/api/teacher/profile', requireAuth, requireTeacher, asyncRoute(async (req, res) => {
  const name = String(req.body?.name || '').trim()
  const email = String(req.body?.email || '').trim().toLowerCase()

  if (!name || !email || !email.includes('@')) {
    res.status(400).json({ error: 'Укажите имя и корректную электронную почту.' })
    return
  }

  try {
    const updated = await pool.query(
      `UPDATE "user" SET full_name = $1, email = $2 WHERE id = $3 RETURNING *`,
      [name, email, req.user.id]
    )
    res.json({ user: publicUser(updated.rows[0], req.roles) })
  } catch (error) {
    if (error.code === '23505' || /UNIQUE constraint failed/i.test(error.message || '')) {
      res.status(409).json({ error: 'Эта почта уже используется другим аккаунтом.' })
      return
    }
    throw error
  }
}))

// ---------- Конструктор курсов, уроков и тестов ----------

function normalizeLessonType(value) {
  return String(value || '').toLowerCase() === 'video' ? 'video' : 'text'
}

async function loadTeacherCourseDetail(courseId, teacherId) {
  const courseResult = await pool.query(
    `SELECT c.id, c.title, c.description, c.price, c.image_path, c.is_published,
            (SELECT COUNT(*) FROM user_courses uc WHERE uc.fk_course = c.id) AS students_count,
            (SELECT COUNT(*) FROM module m WHERE m.fk_course = c.id) AS modules_count,
            (SELECT COUNT(*) FROM lesson l
             JOIN module m ON m.id = l.fk_module
             WHERE m.fk_course = c.id) AS lessons_count,
            (SELECT COUNT(*) FROM homework h
             JOIN lesson l ON l.id = h.fk_lesson_id
             JOIN module m ON m.id = l.fk_module
             WHERE m.fk_course = c.id AND h.fk_status_id = 3) AS pending_count,
            (SELECT AVG(h.grade) FROM homework h
             JOIN lesson l ON l.id = h.fk_lesson_id
             JOIN module m ON m.id = l.fk_module
             WHERE m.fk_course = c.id AND h.grade IS NOT NULL) AS average_grade
     FROM course c
     WHERE c.id = $1 AND c.created_by = $2`,
    [courseId, teacherId]
  )

  if (!courseResult.rowCount) return null

  const row = courseResult.rows[0]
  const modulesResult = await pool.query(
    `SELECT m.id AS module_id, m.title AS module_title, m.sort_order,
            l.id AS lesson_id, l.title AS lesson_title,
            l.lesson_type, l.video_url, l.content_text,
            (SELECT content_path FROM lesson_content WHERE fk_lesson = l.id ORDER BY id DESC LIMIT 1) AS lesson_summary,
            (SELECT COUNT(*) FROM test t WHERE t.fk_lesson_id = l.id) AS tests_count,
            (SELECT COUNT(*) FROM test_item ti
             JOIN test t ON t.id = ti.fk_test
             WHERE t.fk_lesson_id = l.id) AS questions_count
     FROM module m
     LEFT JOIN lesson l ON l.fk_module = m.id
     WHERE m.fk_course = $1
     ORDER BY m.sort_order, m.id, l.id`,
    [courseId]
  )

  const modules = []
  for (const item of modulesResult.rows) {
    let module = modules.find(entry => entry.id === Number(item.module_id))
    if (!module) {
      module = {
        id: Number(item.module_id),
        title: item.module_title,
        sortOrder: Number(item.sort_order),
        lessons: []
      }
      modules.push(module)
    }

    if (item.lesson_id !== null) {
      module.lessons.push({
        id: Number(item.lesson_id),
        title: item.lesson_title,
        lessonType: item.lesson_type || 'text',
        videoUrl: item.video_url || '',
        contentText: item.content_text || '',
        summary: item.lesson_summary || '',
        hasTest: Number(item.tests_count || 0) > 0,
        questionsCount: Number(item.questions_count || 0)
      })
    }
  }

  return {
    id: Number(row.id),
    title: row.title,
    description: row.description,
    price: Number(row.price),
    imagePath: row.image_path,
    isPublished: Boolean(row.is_published),
    studentsCount: Number(row.students_count || 0),
    modulesCount: Number(row.modules_count || 0),
    lessonsCount: Number(row.lessons_count || 0),
    pendingCount: Number(row.pending_count || 0),
    averageGrade: roundOne(row.average_grade),
    modules
  }
}

async function loadTeacherLessonMeta(lessonId, teacherId) {
  const result = await pool.query(
    `SELECT l.id, l.title, l.fk_module AS module_id, l.lesson_type, l.video_url, l.content_text,
            m.fk_course AS course_id,
            (SELECT content_path FROM lesson_content WHERE fk_lesson = l.id ORDER BY id DESC LIMIT 1) AS summary
     FROM lesson l
     JOIN module m ON m.id = l.fk_module
     JOIN course c ON c.id = m.fk_course
     WHERE l.id = $1 AND c.created_by = $2`,
    [lessonId, teacherId]
  )
  return result.rows[0] || null
}

async function loadTeacherTest(lessonId, teacherId) {
  const lesson = await loadTeacherLessonMeta(lessonId, teacherId)
  if (!lesson) return null

  const testResult = await pool.query(
    'SELECT id FROM test WHERE fk_lesson_id = $1 ORDER BY id LIMIT 1',
    [lessonId]
  )
  if (!testResult.rowCount) return { lessonId: Number(lessonId), questions: [] }

  const rows = await pool.query(
    `SELECT ti.id AS item_id, ti.title, ti.content, ti.explanation,
            tc.id AS choice_id, tc.content AS choice_content, tc.true_answer
     FROM test_item ti
     JOIN test_choice tc ON tc.fk_test_item = ti.id
     WHERE ti.fk_test = $1
     ORDER BY ti.id, tc.id`,
    [testResult.rows[0].id]
  )

  const questions = []
  for (const row of rows.rows) {
    let question = questions.find(entry => entry.id === Number(row.item_id))
    if (!question) {
      question = {
        id: Number(row.item_id),
        title: row.title,
        text: row.content,
        explanation: row.explanation || '',
        choices: []
      }
      questions.push(question)
    }
    question.choices.push({
      id: Number(row.choice_id),
      text: row.choice_content,
      isCorrect: Boolean(Number(row.true_answer))
    })
  }

  return { lessonId: Number(lessonId), questions }
}

app.post('/api/teacher/courses', requireAuth, requireTeacher, asyncRoute(async (req, res) => {
  const title = String(req.body?.title || '').trim()
  const description = String(req.body?.description || '').trim()
  const price = Math.max(0, Number(req.body?.price) || 0)
  const isPublished = Boolean(req.body?.isPublished)

  if (!title) {
    res.status(400).json({ error: 'Укажите название курса.' })
    return
  }
  if (!description) {
    res.status(400).json({ error: 'Добавьте короткое описание курса.' })
    return
  }

  const created = await pool.query(
    `INSERT INTO course (title, description, price, is_published, created_by)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id`,
    [title, description, price, isPublished, req.user.id]
  )

  const course = await loadTeacherCourseDetail(Number(created.rows[0].id), req.user.id)
  res.status(201).json({ course })
}))

app.get('/api/teacher/courses/:id', requireAuth, requireTeacher, asyncRoute(async (req, res) => {
  const course = await loadTeacherCourseDetail(Number(req.params.id), req.user.id)
  if (!course) {
    res.status(404).json({ error: 'Курс не найден.' })
    return
  }
  res.json({ course })
}))

app.patch('/api/teacher/courses/:id', requireAuth, requireTeacher, asyncRoute(async (req, res) => {
  const courseId = Number(req.params.id)
  const existing = await loadTeacherCourseDetail(courseId, req.user.id)
  if (!existing) {
    res.status(404).json({ error: 'Курс не найден.' })
    return
  }

  const title = req.body?.title === undefined ? existing.title : String(req.body.title).trim()
  const description = req.body?.description === undefined
    ? existing.description
    : String(req.body.description).trim()
  const price = req.body?.price === undefined
    ? existing.price
    : Math.max(0, Number(req.body.price) || 0)
  const isPublished = req.body?.isPublished === undefined
    ? existing.isPublished
    : Boolean(req.body.isPublished)

  if (!title || !description) {
    res.status(400).json({ error: 'Название и описание не могут быть пустыми.' })
    return
  }

  await pool.query(
    `UPDATE course SET title = $1, description = $2, price = $3, is_published = $4
     WHERE id = $5 AND created_by = $6`,
    [title, description, price, isPublished, courseId, req.user.id]
  )

  res.json({ course: await loadTeacherCourseDetail(courseId, req.user.id) })
}))

app.delete('/api/teacher/courses/:id', requireAuth, requireTeacher, asyncRoute(async (req, res) => {
  const result = await pool.query(
    'DELETE FROM course WHERE id = $1 AND created_by = $2 RETURNING id',
    [Number(req.params.id), req.user.id]
  )
  if (!result.rowCount) {
    res.status(404).json({ error: 'Курс не найден.' })
    return
  }
  res.json({ ok: true })
}))

app.post('/api/teacher/courses/:id/modules', requireAuth, requireTeacher, asyncRoute(async (req, res) => {
  const courseId = Number(req.params.id)
  const title = String(req.body?.title || '').trim()
  const course = await loadTeacherCourseDetail(courseId, req.user.id)

  if (!course) {
    res.status(404).json({ error: 'Курс не найден.' })
    return
  }
  if (!title) {
    res.status(400).json({ error: 'Укажите название модуля.' })
    return
  }

  const orderResult = await pool.query(
    'SELECT COALESCE(MAX(sort_order), 0) + 1 AS next_order FROM module WHERE fk_course = $1',
    [courseId]
  )
  await pool.query(
    'INSERT INTO module (fk_course, title, sort_order) VALUES ($1, $2, $3)',
    [courseId, title, Number(orderResult.rows[0]?.next_order || 1)]
  )

  res.status(201).json({ course: await loadTeacherCourseDetail(courseId, req.user.id) })
}))

app.patch('/api/teacher/modules/:id', requireAuth, requireTeacher, asyncRoute(async (req, res) => {
  const moduleId = Number(req.params.id)
  const title = String(req.body?.title || '').trim()
  if (!title) {
    res.status(400).json({ error: 'Укажите название модуля.' })
    return
  }

  const owned = await pool.query(
    `SELECT m.fk_course
     FROM module m
     JOIN course c ON c.id = m.fk_course
     WHERE m.id = $1 AND c.created_by = $2`,
    [moduleId, req.user.id]
  )
  if (!owned.rowCount) {
    res.status(404).json({ error: 'Модуль не найден.' })
    return
  }

  await pool.query('UPDATE module SET title = $1 WHERE id = $2', [title, moduleId])
  res.json({ course: await loadTeacherCourseDetail(Number(owned.rows[0].fk_course), req.user.id) })
}))

app.delete('/api/teacher/modules/:id', requireAuth, requireTeacher, asyncRoute(async (req, res) => {
  const moduleId = Number(req.params.id)
  const owned = await pool.query(
    `SELECT m.fk_course
     FROM module m
     JOIN course c ON c.id = m.fk_course
     WHERE m.id = $1 AND c.created_by = $2`,
    [moduleId, req.user.id]
  )
  if (!owned.rowCount) {
    res.status(404).json({ error: 'Модуль не найден.' })
    return
  }

  await pool.query('DELETE FROM module WHERE id = $1', [moduleId])
  res.json({ course: await loadTeacherCourseDetail(Number(owned.rows[0].fk_course), req.user.id) })
}))

app.post('/api/teacher/modules/:id/lessons', requireAuth, requireTeacher, asyncRoute(async (req, res) => {
  const moduleId = Number(req.params.id)
  const title = String(req.body?.title || '').trim()
  const lessonType = normalizeLessonType(req.body?.lessonType)
  const videoUrl = String(req.body?.videoUrl || '').trim()
  const contentText = String(req.body?.contentText || '').trim()
  const summary = String(req.body?.summary || '').trim() || contentText.slice(0, 180)

  const owned = await pool.query(
    `SELECT m.fk_course
     FROM module m
     JOIN course c ON c.id = m.fk_course
     WHERE m.id = $1 AND c.created_by = $2`,
    [moduleId, req.user.id]
  )
  if (!owned.rowCount) {
    res.status(404).json({ error: 'Модуль не найден.' })
    return
  }
  if (!title) {
    res.status(400).json({ error: 'Укажите название урока.' })
    return
  }
  if (lessonType === 'video' && !videoUrl) {
    res.status(400).json({ error: 'Добавьте ссылку на видео или выберите текстовый урок.' })
    return
  }

  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const created = await client.query(
      `INSERT INTO lesson (fk_module, title, lesson_type, video_url, content_text)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [moduleId, title, lessonType, videoUrl || null, contentText || null]
    )
    if (summary) {
      await client.query(
        'INSERT INTO lesson_content (fk_lesson, content_path) VALUES ($1, $2)',
        [created.rows[0].id, summary]
      )
    }
    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }

  res.status(201).json({ course: await loadTeacherCourseDetail(Number(owned.rows[0].fk_course), req.user.id) })
}))

app.patch('/api/teacher/lessons/:id', requireAuth, requireTeacher, asyncRoute(async (req, res) => {
  const lessonId = Number(req.params.id)
  const existing = await loadTeacherLessonMeta(lessonId, req.user.id)
  if (!existing) {
    res.status(404).json({ error: 'Урок не найден.' })
    return
  }

  const title = req.body?.title === undefined ? existing.title : String(req.body.title).trim()
  const lessonType = req.body?.lessonType === undefined
    ? normalizeLessonType(existing.lesson_type)
    : normalizeLessonType(req.body.lessonType)
  const videoUrl = req.body?.videoUrl === undefined
    ? String(existing.video_url || '')
    : String(req.body.videoUrl || '').trim()
  const contentText = req.body?.contentText === undefined
    ? String(existing.content_text || '')
    : String(req.body.contentText || '').trim()
  const summary = req.body?.summary === undefined
    ? String(existing.summary || '')
    : String(req.body.summary || '').trim()

  if (!title) {
    res.status(400).json({ error: 'Укажите название урока.' })
    return
  }
  if (lessonType === 'video' && !videoUrl) {
    res.status(400).json({ error: 'Добавьте ссылку на видео.' })
    return
  }

  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    await client.query(
      `UPDATE lesson
       SET title = $1, lesson_type = $2, video_url = $3, content_text = $4
       WHERE id = $5`,
      [title, lessonType, videoUrl || null, contentText || null, lessonId]
    )
    await client.query('DELETE FROM lesson_content WHERE fk_lesson = $1', [lessonId])
    if (summary) {
      await client.query(
        'INSERT INTO lesson_content (fk_lesson, content_path) VALUES ($1, $2)',
        [lessonId, summary]
      )
    }
    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }

  res.json({ course: await loadTeacherCourseDetail(Number(existing.course_id), req.user.id) })
}))

app.delete('/api/teacher/lessons/:id', requireAuth, requireTeacher, asyncRoute(async (req, res) => {
  const lessonId = Number(req.params.id)
  const existing = await loadTeacherLessonMeta(lessonId, req.user.id)
  if (!existing) {
    res.status(404).json({ error: 'Урок не найден.' })
    return
  }

  await pool.query('DELETE FROM lesson WHERE id = $1', [lessonId])
  res.json({ course: await loadTeacherCourseDetail(Number(existing.course_id), req.user.id) })
}))

app.get('/api/teacher/lessons/:id/test', requireAuth, requireTeacher, asyncRoute(async (req, res) => {
  const test = await loadTeacherTest(Number(req.params.id), req.user.id)
  if (!test) {
    res.status(404).json({ error: 'Урок не найден.' })
    return
  }
  res.json({ test })
}))

app.put('/api/teacher/lessons/:id/test', requireAuth, requireTeacher, asyncRoute(async (req, res) => {
  const lessonId = Number(req.params.id)
  const lesson = await loadTeacherLessonMeta(lessonId, req.user.id)
  if (!lesson) {
    res.status(404).json({ error: 'Урок не найден.' })
    return
  }

  const questions = Array.isArray(req.body?.questions) ? req.body.questions : []
  if (!questions.length) {
    res.status(400).json({ error: 'Добавьте хотя бы один вопрос.' })
    return
  }

  const prepared = []
  for (const question of questions) {
    const text = String(question?.text || '').trim()
    const explanation = String(question?.explanation || '').trim()
    const choices = Array.isArray(question?.choices) ? question.choices : []
    const preparedChoices = choices
      .map(choice => ({
        text: String(choice?.text || '').trim(),
        isCorrect: Boolean(choice?.isCorrect)
      }))
      .filter(choice => choice.text)

    if (!text) {
      res.status(400).json({ error: 'У каждого вопроса должен быть текст.' })
      return
    }
    if (!explanation) {
      res.status(400).json({ error: 'Добавьте пояснение к ответу: студент увидит его в разборе.' })
      return
    }
    if (preparedChoices.length < 2) {
      res.status(400).json({ error: 'Добавьте минимум два варианта ответа.' })
      return
    }
    if (preparedChoices.filter(choice => choice.isCorrect).length !== 1) {
      res.status(400).json({ error: 'Отметьте один правильный вариант в каждом вопросе.' })
      return
    }

    prepared.push({
      title: String(question?.title || '').trim() || `Вопрос ${prepared.length + 1}`,
      text,
      explanation,
      choices: preparedChoices
    })
  }

  const client = await pool.connect()
  try {
    await client.query('BEGIN')

    let testId
    const existing = await client.query(
      'SELECT id FROM test WHERE fk_lesson_id = $1 ORDER BY id LIMIT 1',
      [lessonId]
    )
    if (existing.rowCount) {
      testId = Number(existing.rows[0].id)
      await client.query('DELETE FROM test_item WHERE fk_test = $1', [testId])
      await client.query(
        `UPDATE test SET score = 0, max_score = $1, passed = false, attempt_date = NULL
         WHERE id = $2`,
        [prepared.length, testId]
      )
    } else {
      const created = await client.query(
        `INSERT INTO test (fk_lesson_id, score, max_score, passed, attempt_date)
         VALUES ($1, 0, $2, false, NULL)
         RETURNING id`,
        [lessonId, prepared.length]
      )
      testId = Number(created.rows[0].id)
    }

    for (const question of prepared) {
      const item = await client.query(
        'INSERT INTO test_item (fk_test, title, content, explanation) VALUES ($1, $2, $3, $4) RETURNING id',
        [testId, question.title, question.text, question.explanation]
      )
      for (const choice of question.choices) {
        await client.query(
          'INSERT INTO test_choice (fk_test_item, content, true_answer) VALUES ($1, $2, $3)',
          [item.rows[0].id, choice.text, choice.isCorrect]
        )
      }
    }

    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }

  res.json({ test: await loadTeacherTest(lessonId, req.user.id) })
}))

// ---------- Десктоп администратора ----------

const ROLE_LABELS = {
  student: 'Студент',
  teacher: 'Преподаватель',
  admin: 'Администратор'
}

const ROLE_IDS = {
  student: 1,
  teacher: 2,
  admin: 3
}

const ROLE_OPTIONS = Object.entries(ROLE_LABELS).map(([key, label]) => ({
  key,
  label
}))

function parseTimestamp(value) {
  if (!value) return null
  if (value instanceof Date) return value
  const text = String(value)
  const normalized = text.includes('T') ? text : text.replace(' ', 'T')
  const hasZone = /Z$|[+-]\d{2}:\d{2}$/.test(normalized)
  const date = new Date(hasZone ? normalized : `${normalized}Z`)
  return Number.isNaN(date.getTime()) ? null : date
}

function periodStart(period) {
  const days = period === 'month' ? 30 : period === 'all' ? 365 : 7
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000)
}

function periodTitle(period) {
  if (period === 'month') return '30 дней'
  if (period === 'all') return '12 месяцев'
  return '7 дней'
}

function buildRoleMap(rows) {
  const map = new Map()
  for (const row of rows) {
    const list = map.get(row.user_id) || []
    list.push(row.name)
    map.set(row.user_id, list)
  }
  return map
}

function buildRegistrationSeries(users, period) {
  const now = new Date()
  const buckets = []
  const index = new Map()

  if (period === 'all') {
    for (let step = 11; step >= 0; step -= 1) {
      const date = new Date(now.getFullYear(), now.getMonth() - step, 1)
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      const point = {
        key,
        label: date.toLocaleDateString('ru-RU', { month: 'short' }).replace('.', ''),
        value: 0
      }
      buckets.push(point)
      index.set(key, point)
    }
  } else {
    const days = period === 'month' ? 30 : 7
    for (let step = days - 1; step >= 0; step -= 1) {
      const date = new Date(now.getTime() - step * 24 * 60 * 60 * 1000)
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
      const point = {
        key,
        label: `${String(date.getDate()).padStart(2, '0')}.${String(date.getMonth() + 1).padStart(2, '0')}`,
        value: 0
      }
      buckets.push(point)
      index.set(key, point)
    }
  }

  for (const user of users) {
    const created = parseTimestamp(user.created_add)
    if (!created) continue
    const key = period === 'all'
      ? `${created.getFullYear()}-${String(created.getMonth() + 1).padStart(2, '0')}`
      : `${created.getFullYear()}-${String(created.getMonth() + 1).padStart(2, '0')}-${String(created.getDate()).padStart(2, '0')}`
    const point = index.get(key)
    if (point) point.value += 1
  }

  return buckets
}

async function loadAdminDataset() {
  const [users, roles, courses, enrollments, lessons, viewed, homework] = await Promise.all([
    pool.query('SELECT id, login, full_name, email, created_add FROM "user" ORDER BY created_add DESC, full_name'),
    pool.query(
      `SELECT ur.fk_user_id AS user_id, r.name
       FROM user_roles ur
       JOIN role r ON r.id = ur.fk_role_id
       ORDER BY r.id`
    ),
    pool.query('SELECT id, title, description, price, image_path, is_published, created_by FROM course ORDER BY id'),
    pool.query('SELECT id, fk_student, fk_course FROM user_courses'),
    pool.query(
      `SELECT l.id AS lesson_id, m.id AS module_id, m.fk_course AS course_id
       FROM lesson l
       JOIN module m ON m.id = l.fk_module`
    ),
    pool.query('SELECT fk_student_id, fk_lesson_id, "timestamp" FROM viewed_lessons'),
    pool.query(
      `SELECT h.id, h.fk_lesson_id, h.fk_student_id, h.fk_status_id, h.submitted_at,
              h.grade, h.fk_teacher_id, m.fk_course AS course_id
       FROM homework h
       JOIN lesson l ON l.id = h.fk_lesson_id
       JOIN module m ON m.id = l.fk_module
       ORDER BY h.submitted_at DESC`
    )
  ])

  return {
    users: users.rows,
    roles: buildRoleMap(roles.rows),
    courses: courses.rows,
    enrollments: enrollments.rows,
    lessons: lessons.rows,
    viewed: viewed.rows,
    homework: homework.rows
  }
}

function courseStatistics(dataset) {
  const lessonsByCourse = new Map()
  const modulesByCourse = new Map()
  for (const lesson of dataset.lessons) {
    const courseId = Number(lesson.course_id)
    const list = lessonsByCourse.get(courseId) || []
    list.push(Number(lesson.lesson_id))
    lessonsByCourse.set(courseId, list)
    const modules = modulesByCourse.get(courseId) || new Set()
    modules.add(Number(lesson.module_id))
    modulesByCourse.set(courseId, modules)
  }

  const viewedSet = new Set(dataset.viewed.map(row => `${row.fk_student_id}:${Number(row.fk_lesson_id)}`))
  const enrollmentsByCourse = new Map()
  for (const row of dataset.enrollments) {
    const list = enrollmentsByCourse.get(Number(row.fk_course)) || []
    list.push(row.fk_student)
    enrollmentsByCourse.set(Number(row.fk_course), list)
  }

  const homeworkByCourse = new Map()
  for (const row of dataset.homework) {
    const list = homeworkByCourse.get(Number(row.course_id)) || []
    list.push(row)
    homeworkByCourse.set(Number(row.course_id), list)
  }

  const teacherNames = new Map(dataset.users.map(user => [user.id, user.full_name]))

  return dataset.courses.map(course => {
    const courseId = Number(course.id)
    const lessonIds = lessonsByCourse.get(courseId) || []
    const students = enrollmentsByCourse.get(courseId) || []
    const works = homeworkByCourse.get(courseId) || []
    const progressList = students.map(studentId => {
      if (!lessonIds.length) return 0
      const viewedCount = lessonIds.filter(lessonId => viewedSet.has(`${studentId}:${lessonId}`)).length
      return Math.round((viewedCount / lessonIds.length) * 100)
    })
    const progress = progressList.length
      ? Math.round(progressList.reduce((sum, value) => sum + value, 0) / progressList.length)
      : 0
    const graded = works.filter(row => row.grade !== null && row.grade !== undefined)
    const averageGrade = graded.length
      ? roundOne(graded.reduce((sum, row) => sum + Number(row.grade), 0) / graded.length)
      : 0

    return {
      id: courseId,
      title: course.title,
      description: course.description,
      price: Number(course.price),
      imagePath: course.image_path,
      isPublished: Boolean(course.is_published),
      teacherId: course.created_by,
      teacherName: course.created_by ? teacherNames.get(course.created_by) || 'Не назначен' : 'Не назначен',
      studentsCount: students.length,
      modulesCount: modulesByCourse.get(courseId)?.size || 0,
      lessonsCount: lessonIds.length,
      pendingCount: works.filter(row => Number(row.fk_status_id) === 3).length,
      averageGrade,
      completion: progress,
      revenue: Number(course.price) * students.length
    }
  })
}

app.get('/api/admin/overview', requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const period = ['week', 'month', 'all'].includes(String(req.query.period))
    ? String(req.query.period)
    : 'week'
  const dataset = await loadAdminDataset()
  const courseStats = courseStatistics(dataset)

  const studentIds = dataset.users.filter(user => (dataset.roles.get(user.id) || []).includes('student'))
  const teacherIds = dataset.users.filter(user => (dataset.roles.get(user.id) || []).includes('teacher'))
  const registrationsStart = periodStart(period)
  const registrations = dataset.users.filter(user => {
    const created = parseTimestamp(user.created_add)
    return created && created >= registrationsStart
  })

  const totalProgress = courseStats.reduce((sum, course) => sum + course.completion * course.studentsCount, 0)
  const totalEnrollments = dataset.enrollments.length
  const completionRate = totalEnrollments ? Math.round(totalProgress / totalEnrollments) : 0
  const graded = dataset.homework.filter(row => row.grade !== null && row.grade !== undefined)
  const averageGrade = graded.length
    ? roundOne(graded.reduce((sum, row) => sum + Number(row.grade), 0) / graded.length)
    : 0

  const statusLabels = { 1: 'Не начато', 3: 'На проверке', 4: 'Проверено', 5: 'Переделка' }
  const statusKeys = { 1: 'pending', 3: 'submitted', 4: 'reviewed', 5: 'rework' }
  const statuses = [1, 3, 4, 5]
    .map(id => ({
      key: statusKeys[id],
      label: statusLabels[id],
      count: dataset.homework.filter(row => Number(row.fk_status_id) === id).length
    }))
    .filter(item => item.count > 0)

  const recentUsers = dataset.users.slice(0, 6).map(user => {
    const roles = dataset.roles.get(user.id) || ['student']
    return {
      id: user.id,
      name: user.full_name,
      email: user.email,
      role: roles[0],
      roleLabel: ROLE_LABELS[roles[0]] || roles[0],
      createdAt: user.created_add
    }
  })

  const courseTitles = new Map(dataset.courses.map(course => [Number(course.id), course.title]))
  const userNames = new Map(dataset.users.map(user => [user.id, user.full_name]))
  const recentActivity = dataset.homework
    .filter(row => row.submitted_at)
    .slice(0, 6)
    .map(row => ({
      id: Number(row.id),
      student: userNames.get(row.fk_student_id) || 'Студент',
      course: courseTitles.get(Number(row.course_id)) || 'Курс',
      status: statusKeys[Number(row.fk_status_id)] || 'pending',
      statusLabel: statusLabels[Number(row.fk_status_id)] || 'Не начато',
      submittedAt: row.submitted_at
    }))

  res.json({
    period,
    periodLabel: periodTitle(period),
    metrics: {
      students: studentIds.length,
      teachers: teacherIds.length,
      courses: courseStats.length,
      publishedCourses: courseStats.filter(course => course.isPublished).length,
      enrollments: totalEnrollments,
      revenue: courseStats.reduce((sum, course) => sum + course.revenue, 0),
      completionRate,
      pendingReviews: dataset.homework.filter(row => Number(row.fk_status_id) === 3).length,
      averageGrade,
      registrations: registrations.length
    },
    series: buildRegistrationSeries(dataset.users, period),
    revenueByCourse: [...courseStats]
      .sort((left, right) => right.revenue - left.revenue)
      .slice(0, 5)
      .map(course => ({
        id: course.id,
        title: course.title,
        students: course.studentsCount,
        revenue: course.revenue
      })),
    statuses,
    recentUsers,
    recentActivity,
    topCourses: [...courseStats]
      .sort((left, right) => right.studentsCount - left.studentsCount)
      .slice(0, 5)
  })
}))

app.get('/api/admin/users', requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const dataset = await loadAdminDataset()
  const search = String(req.query.search || '').trim().toLowerCase()
  const roleFilter = String(req.query.role || '').trim()
  const lastViewed = new Map()
  for (const row of dataset.viewed) {
    const previous = lastViewed.get(row.fk_student_id)
    const current = parseTimestamp(row.timestamp)
    if (current && (!previous || current > previous)) lastViewed.set(row.fk_student_id, current)
  }
  const lastHomework = new Map()
  for (const row of dataset.homework) {
    const previous = lastHomework.get(row.fk_student_id)
    const current = parseTimestamp(row.submitted_at)
    if (current && (!previous || current > previous)) lastHomework.set(row.fk_student_id, current)
  }
  const enrollmentsByStudent = new Map()
  for (const row of dataset.enrollments) {
    enrollmentsByStudent.set(row.fk_student, (enrollmentsByStudent.get(row.fk_student) || 0) + 1)
  }

  const users = dataset.users
    .map(user => {
      const roles = dataset.roles.get(user.id) || ['student']
      const lastA = lastViewed.get(user.id)
      const lastB = lastHomework.get(user.id)
      const last = lastA && lastB ? (lastA > lastB ? lastA : lastB) : lastA || lastB
      return {
        id: user.id,
        name: user.full_name,
        email: user.email,
        login: user.login,
        role: roles[0],
        roles,
        roleLabel: ROLE_LABELS[roles[0]] || roles[0],
        createdAt: user.created_add,
        coursesCount: enrollmentsByStudent.get(user.id) || 0,
        lastActivity: last ? last.toISOString() : null
      }
    })
    .filter(user => {
      if (roleFilter && !user.roles.includes(roleFilter)) return false
      if (!search) return true
      return [user.name, user.email, user.login]
        .filter(Boolean)
        .some(value => String(value).toLowerCase().includes(search))
    })

  res.json({ users, roles: ROLE_OPTIONS })
}))

app.post('/api/admin/users', requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const name = String(req.body?.name || '').trim()
  const email = String(req.body?.email || '').trim().toLowerCase()
  const password = String(req.body?.password || '')
  const role = String(req.body?.role || 'student')

  if (!name || !email || !password) {
    res.status(400).json({ error: 'Заполните ФИО, email и временный пароль.' })
    return
  }
  if (!email.includes('@')) {
    res.status(400).json({ error: 'Проверьте формат электронной почты.' })
    return
  }
  if (password.length < 6) {
    res.status(400).json({ error: 'Пароль должен содержать минимум 6 символов.' })
    return
  }
  if (!ROLE_IDS[role]) {
    res.status(400).json({ error: 'Выберите корректную роль.' })
    return
  }

  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const created = await client.query(
      `INSERT INTO "user" (id, login, password_hash, full_name, email)
       VALUES (gen_random_uuid(), $1, $2, $3, $4)
       RETURNING *`,
      [email, hashPassword(password), name, email]
    )
    const user = created.rows[0]
    await client.query(
      'INSERT INTO user_roles (fk_user_id, fk_role_id) VALUES ($1, $2)',
      [user.id, ROLE_IDS[role]]
    )
    if (role === 'student') {
      await client.query(
        `INSERT INTO user_courses (fk_student, fk_course)
         SELECT $1, id FROM course WHERE is_published ORDER BY id LIMIT 1`,
        [user.id]
      )
    }
    await client.query('COMMIT')
    res.status(201).json({ user: publicUser(user, [role]) })
  } catch (error) {
    await client.query('ROLLBACK')
    if (error.code === '23505' || /UNIQUE constraint failed/i.test(error.message || '')) {
      res.status(409).json({ error: 'Пользователь с такой почтой уже существует.' })
      return
    }
    throw error
  } finally {
    client.release()
  }
}))

app.patch('/api/admin/users/:id', requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const userId = String(req.params.id)
  const existing = await pool.query('SELECT * FROM "user" WHERE id = $1', [userId])
  if (existing.rowCount === 0) {
    res.status(404).json({ error: 'Пользователь не найден.' })
    return
  }

  const user = existing.rows[0]
  const name = req.body?.name === undefined ? user.full_name : String(req.body.name).trim()
  const email = req.body?.email === undefined
    ? user.email
    : String(req.body.email).trim().toLowerCase()
  const role = req.body?.role === undefined
    ? (await loadUserRoles(userId))[0] || 'student'
    : String(req.body.role)
  const password = req.body?.password ? String(req.body.password) : ''

  if (!name || !email) {
    res.status(400).json({ error: 'ФИО и email не могут быть пустыми.' })
    return
  }
  if (!email.includes('@')) {
    res.status(400).json({ error: 'Проверьте формат электронной почты.' })
    return
  }
  if (!ROLE_IDS[role]) {
    res.status(400).json({ error: 'Выберите корректную роль.' })
    return
  }
  if (password && password.length < 6) {
    res.status(400).json({ error: 'Пароль должен содержать минимум 6 символов.' })
    return
  }
  if (userId === req.user.id && role !== 'admin') {
    res.status(400).json({ error: 'Нельзя снять роль администратора с текущего аккаунта.' })
    return
  }

  try {
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      if (password) {
        await client.query(
          'UPDATE "user" SET full_name = $1, email = $2, password_hash = $3 WHERE id = $4',
          [name, email, hashPassword(password), userId]
        )
      } else {
        await client.query(
          'UPDATE "user" SET full_name = $1, email = $2 WHERE id = $3',
          [name, email, userId]
        )
      }
      await client.query('DELETE FROM user_roles WHERE fk_user_id = $1', [userId])
      await client.query(
        'INSERT INTO user_roles (fk_user_id, fk_role_id) VALUES ($1, $2)',
        [userId, ROLE_IDS[role]]
      )
      await client.query('COMMIT')
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }

    const updated = await pool.query('SELECT * FROM "user" WHERE id = $1', [userId])
    res.json({ user: publicUser(updated.rows[0], await loadUserRoles(userId)) })
  } catch (error) {
    if (error.code === '23505' || /UNIQUE constraint failed/i.test(error.message || '')) {
      res.status(409).json({ error: 'Пользователь с такой почтой уже существует.' })
      return
    }
    throw error
  }
}))

app.delete('/api/admin/users/:id', requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  if (String(req.params.id) === req.user.id) {
    res.status(400).json({ error: 'Нельзя удалить собственный аккаунт.' })
    return
  }
  const result = await pool.query('DELETE FROM "user" WHERE id = $1 RETURNING id', [String(req.params.id)])
  if (!result.rowCount) {
    res.status(404).json({ error: 'Пользователь не найден.' })
    return
  }
  res.json({ ok: true })
}))

app.get('/api/admin/teachers', requireAuth, requireAdmin, asyncRoute(async (_req, res) => {
  const result = await pool.query(
    `SELECT u.id, u.full_name, u.email
     FROM "user" u
     JOIN user_roles ur ON ur.fk_user_id = u.id
     JOIN role r ON r.id = ur.fk_role_id
     WHERE r.name = 'teacher'
     ORDER BY u.full_name`
  )
  res.json({
    teachers: result.rows.map(row => ({
      id: row.id,
      name: row.full_name,
      email: row.email
    }))
  })
}))

app.get('/api/admin/courses', requireAuth, requireAdmin, asyncRoute(async (_req, res) => {
  const dataset = await loadAdminDataset()
  res.json({ courses: courseStatistics(dataset) })
}))

app.post('/api/admin/courses', requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const title = String(req.body?.title || '').trim()
  const description = String(req.body?.description || '').trim()
  const price = Math.max(0, Number(req.body?.price) || 0)
  const isPublished = Boolean(req.body?.isPublished)
  const teacherId = req.body?.teacherId ? String(req.body.teacherId) : null

  if (!title || !description) {
    res.status(400).json({ error: 'Укажите название и описание курса.' })
    return
  }

  if (teacherId) {
    const teacher = await pool.query('SELECT id FROM "user" WHERE id = $1', [teacherId])
    if (teacher.rowCount === 0) {
      res.status(400).json({ error: 'Преподаватель не найден.' })
      return
    }
  }

  const created = await pool.query(
    `INSERT INTO course (title, description, price, image_path, is_published, created_by)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id`,
    [title, description, price, req.body?.imagePath || null, isPublished, teacherId || req.user.id]
  )

  const dataset = await loadAdminDataset()
  const course = courseStatistics(dataset).find(item => item.id === Number(created.rows[0].id))
  res.status(201).json({ course })
}))

app.patch('/api/admin/courses/:id', requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const courseId = Number(req.params.id)
  const existing = await pool.query('SELECT * FROM course WHERE id = $1', [courseId])
  if (existing.rowCount === 0) {
    res.status(404).json({ error: 'Курс не найден.' })
    return
  }
  const course = existing.rows[0]
  const title = req.body?.title === undefined ? course.title : String(req.body.title).trim()
  const description = req.body?.description === undefined
    ? course.description
    : String(req.body.description).trim()
  const price = req.body?.price === undefined
    ? Number(course.price)
    : Math.max(0, Number(req.body.price) || 0)
  const isPublished = req.body?.isPublished === undefined
    ? Boolean(course.is_published)
    : Boolean(req.body.isPublished)
  const imagePath = req.body?.imagePath === undefined ? course.image_path : req.body.imagePath
  const teacherId = req.body?.teacherId === undefined
    ? course.created_by
    : (req.body.teacherId ? String(req.body.teacherId) : null)

  if (!title || !description) {
    res.status(400).json({ error: 'Название и описание не могут быть пустыми.' })
    return
  }

  if (teacherId) {
    const teacher = await pool.query('SELECT id FROM "user" WHERE id = $1', [teacherId])
    if (teacher.rowCount === 0) {
      res.status(400).json({ error: 'Преподаватель не найден.' })
      return
    }
  }

  await pool.query(
    `UPDATE course
     SET title = $1, description = $2, price = $3, image_path = $4,
         is_published = $5, created_by = $6
     WHERE id = $7`,
    [title, description, price, imagePath || null, isPublished, teacherId, courseId]
  )

  const dataset = await loadAdminDataset()
  const updated = courseStatistics(dataset).find(item => item.id === courseId)
  res.json({ course: updated })
}))

app.delete('/api/admin/courses/:id', requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const result = await pool.query('DELETE FROM course WHERE id = $1 RETURNING id', [Number(req.params.id)])
  if (!result.rowCount) {
    res.status(404).json({ error: 'Курс не найден.' })
    return
  }
  res.json({ ok: true })
}))

async function buildAdminReport(courseId, period) {
  const dataset = await loadAdminDataset()
  const normalizedPeriod = ['week', 'month', 'all'].includes(period) ? period : 'week'
  const start = periodStart(normalizedPeriod)
  const courses = courseStatistics(dataset)
  const selectedCourseId = Number(courseId) || courses[0]?.id || null
  const selectedCourse = courses.find(course => course.id === selectedCourseId) || null
  const courseLessons = new Set(
    dataset.lessons
      .filter(row => Number(row.course_id) === selectedCourseId)
      .map(row => Number(row.lesson_id))
  )
  const viewedByStudent = new Map()
  for (const row of dataset.viewed) {
    if (!courseLessons.has(Number(row.fk_lesson_id))) continue
    const list = viewedByStudent.get(row.fk_student_id) || new Set()
    list.add(Number(row.fk_lesson_id))
    viewedByStudent.set(row.fk_student_id, list)
  }

  const enrolledStudents = new Set(
    dataset.enrollments
      .filter(row => Number(row.fk_course) === selectedCourseId)
      .map(row => row.fk_student)
  )
  const names = new Map(dataset.users.map(user => [user.id, user]))
  const rows = []

  for (const studentId of enrolledStudents) {
    const student = names.get(studentId)
    if (!student) continue
    const progress = courseLessons.size
      ? Math.round(((viewedByStudent.get(studentId)?.size || 0) / courseLessons.size) * 100)
      : 0
    const works = dataset.homework.filter(row => {
      if (row.fk_student_id !== studentId || Number(row.course_id) !== selectedCourseId) return false
      if (normalizedPeriod === 'all') return true
      const submitted = parseTimestamp(row.submitted_at)
      return submitted && submitted >= start
    })
    const graded = works.filter(row => row.grade !== null && row.grade !== undefined)
    const averageGrade = graded.length
      ? roundOne(graded.reduce((sum, row) => sum + Number(row.grade), 0) / graded.length)
      : null
    const reviewed = works.filter(row => Number(row.fk_status_id) === 4).length
    const pending = works.filter(row => Number(row.fk_status_id) === 3).length
    const dates = []
    for (const row of works) {
      const date = parseTimestamp(row.submitted_at)
      if (date) dates.push(date)
    }
    for (const row of dataset.viewed) {
      if (row.fk_student_id !== studentId || !courseLessons.has(Number(row.fk_lesson_id))) continue
      const date = parseTimestamp(row.timestamp)
      if (date) dates.push(date)
    }
    const last = dates.length ? new Date(Math.max(...dates.map(date => date.getTime()))) : null

    rows.push({
      studentId,
      name: student.full_name,
      email: student.email,
      progress,
      averageGrade,
      reviewed,
      pending,
      lastActivity: last ? last.toISOString() : null
    })
  }

  rows.sort((left, right) => left.name.localeCompare(right.name, 'ru'))
  const withGrade = rows.filter(row => row.averageGrade !== null)
  const completed = rows.filter(row => row.progress === 100).length

  return {
    courses: courses.map(course => ({ id: course.id, title: course.title, isPublished: course.isPublished })),
    selectedCourseId,
    rows,
    summary: {
      students: rows.length,
      averageProgress: rows.length
        ? Math.round(rows.reduce((sum, row) => sum + row.progress, 0) / rows.length)
        : 0,
      averageGrade: withGrade.length
        ? roundOne(withGrade.reduce((sum, row) => sum + row.averageGrade, 0) / withGrade.length)
        : 0,
      completionRate: rows.length ? Math.round((completed / rows.length) * 100) : 0,
      periodLabel: periodTitle(normalizedPeriod)
    }
  }
}

app.get('/api/admin/reports', requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const report = await buildAdminReport(req.query.courseId, String(req.query.period || 'week'))
  res.json(report)
}))

function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

app.get('/api/admin/reports/export', requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const report = await buildAdminReport(req.query.courseId, String(req.query.period || 'week'))
  const course = report.courses.find(item => item.id === report.selectedCourseId)
  const dateLabel = new Date().toLocaleDateString('ru-RU')
  const formatDate = (value) => {
    const date = parseTimestamp(value)
    return date ? date.toLocaleDateString('ru-RU') : '—'
  }

  const rows = report.rows.map(row => `
    <Row>
      <Cell><Data ss:Type="String">${escapeXml(row.name)}</Data></Cell>
      <Cell><Data ss:Type="String">${escapeXml(row.email)}</Data></Cell>
      <Cell><Data ss:Type="Number">${row.progress}</Data></Cell>
      <Cell><Data ss:Type="Number">${row.averageGrade ?? 0}</Data></Cell>
      <Cell><Data ss:Type="Number">${row.reviewed}</Data></Cell>
      <Cell><Data ss:Type="Number">${row.pending}</Data></Cell>
      <Cell><Data ss:Type="String">${escapeXml(formatDate(row.lastActivity))}</Data></Cell>
    </Row>`).join('')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="header">
   <Font ss:FontName="Calibri" ss:Size="11" ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#222320" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="title">
   <Font ss:FontName="Calibri" ss:Size="14" ss:Bold="1"/>
  </Style>
 </Styles>
 <Worksheet ss:Name="Ведомость">
  <Table>
   <Column ss:Width="180"/><Column ss:Width="170"/><Column ss:Width="80"/>
   <Column ss:Width="80"/><Column ss:Width="80"/><Column ss:Width="80"/><Column ss:Width="100"/>
   <Row><Cell ss:StyleID="title" ss:MergeAcross="6"><Data ss:Type="String">Ведомость успеваемости — ${escapeXml(course?.title || 'Все курсы')}</Data></Cell></Row>
   <Row><Cell ss:MergeAcross="6"><Data ss:Type="String">Период: ${escapeXml(report.summary.periodLabel)} · Сформировано: ${escapeXml(dateLabel)}</Data></Cell></Row>
   <Row></Row>
   <Row ss:StyleID="header">
    <Cell><Data ss:Type="String">Студент</Data></Cell>
    <Cell><Data ss:Type="String">Email</Data></Cell>
    <Cell><Data ss:Type="String">Прогресс, %</Data></Cell>
    <Cell><Data ss:Type="String">Средний балл</Data></Cell>
    <Cell><Data ss:Type="String">Проверено</Data></Cell>
    <Cell><Data ss:Type="String">На проверке</Data></Cell>
    <Cell><Data ss:Type="String">Последняя активность</Data></Cell>
   </Row>
   ${rows}
  </Table>
 </Worksheet>
</Workbook>`

  const filename = `Ведомость_${new Date().toISOString().slice(0, 10)}.xls`
  res.setHeader('Content-Type', 'application/vnd.ms-excel; charset=utf-8')
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="report.xls"; filename*=UTF-8''${encodeURIComponent(filename)}`
  )
  res.send(xml)
}))

app.get('/api/admin/tariffs', requireAuth, requireAdmin, asyncRoute(async (_req, res) => {
  const result = await pool.query(
    'SELECT * FROM tariff_plan ORDER BY is_active DESC, price, id'
  )
  res.json({
    tariffs: result.rows.map(row => ({
      id: Number(row.id),
      name: row.name,
      description: row.description,
      price: Number(row.price),
      durationMonths: Number(row.duration_months),
      isActive: Boolean(row.is_active),
      createdAt: row.created_at
    }))
  })
}))

app.post('/api/admin/tariffs', requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const name = String(req.body?.name || '').trim()
  const description = String(req.body?.description || '').trim()
  const price = Math.max(0, Number(req.body?.price) || 0)
  const durationMonths = Math.max(1, Number(req.body?.durationMonths) || 1)
  const isActive = req.body?.isActive === undefined ? true : Boolean(req.body.isActive)

  if (!name) {
    res.status(400).json({ error: 'Укажите название тарифа.' })
    return
  }

  const created = await pool.query(
    `INSERT INTO tariff_plan (name, description, price, duration_months, is_active)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [name, description, price, durationMonths, isActive]
  )
  const row = created.rows[0]
  res.status(201).json({
    tariff: {
      id: Number(row.id),
      name: row.name,
      description: row.description,
      price: Number(row.price),
      durationMonths: Number(row.duration_months),
      isActive: Boolean(row.is_active),
      createdAt: row.created_at
    }
  })
}))

app.patch('/api/admin/tariffs/:id', requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const tariffId = Number(req.params.id)
  const existing = await pool.query('SELECT * FROM tariff_plan WHERE id = $1', [tariffId])
  if (existing.rowCount === 0) {
    res.status(404).json({ error: 'Тариф не найден.' })
    return
  }
  const tariff = existing.rows[0]
  const name = req.body?.name === undefined ? tariff.name : String(req.body.name).trim()
  const description = req.body?.description === undefined
    ? tariff.description
    : String(req.body.description).trim()
  const price = req.body?.price === undefined
    ? Number(tariff.price)
    : Math.max(0, Number(req.body.price) || 0)
  const durationMonths = req.body?.durationMonths === undefined
    ? Number(tariff.duration_months)
    : Math.max(1, Number(req.body.durationMonths) || 1)
  const isActive = req.body?.isActive === undefined
    ? Boolean(tariff.is_active)
    : Boolean(req.body.isActive)

  if (!name) {
    res.status(400).json({ error: 'Укажите название тарифа.' })
    return
  }

  await pool.query(
    `UPDATE tariff_plan
     SET name = $1, description = $2, price = $3, duration_months = $4, is_active = $5
     WHERE id = $6`,
    [name, description, price, durationMonths, isActive, tariffId]
  )
  const updated = await pool.query('SELECT * FROM tariff_plan WHERE id = $1', [tariffId])
  const row = updated.rows[0]
  res.json({
    tariff: {
      id: Number(row.id),
      name: row.name,
      description: row.description,
      price: Number(row.price),
      durationMonths: Number(row.duration_months),
      isActive: Boolean(row.is_active),
      createdAt: row.created_at
    }
  })
}))

app.delete('/api/admin/tariffs/:id', requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const result = await pool.query('DELETE FROM tariff_plan WHERE id = $1 RETURNING id', [Number(req.params.id)])
  if (!result.rowCount) {
    res.status(404).json({ error: 'Тариф не найден.' })
    return
  }
  res.json({ ok: true })
}))

app.get('/api/admin/promocodes', requireAuth, requireAdmin, asyncRoute(async (_req, res) => {
  const result = await pool.query('SELECT * FROM promo_code ORDER BY is_active DESC, id DESC')
  res.json({
    promoCodes: result.rows.map(row => ({
      id: Number(row.id),
      code: row.code,
      description: row.description,
      discountPercent: Number(row.discount_percent),
      validUntil: row.valid_until,
      isActive: Boolean(row.is_active),
      createdAt: row.created_at
    }))
  })
}))

app.post('/api/admin/promocodes', requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const code = String(req.body?.code || '').trim().toUpperCase()
  const description = String(req.body?.description || '').trim()
  const discountPercent = Math.min(100, Math.max(0, Number(req.body?.discountPercent) || 0))
  const validUntil = req.body?.validUntil ? String(req.body.validUntil) : null
  const isActive = req.body?.isActive === undefined ? true : Boolean(req.body.isActive)

  if (!code) {
    res.status(400).json({ error: 'Укажите промокод.' })
    return
  }

  try {
    const created = await pool.query(
      `INSERT INTO promo_code (code, description, discount_percent, valid_until, is_active)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [code, description, discountPercent, validUntil, isActive]
    )
    const row = created.rows[0]
    res.status(201).json({
      promoCode: {
        id: Number(row.id),
        code: row.code,
        description: row.description,
        discountPercent: Number(row.discount_percent),
        validUntil: row.valid_until,
        isActive: Boolean(row.is_active),
        createdAt: row.created_at
      }
    })
  } catch (error) {
    if (error.code === '23505' || /UNIQUE constraint failed/i.test(error.message || '')) {
      res.status(409).json({ error: 'Такой промокод уже существует.' })
      return
    }
    throw error
  }
}))

app.patch('/api/admin/promocodes/:id', requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const promoId = Number(req.params.id)
  const existing = await pool.query('SELECT * FROM promo_code WHERE id = $1', [promoId])
  if (existing.rowCount === 0) {
    res.status(404).json({ error: 'Промокод не найден.' })
    return
  }
  const promo = existing.rows[0]
  const code = req.body?.code === undefined ? promo.code : String(req.body.code).trim().toUpperCase()
  const description = req.body?.description === undefined
    ? promo.description
    : String(req.body.description).trim()
  const discountPercent = req.body?.discountPercent === undefined
    ? Number(promo.discount_percent)
    : Math.min(100, Math.max(0, Number(req.body.discountPercent) || 0))
  const validUntil = req.body?.validUntil === undefined
    ? promo.valid_until
    : (req.body.validUntil ? String(req.body.validUntil) : null)
  const isActive = req.body?.isActive === undefined
    ? Boolean(promo.is_active)
    : Boolean(req.body.isActive)

  if (!code) {
    res.status(400).json({ error: 'Укажите промокод.' })
    return
  }

  try {
    await pool.query(
      `UPDATE promo_code
       SET code = $1, description = $2, discount_percent = $3, valid_until = $4, is_active = $5
       WHERE id = $6`,
      [code, description, discountPercent, validUntil, isActive, promoId]
    )
    const updated = await pool.query('SELECT * FROM promo_code WHERE id = $1', [promoId])
    const row = updated.rows[0]
    res.json({
      promoCode: {
        id: Number(row.id),
        code: row.code,
        description: row.description,
        discountPercent: Number(row.discount_percent),
        validUntil: row.valid_until,
        isActive: Boolean(row.is_active),
        createdAt: row.created_at
      }
    })
  } catch (error) {
    if (error.code === '23505' || /UNIQUE constraint failed/i.test(error.message || '')) {
      res.status(409).json({ error: 'Такой промокод уже существует.' })
      return
    }
    throw error
  }
}))

app.delete('/api/admin/promocodes/:id', requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const result = await pool.query('DELETE FROM promo_code WHERE id = $1 RETURNING id', [Number(req.params.id)])
  if (!result.rowCount) {
    res.status(404).json({ error: 'Промокод не найден.' })
    return
  }
  res.json({ ok: true })
}))

// ---------- Статика собранного фронтенда ----------

const distDir = path.join(__dirname, '..', 'dist')
if (existsSync(path.join(distDir, 'index.html'))) {
  app.use(express.static(distDir))
  app.use((req, res, next) => {
    if (req.path.startsWith('/api')) return next()
    res.sendFile(path.join(distDir, 'index.html'))
  })
}

app.use((error, _req, res, _next) => {
  console.error(error)
  if (res.headersSent) return
  res.status(500).json({ error: 'Внутренняя ошибка сервера.' })
})

await ensureLessonMediaColumns(pool)
await ensureTestItemExplanation(pool)
await ensureBillingTables(pool)

app.listen(PORT, () => {
  console.log(`LMS API listening on http://localhost:${PORT}`)
})
