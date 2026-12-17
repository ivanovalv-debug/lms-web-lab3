/**
 * Дополнительные демонстрационные курсы каталога.
 * Используются в seed.js и в скрипте `npm run db:courses`, чтобы добавить курсы
 * в уже существующую базу, не удаляя курсы и работы, созданные вручную.
 */

const UI_UX_MODULES = [
  {
    title: 'Введение в UI/UX',
    lessons: ['Что такое UI и UX', 'Роли в продуктовой команде', 'Как устроен процесс дизайна', 'Практика: разбор интерфейса']
  },
  {
    title: 'Исследование пользователей',
    lessons: ['Интервью и наблюдение', 'Портреты и сценарии', 'Карта пользовательского пути', 'Практика: интервью']
  },
  {
    title: 'Информационная архитектура',
    lessons: ['Структура разделов', 'Навигация и поиск', 'Карточная сортировка', 'Практика: схема экранов']
  },
  {
    title: 'Прототипирование',
    lessons: ['От скетча к вайрфрейму', 'Кликабельный прототип', 'Сценарии тестирования', 'Практика: прототип сервиса']
  },
  {
    title: 'Визуальный язык',
    lessons: ['Сетки и отступы', 'Типографика в интерфейсе', 'Цвет и состояния', 'Практика: экран продукта']
  },
  {
    title: 'Компоненты и дизайн-система',
    lessons: ['Атомы и молекулы', 'Токены дизайна', 'Библиотека компонентов', 'Практика: собрать компонент']
  },
  {
    title: 'Дизайн-система в работе',
    lessons: ['Документация и правила', 'Версионирование компонентов', 'Передача в разработку', 'Практика: страница дизайн-системы']
  },
  {
    title: 'Финальный проект',
    lessons: ['Выбор продукта', 'Сборка макетов', 'Презентация решения', 'Защита проекта']
  }
]

const SQL_MODULES = [
  {
    title: 'Основы реляционных баз',
    lessons: ['Зачем нужны базы данных', 'Таблицы, строки и связи', 'Ключи и ограничения', 'Практика: первая схема']
  },
  {
    title: 'Проектирование схемы',
    lessons: ['Сущности и атрибуты', 'ER-диаграммы', 'Нормальные формы', 'Практика: нормализация']
  },
  {
    title: 'SQL-запросы',
    lessons: ['SELECT и фильтрация', 'JOIN и агрегация', 'Подзапросы и CTE', 'Практика: аналитические запросы']
  },
  {
    title: 'Индексы и производительность',
    lessons: ['Как работает индекс', 'Планы выполнения', 'Оптимизация запросов', 'Практика: ускоряем отчёт']
  },
  {
    title: 'Надёжность и финальный проект',
    lessons: ['Транзакции и блокировки', 'Резервное копирование', 'Миграции схемы', 'Финальный проект: схема сервиса']
  }
]

const PYTHON_MODULES = [
  {
    title: 'Основы Python',
    lessons: ['Переменные и типы', 'Условия и циклы', 'Функции и модули', 'Практика: первые скрипты']
  },
  {
    title: 'Данные и таблицы',
    lessons: ['Списки и словари', 'Файлы CSV и JSON', 'Введение в pandas', 'Практика: загрузка данных']
  },
  {
    title: 'Очистка данных',
    lessons: ['Пропуски и дубликаты', 'Типы и преобразования', 'Объединение таблиц', 'Практика: чистый датасет']
  },
  {
    title: 'Анализ данных',
    lessons: ['Группировки и агрегаты', 'Сводные таблицы', 'Временные ряды', 'Практика: метрики продукта']
  },
  {
    title: 'Визуализация',
    lessons: ['Графики в matplotlib', 'Диаграммы для отчёта', 'Стиль и читаемость', 'Практика: дашборд']
  },
  {
    title: 'Статистика для аналитика',
    lessons: ['Средние и распределения', 'Корреляции', 'Проверка гипотез', 'Практика: A/B-тест']
  },
  {
    title: 'Финальный проект',
    lessons: ['Постановка задачи', 'Сбор и подготовка данных', 'Анализ и выводы', 'Защита проекта']
  }
]

export const DEMO_COURSES = [
  {
    title: 'UI/UX-дизайн и дизайн-системы',
    description: 'Научитесь проектировать интерфейсы: от исследования пользователей и прототипов до дизайн-системы и передачи макетов в разработку.',
    price: 24500,
    modules: UI_UX_MODULES
  },
  {
    title: 'Проектирование БД PostgreSQL',
    description: 'Освоите проектирование реляционных баз: схемы, нормализацию, индексы и уверенные SQL-запросы на PostgreSQL.',
    price: 15000,
    modules: SQL_MODULES
  },
  {
    title: 'Python для анализа данных',
    description: 'Разберётесь в Python и pandas: собирать, чистить и визуализировать данные, чтобы делать выводы на их основе.',
    price: 21000,
    modules: PYTHON_MODULES
  }
]

/**
 * Добавляет курсы из DEMO_COURSES, которых ещё нет в базе (проверка по названию).
 * Возвращает список созданных курсов.
 */
export async function ensureDemoCourses(pool, teacherId) {
  const created = []

  for (const course of DEMO_COURSES) {
    const existing = await pool.query('SELECT id FROM course WHERE title = $1', [course.title])
    if (existing.rowCount > 0) continue

    const inserted = await pool.query(
      `INSERT INTO course (title, description, price, is_published, created_by)
       VALUES ($1, $2, $3, true, $4) RETURNING id`,
      [course.title, course.description, course.price, teacherId]
    )
    const courseId = Number(inserted.rows[0].id)

    for (let moduleIndex = 0; moduleIndex < course.modules.length; moduleIndex += 1) {
      const module = course.modules[moduleIndex]
      const moduleRow = await pool.query(
        'INSERT INTO module (fk_course, title, sort_order) VALUES ($1, $2, $3) RETURNING id',
        [courseId, module.title, moduleIndex + 1]
      )
      const moduleId = Number(moduleRow.rows[0].id)

      for (const lessonTitle of module.lessons) {
        await pool.query(
          'INSERT INTO lesson (fk_module, title) VALUES ($1, $2)',
          [moduleId, lessonTitle]
        )
      }
    }

    created.push(courseId)
  }

  return created
}
