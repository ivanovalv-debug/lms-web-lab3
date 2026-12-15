<template>
  <div class="teacher-reviews">
    <header class="page-head">
      <p class="eyebrow">ЛИЧНЫЙ КАБИНЕТ / ПРЕПОДАВАТЕЛЬ</p>
      <div class="head-row">
        <div>
          <h1 class="page-title">Проверка работ</h1>
          <p class="page-sub">Сданные задания, оценки и комментарии студентам.</p>
        </div>
        <router-link to="/teacher/students" class="head-link">Студенты курса ↗</router-link>
      </div>
    </header>

    <div class="filter-bar">
      <div class="tabs" role="tablist" aria-label="Статус работ">
        <button
          v-for="tab in tabs"
          :key="tab.value"
          type="button"
          class="tab"
          :class="{ active: activeStatus === tab.value }"
          @click="setStatus(tab.value)"
        >
          {{ tab.label }}
          <span>{{ countFor(tab.value) }}</span>
        </button>
      </div>

      <label class="search-box">
        <span class="search-icon" aria-hidden="true">⌕</span>
        <input v-model="search" type="search" placeholder="Найти студента или работу" />
      </label>
    </div>

    <div v-if="studentId" class="filter-note">
      <span>Показаны работы одного студента</span>
      <button type="button" @click="clearStudent">Сбросить</button>
    </div>

    <div v-if="teacher.reviewsLoading" class="reviews-card loading-card">
      <div v-for="index in 4" :key="index" class="skeleton-row"></div>
    </div>

    <div v-else-if="filteredWorks.length" class="reviews-card">
      <article v-for="work in filteredWorks" :key="work.id" class="review-row">
        <TeacherWorkThumb :id="work.id" :file-name="work.fileName" />

        <div class="review-main">
          <div class="review-top">
            <h2 class="review-name">{{ work.student.name }}</h2>
            <span class="status-pill" :class="work.status">{{ statusLabel(work.status) }}</span>
          </div>
          <p class="review-email">{{ work.student.email }}</p>
          <p class="review-context">{{ work.course.title }} / {{ work.lesson.title }}</p>
          <p class="review-file">{{ work.fileName }}</p>
        </div>

        <div class="review-meta">
          <p class="review-date">{{ formatRelativeTime(work.submittedAt) }}</p>
          <p v-if="work.grade" class="review-grade">{{ work.grade }}/5</p>
          <p v-else class="review-grade muted">Без оценки</p>
        </div>

        <div class="review-actions">
          <router-link :to="`/teacher/reviews/${work.id}`" class="btn-dark">
            {{ work.status === 'submitted' ? 'Проверить' : 'Открыть' }} <span>↗</span>
          </router-link>
          <button type="button" class="btn-ghost" @click="quickWork = work">Комментарий</button>
        </div>
      </article>
    </div>

    <div v-else class="empty-card">
      <span class="empty-mark">✓</span>
      <div>
        <h2>Здесь пока пусто</h2>
        <p>Работы с выбранным статусом появятся в этом списке.</p>
      </div>
    </div>

    <p v-if="teacher.error" class="page-error">{{ teacher.error }}</p>

    <QuickCommentModal
      v-if="quickWork"
      :work="quickWork"
      @close="quickWork = null"
      @saved="onCommentSaved"
    />

    <Transition name="toast">
      <div v-if="savedToast" class="teacher-toast">Комментарий сохранён</div>
    </Transition>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { teacherStore } from '@/stores/teacherStore'
import { formatRelativeTime } from '@/utils/format'
import TeacherWorkThumb from '@/components/teacher/TeacherWorkThumb.vue'
import QuickCommentModal from '@/components/teacher/QuickCommentModal.vue'

const route = useRoute()
const router = useRouter()
const teacher = teacherStore
const search = ref('')
const quickWork = ref(null)
const savedToast = ref(false)
let toastTimer = null

