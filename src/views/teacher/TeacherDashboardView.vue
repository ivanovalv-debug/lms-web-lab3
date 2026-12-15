<template>
  <div class="teacher-dashboard">
    <header class="page-head">
      <p class="eyebrow">ЛИЧНЫЙ КАБИНЕТ / ПРЕПОДАВАТЕЛЬ</p>
      <h1 class="page-title">{{ greeting }}, преподаватель!</h1>
    </header>

    <section class="stats-grid" aria-label="Сводка">
      <article class="stat-card stat-white">
        <div class="stat-top">
          <span class="stat-label">Новых работ</span>
          <span class="stat-dot" aria-hidden="true"></span>
        </div>
        <strong class="stat-value">{{ teacher.dashboard.pendingCount }}</strong>
        <span class="stat-foot">Ожидают проверки</span>
      </article>

      <article class="stat-card stat-sage">
        <span class="stat-label">Активных студентов</span>
        <strong class="stat-value">{{ teacher.dashboard.activeStudents }}</strong>
        <span class="stat-foot">На ваших курсах</span>
      </article>

      <article class="stat-card stat-lavender">
        <span class="stat-label">Средний балл</span>
        <strong class="stat-value">
          {{ averageGrade }}<small v-if="averageGrade">/5</small>
        </strong>
        <span class="stat-foot">По проверенным работам</span>
      </article>
    </section>

    <section class="quick-actions" aria-label="Быстрые действия">
      <router-link to="/teacher/courses/new" class="quick-action quick-action-dark">
        <span class="quick-action-kicker">КОНСТРУКТОР</span>
        <strong>Создать курс</strong>
        <small>Модули, уроки, видео и тексты</small>
        <span class="quick-action-arrow">+</span>
      </router-link>

      <router-link to="/teacher/courses" class="quick-action">
        <span class="quick-action-kicker">ПРОГРАММА</span>
        <strong>Собрать тест</strong>
        <small>Вопросы, варианты и правильные ключи</small>
        <span class="quick-action-arrow">↗</span>
      </router-link>

      <router-link to="/teacher/reviews" class="quick-action">
        <span class="quick-action-kicker">ПРОВЕРКА</span>
        <strong>Проверить работы</strong>
        <small>{{ teacher.dashboard.pendingCount }} работ ждут оценки</small>
        <span class="quick-action-arrow">↗</span>
      </router-link>
    </section>

    <section class="section-block">
      <div class="section-head">
        <h2 class="section-title">Ожидают проверки</h2>
        <router-link v-if="teacher.dashboard.pendingCount" to="/teacher/reviews" class="section-link">
          {{ shownWorks }} из {{ teacher.dashboard.pendingCount }} работ
        </router-link>
      </div>

      <div v-if="teacher.dashboardLoading && !teacher.dashboardLoaded" class="works-card loading-card">
        <div v-for="index in 3" :key="index" class="skeleton-row"></div>
      </div>

      <div v-else-if="visibleWorks.length" class="works-card">
        <article v-for="work in visibleWorks" :key="work.id" class="work-row">
          <TeacherWorkThumb :id="work.id" :file-name="work.fileName" />

          <div class="work-info">
            <h3 class="work-student">{{ work.student.name }}</h3>
            <p class="work-context">
              {{ work.course.title }} / {{ work.lesson.title }}
            </p>
            <p class="work-time">{{ formatRelativeTime(work.submittedAt) }}</p>
          </div>

          <div class="work-actions">
            <router-link :to="`/teacher/reviews/${work.id}`" class="btn-dark">
              Открыть работу <span>↗</span>
            </router-link>
            <button type="button" class="btn-ghost" @click="quickWork = work">
              Быстрый комментарий
            </button>
          </div>
        </article>
      </div>

      <div v-else class="empty-card">
        <span class="empty-mark">✓</span>
        <div>
          <h3>Все работы проверены</h3>
          <p>Новые сданные задания появятся здесь автоматически.</p>
        </div>
      </div>
    </section>

    <section class="section-block activity-section">
      <div class="section-head">
        <h2 class="section-title">Последняя активность</h2>
      </div>

      <div v-if="activity.length" class="activity-card">
        <p class="activity-day">сегодня</p>
        <ul class="activity-list">
          <li v-for="item in activity" :key="item.id" class="activity-item">
            <span class="activity-dot" :class="`dot-${item.kind}`" aria-hidden="true"></span>
            <div class="activity-text">
              <p>
                <strong>{{ item.studentName }}</strong>
                {{ item.text }}
              </p>
              <span>{{ item.lessonTitle }}</span>
            </div>
            <time class="activity-time" :datetime="item.happenedAt">
              {{ formatRelativeTime(item.happenedAt) }}
            </time>
          </li>
        </ul>
      </div>

      <div v-else class="empty-card">
        <span class="empty-mark">·</span>
        <div>
          <h3>Активность появится здесь</h3>
          <p>Как только студенты начнут проходить уроки и сдавать работы.</p>
        </div>
      </div>
    </section>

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
import { computed, onMounted, ref } from 'vue'
import { teacherStore } from '@/stores/teacherStore'
import { formatRelativeTime, greetingByTime } from '@/utils/format'
import TeacherWorkThumb from '@/components/teacher/TeacherWorkThumb.vue'
import QuickCommentModal from '@/components/teacher/QuickCommentModal.vue'

