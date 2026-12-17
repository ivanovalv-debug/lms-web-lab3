<!-- src/views/CourseView.vue -->
<template>
  <div class="course-page">
    <div class="course-shell">
      <router-link to="/" class="btn-back">← Каталог курсов</router-link>

      <section class="course-hero">
        <div class="hero-copy">
          <p class="course-label">{{ courseLabel }}</p>
          <h1 class="course-title">{{ course?.title || 'Загрузка курса' }}</h1>
          <p class="course-desc">
            {{ course?.description || 'Загружаем описание и программу курса.' }}
          </p>
          <p class="course-meta">{{ metaLine }}</p>

          <button class="btn-start" :disabled="loading || !course || !store.totalLessons" @click="startLearning">
            {{ startLabel }} ↗
          </button>

          <p class="course-note">{{ priceNote }}</p>

          <p v-if="error" class="course-error">
            {{ error }}
            <button type="button" class="error-retry" @click="loadCourse">Повторить</button>
          </p>
        </div>

        <aside class="course-promo">
          <p class="promo-label">{{ promoLabel }}</p>
          <div class="promo-mark">Aa</div>
          <p class="promo-footer">Учитесь<br>в своём темпе.</p>
        </aside>
      </section>

      <div class="section-divider"></div>

      <section class="learn-section">
        <h2 class="section-title">Что вы научитесь делать</h2>
        <div class="learn-grid">
          <div v-for="(outcome, index) in learningOutcomes" :key="index" class="learn-item">
            <span>{{ String(index + 1).padStart(2, '0') }} /</span>
            <p>{{ outcome }}</p>
          </div>
        </div>
      </section>

      <section class="program-section">
        <div class="program-header">
          <h2 class="section-title">Программа курса</h2>
          <span class="program-progress">{{ progressLabel }}</span>
        </div>

        <p v-if="loading" class="program-state">Загружаем программу курса…</p>
        <p v-else-if="store.modules.length === 0" class="program-state">
          Программа этого курса ещё наполняется. Загляните позже или выберите другой курс в каталоге.
        </p>

        <div v-else class="modules">
          <div
            v-for="module in store.modules"
            :key="module.id"
            class="module"
          >
            <button class="module-head" @click="toggleModule(module.id)">
              <span class="module-number">{{ String(module.id).padStart(2, '0') }}</span>
              <span class="module-title">{{ module.title }}</span>
              <span class="module-count">
                {{ store.moduleProgress(module.id).completed }} / {{ store.moduleProgress(module.id).total }}
              </span>
              <span class="module-chevron" :class="{ open: isModuleOpen(module.id) }">⌄</span>
            </button>

            <ul v-show="isModuleOpen(module.id)" class="module-lessons">
              <li
                v-for="lesson in store.moduleLessons(module.id)"
                :key="lesson.id"
                class="module-lesson"
                :class="{
                  done: lesson.status === 'done',
                  active: lesson.status === 'active',
                  locked: lesson.status === 'locked',
                  current: lesson.id === store.currentLessonId
                }"
              >
                <button
                  class="lesson-button"
                  :disabled="lesson.status === 'locked'"
                  @click="openLesson(lesson.id)"
                >
                  <span class="lesson-status">
                    {{ lesson.status === 'done' ? '✓' : lesson.status === 'locked' ? '🔒' : '→' }}
                  </span>
                  <span class="lesson-name">{{ lesson.id }}. {{ lesson.title }}</span>
                </button>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api, apiErrorMessage } from '@/api/client'
import { courseStore } from '@/stores/courseStore'
import { authStore } from '@/stores/authStore'

const route = useRoute()
const router = useRouter()
const store = courseStore
const auth = authStore

const course = ref(null)
const loading = ref(true)
const error = ref('')
const openModules = ref([])

const DEFAULT_OUTCOMES = [
  'Выбирать шрифты под задачу и характер проекта',
  'Управлять вниманием через иерархию и контраст',
  'Собирать макеты с ритмом и ясной структурой'
]

// Краткие результаты обучения для курсов каталога. Для остальных курсов
// остаётся вводная программа школы типографики.
const COURSE_OUTCOMES = {
  'UI/UX-дизайн и дизайн-системы': [
    'Исследовать пользователей и находить сценарии',
    'Проектировать экраны и кликабельные прототипы',
    'Собирать дизайн-систему и передавать её в разработку'
  ],
  'Проектирование БД PostgreSQL': [
    'Проектировать схему без дублей и ошибок',
    'Писать запросы с JOIN, CTE и агрегатами',
    'Ускорять выборки индексами и планами'
  ],
  'Python для анализа данных': [
    'Собирать, чистить и объединять данные',
    'Считать метрики и сводные таблицы в pandas',
    'Показывать выводы на понятных графиках'
  ]
}

const learningOutcomes = computed(() => COURSE_OUTCOMES[course.value?.title] || DEFAULT_OUTCOMES)

const formatPrice = (price) => `${new Intl.NumberFormat('ru-RU').format(price)} ₽`

