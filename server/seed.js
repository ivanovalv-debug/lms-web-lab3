import 'dotenv/config'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { getPool, dbDriver } from './db.js'
import { hashPassword } from './password.js'
import { ensureDemoCourses } from './demoCourses.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const TEACHER_ID = '11111111-1111-4111-8111-111111111111'
const STUDENT_ID = '22222222-2222-4222-8222-222222222222'
const ADMIN_ID = '33333333-3333-4333-8333-333333333333'

const modules = [
  { id: 1, title: 'Шрифт как инструмент', lessons: [1, 2, 3, 4] },
  { id: 2, title: 'Иерархия и ритм', lessons: [5, 6, 7, 8] },
  { id: 3, title: 'Цвет в типографике', lessons: [9, 10, 11, 12] },
  { id: 4, title: 'Верстка и сетки', lessons: [13, 14, 15, 16] },
  { id: 5, title: 'Типографика в интерфейсах', lessons: [17, 18, 19, 20] },
  { id: 6, title: 'Финальный проект', lessons: [21, 22, 23, 24] }
]

const lessons = [
  [1, 'История типографики', 'Как письменность стала инструментом дизайна.'],
  [2, 'Классификация шрифтов', 'Антиквы, гротески и акцидентные гарнитуры.'],
  [3, 'Анатомия буквы', 'Основные элементы знака и оптические компенсации.'],
  [4, 'Гарнитуры и настроения', 'Как характер шрифта влияет на сообщение.'],
  [5, 'Контраст и масштаб', 'Размер, насыщенность и цвет как инструменты акцента.'],
  [6, 'Интервалы и воздух', 'Ритм строк и свободное пространство в макете.'],
  [7, 'Иерархия и ритм', 'Как направлять взгляд через размер, насыщенность и интервалы.'],
  [8, 'Практика: плакат', 'Соберите типографический плакат с тремя уровнями иерархии.'],
  [9, 'Цвет и акцент', 'Один акцентный цвет и его роль в композиции.'],
  [10, 'Контраст и доступность', 'Читаемость текста и цветовые ограничения.'],
  [11, 'Цветовые системы', 'Палитры для цифровых и печатных проектов.'],
  [12, 'Практика: афиша', 'Афиша события на основе цветового акцента.'],
  [13, 'Модульные сетки', 'Колонки, модули и пропорции страницы.'],
  [14, 'Колонки и поля', 'Настройка сетки под формат и контент.'],
  [15, 'Ритм строк', 'Интерлиньяж и вертикальный ритм текста.'],
  [16, 'Практика: разворот', 'Журнальный разворот с модульной сеткой.'],
  [17, 'Экранная типографика', 'Шрифты и интервалы для интерфейсов.'],
  [18, 'Иерархия в UI', 'Заголовки, подписи и рабочие тексты в продукте.'],
  [19, 'Текстовые стили', 'Система стилей для цифрового продукта.'],
  [20, 'Практика: лендинг', 'Типографика промостраницы.'],
  [21, 'Идея и концепция', 'Формулировка идеи финального проекта.'],
  [22, 'Подготовка макетов', 'Сборка и проверка финальных макетов.'],
  [23, 'Презентация работы', 'Как рассказать о своём решении.'],
  [24, 'Защита проекта', 'Финальная защита и обратная связь.']
]