const teacher = teacherStore
const quickWork = ref(null)
const savedToast = ref(false)
let toastTimer = null

const greeting = greetingByTime()
const averageGrade = computed(() => teacher.dashboard.averageGrade || 0)
const visibleWorks = computed(() => teacher.dashboard.pendingWorks.slice(0, 3))
const shownWorks = computed(() => Math.min(visibleWorks.value.length, teacher.dashboard.pendingCount))
const activity = computed(() => teacher.dashboard.activity.slice(0, 6))

const onCommentSaved = async () => {
  quickWork.value = null
  savedToast.value = true
  await teacher.loadDashboard()
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { savedToast.value = false }, 2600)
}

onMounted(() => {
  teacher.loadDashboard()
})
</script>

<style scoped>
.teacher-dashboard {
  width: 100%;
  max-width: 1060px;
  margin: 0 auto;
}

.page-head {
  margin-bottom: 25px;
}

.eyebrow {
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.15em;
  color: var(--color-secondary);
  text-transform: uppercase;
}

.page-title {
  margin-top: 10px;
  font-family: var(--font-display);
  font-size: clamp(27px, 3.2vw, 34px);
  line-height: 1.12;
  letter-spacing: -0.045em;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 13px;
}

.stat-card {
  min-height: 115px;
  padding: 16px 17px 14px;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
}

.stat-white {
  background: #FFFFFF;
  border: 1px solid #ECE9E0;
}

.stat-sage {
  background: #E5E9D6;
}

.stat-lavender {
  background: #EEE4F7;
}

.stat-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.stat-label {
  font-size: 11px;
  color: #5C5E59;
}

.stat-dot {
  width: 7px;
  height: 7px;
  margin-top: 2px;
  border-radius: 50%;
  background: var(--color-accent);
}

.stat-value {
  margin-top: auto;
  font-family: var(--font-display);
  font-size: 28px;
  line-height: 1;
  font-weight: 500;
  letter-spacing: -0.05em;
}

.stat-value small {
  font-family: var(--font-body);
  font-size: 14px;
  font-weight: 500;
  letter-spacing: 0;
}

.stat-foot {
  margin-top: 8px;
  font-size: 9px;
  color: #6D6E69;
}

.quick-actions {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin-top: 14px;
}

.quick-action {
  position: relative;
  min-height: 92px;
  padding: 14px 17px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  border: 1px solid #E5E1D6;
  border-radius: 10px;
  background: #FFFFFF;
  color: var(--color-graphite);
  text-decoration: none;
  transition: transform 0.18s, border-color 0.18s;
}

.quick-action:hover {
  transform: translateY(-1px);
  border-color: #CFC9B8;
}

.quick-action-dark {
  border-color: #222320;
  background: #222320;
  color: #FFFFFF;
}

.quick-action-kicker {
  font-size: 7px;
  font-weight: 600;
  letter-spacing: 0.13em;
  color: var(--color-secondary);
}

