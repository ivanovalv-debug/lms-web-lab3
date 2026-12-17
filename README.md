# Без шаблона — онлайн-школа типографики

Учебный проект: Vue 3 + Vite, Express REST API и база данных по схеме из раздела 1.4 отчёта.

## Быстрый запуск

```bash
npm install
npm run db:seed
npm run dev
```

- Сайт: http://localhost:5173
- API: http://localhost:3001/api
- По умолчанию используется встроенная SQLite: `server/data/lms.sqlite` (файл создаётся автоматически).

## Демо-аккаунты

| Роль | Почта | Пароль |
| --- | --- | --- |
| Студент | `student@example.ru` | `demo1234` |
| Преподаватель | `teacher@example.ru` | `teacher123` |

## База данных

### SQLite (по умолчанию)

Ничего дополнительно устанавливать не нужно. Схема — `server/schema.sqlite.sql`, данные — `server/seed.js`.

```bash
npm run db:seed
```

### PostgreSQL через Docker

1. Установите и запустите Docker Desktop (в Windows должны быть включены WSL2 и компонент «Платформа виртуальной машины»).
2. Поднимите контейнер:

```bash
npm run db:up
```

3. Создайте `.env` на основе `.env.example` и укажите:

```env
DB_DRIVER=postgres
DATABASE_URL=postgres://lms:lms@localhost:5432/lms
AUTH_SECRET=change-me-in-production
```

4. Заполните базу:

```bash
npm run db:seed
```

Остановить контейнер: `npm run db:down`.

## Скрипты

| Команда | Действие |
| --- | --- |
| `npm run dev` | API и Vite одновременно |
| `npm run dev:web` | только фронтенд |
| `npm run dev:server` | только API с перезапуском |
| `npm run db:seed` | создать схему и демо-данные |
| `npm run db:courses` | добавить новые демо-курсы в существующую базу |
| `npm run build` | production-сборка |
| `npm run preview` | предпросмотр собранного сайта |
| `npm start` | API + отдача `dist` |

## Кабинет преподавателя

После входа с учётной записью преподавателя открывается отдельный интерфейс с сайдбаром:

| Раздел | Адрес |
| --- | --- |
| Главная | `/teacher` |
| Проверка работ | `/teacher/reviews` |
| Карточка работы | `/teacher/reviews/:id` |
| Студенты | `/teacher/students` |
| Мои курсы | `/teacher/courses` |
| Новый курс | `/teacher/courses/new` |
| Редактор курса | `/teacher/courses/:id` |
| Аналитика | `/teacher/analytics` |
| Настройки | `/teacher/settings` |

Демо-данные подобраны под макет: 12 работ на проверке, 45 студентов, средний балл 4,8, 10 проверенных работ и 2 отправленные на доработку. Проверка работы сохраняет оценку и комментарий, меняет статус на «зачтено» или «на доработку» и сразу обновляет главную страницу и аналитику. Студент, вошедший под своей ролью, не может открыть `/teacher`.

### Конструктор курсов и тестов

Преподаватель создаёт курс на `/teacher/courses/new`, а затем в редакторе `/teacher/courses/:id` собирает программу:

- добавляет, переименовывает и удаляет модули;
- создаёт уроки двух типов — видеоурок со ссылкой на YouTube, Vimeo или mp4 и текстовый урок с конспектом;
- задаёт короткое описание урока для программы и полный текст материала;
- собирает тест в модальном конструкторе: несколько вопросов, варианты ответов и один правильный ключ в каждом;
- публикует курс или оставляет его черновиком.

Видео и конспект урока показываются студенту на вкладках «Видеолекция» и «Конспект», а тест открывается по кнопке «Тест по модулю» и передаёт `lessonId` в `/quiz`. Конструктор сохраняет вопросы и варианты целиком, заменяя предыдущую версию теста.

API конструктора: `POST /api/teacher/courses`, `GET/PATCH/DELETE /api/teacher/courses/:id`, `POST /api/teacher/courses/:id/modules`, `PATCH/DELETE /api/teacher/modules/:id`, `POST /api/teacher/modules/:id/lessons`, `PATCH/DELETE /api/teacher/lessons/:id`, `GET/PUT /api/teacher/lessons/:id/test`.

## Демонстрационные состояния

- Тест: `/quiz?result=success`, `/quiz?result=fail`
- Домашнее задание: `/homework?state=draft`, `/homework?state=submitted`, `/homework?state=reviewed`

Реальная загрузка файла в прототипе заменена демонстрационным сценарием: сохраняется имя файла и комментарий, а работа проходит статусы «черновик → на проверке → зачтено» в базе.
