// src/stores/courseStore.js
import { reactive } from 'vue'
import { api, apiErrorMessage } from '@/api/client'

const defaultLessons = [
  { id: 1, title: 'История типографики', status: 'done', summary: 'Как письменность стала инструментом дизайна.' },
  { id: 2, title: 'Классификация шрифтов', status: 'done', summary: 'Антиквы, гротески и акцидентные гарнитуры.' },
  { id: 3, title: 'Анатомия буквы', status: 'done', summary: 'Основные элементы знака и оптические компенсации.' },
  { id: 4, title: 'Гарнитуры и настроения', status: 'done', summary: 'Как характер шрифта влияет на сообщение.' },
  { id: 5, title: 'Контраст и масштаб', status: 'done', summary: 'Размер, насыщенность и цвет как инструменты акцента.' },
  { id: 6, title: 'Интервалы и воздух', status: 'done', summary: 'Ритм строк и свободное пространство в макете.' },
  { id: 7, title: 'Иерархия и ритм', status: 'active', summary: 'Как направлять взгляд через размер, насыщенность и интервалы.' },
  { id: 8, title: 'Практика: плакат', status: 'locked', summary: 'Соберите типографический плакат с тремя уровнями иерархии.' },
  { id: 9, title: 'Цвет и акцент', status: 'locked', summary: 'Один акцентный цвет и его роль в композиции.' },
  { id: 10, title: 'Контраст и доступность', status: 'locked', summary: 'Читаемость текста и цветовые ограничения.' },
  { id: 11, title: 'Цветовые системы', status: 'locked', summary: 'Палитры для цифровых и печатных проектов.' },
  { id: 12, title: 'Практика: афиша', status: 'locked', summary: 'Афиша события на основе цветового акцента.' },
  { id: 13, title: 'Модульные сетки', status: 'locked', summary: 'Колонки, модули и пропорции страницы.' },
  { id: 14, title: 'Колонки и поля', status: 'locked', summary: 'Настройка сетки под формат и контент.' },
  { id: 15, title: 'Ритм строк', status: 'locked', summary: 'Интерлиньяж и вертикальный ритм текста.' },
  { id: 16, title: 'Практика: разворот', status: 'locked', summary: 'Журнальный разворот с модульной сеткой.' },
  { id: 17, title: 'Экранная типографика', status: 'locked', summary: 'Шрифты и интервалы для интерфейсов.' },
  { id: 18, title: 'Иерархия в UI', status: 'locked', summary: 'Заголовки, подписи и рабочие тексты в продукте.' },
  { id: 19, title: 'Текстовые стили', status: 'locked', summary: 'Система стилей для цифрового продукта.' },
  { id: 20, title: 'Практика: лендинг', status: 'locked', summary: 'Типографика промостраницы.' },
  { id: 21, title: 'Идея и концепция', status: 'locked', summary: 'Формулировка идеи финального проекта.' },
  { id: 22, title: 'Подготовка макетов', status: 'locked', summary: 'Сборка и проверка финальных макетов.' },
  { id: 23, title: 'Презентация работы', status: 'locked', summary: 'Как рассказать о своём решении.' },
  { id: 24, title: 'Защита проекта', status: 'locked', summary: 'Финальная защита и обратная связь.' }
]

const defaultModules = [
  { id: 1, title: 'Шрифт как инструмент', lessonIds: [1, 2, 3, 4] },
  { id: 2, title: 'Иерархия и ритм', lessonIds: [5, 6, 7, 8] },
  { id: 3, title: 'Цвет в типографике', lessonIds: [9, 10, 11, 12] },
  { id: 4, title: 'Верстка и сетки', lessonIds: [13, 14, 15, 16] },
  { id: 5, title: 'Типографика в интерфейсах', lessonIds: [17, 18, 19, 20] },
  { id: 6, title: 'Финальный проект', lessonIds: [21, 22, 23, 24] }
]

const HOMEWORK_LESSON_ID = 7

// Один общий запрос сохранения: защищает от гонки между «добавить пример»
// и «отправить на проверку», когда пользователь нажимает кнопки быстро.
let homeworkSavePromise = null

// Общий запрос первичной загрузки курса: App.vue и страницы могут вызывать
// init() одновременно и получат один и тот же результат.
let courseInitPromise = null

const emptyHomework = () => ({
  id: null,
  lessonId: HOMEWORK_LESSON_ID,
  status: 'draft',
  fileName: '',
  comment: '',
  teacherComment: '',
  grade: null,
  submittedAt: null
})

const homeworkFromApi = (homework) => ({
  id: homework.id ?? null,
  lessonId: homework.lessonId ?? HOMEWORK_LESSON_ID,
  status: ['pending', 'rework'].includes(homework.status) ? 'draft' : homework.status,
  fileName: homework.fileName || '',
  comment: homework.comment || '',
  teacherComment: homework.teacherComment || '',
  grade: homework.grade ?? null,
  submittedAt: homework.submittedAt ?? null
})

