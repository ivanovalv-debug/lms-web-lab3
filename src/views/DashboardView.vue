<!-- src/views/DashboardView.vue -->
<template>
  <div class="dashboard-page">
    <header class="dashboard-header">
      <p class="breadcrumbs">ЛИЧНЫЙ КАБИНЕТ / СТУДЕНТ</p>
      <h1 class="greeting">{{ auth.displayName }}, продолжим?</h1>
      <p class="sub-greeting">Ваши идеи уже обретают форму. Следующий шаг — прямо здесь.</p>
    </header>

    <section class="main-grid">
      <div class="active-course-card">
        <div class="card-inner">
          <p class="card-label">МОЁ ОБУЧЕНИЕ / В ПРОЦЕССЕ</p>
          <h2 class="course-title">Типографика с нуля</h2>
          
          <!-- Динамическое название урока -->
          <p class="lesson-info">Урок {{ activeLessonId }} · {{ activeLessonTitle }}</p>
          
          <div class="progress-wrapper">
            <div class="progress-track">
              <div class="progress-fill" :style="{ width: store.progressPercent + '%' }"></div>
            </div>
            <div class="progress-stats">
              <span class="lessons-count">{{ store.completedCount }} из {{ store.totalLessons }} уроков пройдено</span>
              <span class="percent">{{ store.progressPercent }}%</span>
            </div>
          </div>

          <router-link to="/lesson" class="btn-continue">Продолжить урок →</router-link>
        </div>
      </div>

      <div class="motivation-card">
        <p class="card-label-light">МАЛЕНЬКИЙ ШАГ – БОЛЬШЕ ЯСНОСТИ</p>
        <h3 class="motivation-title">Внимание —<br>это материал.</h3>
        <p class="motivation-text">Потренируйтесь расставлять акценты<br>в одном типографическом плакате.</p>
        <p class="motivation-footer">Один урок. Одна сильная идея.</p>
      </div>
    </section>

    <section class="next-steps-section">
      <h2 class="section-title">Ваш следующий шаг</h2>
      <div class="steps-list">
        <div class="step-item">
          <div class="step-number">01</div>
          <div class="step-content">
            <h4 class="step-title">Проверьте себя</h4>
            <p class="step-desc">Короткий тест по визуальной иерархии</p>
          </div>
          <router-link to="/quiz" class="btn-outline">Начать тест ↗</router-link>
        </div>
        <div class="divider"></div>
        <div class="step-item">
          <div class="step-number">02</div>
          <div class="step-content">
            <h4 class="step-title">Домашнее задание</h4>
            <p class="step-desc">Создайте плакат для выставки шрифтов</p>
          </div>
          <router-link to="/homework" class="btn-outline">Открыть задание ↗</router-link>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { courseStore } from '@/stores/courseStore'
import { authStore } from '@/stores/authStore'

const store = courseStore
const auth = authStore
const activeLesson = computed(() => store.lessons.find(l => l.status === 'active'))
const activeLessonId = computed(() => activeLesson.value ? activeLesson.value.id : '-')
const activeLessonTitle = computed(() => {
  if (activeLesson.value) return activeLesson.value.title
  if (store.completedCount === store.totalLessons) return 'Курс завершен 🎉'
  return 'Выберите урок'
})
</script>

<style scoped>
.dashboard-page { padding: 60px 5vw; max-width: 1400px; margin: 0 auto; min-height: calc(var(--app-vh) - 80px); }
.dashboard-header { margin-bottom: 48px; }
.breadcrumbs { font-size: 11px; text-transform: uppercase; letter-spacing: 0.15em; color: var(--color-secondary); margin-bottom: 16px; font-weight: 600; }
.greeting { font-family: var(--font-display); font-size: clamp(32px, 4vw, 48px); margin: 0 0 12px 0; letter-spacing: -0.02em; line-height: 1.1; }
.sub-greeting { font-size: 18px; color: var(--color-secondary); margin: 0; }