async function seed() {
  const pool = getPool()
  const schemaName = dbDriver === 'postgres' ? 'schema.sql' : 'schema.sqlite.sql'
  const schema = await readFile(path.join(__dirname, schemaName), 'utf8')

  if (dbDriver === 'postgres') {
    // PostgreSQL: DDL можно выполнить одним запросом.
    await pool.query(schema)
    await pool.query(`
      TRUNCATE feedback, homework, answers, test_choice, test_item, test,
        viewed_lessons, lesson_content, lesson, module, user_courses, course,
        user_roles, "user", role, assignment_status
      RESTART IDENTITY CASCADE
    `)
  } else {
    // SQLite: выполняем DDL по одному statement.
    for (const statement of schema.split(';')) {
      if (statement.trim()) await pool.query(statement)
    }
    for (const table of [
      'feedback', 'homework', 'answers', 'test_choice', 'test_item', 'test',
      'viewed_lessons', 'lesson_content', 'lesson', 'module', 'user_courses',
      'course', 'user_roles', 'user', 'role', 'assignment_status'
    ]) {
      await pool.query(`DELETE FROM "${table}"`)
    }
    try {
      await pool.query('DELETE FROM sqlite_sequence')
    } catch {
      // Таблица sqlite_sequence появляется только после первого AUTOINCREMENT.
    }
  }

  await pool.query(
    `INSERT INTO role (id, name) VALUES
      (1, 'student'), (2, 'teacher'), (3, 'admin')`
  )

  await pool.query(
    `INSERT INTO assignment_status (id, name) VALUES
      (1, 'Не начато'),
      (2, 'Черновик'),
      (3, 'На проверке'),
      (4, 'Проверено'),
      (5, 'Переделка')`
  )

  const demoPassword = hashPassword('demo1234')
  const teacherPassword = hashPassword('teacher123')

  await pool.query(
    `INSERT INTO "user" (id, login, password_hash, full_name, email) VALUES
      ($1, 'student', $2, 'Александра Иванова', 'student@example.ru'),
      ($3, 'teacher', $4, 'Анна Миронова', 'teacher@example.ru'),
      ($5, 'admin', $6, 'Елена Смирнова', 'admin@example.ru')`,
    [STUDENT_ID, demoPassword, TEACHER_ID, teacherPassword, ADMIN_ID, teacherPassword]
  )

  await pool.query(
    `INSERT INTO user_roles (fk_user_id, fk_role_id) VALUES
      ($1, 1), ($2, 2), ($3, 3)`,
    [STUDENT_ID, TEACHER_ID, ADMIN_ID]
  )

  await pool.query(
    `INSERT INTO course (id, title, description, price, image_path, is_published, created_by)
     VALUES (1, $1, $2, 0, '/hero.png', true, $3)`,
    [
      'Типографика с нуля',
      'Научитесь говорить шрифтом: выстраивать иерархию, чувствовать ритм и создавать выразительные макеты.',
      TEACHER_ID
    ]
  )

  for (const module of modules) {
    await pool.query(
      'INSERT INTO module (id, fk_course, title, sort_order) VALUES ($1, 1, $2, $1)',
      [module.id, module.title]
    )
  }

  for (const [id, title, summary] of lessons) {
    const module = modules.find(item => item.lessons.includes(id))
    await pool.query('INSERT INTO lesson (id, fk_module, title) VALUES ($1, $2, $3)', [id, module.id, title])
    await pool.query('INSERT INTO lesson_content (fk_lesson, content_path) VALUES ($1, $2)', [id, summary])
  }

  await pool.query('INSERT INTO user_courses (fk_student, fk_course) VALUES ($1, 1)', [STUDENT_ID])

  // Демонстрационный прогресс: первые 6 уроков уже просмотрены,
  // седьмой урок становится активным — как на экранах отчёта.
  await pool.query(
    `INSERT INTO viewed_lessons (fk_student_id, fk_lesson_id, is_viewed)
     SELECT $1, id, true FROM lesson WHERE id <= 6`,
    [STUDENT_ID]
  )

  const test = await pool.query(
    `INSERT INTO test (fk_lesson_id, score, max_score, passed, attempt_date)
     VALUES (7, 0, 1, false, NULL) RETURNING id`
  )
  const testId = test.rows[0].id

  const item = await pool.query(
    `INSERT INTO test_item (fk_test, title, content, explanation)
     VALUES ($1, 'Вопрос 1', 'Что помогает отделить заголовок от основного текста?', $2)
     RETURNING id`,
    [
      testId,
      'Контраст создаёт понятные уровни: сначала мы видим заголовок, затем — основной текст.\nЕсли все элементы набраны одинаково, взгляд не понимает, с чего начать.\nПопробуйте сделать заголовок крупнее, а основной текст — спокойнее.'
    ]
  )
  const itemId = item.rows[0].id

  await pool.query(
    `INSERT INTO test_choice (fk_test_item, content, true_answer) VALUES
      ($1, 'Разница в размере и насыщенности', true),
      ($1, 'Одинаковое начертание для всех уровней', false)`,
    [itemId]
  )

  // ---------- Демонстрационная группа для кабинета преподавателя ----------

  const extraStudentNames = [
    'Александр Смирнов', 'Мария Волкова', 'Даниил Кузнецов', 'София Попова',
    'Максим Лебедев', 'Алиса Соколова', 'Иван Новиков', 'Полина Морозова',
    'Егор Павлов', 'Варвара Семёнова', 'Кирилл Голубев', 'Анна Виноградова',
    'Артём Богданов', 'Ева Воробьёва', 'Матвей Фёдоров', 'Ксения Михайлова',
    'Лев Беляев', 'Дарья Тарасова', 'Тимофей Белов', 'Василиса Комарова',
    'Роман Орлов', 'Милана Киселёва', 'Николай Макаров', 'Алиса Андреева',
    'Степан Ковалёв', 'Елизавета Ильина', 'Демид Гусев', 'Таисия Титова',
    'Пётр Крылов', 'Валерия Кудрявцева', 'Савелий Баранов', 'Ульяна Куликова',
    'Глеб Зайцев', 'Вероника Соловьёва', 'Фёдор Борисов', 'Диана Яковлева',
    'Ярослав Григорьев', 'Есения Романова', 'Семён Фролов', 'Арина Сергеева',
    'Мирон Захаров', 'Ника Блинова', 'Тихон Степанов', 'Камилла Николаева'
  ]

  const extraStudentIds = []
  const hoursAgo = (hours) => new Date(Date.now() - hours * 60 * 60 * 1000).toISOString()

  await pool.query(
    'UPDATE viewed_lessons SET "timestamp" = $1 WHERE fk_student_id = $2',
    [hoursAgo(30), STUDENT_ID]
  )

  for (let index = 0; index < extraStudentNames.length; index += 1) {
    const number = index + 1
    const id = `40000000-0000-4000-8000-${String(number).padStart(12, '0')}`
    const email = `student${number}@example.ru`
    extraStudentIds.push(id)

    await pool.query(
      `INSERT INTO "user" (id, login, password_hash, full_name, email)
       VALUES ($1, $2, $3, $4, $5)`,
      [id, `student${number}`, demoPassword, extraStudentNames[index], email]
    )
    await pool.query(
      'INSERT INTO user_roles (fk_user_id, fk_role_id) VALUES ($1, 1)',
      [id]
    )
    await pool.query(
      'INSERT INTO user_courses (fk_student, fk_course) VALUES ($1, 1)',
      [id]
    )

    const viewedCount = number % 9 === 0 ? 24 : Math.min(23, 3 + ((number * 5) % 21))
    await pool.query(
      `INSERT INTO viewed_lessons (fk_student_id, fk_lesson_id, is_viewed, "timestamp")
       SELECT $1, id, true, $3 FROM lesson WHERE id <= $2`,
      [id, viewedCount, hoursAgo(24 + number * 3)]
    )
  }

  // 12 новых работ: ровно столько показывает прототип кабинета преподавателя.
  const pendingStudents = [STUDENT_ID, ...extraStudentIds.slice(0, 11)]
  const pendingComments = [
    'Собрала плакат на основе лекции, акцент сделала на заголовке.',
    'Попробовал три уровня иерархии, но сомневаюсь в интервалах.',
    'Взяла за основу афишу события, оставила один акцентный цвет.',
    'Сделал плакат про книжную полку, добавил дату и подпись.',
    'Использовала крупный заголовок и короткое описание.',
    'Попробовал другой ритм строк, стало заметно лучше.',
    'Собрала композицию с фото и типографикой.',
    'Сделал серию из трёх плакатов, прикладываю первый.',
    'Добавила больше воздуха между смысловыми блоками.',
    'Попробовал контраст размера вместо цвета.',
    'Сделала акцент на цифре и дате события.',
    'Собрал плакат по референсу из конспекта.'
  ]

  for (let index = 0; index < pendingStudents.length; index += 1) {
    const fileNumber = String(index + 1).padStart(2, '0')
    await pool.query(
      `INSERT INTO homework
        (fk_lesson_id, fk_student_id, file_path, comment_text, fk_status_id, submitted_at)
       VALUES (7, $1, $2, $3, 3, $4)`,
      [
        pendingStudents[index],
        `poster_hierarchy_${fileNumber}.pdf`,
        pendingComments[index],
        hoursAgo(2 + index)
      ]
    )
  }

  // Проверенные работы дают средний балл 4,8 — как в макете.
  const reviewedGrades = [5, 5, 4, 5, 5, 4, 5, 5, 5, 5]
  const reviewedComments = [
    'Отличная иерархия: взгляд идёт от заголовка к дате и описанию. Оставьте этот ритм в следующих работах.',
    'Хорошо, что использован один акцент. Добавьте чуть больше воздуха вокруг подписи.',
    'Идея читается, но заголовок конкурирует с датой. Попробуйте уменьшить дату на один шаг.',
    'Сильная работа с масштабом. Особенно удачно получился контраст между крупным и мелким текстом.',
    'Аккуратная сетка и понятная иерархия. Замечаний нет.',
    'Композиция работает. На будущее — проверьте, как плакат читается с расстояния.',
    'Выразительный заголовок и хороший ритм строк. Принято.',
    'Удачное ограничение палитры. Оранжевый акцент действительно ведёт взгляд.',
    'Работа выглядит цельно. Обратите внимание на выравнивание нижнего блока.',
    'Отличный результат. Видно, что принципы из урока применены осознанно.'
  ]

  for (let index = 0; index < reviewedGrades.length; index += 1) {
    const studentId = extraStudentIds[index + 11]
    const worked = await pool.query(
      `INSERT INTO homework
        (fk_lesson_id, fk_student_id, file_path, comment_text, fk_status_id,
         submitted_at, grade, fk_teacher_id)
       VALUES (7, $1, $2, $3, 4, $4, $5, $6)
       RETURNING id`,
      [
        studentId,
        `poster_reviewed_${String(index + 1).padStart(2, '0')}.pdf`,
        'Работа из демонстрационной группы для проверки аналитики.',
        hoursAgo(24 * 2 + index * 8),
        reviewedGrades[index],
        TEACHER_ID
      ]
    )

    await pool.query(
      `INSERT INTO feedback (fk_homework_id, comment_text, created_at)
       VALUES ($1, $2, $3)`,
      [worked.rows[0].id, reviewedComments[index], hoursAgo(24 * 2 + index * 8 - 2)]
    )
  }

  // Ещё две работы отправлены на доработку.
  for (let index = 0; index < 2; index += 1) {
    const studentId = extraStudentIds[index + 21]
    const worked = await pool.query(
      `INSERT INTO homework
        (fk_lesson_id, fk_student_id, file_path, comment_text, fk_status_id,
         submitted_at, fk_teacher_id)
       VALUES (7, $1, $2, $3, 5, $4, $5)
       RETURNING id`,
      [
        studentId,
        `poster_rework_${index + 1}.pdf`,
        'Черновой вариант плаката.',
        hoursAgo(24 * 3 + index * 6),
        TEACHER_ID
      ]
    )

    await pool.query(
      `INSERT INTO feedback (fk_homework_id, comment_text, created_at)
       VALUES ($1, $2, $3)`,
      [
        worked.rows[0].id,
        'Пока не читается главный акцент. Усильте разницу между заголовком и описанием и пришлите работу ещё раз.',
        hoursAgo(24 * 3 + index * 6 - 2)
      ]
    )
  }

  // ---------- Дополнительные курсы каталога ----------

  await ensureDemoCourses(pool, TEACHER_ID)

  // ---------- Тарифы и промокоды по умолчанию ----------

  await pool.query(
    `INSERT INTO tariff_plan (name, description, price, duration_months, is_active) VALUES
      ('Старт', 'Доступ к одному курсу и проверке практики на один месяц.', 0, 1, true),
      ('Практика', 'Три месяца обучения, обратная связь преподавателя и сертификат.', 4900, 3, true),
      ('Профессия', 'Полгода обучения, все курсы платформы и карьерные консультации.', 12900, 6, true)`
  )

  await pool.query(
    `INSERT INTO promo_code (code, description, discount_percent, valid_until, is_active) VALUES
      ('WELCOME10', 'Скидка на первую покупку для новых студентов.', 10, '2026-12-31', true),
      ('DESIGN20', 'Скидка на курсы направления «Дизайн».', 20, '2026-09-30', true),
      ('START2026', 'Весенняя акция на тариф «Практика».', 15, '2026-06-01', false)`
  )

  console.log('Database seeded.')
  await pool.end()
}

seed().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
