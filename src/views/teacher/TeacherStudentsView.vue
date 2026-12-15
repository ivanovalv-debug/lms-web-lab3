<template>
  <div class="teacher-students">
    <header class="page-head">
      <p class="eyebrow">ЛИЧНЫЙ КАБИНЕТ / ПРЕПОДАВАТЕЛЬ</p>
      <div class="head-row">
        <div>
          <h1 class="page-title">Студенты</h1>
          <p class="page-sub">Прогресс, активность и средний балл по каждому студенту.</p>
        </div>
        <router-link to="/teacher/analytics" class="head-link">Аналитика группы ↗</router-link>
      </div>
    </header>

    <section class="summary-grid">
      <div class="summary-card">
        <span>Всего студентов</span>
        <strong>{{ students.length }}</strong>
      </div>
      <div class="summary-card">
        <span>Средний прогресс</span>
        <strong>{{ averageProgress }}%</strong>
      </div>
      <div class="summary-card">
        <span>Работ на проверке</span>
        <strong>{{ pendingWorks }}</strong>
      </div>
      <div class="summary-card">
        <span>Средний балл</span>
        <strong>{{ averageGrade || '—' }}</strong>
      </div>
    </section>

    <div class="toolbar">
      <label class="select-wrap">
        <span>Курс</span>
        <select v-model="courseId" @change="changeCourse">
          <option v-for="course in teacher.studentsData.courses" :key="course.id" :value="course.id">
            {{ course.title }} · {{ course.studentsCount }}
          </option>
        </select>
      </label>

      <label class="search-box">
        <span class="search-icon" aria-hidden="true">⌕</span>
        <input v-model="search" type="search" placeholder="Найти студента" />
      </label>
    </div>

    <div v-if="teacher.studentsLoading" class="table-card loading-card">
      <div v-for="index in 6" :key="index" class="skeleton-row"></div>
    </div>

    <div v-else-if="filteredStudents.length" class="table-card">
      <div class="table-head">
        <span>Студент</span>
        <span>Прогресс</span>
        <span>Средний балл</span>
        <span>Последняя активность</span>
        <span>Работы</span>
        <span></span>
      </div>

      <article v-for="student in filteredStudents" :key="student.id" class="table-row">
        <div class="student-cell">
          <span class="student-avatar">{{ initials(student.name) }}</span>
          <span class="student-text">
            <strong>{{ student.name }}</strong>
            <small>{{ student.email }}</small>
          </span>
        </div>

        <div class="progress-cell">
          <div class="progress-line">
            <span :style="{ width: `${student.progress}%` }"></span>
          </div>
          <small>{{ student.progress }}% · {{ student.viewed }} из {{ student.totalLessons }}</small>
        </div>

        <div class="grade-cell">
          <strong v-if="student.averageGrade">{{ student.averageGrade }}</strong>
          <span v-else>—</span>
        </div>

        <div class="activity-cell">
          {{ formatRelativeTime(student.lastActivity) }}
        </div>

        <div class="works-cell">
          <span v-if="student.pendingWorks" class="works-badge">{{ student.pendingWorks }} новых</span>
          <span v-else class="works-empty">нет</span>
        </div>

        <router-link :to="`/teacher/reviews?student=${student.id}`" class="row-link">
          Работы ↗
        </router-link>
      </article>
    </div>

    <div v-else class="empty-card">
      <span class="empty-mark">·</span>
      <div>
        <h2>Студентов пока нет</h2>
        <p>Как только студенты запишутся на курс, они появятся здесь.</p>
      </div>
    </div>

    <p v-if="teacher.error" class="page-error">{{ teacher.error }}</p>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { teacherStore } from '@/stores/teacherStore'
import { formatRelativeTime, initials } from '@/utils/format'

const route = useRoute()
const teacher = teacherStore
const search = ref('')
const courseId = ref(null)

const students = computed(() => teacher.studentsData.items)

const averageProgress = computed(() => {
  if (!students.value.length) return 0
  return Math.round(students.value.reduce((sum, student) => sum + student.progress, 0) / students.value.length)
})

const pendingWorks = computed(() => students.value.reduce((sum, student) => sum + student.pendingWorks, 0))

const averageGrade = computed(() => {
  const graded = students.value.filter(student => student.averageGrade !== null)
  if (!graded.length) return 0
  return (graded.reduce((sum, student) => sum + student.averageGrade, 0) / graded.length).toFixed(1)
})

