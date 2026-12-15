<template>
  <div class="teacher-courses">
    <header class="page-head">
      <p class="eyebrow">ЛИЧНЫЙ КАБИНЕТ / ПРЕПОДАВАТЕЛЬ</p>
      <div class="head-row">
        <div>
          <h1 class="page-title">Мои курсы</h1>
          <p class="page-sub">Программы, группы и работы, которые вы ведёте.</p>
        </div>
        <div class="head-actions">
          <router-link to="/teacher/students" class="head-link">Все студенты ↗</router-link>
          <router-link to="/teacher/courses/new" class="btn-dark create-btn">
            + Создать курс
          </router-link>
        </div>
      </div>
    </header>

    <div v-if="teacher.coursesLoading" class="course-skeleton">
      <div class="skeleton-cover"></div>
      <div class="skeleton-lines">
        <div></div>
        <div></div>
        <div></div>
      </div>
    </div>

    <template v-else-if="teacher.courseList.length">
      <article v-for="course in teacher.courseList" :key="course.id" class="course-card">
        <div class="course-cover" :class="`cover-variant-${course.id % 3}`">
          <span class="cover-kicker">
            ОНЛАЙН-КУРС / {{ course.modulesCount }} {{ pluralize(course.modulesCount, 'МОДУЛЬ', 'МОДУЛЯ', 'МОДУЛЕЙ') }}
          </span>
          <strong class="cover-title">{{ course.title }}</strong>
          <span class="cover-sign">без шаблона.</span>
          <span class="cover-orbit"></span>
        </div>

        <div class="course-body">
          <div class="course-top">
            <div>
              <span class="course-status" :class="{ draft: !course.isPublished }">
                {{ course.isPublished ? 'ОПУБЛИКОВАН' : 'ЧЕРНОВИК' }}
              </span>
              <h2 class="course-title">{{ course.title }}</h2>
              <p class="course-description">{{ course.description }}</p>
            </div>
            <span class="course-avg">
              {{ course.averageGrade || '—' }}<small v-if="course.averageGrade">/5</small>
            </span>
          </div>

          <div class="course-metrics">
            <div>
              <span>Студентов</span>
              <strong>{{ course.studentsCount }}</strong>
            </div>
            <div>
              <span>Модулей</span>
              <strong>{{ course.modulesCount }}</strong>
            </div>
            <div>
              <span>Уроков</span>
              <strong>{{ course.lessonsCount }}</strong>
            </div>
            <div>
              <span>На проверке</span>
              <strong :class="{ accent: course.pendingCount }">{{ course.pendingCount }}</strong>
            </div>
          </div>

          <div class="course-actions">
            <router-link :to="`/teacher/courses/${course.id}`" class="btn-dark">
              Редактировать курс <span>↗</span>
            </router-link>
            <router-link :to="`/teacher/students?courseId=${course.id}`" class="btn-ghost">
              Студенты курса
            </router-link>
            <router-link :to="`/teacher/reviews?status=pending`" class="btn-ghost">
              Работы на проверку
            </router-link>
          </div>

          <div class="program-head">
            <h3>Программа курса</h3>
            <span>{{ course.modulesCount }} модулей / {{ course.lessonsCount }} уроков</span>
          </div>

          <ul class="program-list">
            <li v-for="(module, index) in course.modules" :key="module.id" class="program-module">
              <button
                type="button"
                class="module-toggle"
                :class="{ open: isOpen(course.id, module.id) }"
                @click="toggleModule(course.id, module.id)"
              >
                <span class="module-number">{{ String(index + 1).padStart(2, '0') }}</span>
                <span class="module-title">{{ module.title }}</span>
                <span class="module-count">{{ module.lessons.length }} урока</span>
                <span class="module-chevron">⌄</span>
              </button>

              <ul v-if="isOpen(course.id, module.id)" class="lesson-list">
                <li v-for="lesson in module.lessons" :key="lesson.id">
                  <span class="lesson-number">{{ lesson.id }}</span>
                  <span>{{ lesson.title }}</span>
                </li>
              </ul>
            </li>
          </ul>
        </div>
      </article>
    </template>

    <div v-else class="empty-card">
      <span class="empty-mark">·</span>
      <div class="empty-content">
        <h2>Курсов пока нет</h2>
        <p>Создайте первый курс, добавьте модули, уроки, видео и тесты.</p>
        <router-link to="/teacher/courses/new" class="btn-dark empty-btn">
          + Создать курс
        </router-link>
      </div>
    </div>

    <p v-if="teacher.error" class="page-error">{{ teacher.error }}</p>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { teacherStore } from '@/stores/teacherStore'
