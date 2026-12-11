<!-- src/views/LessonView.vue -->
<template>
  <div class="lesson-page">
    <div class="lesson-layout">
      
      <!-- ЛЕВАЯ ЧАСТЬ: КОНТЕНТ -->
      <main class="lesson-main">
        <button class="btn-back" @click="$router.push('/dashboard')">← Моё обучение</button>
        
        <header class="lesson-header">
          <h1 class="lesson-title">Иерархия и ритм</h1>
          <p class="lesson-meta">Типографика с нуля / Модуль 02 / Урок 7</p>
        </header>

        <!-- Вкладки -->
        <div class="tabs">
          <button 
            v-for="tab in tabs" 
            :key="tab.id"
            class="tab-btn"
            :class="{ active: currentTab === tab.id }"
            @click="currentTab = tab.id"
          >
            {{ tab.name }}
          </button>
        </div>

        <!-- Содержимое вкладок -->
        <div class="tab-content">
          
          <!-- Вкладка: Видеолекция -->
          <div v-if="currentTab === 'video'" class="content-video">
            <div class="video-placeholder">
              <div class="play-button">▶</div>
              <p class="video-label">Смотреть видеоурок (12 мин)</p>
            </div>
            <div class="text-block">
              <h3>О чём этот урок</h3>
              <p>Как направлять взгляд через размер, насыщенность и интервалы. Разберём три уровня текста и соберём выразительный заголовок.</p>
            </div>
          </div>

          <!-- Вкладка: Конспект -->
          <div v-if="currentTab === 'notes'" class="content-notes">
            <div class="note-card">
              <p class="note-label">01 / СОЗДАЙТЕ ТОЧКУ ВХОДА</p>
              <h3 class="note-title">Не всё должно говорить громко.</h3>
              <p class="note-text">
                Визуальная иерархия подсказывает, что прочитать первым.
                Выделите один главный элемент — например, заголовок.
                Остальные уровни поддерживают его, а не спорят с ним.
              </p>
              <div class="note-highlight">
                Меняйте размер и насыщенность осмысленно.
                Контраст работает, когда у каждого уровня есть своя роль.
              </div>
            </div>
            
            <div class="note-card">
              <p class="note-label">02 / ПРОВЕРЬТЕ РИТМ</p>
              <p class="note-text">
                Повторяйте интервалы между похожими элементами.
                Объединяйте связанное и отделяйте смысловые блоки воздухом.
              </p>
            </div>
          </div>

          <!-- Вкладка: Домашнее задание -->
          <div v-if="currentTab === 'homework'" class="content-homework">
             <h3>Практическое задание</h3>
             <p>Создайте типографический плакат, используя принципы иерархии, которые мы разобрали.</p>
             <button class="btn-upload">Загрузить работу</button>
          </div>

        </div>

        <!-- Навигация внизу урока -->
        <div class="lesson-nav">
          <button class="btn-prev">← Предыдущий урок</button>
          <button class="btn-complete" @click="completeLesson">Завершить урок →</button>
        </div>
      </main>

      <!-- ПРАВАЯ ЧАСТЬ: САЙДБАР КУРСА -->
      <aside class="course-sidebar">
        <div class="sidebar-header">
          <h3>Содержание курса</h3>
          <p class="sidebar-progress">{{ store.completedCount }} из {{ store.totalLessons }} уроков пройдено</p>
          <div class="progress-bar-bg"><div class="progress-bar-fill" :style="{width: store.progressPercent + '%'}"></div></div>
        </div>

        <ul class="modules-list">
          <!-- Модуль 1 -->
          <li class="module-item">
            <div class="module-title">01 / Шрифт как инструмент</div>
            <ul class="lessons-sublist">
              <li class="sub-lesson done">1. История типографики <span>✓</span></li>
              <li class="sub-lesson done">2. Классификация шрифтов <span>✓</span></li>
              <li class="sub-lesson done">3. Анатомия буквы <span>✓</span></li>
              <li class="sub-lesson done">4. Гарнитуры и настроения <span>✓</span></li>
            </ul>
          </li>

          <!-- Модуль 2 (Активный) -->
          <li class="module-item active-module">
            <div class="module-title">02 / Иерархия и ритм</div>
            <ul class="lessons-sublist">
              <li class="sub-lesson done">5. Контраст и масштаб <span>✓</span></li>
              <li class="sub-lesson done">6. Интервалы и воздух <span>✓</span></li>
              <!-- Активный урок -->
              <li class="sub-lesson current">7. Иерархия и ритм</li>
              <li class="sub-lesson locked">8. Практика: плакат 🔒</li>
            </ul>
          </li>
          
          <!-- Ссылки внизу сайдбара -->
          <div class="sidebar-links">
            <router-link to="/quiz" class="sidebar-link">Тест по модулю ↗</router-link>
            <a href="#" class="sidebar-link">Домашнее задание ↗</a>
          </div>
        </ul>
      </aside>

    </div>
    
    <!-- Уведомление -->
    <div v-if="showSuccess" class="success-toast">
       🎉 Урок завершен! Отличная работа.
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { courseStore } from '@/stores/courseStore'

const router = useRouter()
const store = courseStore
const currentTab = ref('video')
const showSuccess = ref(false)

const tabs = [
  { id: 'video', name: 'Видеолекция' },
  { id: 'notes', name: 'Конспект' },
  { id: 'homework', name: 'Домашнее задание' }
]

const completeLesson = () => {
  store.completeCurrentLesson()
  showSuccess.value = true
  setTimeout(() => showSuccess.value = false, 3000)
}
</script>