export const courseStore = reactive({
  modules: defaultModules,
  lessons: defaultLessons,
  currentLessonId: 7,
  loaded: false,
  loading: false,
  error: '',
  homework: emptyHomework(),

  // ДИНАМИЧЕСКИЙ подсчет общего количества уроков
  get totalLessons() {
    return this.lessons.length
  },

  // Количество пройденных
  get completedCount() {
    return this.lessons.filter(l => l.status === 'done').length
  },

  // Процент прохождения
  get progressPercent() {
    if (this.totalLessons === 0) return 0
    return Math.round((this.completedCount / this.totalLessons) * 100)
  },

  get currentLesson() {
    return this.lessons.find(l => l.id === this.currentLessonId) || this.lessons[0]
  },

  get currentLessonIndex() {
    return this.lessons.findIndex(l => l.id === this.currentLessonId)
  },

  get currentModule() {
    return this.modules.find(m => m.lessonIds.includes(this.currentLessonId)) || this.modules[0]
  },

  get previousLesson() {
    const index = this.currentLessonIndex
    return index > 0 ? this.lessons[index - 1] : null
  },

  get nextLesson() {
    const index = this.currentLessonIndex
    return index < this.lessons.length - 1 ? this.lessons[index + 1] : null
  },

  moduleLessons(moduleId) {
    const module = this.modules.find(m => m.id === moduleId)
    if (!module) return []
    return module.lessonIds.map(id => this.lessons.find(lesson => lesson.id === id)).filter(Boolean)
  },

  moduleProgress(moduleId) {
    const moduleLessons = this.moduleLessons(moduleId)
    const completed = moduleLessons.filter(l => l.status === 'done').length
    return { completed, total: moduleLessons.length }
  },

  async init() {
    if (this.loaded) return true
    if (courseInitPromise) return courseInitPromise

    this.loading = true

    courseInitPromise = (async () => {
      try {
        const { data } = await api.get('/courses/1')
        this.modules = data.modules
        this.lessons = data.lessons
        this.currentLessonId = data.currentLessonId || this.lessons[0]?.id || 7
        this.error = ''
        await this.loadHomework()
        this.loaded = true
        return true
      } catch (error) {
        this.error = apiErrorMessage(error, 'Не удалось загрузить курс. Показаны демонстрационные данные.')
        return false
      } finally {
        this.loading = false
        courseInitPromise = null
      }
    })()

    return courseInitPromise
  },

  reset() {
    this.modules = defaultModules
    this.lessons = defaultLessons
    this.currentLessonId = 7
    this.loaded = false
    this.error = ''
    this.homework = emptyHomework()
  },

  // Метод выбора урока из списка
  selectLesson(lessonId) {
    const lesson = this.lessons.find(l => l.id === Number(lessonId))
    if (!lesson || lesson.status === 'locked') return false
    this.currentLessonId = lesson.id
    return true
  },

  // Метод завершения урока
  async completeCurrentLesson() {
    const index = this.currentLessonIndex
    if (index === -1) return

    const completedId = this.lessons[index].id
    this.lessons[index].status = 'done'

    const next = this.lessons[index + 1]
    if (next) {
      if (next.status === 'locked') next.status = 'active'
      this.currentLessonId = next.id
    }

    try {
      await api.post(`/lessons/${completedId}/view`)
    } catch (error) {
      this.error = apiErrorMessage(error, 'Не удалось сохранить прогресс урока.')
    }
  },

  // Домашнее задание
  async loadHomework() {
    try {
      const { data } = await api.get(`/lessons/${HOMEWORK_LESSON_ID}/homework`)
      this.homework = homeworkFromApi(data.homework)
    } catch (error) {
      this.error = apiErrorMessage(error, 'Не удалось загрузить домашнее задание.')
    }
  },

  async addHomeworkExample() {
    this.homework.fileName = 'poster_hierarchy.pdf'
    this.homework.comment = 'Я выделила заголовок размером и насыщенностью. Дату и описание объединила повторяющимися интервалами, а оранжевый цвет оставила для главного акцента.'
    return this.saveHomework()
  },

  async saveHomework() {
    if (!this.homework.fileName) return false

    if (homeworkSavePromise) return homeworkSavePromise

    homeworkSavePromise = (async () => {
      try {
        const { data } = await api.post('/homework', {
          lessonId: HOMEWORK_LESSON_ID,
          fileName: this.homework.fileName,
          comment: this.homework.comment
        })
        this.homework = homeworkFromApi(data.homework)
        return true
      } catch (error) {
        this.error = apiErrorMessage(error, 'Не удалось сохранить черновик работы.')
        return false
      } finally {
        homeworkSavePromise = null
      }
    })()

    return homeworkSavePromise
  },

  async submitHomework() {
    if (!this.homework.fileName) return

    if (!this.homework.id) {
      const saved = await this.saveHomework()
      if (!saved) return
    }

    try {
      const { data } = await api.post(`/homework/${this.homework.id}/submit`)
      this.homework = homeworkFromApi(data.homework)
    } catch (error) {
      // Демонстрационный режим: сохраняем состояние локально, если API недоступен.
      this.homework.status = 'submitted'
      this.error = apiErrorMessage(error, 'Не удалось отправить работу на проверку.')
    }
  },

  async showHomeworkReview() {
    if (!this.homework.id) {
      this.homework.status = 'reviewed'
      return
    }

    try {
      const { data } = await api.post(`/homework/${this.homework.id}/review`)
      this.homework = homeworkFromApi(data.homework)
    } catch (error) {
      this.homework.status = 'reviewed'
      this.error = apiErrorMessage(error, 'Не удалось загрузить проверку работы.')
    }
  },

  async resetHomework() {
    if (homeworkSavePromise) await homeworkSavePromise

    if (this.homework.id) {
      try {
        await api.delete(`/homework/${this.homework.id}`)
      } catch {
        // В демонстрационном режиме просто очищаем локальное состояние.
      }
    }
    this.homework = emptyHomework()
  }
})