const validStatuses = ['pending', 'reviewed', 'rework', 'all']
const activeStatus = ref(validStatuses.includes(String(route.query.status)) ? String(route.query.status) : 'pending')
const studentId = computed(() => typeof route.query.student === 'string' ? route.query.student : '')

const tabs = [
  { value: 'pending', label: 'На проверке' },
  { value: 'reviewed', label: 'Проверенные' },
  { value: 'rework', label: 'На доработке' },
  { value: 'all', label: 'Все' }
]

const countFor = (status) => teacher.reviews.counts[status] ?? 0
const statusLabel = (status) => {
  if (status === 'reviewed') return 'ПРОВЕРЕНО'
  if (status === 'rework') return 'НА ДОРАБОТКЕ'
  return 'НА ПРОВЕРКЕ'
}

const filteredWorks = computed(() => {
  const query = search.value.trim().toLowerCase()
  if (!query) return teacher.reviews.items

  return teacher.reviews.items.filter(work => {
    return [
      work.student.name,
      work.student.email,
      work.fileName,
      work.lesson.title,
      work.course.title
    ].some(value => String(value || '').toLowerCase().includes(query))
  })
})

const load = () => teacher.loadReviews(activeStatus.value, studentId.value)

const setStatus = (status) => {
  activeStatus.value = status
  const query = { ...route.query, status }
  if (status === 'pending') delete query.status
  router.replace({ query })
  load()
}

const clearStudent = () => {
  const query = { ...route.query }
  delete query.student
  router.replace({ query })
}

const onCommentSaved = async () => {
  quickWork.value = null
  savedToast.value = true
  await load()
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { savedToast.value = false }, 2600)
}

onMounted(load)

watch(studentId, load)

watch(() => route.query.status, (status) => {
  const next = validStatuses.includes(String(status)) ? String(status) : 'pending'
  if (next !== activeStatus.value) {
    activeStatus.value = next
    load()
  }
})
</script>

<style scoped>
.teacher-reviews {
  width: 100%;
  max-width: 1060px;
  margin: 0 auto;
}

.eyebrow {
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.15em;
  color: var(--color-secondary);
  text-transform: uppercase;
}

.head-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  margin-top: 10px;
}

.page-title {
  font-family: var(--font-display);
  font-size: clamp(27px, 3.2vw, 34px);
  line-height: 1.12;
  letter-spacing: -0.045em;
}

.page-sub {
  margin-top: 7px;
  font-size: 11px;
  color: var(--color-secondary);
}

.head-link {
  flex-shrink: 0;
  font-size: 10px;
  color: var(--color-graphite);
  text-decoration: none;
  border-bottom: 1px solid #C9C4B7;
  padding-bottom: 2px;
}

.filter-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  margin-top: 26px;
}

.tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.tab {
  min-height: 31px;
  padding: 0 11px;
  border: 1px solid transparent;
  border-radius: 99px;
  background: transparent;
  color: var(--color-secondary);
  font: inherit;
  font-size: 10px;
  cursor: pointer;
}

.tab span {
  margin-left: 4px;
  opacity: 0.65;
}

.tab.active {
  background: #FFFFFF;
  border-color: #E4E0D6;
  color: var(--color-graphite);
  font-weight: 600;
}

.search-box {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 230px;
  min-height: 31px;
  padding: 0 11px;
  border: 1px solid #E1DDD2;
  border-radius: 99px;
  background: #FFFFFF;
  box-sizing: border-box;
}

.search-icon {
  color: #97978F;
  font-size: 14px;
  line-height: 1;
}

.search-box input {
  width: 100%;
  border: 0;
  outline: 0;
  background: transparent;
  font: inherit;
  font-size: 10px;
  color: var(--color-graphite);
}

.filter-note {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 12px;
  padding: 9px 12px;
  border-radius: 7px;
  background: #EEE8D7;
  font-size: 10px;
  color: #6B5B35;
}

.filter-note button {
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 10px;
  text-decoration: underline;
  cursor: pointer;
}

.reviews-card {
  margin-top: 18px;
  border: 1px solid #E9E5DB;
  border-radius: 11px;
  background: #FFFFFF;
}