const filteredStudents = computed(() => {
  const query = search.value.trim().toLowerCase()
  if (!query) return students.value
  return students.value.filter(student =>
    student.name.toLowerCase().includes(query) || student.email.toLowerCase().includes(query)
  )
})

const changeCourse = () => teacher.loadStudents(courseId.value)

onMounted(async () => {
  const requestedCourseId = typeof route.query.courseId === 'string' ? route.query.courseId : null
  await teacher.loadStudents(requestedCourseId)
  courseId.value = teacher.studentsData.selectedCourseId
})
</script>

<style scoped>
.teacher-students {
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

.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  margin-top: 25px;
}

.summary-card {
  padding: 14px 15px;
  border: 1px solid #E9E5DB;
  border-radius: 9px;
  background: #FFFFFF;
}

.summary-card span {
  font-size: 9px;
  color: var(--color-secondary);
}

.summary-card strong {
  display: block;
  margin-top: 8px;
  font-family: var(--font-display);
  font-size: 21px;
  font-weight: 500;
  letter-spacing: -0.04em;
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 18px;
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

.search-box {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 220px;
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
}

.table-card {
  margin-top: 16px;
  border: 1px solid #E9E5DB;
  border-radius: 11px;
  background: #FFFFFF;
  overflow: hidden;
}

.table-head,
.table-row {
  display: grid;
  grid-template-columns: minmax(170px, 1.5fr) minmax(130px, 1fr) 80px 110px 80px 70px;
  align-items: center;
  gap: 12px;
  padding: 0 15px;
}

.table-head {
  min-height: 35px;
  border-bottom: 1px solid #ECE9E0;
  background: #FBFAF6;
  font-size: 8px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #96968E;
}

.table-row {
  min-height: 59px;
}

.table-row + .table-row {
  border-top: 1px solid #F0EDE5;
}

.student-cell {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
}

.student-avatar {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: linear-gradient(135deg, #E4D4C9, #B9C7A5);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 8px;
  font-weight: 700;
  color: #48433B;
  flex-shrink: 0;
}

.student-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.student-text strong {
  font-size: 10px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.student-text small {
  font-size: 8px;
  color: #999990;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.progress-line {
  width: 100%;
  max-width: 110px;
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

.progress-cell small {
  display: block;
  margin-top: 4px;
  font-size: 8px;
  color: #999990;
}

.grade-cell strong {
  font-family: var(--font-display);
  font-size: 13px;
  font-weight: 500;
}

.grade-cell span {
  font-size: 10px;
  color: #A3A39B;
}

.activity-cell {
  font-size: 8.5px;
  color: #777870;
}

.works-badge {
  display: inline-flex;
  min-height: 19px;
  align-items: center;
  padding: 0 6px;
  border-radius: 3px;
  background: #F6D9C9;
  color: #8C3F22;
  font-size: 7.5px;
  font-weight: 600;
  white-space: nowrap;
}

.works-empty {
  font-size: 8px;
  color: #A3A39B;
}

.row-link {
  font-size: 8px;
  color: var(--color-secondary);
  text-decoration: none;
  white-space: nowrap;
}

.row-link:hover {
  color: var(--color-accent);
}

.empty-card {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-top: 18px;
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
  padding: 6px 15px;
}

.skeleton-row {
  height: 48px;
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

@keyframes shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

@media (max-width: 1000px) {
  .table-head {
    display: none;
  }

  .table-row {
    grid-template-columns: minmax(170px, 1.5fr) minmax(120px, 1fr) 70px 90px;
    padding: 12px 15px;
  }

  .works-cell {
    display: none;
  }
}

@media (max-width: 760px) {
  .summary-grid {
    grid-template-columns: 1fr 1fr;
  }

  .toolbar,
  .head-row {
    align-items: flex-start;
    flex-direction: column;
  }

  .search-box {
    width: 100%;
  }

  .table-row {
    grid-template-columns: 1fr auto;
    gap: 8px 12px;
  }

  .student-cell,
  .progress-cell {
    grid-column: 1;
  }

  .grade-cell {
    grid-column: 2;
    grid-row: 1;
    text-align: right;
  }

  .activity-cell {
    grid-column: 1;
  }

  .row-link {
    grid-column: 2;
    text-align: right;
  }
}

@media (max-width: 420px) {
  .summary-grid {
    grid-template-columns: 1fr;
  }
}
</style>