import { pluralize } from '@/utils/format'

const teacher = teacherStore
const openModules = ref([])

const keyFor = (courseId, moduleId) => `${courseId}-${moduleId}`
const isOpen = (courseId, moduleId) => openModules.value.includes(keyFor(courseId, moduleId))

const toggleModule = (courseId, moduleId) => {
  const key = keyFor(courseId, moduleId)
  openModules.value = openModules.value.includes(key)
    ? openModules.value.filter(item => item !== key)
    : [...openModules.value, key]
}

onMounted(async () => {
  await teacher.loadCourses()
  if (teacher.courseList[0]?.modules[0]) {
    openModules.value = [keyFor(teacher.courseList[0].id, teacher.courseList[0].modules[0].id)]
  }
})
</script>

<style scoped>
.teacher-courses {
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

.head-actions {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-shrink: 0;
}

.head-link {
  flex-shrink: 0;
  font-size: 10px;
  color: var(--color-graphite);
  text-decoration: none;
  border-bottom: 1px solid #C9C4B7;
  padding-bottom: 2px;
}

.create-btn {
  min-height: 34px;
  padding: 0 14px;
}

.course-card {
  display: grid;
  grid-template-columns: 210px minmax(0, 1fr);
  margin-top: 26px;
  border: 1px solid #E9E5DB;
  border-radius: 12px;
  background: #FFFFFF;
  overflow: hidden;
}

.course-cover {
  position: relative;
  min-height: 100%;
  padding: 24px 21px;
  background: #DDE4D2;
  color: #293026;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  overflow: hidden;
}

.cover-variant-0 {
  background: #DDE4D2;
  color: #293026;
}

.cover-variant-1 {
  background: #E8E0F3;
  color: #342C40;
}

.cover-variant-2 {
  background: #F1DCCF;
  color: #55301F;
}

.cover-kicker {
  position: relative;
  z-index: 1;
  font-size: 7px;
  font-weight: 600;
  letter-spacing: 0.1em;
}

.cover-title {
  position: relative;
  z-index: 1;
  margin-top: auto;
  font-family: var(--font-display);
  font-size: 24px;
  line-height: 0.98;
  letter-spacing: -0.065em;
  overflow-wrap: anywhere;
}

.cover-sign {
  position: relative;
  z-index: 1;
  margin-top: 18px;
  font-family: var(--font-display);
  font-size: 9px;
  font-weight: 500;
}

.cover-orbit {
  position: absolute;
  width: 180px;
  height: 180px;
  right: -72px;
  top: 55px;
  border: 1px solid rgba(41, 48, 38, 0.2);
  border-radius: 50%;
}

.cover-orbit::after {
  content: '';
  position: absolute;
  width: 92px;
  height: 92px;
  left: 42px;
  top: 42px;
  border: 1px solid rgba(41, 48, 38, 0.16);
  border-radius: 50%;
}

.course-body {
  min-width: 0;
  padding: 22px 24px;
}

.course-top {
  display: flex;
  justify-content: space-between;
  gap: 20px;
}

.course-status {
  font-size: 7px;
  font-weight: 600;
  letter-spacing: 0.1em;
  color: #7A8A62;
}

.course-status.draft {
  color: #A0793C;
}

.course-title {
  margin-top: 6px;
  font-family: var(--font-display);
  font-size: 23px;
  letter-spacing: -0.045em;
}

.course-description {
  max-width: 480px;
  margin-top: 7px;
  font-size: 10px;
  line-height: 1.5;
  color: var(--color-secondary);
}

.course-avg {
  flex-shrink: 0;
  font-family: var(--font-display);
  font-size: 22px;
  letter-spacing: -0.04em;
}

.course-avg small {
  font-family: var(--font-body);
  font-size: 10px;
}

.course-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
  margin-top: 18px;
  padding: 13px;
  border-radius: 8px;
  background: #FBFAF6;
}