.review-row {
  display: grid;
  grid-template-columns: 58px minmax(0, 1fr) 110px auto;
  align-items: center;
  gap: 14px;
  padding: 13px;
}

.review-row + .review-row {
  border-top: 1px solid #ECE9E0;
}

.review-top {
  display: flex;
  align-items: center;
  gap: 8px;
}

.review-name {
  font-family: var(--font-body);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.2;
}

.review-email {
  margin-top: 2px;
  font-size: 8.5px;
  color: #96968E;
}

.review-context {
  margin-top: 4px;
  font-size: 9px;
  color: var(--color-secondary);
}

.review-file {
  margin-top: 3px;
  font-size: 8px;
  color: #A1A198;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.status-pill {
  min-height: 17px;
  padding: 0 6px;
  display: inline-flex;
  align-items: center;
  border-radius: 3px;
  background: #E8E5DE;
  color: #625F57;
  font-size: 7px;
  font-weight: 700;
  letter-spacing: 0.04em;
  white-space: nowrap;
}

.status-pill.reviewed {
  background: #DCE8D0;
  color: #47613A;
}

.status-pill.rework {
  background: #F6D9C9;
  color: #8C3F22;
}

.review-meta {
  text-align: right;
}

.review-date {
  font-size: 8px;
  color: #999990;
}

.review-grade {
  margin-top: 4px;
  font-family: var(--font-display);
  font-size: 14px;
  font-weight: 500;
}

.review-grade.muted {
  font-family: var(--font-body);
  font-size: 8px;
  color: #A3A39B;
}

.review-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.btn-dark,
.btn-ghost {
  min-height: 28px;
  padding: 0 11px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border-radius: 99px;
  font: inherit;
  font-size: 9px;
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
}

.btn-dark {
  border: 1px solid #222320;
  background: #222320;
  color: #FFFFFF;
}

.btn-ghost {
  border: 1px solid #D8D4C9;
  background: transparent;
  color: #454640;
}

.btn-ghost:hover {
  background: #F7F5EF;
}

.empty-card {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-top: 20px;
  padding: 28px;
  border: 1px solid #ECE9E0;
  border-radius: 11px;
  background: #FFFFFF;
}

.empty-mark {
  width: 38px;
  height: 38px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: #E4E9D3;
  color: #4C563A;
}

.empty-card h2 {
  font-family: var(--font-body);
  font-size: 12px;
  font-weight: 600;
}

.empty-card p {
  margin-top: 3px;
  font-size: 10px;
  color: var(--color-secondary);
}

.loading-card {
  padding: 6px 13px;
}

.skeleton-row {
  height: 54px;
  margin: 8px 0;
  border-radius: 7px;
  background: linear-gradient(90deg, #F4F1EA, #FAF9F5, #F4F1EA);
  background-size: 200% 100%;
  animation: shimmer 1.3s infinite;
}

.page-error {
  margin-top: 18px;
  font-size: 11px;
  color: var(--color-error);
}

.teacher-toast {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 120;
  padding: 13px 18px;
  border-radius: 9px;
  background: #222320;
  color: #FFFFFF;
  font-size: 11px;
}

.toast-enter-active,
.toast-leave-active {
  transition: opacity 0.2s, transform 0.2s;
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(8px);
}

@keyframes shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

@media (max-width: 900px) {
  .review-row {
    grid-template-columns: 58px minmax(0, 1fr) auto;
  }

  .review-meta {
    display: none;
  }
}

@media (max-width: 760px) {
  .head-row,
  .filter-bar {
    align-items: flex-start;
    flex-direction: column;
  }

  .search-box {
    width: 100%;
  }

  .review-row {
    grid-template-columns: 58px minmax(0, 1fr);
  }

  .review-actions {
    grid-column: 2;
    justify-content: flex-start;
  }
}

@media (max-width: 460px) {
  .review-actions {
    flex-wrap: wrap;
  }
}
</style>