<style scoped>
/* СТИЛИ УРОКА ПО РЕФЕРЕНСУ */
.lesson-page {
  min-height: calc(100vh - 80px);
  background: var(--color-paper);
  padding: 40px 5vw;
  position: relative;
}

.lesson-layout {
  display: grid;
  grid-template-columns: 1fr 320px;
  gap: 40px;
  max-width: 1200px;
  margin: 0 auto;
}

.lesson-main { display: flex; flex-direction: column; }

.btn-back {
  background: none; border: none; color: var(--color-secondary);
  font-size: 14px; cursor: pointer; padding: 0; margin-bottom: 24px;
  align-self: flex-start;
}

.lesson-title {
  font-family: var(--font-display); font-size: 40px; margin: 0 0 8px 0; line-height: 1.1;
}
.lesson-meta { color: var(--color-secondary); font-size: 16px; margin: 0 0 32px 0; }

/* Вкладки */
.tabs {
  display: flex; gap: 32px; border-bottom: 1px solid #E5E2DA; margin-bottom: 32px;
}
.tab-btn {
  background: none; border: none; padding-bottom: 16px;
  font-size: 16px; font-weight: 600; color: var(--color-secondary);
  cursor: pointer; position: relative; transition: color 0.2s;
}
.tab-btn.active {
  color: var(--color-graphite);
}
.tab-btn.active::after {
  content: ''; position: absolute; bottom: -1px; left: 0; width: 100%;
  height: 3px; background: var(--color-accent);
}

/* Контент */
.video-placeholder {
  background: #1A1B18; border-radius: var(--radius-card); aspect-ratio: 16/9;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  color: white; margin-bottom: 32px; cursor: pointer;
}
.play-button {
  width: 64px; height: 64px; background: var(--color-accent); border-radius: 50%;
  display: flex; align-items: center; justify-content: center; font-size: 24px; margin-bottom: 12px;
}
.text-block h3 { font-family: var(--font-display); font-size: 24px; margin-bottom: 16px; }
.text-block p { font-size: 18px; line-height: 1.6; color: var(--color-secondary); max-width: 800px; }

/* Конспект */
.note-card {
  background: white; border-radius: var(--radius-card); padding: 32px;
  margin-bottom: 24px; box-shadow: 0 4px 20px rgba(0,0,0,0.03);
}
.note-label {
  font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em;
  color: var(--color-secondary); margin-bottom: 16px; font-weight: 600;
}
.note-title { font-family: var(--font-display); font-size: 28px; margin: 0 0 16px 0; line-height: 1.2; }
.note-text { font-size: 16px; line-height: 1.6; color: var(--color-graphite); margin-bottom: 24px; }
.note-highlight {
  background: var(--color-sage); padding: 20px; border-radius: 8px;
  font-size: 16px; line-height: 1.5; color: var(--color-graphite);
}

/* Навигация урока */
.lesson-nav {
  display: flex; justify-content: space-between; margin-top: 40px;
  padding-top: 32px; border-top: 1px solid #E5E2DA;
}
.btn-prev, .btn-complete {
  padding: 16px 32px; border-radius: var(--radius-btn); font-size: 15px; font-weight: 600; cursor: pointer; border: none;
}
.btn-prev { background: transparent; border: 1px solid #E5E2DA; color: var(--color-graphite); }
.btn-complete { background: var(--color-accent); color: white; }

/* Сайдбар */
.course-sidebar {
  background: white; border-radius: var(--radius-card); padding: 32px;
  height: fit-content; position: sticky; top: 120px;
  box-shadow: 0 4px 20px rgba(0,0,0,0.03);
}
.sidebar-header { margin-bottom: 24px; }
.sidebar-header h3 { font-family: var(--font-display); font-size: 18px; margin: 0 0 8px 0; }
.sidebar-progress { font-size: 13px; color: var(--color-secondary); margin-bottom: 12px; }
.progress-bar-bg { background: #E5E2DA; height: 4px; border-radius: 2px; overflow: hidden; }
.progress-bar-fill { background: var(--color-accent); height: 100%; transition: width 0.5s; }

.modules-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 24px; }
.module-title {
  font-size: 14px; font-weight: 700; color: var(--color-graphite);
  margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px solid #E5E2DA;
}
.lessons-sublist { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px; }
.sub-lesson {
  font-size: 14px; color: var(--color-secondary); display: flex; justify-content: space-between;
  padding: 8px 12px; border-radius: 6px; cursor: pointer;
}
.sub-lesson.done { color: var(--color-graphite); }
.sub-lesson.current { background: var(--color-sage); color: var(--color-graphite); font-weight: 600; }
.sub-lesson.locked { opacity: 0.5; cursor: not-allowed; }

.sidebar-links {
  margin-top: 24px; padding-top: 24px; border-top: 1px solid #E5E2DA;
  display: flex; flex-direction: column; gap: 12px;
}
.sidebar-link {
  font-size: 14px; font-weight: 600; color: var(--color-graphite); text-decoration: none;
}
.sidebar-link:hover { color: var(--color-accent); }

.success-toast {
  position: fixed; bottom: 40px; left: 50%; transform: translateX(-50%);
  background: var(--color-graphite); color: white; padding: 16px 32px;
  border-radius: var(--radius-btn); z-index: 100; animation: slideUp 0.3s;
}
@keyframes slideUp { from { transform: translate(-50%, 20px); opacity: 0; } to { transform: translate(-50%, 0); opacity: 1; } }

@media (max-width: 900px) {
  .lesson-layout { grid-template-columns: 1fr; }
  .course-sidebar { position: static; order: -1; }
}
</style>