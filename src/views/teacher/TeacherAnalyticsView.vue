<template>
  <div class="teacher-analytics">
    <header class="page-head">
      <p class="eyebrow">ЛИЧНЫЙ КАБИНЕТ / ПРЕПОДАВАТЕЛЬ</p>
      <div class="head-row">
        <div>
          <h1 class="page-title">Аналитика</h1>
          <p class="page-sub">Как проходит группа: активность, прогресс и результаты проверок.</p>
        </div>
        <router-link to="/teacher/students" class="head-link">Все студенты ↗</router-link>
      </div>
    </header>

    <div class="toolbar">
      <label class="select-wrap">
        <span>Курс</span>
        <select v-model="courseId" @change="changeCourse">
          <option v-for="course in teacher.analytics.courses" :key="course.id" :value="course.id">
            {{ course.title }} · {{ course.studentsCount }}
          </option>
        </select>
      </label>
      <span class="period-label">Последние 7 дней</span>
    </div>

    <section class="metrics-grid">
      <article class="metric-card metric-dark">
        <span>Студентов на курсе</span>
        <strong>{{ metrics.students }}</strong>
        <small>Активная группа</small>
      </article>
      <article class="metric-card">
        <span>Средний прогресс</span>
        <strong>{{ metrics.averageProgress }}%</strong>
        <small>По всем урокам</small>
      </article>
      <article class="metric-card">
        <span>Средний балл</span>
        <strong>{{ metrics.averageGrade || '—' }}</strong>
        <small>По проверенным работам</small>
      </article>
      <article class="metric-card metric-lavender">
        <span>Завершили курс</span>
        <strong>{{ metrics.completionRate }}%</strong>
        <small>Прошли все 24 урока</small>
      </article>
    </section>

    <div v-if="teacher.analyticsLoading" class="loading-grid">
      <div class="skeleton-card"></div>
      <div class="skeleton-card"></div>
    </div>

    <template v-else>
      <div class="charts-grid">
        <section class="chart-card activity-chart-card">
          <div class="chart-head">
            <div>
              <h2>Активность группы</h2>
              <p>Сданные работы и просмотренные уроки</p>
            </div>
            <span class="chart-total">{{ totalActivity }} действий</span>
          </div>

          <div class="bar-chart" aria-label="Активность по дням">
            <div v-for="day in teacher.analytics.activity" :key="day.key" class="bar-column">
              <span class="bar-value">{{ day.count || '' }}</span>
              <div class="bar-track">
                <div class="bar-fill" :style="{ height: barHeight(day.count) }"></div>
              </div>
              <span class="bar-label">{{ day.label }}</span>
              <span class="bar-weekday">{{ day.weekday }}</span>
            </div>
          </div>
        </section>

        <section class="chart-card">
          <div class="chart-head">
            <div>
              <h2>Распределение оценок</h2>
              <p>Проверенные работы</p>
            </div>
          </div>

          <div class="distribution-list">
            <div v-for="item in distribution" :key="item.grade" class="distribution-row">
              <span class="distribution-grade">{{ item.grade }}</span>
              <div class="distribution-track">
                <span :style="{ width: distributionWidth(item.count) }"></span>
              </div>
              <strong>{{ item.count }}</strong>
            </div>
          </div>

          <div class="pending-note">
            <span class="pending-dot"></span>
            <p><strong>{{ metrics.pending }}</strong> работ ждут проверки</p>
            <router-link to="/teacher/reviews">Перейти ↗</router-link>
          </div>
        </section>
      </div>

      <section class="top-card">
        <div class="chart-head">
          <div>
            <h2>Студенты с лучшим прогрессом</h2>
            <p>Пятёрка по прохождению курса</p>
          </div>
          <router-link to="/teacher/students" class="top-link">Смотреть всех ↗</router-link>
        </div>

        <div class="top-list">
          <article v-for="(student, index) in topStudents" :key="student.id" class="top-row">
            <span class="top-index">{{ String(index + 1).padStart(2, '0') }}</span>
            <span class="top-avatar">{{ initials(student.name) }}</span>
            <div class="top-info">
              <strong>{{ student.name }}</strong>
              <small>{{ student.email }}</small>
            </div>
            <div class="top-progress">
              <div class="progress-line">
                <span :style="{ width: `${student.progress}%` }"></span>
              </div>
              <small>{{ student.progress }}% · {{ student.viewed }}/{{ student.totalLessons }}</small>
            </div>
            <span class="top-grade">{{ student.averageGrade || '—' }}</span>
          </article>
        </div>
      </section>
    </template>

    <p v-if="teacher.error" class="page-error">{{ teacher.error }}</p>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { teacherStore } from '@/stores/teacherStore'