.main-grid { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: 32px; margin-bottom: 64px; }
.active-course-card { min-width: 0; background-color: #1A1B18; border-radius: var(--radius-card); padding: 48px; color: #F2EFE7; display: flex; flex-direction: column; justify-content: space-between; }
.card-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; opacity: 0.5; margin-bottom: 24px; font-weight: 600; }
.course-title { font-family: var(--font-display); font-size: 32px; margin: 0 0 12px 0; line-height: 1.2; }
.lesson-info { font-size: 16px; opacity: 0.8; margin-bottom: 32px; }

.progress-wrapper { margin-bottom: 32px; }
.progress-track { background: rgba(255,255,255,0.1); height: 6px; border-radius: 3px; overflow: hidden; margin-bottom: 12px; }
.progress-fill { background: var(--color-accent); height: 100%; border-radius: 3px; transition: width 0.5s ease; }
.progress-stats { display: flex; justify-content: space-between; font-size: 13px; opacity: 0.7; }
.percent { font-weight: 700; color: #F2EFE7; }

.btn-continue { background-color: var(--color-accent); color: white; border: none; padding: 16px 24px; border-radius: var(--radius-btn); font-size: 15px; font-weight: 600; cursor: pointer; width: fit-content; transition: background 0.2s; text-decoration: none; display: inline-flex; align-items: center; }
.btn-continue:hover { background-color: var(--color-accent-hover); }

.motivation-card { min-width: 0; background-color: var(--color-lavender); border-radius: var(--radius-card); padding: 40px; display: flex; flex-direction: column; justify-content: space-between; }
.card-label-light { font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; color: var(--color-graphite); opacity: 0.6; margin-bottom: 24px; font-weight: 600; }
.motivation-title { font-family: var(--font-display); font-size: 28px; margin: 0 0 20px 0; line-height: 1.2; color: var(--color-graphite); }
.motivation-text { font-size: 15px; line-height: 1.5; color: var(--color-graphite); margin-bottom: 32px; }
.motivation-footer { font-size: 12px; font-weight: 600; color: var(--color-graphite); opacity: 0.8; }

.next-steps-section { border-top: 1px solid #E5E2DA; padding-top: 40px; }
.section-title { font-family: var(--font-display); font-size: 24px; margin: 0 0 32px 0; }
.steps-list { display: flex; flex-direction: column; }
.step-item { display: flex; align-items: center; padding: 24px 0; gap: 32px; }
.step-number { font-family: var(--font-display); font-size: 20px; color: var(--color-secondary); opacity: 0.5; width: 40px; }
.step-content { flex: 1; }
.step-title { font-size: 18px; font-weight: 600; margin: 0 0 4px 0; color: var(--color-graphite); }
.step-desc { font-size: 14px; color: var(--color-secondary); margin: 0; }
.btn-outline { background: transparent; border: 1px solid #E5E2DA; padding: 12px 24px; border-radius: var(--radius-btn); font-size: 14px; font-weight: 600; color: var(--color-graphite); cursor: pointer; transition: all 0.2s; white-space: nowrap; text-decoration: none; display: inline-flex; align-items: center; }
.btn-outline:hover { border-color: var(--color-graphite); background: rgba(34, 35, 32, 0.05); }
.divider { height: 1px; background: #E5E2DA; width: 100%; }

@media (max-width: 900px) {
  .main-grid { grid-template-columns: minmax(0, 1fr); gap: 20px; }
  .active-course-card,
  .motivation-card { min-width: 0; }
  .step-item { flex-direction: column; align-items: flex-start; gap: 16px; }
  .btn-outline { width: 100%; text-align: center; justify-content: center; }
}

@media (max-width: 640px) {
  .dashboard-page { padding: 40px 20px 48px; }
  .greeting { font-size: 30px; }
  .sub-greeting { font-size: 16px; }
  .active-course-card { padding: 28px 24px; }
  .motivation-card { padding: 28px 24px; }
  .course-title { font-size: 26px; }
  .motivation-title { font-size: 24px; }
  .progress-stats { flex-wrap: wrap; gap: 4px 12px; }
  .section-title { font-size: 22px; }
}
</style>