.quick-action-dark .quick-action-kicker,
.quick-action-dark small {
  color: #A9AAA3;
}

.quick-action strong {
  font-family: var(--font-display);
  font-size: 16px;
  font-weight: 500;
  letter-spacing: -0.035em;
}

.quick-action small {
  max-width: 170px;
  font-size: 8.5px;
  line-height: 1.4;
  color: #8C8D86;
}

.quick-action-arrow {
  position: absolute;
  top: 13px;
  right: 15px;
  font-size: 13px;
  color: #9A9B93;
}

.quick-action-dark .quick-action-arrow {
  color: #FFFFFF;
}

.section-block {
  margin-top: 34px;
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 11px;
}

.section-title {
  font-family: var(--font-display);
  font-size: 18px;
  font-weight: 500;
  letter-spacing: -0.04em;
}

.section-link {
  min-height: 25px;
  padding: 0 10px;
  display: inline-flex;
  align-items: center;
  border-radius: 4px;
  background: #E4E9D3;
  color: #4C563A;
  font-size: 9px;
  text-decoration: none;
}

.section-link:hover {
  background: #D8DFC4;
}

.works-card,
.activity-card {
  border: 1px solid #ECE9E0;
  border-radius: 11px;
  background: #FFFFFF;
}

.work-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 13px;
}

.work-row + .work-row {
  border-top: 1px solid #ECE9E0;
}

.work-info {
  flex: 1;
  min-width: 0;
}

.work-student {
  font-family: var(--font-body);
  font-size: 12px;
  line-height: 1.2;
  font-weight: 600;
}

.work-context {
  margin-top: 3px;
  font-size: 9px;
  color: var(--color-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.work-time {
  margin-top: 3px;
  font-size: 8px;
  color: #999990;
}

.work-actions {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-shrink: 0;
}

.btn-dark,
.btn-ghost {
  min-height: 28px;
  padding: 0 11px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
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

.btn-dark span {
  font-size: 10px;
}

.btn-dark:hover {
  background: #3A3B36;
}

.btn-ghost {
  border: 1px solid #D8D4C9;
  background: transparent;
  color: #454640;
}

.btn-ghost:hover {
  background: #F7F5EF;
}

.activity-section {
  margin-top: 32px;
}

.activity-card {
  padding: 14px 15px 8px;
}

.activity-day {
  margin-bottom: 4px;
  font-size: 9px;
  color: #9A9A92;
}

.activity-list {
  list-style: none;
}

.activity-item {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  padding: 10px 0;
}

.activity-item + .activity-item {
  border-top: 1px solid #F0EDE5;
}

.activity-dot {
  width: 5px;
  height: 5px;
  margin-top: 5px;
  border-radius: 50%;
  background: var(--color-accent);
  flex-shrink: 0;
}

.dot-lesson {
  background: #9BAA7A;
}

.dot-homework {
  background: var(--color-accent);
}

.activity-text {
  flex: 1;
  min-width: 0;
}

.activity-text p {
  font-size: 10px;
  line-height: 1.35;
}

.activity-text strong {
  font-weight: 600;
}

.activity-text span {
  display: block;
  margin-top: 2px;
  font-size: 8.5px;
  color: #96968E;
}

.activity-time {
  font-size: 8px;
  color: #9A9A92;
  white-space: nowrap;
  padding-top: 1px;
}

.empty-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 24px;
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
  font-size: 16px;
}

.empty-card h3 {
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
  height: 44px;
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
  box-shadow: 0 16px 40px rgba(28, 27, 23, 0.2);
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
  .work-row {
    flex-wrap: wrap;
  }

  .work-actions {
    width: 100%;
    padding-left: 70px;
  }
}

@media (max-width: 720px) {
  .stats-grid,
  .quick-actions {
    grid-template-columns: 1fr;
  }

  .stat-card {
    min-height: 100px;
  }

  .work-row {
    align-items: flex-start;
  }

  .work-actions {
    padding-left: 0;
  }
}

@media (max-width: 420px) {
  .work-actions {
    flex-direction: column;
    align-items: stretch;
  }

  .btn-dark,
  .btn-ghost {
    justify-content: center;
  }
}
</style>