import { initials } from '@/utils/format'

const teacher = teacherStore
const courseId = ref(null)

const metrics = computed(() => teacher.analytics.metrics)
const distribution = computed(() => teacher.analytics.distribution)
const topStudents = computed(() => teacher.analytics.topStudents)

const totalActivity = computed(() =>
  teacher.analytics.activity.reduce((sum, day) => sum + day.count, 0)
)

const maxActivity = computed(() =>
  Math.max(1, ...teacher.analytics.activity.map(day => day.count))
)

const maxDistribution = computed(() =>
  Math.max(1, ...distribution.value.map(item => item.count))
)

const barHeight = (count) => {
  if (!count) return '3px'
  return `${Math.max(10, Math.round((count / maxActivity.value) * 100))}%`
}

const distributionWidth = (count) => {
  if (!count) return '0%'
  return `${Math.max(6, Math.round((count / maxDistribution.value) * 100))}%`
}

const changeCourse = () => teacher.loadAnalytics(courseId.value)

onMounted(async () => {
  await teacher.loadAnalytics()
  courseId.value = teacher.analytics.selectedCourseId
})
</script>

<style scoped>
.teacher-analytics {
  width: 100%;
  max-width: 1120px;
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

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 21px;
}

.select-wrap {
  display: flex;
  align-items: center;
  gap: 9px;
  font-size: 9px;
  color: var(--color-secondary);
}

.select-wrap select {
  min-height: 31px;
  padding: 0 28px 0 10px;
  border: 1px solid #E1DDD2;
  border-radius: 99px;
  background: #FFFFFF;
  color: var(--color-graphite);
  font: inherit;
  font-size: 10px;
  cursor: pointer;
}

.period-label {
  font-size: 9px;
  color: #999990;
}

.metrics-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  margin-top: 14px;
}

.metric-card {
  min-height: 105px;
  padding: 15px;
  border: 1px solid #E9E5DB;
  border-radius: 10px;
  background: #FFFFFF;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
}

.metric-dark {
  background: #222320;
  border-color: #222320;
  color: #FFFFFF;
}

.metric-lavender {
  background: #EEE4F7;
  border-color: #E7DDF2;
}

.metric-card span {
  font-size: 9px;
  color: var(--color-secondary);
}

.metric-dark span,
.metric-dark small {
  color: #B9BAB4;
}

.metric-card strong {
  margin-top: auto;
  font-family: var(--font-display);
  font-size: 25px;
  font-weight: 500;
  letter-spacing: -0.05em;
}

.metric-card small {
  margin-top: 6px;
  font-size: 7.5px;
  color: #999990;
}

.charts-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(280px, 0.8fr);
  gap: 14px;
  margin-top: 14px;
}

.chart-card,
.top-card {
  border: 1px solid #E9E5DB;
  border-radius: 11px;
  background: #FFFFFF;
}

.chart-card {
  padding: 17px;
}

.chart-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18px;
}

.chart-head h2 {
  font-family: var(--font-body);
  font-size: 11px;
  font-weight: 600;
}

.chart-head p {
  margin-top: 3px;
  font-size: 8px;
  color: #999990;
}

.chart-total {
  font-size: 8px;
  color: #999990;
  white-space: nowrap;
}

.bar-chart {
  height: 174px;
  display: flex;
  align-items: flex-end;
  gap: 9px;
  margin-top: 21px;
  padding: 0 3px;
}

.bar-column {
  flex: 1;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  gap: 3px;
}

.bar-value {
  font-size: 7px;
  color: #999990;
  min-height: 9px;
}