const courseLabel = computed(() => {
  const id = Number(course.value?.id || route.params.id)
  const number = Number.isFinite(id) && id > 0 ? String(id).padStart(2, '0') : '—'
  return `КУРС / ${number}`
})

const promoLabel = computed(() => {
  const title = course.value?.title || 'Курс'
  return `${title.toUpperCase()} / ${courseLabel.value.split('/')[1]?.trim() || '—'}`
})

const metaLine = computed(() => {
  if (!course.value) return 'Программа и практика с обратной связью'
  const modules = store.modules.length
  const lessons = store.lessons.length
  const parts = [
    `${modules} ${plural(modules, 'модуль', 'модуля', 'модулей')}`,
    `${lessons} ${plural(lessons, 'урок', 'урока', 'уроков')}`,
    'Практика с обратной связью'
  ]
  return parts.join(' / ')
})

const priceNote = computed(() => {
  if (!course.value) return ''
  const price = Number(course.value.price || 0)
  return price > 0 ? `${formatPrice(price)} · Доступ после записи` : 'Вводный курс · Бесплатный доступ'
})

const progressLabel = computed(() => {
  if (loading.value) return 'Загрузка…'
  if (store.totalLessons === 0) return 'Программа готовится'
  return `${store.completedCount} из ${store.totalLessons} уроков пройдено`
})

const startLabel = computed(() => {
  if (!auth.isAuthenticated) return 'Начать учиться'
  return store.completedCount > 0 ? 'Продолжить изучение' : 'Начать учиться'
})

const plural = (number, one, few, many) => {
  const mod10 = number % 10
  const mod100 = number % 100
  if (mod10 === 1 && mod100 !== 11) return one
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few
  return many
}

const loadCourse = async () => {
  loading.value = true
  error.value = ''
  try {
    let courseId = Number(route.params.id)
    if (!Number.isFinite(courseId) || courseId <= 0) {
      const { data } = await api.get('/courses')
      const first = Array.isArray(data.courses) ? data.courses[0] : null
      if (!first) {
        course.value = null
        store.modules = []
        store.lessons = []
        store.currentLessonId = null
        store.error = ''
        return
      }
      courseId = first.id
    }

    const { data } = await api.get(`/courses/${courseId}`)
    course.value = data.course || null
    store.modules = Array.isArray(data.modules) ? data.modules : []
    store.lessons = Array.isArray(data.lessons) ? data.lessons : []
    store.currentLessonId = data.currentLessonId ?? store.lessons[0]?.id ?? null
    store.loaded = true
    store.error = ''
    openModules.value = store.modules.slice(0, 2).map(module => module.id)
  } catch (requestError) {
    error.value = apiErrorMessage(requestError, 'Не удалось загрузить курс. Попробуйте ещё раз.')
    course.value = null
    store.modules = []
    store.lessons = []
    store.currentLessonId = null
  } finally {
    loading.value = false
  }
}

const isModuleOpen = (moduleId) => openModules.value.includes(moduleId)

const toggleModule = (moduleId) => {
  if (isModuleOpen(moduleId)) {
    openModules.value = openModules.value.filter(id => id !== moduleId)
  } else {
    openModules.value = [...openModules.value, moduleId]
  }
}

const storeActiveLesson = () => {
  const active = store.lessons.find(lesson => lesson.status === 'active')
  if (active) store.currentLessonId = active.id
}

const startLearning = () => {
  if (!store.totalLessons) return
  if (!auth.isAuthenticated) {
    router.push({ path: '/auth/login', query: { redirect: '/lesson' } })
    return
  }

  storeActiveLesson()
  router.push('/lesson')
}

const openLesson = (lessonId) => {
  if (!auth.isAuthenticated) {
    router.push({ path: '/auth/login', query: { redirect: `/lesson?lesson=${lessonId}` } })
    return
  }

  if (store.selectLesson(lessonId)) {
    router.push({ path: '/lesson', query: { lesson: lessonId } })
  }
}

watch(() => route.params.id, (value, previous) => {
  if (value !== previous) loadCourse()
})

onMounted(loadCourse)
</script>

<style scoped>
.course-page {
  background: var(--color-paper);
  padding: 22px 5vw 30px;
}

.course-shell {
  max-width: 1024px;
  margin: 0 auto;
}

.btn-back {
  background: none;
  border: none;
  color: var(--color-secondary);
  font-size: 14px;
  text-decoration: none;
  padding: 0;
  display: inline-flex;
  margin-bottom: 22px;
  transition: color 0.2s;
}

.btn-back:hover { color: var(--color-graphite); }

.course-hero {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 328px;
  gap: 32px;
  align-items: stretch;
}

.hero-copy { padding-top: 6px; }

.course-label {
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--color-secondary);
  margin: 0 0 20px;
}

.course-title {
  font-family: var(--font-display);
  font-size: 54px;
  font-weight: 500;
  line-height: 1.08;
  letter-spacing: -0.03em;
  margin: 0 0 20px;
}