.course-metrics div {
  padding-left: 9px;
  border-left: 1px solid #E9E5DB;
}

.course-metrics div:first-child {
  padding-left: 0;
  border-left: 0;
}

.course-metrics span {
  display: block;
  font-size: 8px;
  color: #999990;
}

.course-metrics strong {
  display: block;
  margin-top: 4px;
  font-size: 14px;
  font-weight: 600;
}

.course-metrics strong.accent {
  color: var(--color-accent);
}

.course-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-top: 15px;
}

.btn-dark,
.btn-ghost {
  min-height: 31px;
  padding: 0 12px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border-radius: 99px;
  font: inherit;
  font-size: 9px;
  font-weight: 600;
  text-decoration: none;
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
  color: var(--color-graphite);
}

.program-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 14px;
  margin-top: 24px;
  padding-bottom: 9px;
  border-bottom: 1px solid #ECE9E0;
}

.program-head h3 {
  font-family: var(--font-body);
  font-size: 11px;
  font-weight: 600;
}

.program-head span {
  font-size: 8px;
  color: #999990;
}

.program-list {
  list-style: none;
}

.module-toggle {
  width: 100%;
  min-height: 40px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0;
  border: 0;
  border-bottom: 1px solid #F1EEE7;
  background: transparent;
  color: var(--color-graphite);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.module-number {
  width: 22px;
  font-size: 8px;
  color: #999990;
}

.module-title {
  flex: 1;
  font-size: 10px;
  font-weight: 600;
}

.module-count {
  font-size: 8px;
  color: #999990;
}

.module-chevron {
  font-size: 13px;
  color: #999990;
  transition: transform 0.2s;
}

.module-toggle.open .module-chevron {
  transform: rotate(180deg);
}

.lesson-list {
  list-style: none;
  padding: 4px 0 7px 32px;
  border-bottom: 1px solid #F1EEE7;
}

.lesson-list li {
  display: flex;
  gap: 9px;
  padding: 4px 0;
  font-size: 9px;
  color: #666760;
}

.lesson-number {
  width: 15px;
  color: #A3A39B;
}

.empty-card {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-top: 24px;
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
  background: #EEE4F7;
  color: #5F4875;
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

.empty-content {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.empty-btn {
  margin-top: 13px;
  min-height: 32px;
  padding: 0 13px;
}

.course-skeleton {
  display: grid;
  grid-template-columns: 210px 1fr;
  margin-top: 26px;
  min-height: 300px;
  border-radius: 12px;
  overflow: hidden;
  background: #FFFFFF;
}

.skeleton-cover {
  background: #E8E6DD;
}

.skeleton-lines {
  padding: 30px;
}

.skeleton-lines div {
  height: 18px;
  margin-bottom: 12px;
  border-radius: 5px;
  background: #F3F0E9;
}

.skeleton-lines div:first-child {
  width: 40%;
}

.skeleton-lines div:nth-child(2) {
  width: 70%;
}

.skeleton-lines div:last-child {
  width: 55%;
}

.page-error {
  margin-top: 18px;
  font-size: 11px;
  color: var(--color-error);
}

@media (max-width: 760px) {
  .head-row {
    align-items: flex-start;
    flex-direction: column;
  }

  .head-actions {
    flex-wrap: wrap;
    justify-content: flex-start;
  }

  .course-card {
    grid-template-columns: 1fr;
  }

  .course-cover {
    min-height: 185px;
  }

  .cover-title {
    margin-top: 45px;
  }

  .course-metrics {
    grid-template-columns: 1fr 1fr;
  }

  .course-metrics div:nth-child(3) {
    padding-left: 0;
    border-left: 0;
  }

  .course-actions {
    flex-wrap: wrap;
  }

  .course-skeleton {
    grid-template-columns: 1fr;
    min-height: 380px;
  }
}

@media (max-width: 430px) {
  .course-body {
    padding: 18px;
  }

  .course-top {
    flex-direction: column;
  }
}
</style>