.bar-track {
  width: 100%;
  height: 124px;
  display: flex;
  align-items: flex-end;
  border-radius: 3px 3px 0 0;
  background: #F5F2EB;
  overflow: hidden;
}

.bar-fill {
  width: 100%;
  min-height: 3px;
  border-radius: 3px 3px 0 0;
  background: #C6CBAD;
  transition: height 0.35s ease;
}

.bar-column:nth-child(6) .bar-fill,
.bar-column:nth-child(7) .bar-fill {
  background: #F1B79E;
}

.bar-label {
  font-size: 7.5px;
  color: #6B6C65;
}

.bar-weekday {
  font-size: 6.5px;
  color: #A3A39B;
}

.distribution-list {
  display: flex;
  flex-direction: column;
  gap: 11px;
  margin-top: 21px;
}

.distribution-row {
  display: flex;
  align-items: center;
  gap: 9px;
}

.distribution-grade {
  width: 13px;
  font-size: 9px;
  font-weight: 600;
}

.distribution-track {
  flex: 1;
  height: 7px;
  border-radius: 99px;
  background: #F3F0E9;
  overflow: hidden;
}

.distribution-track span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: #C6CBAD;
}

.distribution-row strong {
  width: 22px;
  font-size: 9px;
  font-weight: 600;
  text-align: right;
}

.pending-note {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-top: 17px;
  padding-top: 12px;
  border-top: 1px solid #ECE9E0;
  font-size: 8.5px;
}

.pending-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--color-accent);
}

.pending-note p {
  flex: 1;
  color: #777870;
}

.pending-note strong {
  color: var(--color-graphite);
}

.pending-note a {
  color: var(--color-secondary);
  text-decoration: none;
}

.top-card {
  margin-top: 14px;
  padding: 17px;
}

.top-link {
  font-size: 8px;
  color: var(--color-secondary);
  text-decoration: none;
  white-space: nowrap;
}

.top-list {
  margin-top: 8px;
}

.top-row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 47px;
}

.top-row + .top-row {
  border-top: 1px solid #F0EDE5;
}

.top-index {
  width: 20px;
  font-size: 8px;
  color: #A3A39B;
}

.top-avatar {
  width: 27px;
  height: 27px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: linear-gradient(135deg, #E4D4C9, #B9C7A5);
  font-size: 7.5px;
  font-weight: 700;
  color: #48433B;
  flex-shrink: 0;
}

.top-info {
  min-width: 150px;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.top-info strong {
  font-size: 9.5px;
  font-weight: 600;
}

.top-info small {
  font-size: 7.5px;
  color: #999990;
}

.top-progress {
  width: 150px;
  flex-shrink: 0;
}

.progress-line {
  width: 100%;
  height: 4px;
  border-radius: 99px;
  background: #ECE9E0;
  overflow: hidden;
}

.progress-line span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: #AAB690;
}

.top-progress small {
  display: block;
  margin-top: 4px;
  font-size: 7px;
  color: #999990;
}

.top-grade {
  width: 26px;
  text-align: right;
  font-family: var(--font-display);
  font-size: 11px;
  font-weight: 500;
}

.loading-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
  margin-top: 14px;
}

.skeleton-card {
  height: 260px;
  border-radius: 11px;
  background: linear-gradient(90deg, #F4F1EA, #FAF9F5, #F4F1EA);
  background-size: 200% 100%;
  animation: shimmer 1.3s infinite;
}

.page-error {
  margin-top: 18px;
  font-size: 11px;
  color: var(--color-error);
}

@keyframes shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

@media (max-width: 900px) {
  .metrics-grid {
    grid-template-columns: 1fr 1fr;
  }

  .charts-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 650px) {
  .head-row,
  .toolbar {
    align-items: flex-start;
    flex-direction: column;
  }

  .metrics-grid {
    grid-template-columns: 1fr;
  }

  .top-row {
    flex-wrap: wrap;
    padding: 9px 0;
  }

  .top-progress {
    width: calc(100% - 57px);
    margin-left: 57px;
  }

  .chart-head {
    flex-wrap: wrap;
    gap: 8px;
  }

  .loading-grid {
    grid-template-columns: 1fr;
  }
}
</style>