.course-desc {
  font-size: 16px;
  line-height: 1.55;
  color: var(--color-secondary);
  max-width: 560px;
  margin: 0 0 16px;
}

.course-meta {
  font-size: 14px;
  color: var(--color-graphite);
  margin: 0 0 26px;
}

.btn-start {
  background: var(--color-accent);
  color: white;
  border: none;
  border-radius: 4px;
  padding: 13px 24px;
  min-width: 260px;
  font-family: var(--font-body);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s;
}

.btn-start:hover { background: var(--color-accent-hover); }
.btn-start:disabled { opacity: 0.55; cursor: not-allowed; }

.course-error {
  margin: 16px 0 0;
  padding: 12px 14px;
  border: 1px solid #E5BDB3;
  border-radius: 4px;
  background: #FBEDE9;
  font-size: 13px;
  line-height: 1.5;
  color: var(--color-graphite);
}

.error-retry {
  margin-left: 10px;
  border: none;
  background: none;
  color: var(--color-accent);
  font-family: var(--font-body);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  text-decoration: underline;
}

.program-state {
  margin: 0;
  padding: 20px 22px;
  background: white;
  border-radius: 4px;
  color: var(--color-secondary);
  font-size: 14px;
  line-height: 1.6;
}

.course-note {
  font-size: 12px;
  color: var(--color-secondary);
  margin: 14px 0 0;
}

.course-promo {
  background: var(--color-sage);
  border-radius: 4px;
  padding: 26px 28px;
  min-height: 330px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.promo-label {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--color-graphite);
  margin: 0;
}

.promo-mark {
  font-family: var(--font-display);
  font-size: 120px;
  line-height: 1;
  color: var(--color-graphite);
  margin: auto 0;
}

.promo-footer {
  font-size: 18px;
  font-weight: 600;
  line-height: 1.3;
  color: var(--color-graphite);
  margin: 0;
}

.section-divider {
  height: 1px;
  background: #E5E2DA;
  margin: 34px 0 28px;
}

.section-title {
  font-family: var(--font-display);
  font-size: 26px;
  font-weight: 500;
  letter-spacing: -0.02em;
  margin: 0 0 24px;
}

.learn-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 32px;
}

.learn-item {
  display: flex;
  gap: 10px;
  font-size: 14px;
  line-height: 1.5;
}

.learn-item span {
  color: var(--color-secondary);
  white-space: nowrap;
}

.learn-item p { margin: 0; }

.program-section {
  margin-top: 38px;
  border-top: 1px solid #E5E2DA;
  padding-top: 30px;
}

.program-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 18px;
}

.program-header .section-title { margin-bottom: 0; }

.program-progress {
  font-size: 12px;
  color: var(--color-secondary);
}

.modules {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.module {
  background: white;
  border-radius: 4px;
  overflow: hidden;
}

.module-head {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px 20px;
  border: none;
  background: transparent;
  color: var(--color-graphite);
  font-family: var(--font-body);
  text-align: left;
  cursor: pointer;
}

.module-head:hover { background: #FAF8F3; }

.module-number {
  font-size: 12px;
  color: var(--color-secondary);
  width: 24px;
}

.module-title {
  flex: 1;
  font-size: 15px;
  font-weight: 600;
}

.module-count {
  font-size: 12px;
  color: var(--color-secondary);
}

.module-chevron {
  font-size: 16px;
  color: var(--color-secondary);
  transition: transform 0.2s;
}

.module-chevron.open { transform: rotate(180deg); }

.module-lessons {
  list-style: none;
  margin: 0;
  padding: 0 20px 12px 60px;
}

.module-lesson { margin: 0; }

.lesson-button {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 10px;
  border: none;
  border-radius: 3px;
  background: transparent;
  color: var(--color-graphite);
  font-family: var(--font-body);
  font-size: 14px;
  text-align: left;
  cursor: pointer;
}

.lesson-button:hover { background: #F7F5F0; }

.lesson-status {
  width: 18px;
  font-size: 11px;
  color: var(--color-secondary);
}

.module-lesson.done .lesson-name { color: var(--color-graphite); }
.module-lesson.active { background: var(--color-sage); }
.module-lesson.active .lesson-button { font-weight: 600; }
.module-lesson.current { background: var(--color-sage); }
.module-lesson.locked .lesson-button { opacity: 0.45; cursor: not-allowed; }
.module-lesson.locked .lesson-button:hover { background: transparent; }

@media (max-width: 900px) {
  .course-hero { grid-template-columns: minmax(0, 1fr); }
  .hero-copy, .course-promo { min-width: 0; }
  .course-promo { min-height: 260px; order: -1; }
  .learn-grid { grid-template-columns: 1fr; gap: 18px; }
}

@media (max-width: 640px) {
  .course-page { padding: 20px 20px 28px; }
  .course-title { font-size: 34px; overflow-wrap: break-word; }
  .btn-start { width: 100%; min-width: 0; }
  .promo-mark { font-size: 84px; }
  .program-header { flex-direction: column; gap: 8px; }
  .module-lessons { padding-left: 24px; }
}
</style>
