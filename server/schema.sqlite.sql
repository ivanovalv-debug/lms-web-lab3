-- SQLite-версия схемы из раздела 1.4 отчёта.
-- Используется для локального запуска без Docker/PostgreSQL.
-- Структура таблиц и связей повторяет PostgreSQL-схему (schema.sql).

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS role (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS assignment_status (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS "user" (
  id TEXT PRIMARY KEY,
  login TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  created_add TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_roles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fk_user_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  fk_role_id INTEGER NOT NULL REFERENCES role(id),
  UNIQUE (fk_user_id, fk_role_id)
);

CREATE TABLE IF NOT EXISTS course (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  price REAL NOT NULL DEFAULT 0,
  image_path TEXT,
  is_published INTEGER NOT NULL DEFAULT 0,
  created_by TEXT REFERENCES "user"(id)
);

CREATE TABLE IF NOT EXISTS user_courses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fk_student TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  fk_course INTEGER NOT NULL REFERENCES course(id) ON DELETE CASCADE,
  UNIQUE (fk_student, fk_course)
);

CREATE INDEX IF NOT EXISTS idx_user_courses_course ON user_courses(fk_course);

CREATE TABLE IF NOT EXISTS tariff_plan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price REAL NOT NULL DEFAULT 0,
  duration_months INTEGER NOT NULL DEFAULT 1,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS promo_code (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  discount_percent INTEGER NOT NULL DEFAULT 0,
  valid_until TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS module (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fk_course INTEGER NOT NULL REFERENCES course(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS lesson (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fk_module INTEGER NOT NULL REFERENCES module(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  lesson_type TEXT NOT NULL DEFAULT 'text',
  video_url TEXT,
  content_text TEXT
);

CREATE INDEX IF NOT EXISTS idx_lesson_module ON lesson(fk_module);

CREATE TABLE IF NOT EXISTS lesson_content (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fk_lesson INTEGER NOT NULL REFERENCES lesson(id) ON DELETE CASCADE,
  content_path TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS viewed_lessons (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fk_student_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  fk_lesson_id INTEGER NOT NULL REFERENCES lesson(id) ON DELETE CASCADE,
  is_viewed INTEGER NOT NULL DEFAULT 1,
  "timestamp" TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (fk_student_id, fk_lesson_id)
);

CREATE INDEX IF NOT EXISTS idx_viewed_lessons_student ON viewed_lessons(fk_student_id);

CREATE TABLE IF NOT EXISTS test (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fk_lesson_id INTEGER NOT NULL REFERENCES lesson(id) ON DELETE CASCADE,
  score INTEGER NOT NULL DEFAULT 0,
  max_score INTEGER NOT NULL DEFAULT 0,
  passed INTEGER NOT NULL DEFAULT 0,
  attempt_date TEXT
);

CREATE TABLE IF NOT EXISTS test_item (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fk_test INTEGER NOT NULL REFERENCES test(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  -- Пояснение к ответу, которое преподаватель пишет в конструкторе теста.
  explanation TEXT
);

CREATE TABLE IF NOT EXISTS test_choice (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fk_test_item INTEGER NOT NULL REFERENCES test_item(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  true_answer INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS answers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fk_student TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  fk_answer INTEGER NOT NULL REFERENCES test_choice(id) ON DELETE CASCADE,
  "timestamp" TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_answers_student ON answers(fk_student);

CREATE TABLE IF NOT EXISTS homework (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fk_lesson_id INTEGER NOT NULL REFERENCES lesson(id) ON DELETE CASCADE,
  fk_student_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  file_path TEXT,
  comment_text TEXT,
  fk_status_id INTEGER NOT NULL REFERENCES assignment_status(id),
  submitted_at TEXT,
  grade REAL,
  fk_teacher_id TEXT REFERENCES "user"(id),
  UNIQUE (fk_lesson_id, fk_student_id)
);

CREATE INDEX IF NOT EXISTS idx_homework_lesson ON homework(fk_lesson_id);

CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fk_homework_id INTEGER NOT NULL REFERENCES homework(id) ON DELETE CASCADE,
  comment_text TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
