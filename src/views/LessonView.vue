<!-- src/views/LessonView.vue -->
<template>
  <div class="lesson-page">
    <div class="lesson-layout">
      
      <!-- ЛЕВАЯ ЧАСТЬ: КОНТЕНТ -->
      <main class="lesson-main">
        <button class="btn-back" @click="$router.push('/dashboard')">← Моё обучение</button>
        
        <header class="lesson-header">
          <h1 class="lesson-title">{{ store.currentLesson.title }}</h1>
          <p class="lesson-meta">{{ lessonMeta }}</p>
        </header>

        <!-- Вкладки -->
        <div class="tabs">
          <button 
            v-for="tab in tabs" 
            :key="tab.id"
            class="tab-btn"
            :class="{ active: currentTab === tab.id }"
            @click="selectTab(tab.id)"
          >
            {{ tab.name }}
          </button>
        </div>

        <!-- Содержимое вкладок -->
        <div class="tab-content">
          
          <!-- Вкладка: Видеолекция -->
          <div v-if="currentTab === 'video'" class="content-video">
            <div v-if="hasCustomVideo" class="custom-video">
              <iframe
                v-if="videoEmbed.isEmbed"
                :src="videoEmbed.url"
                class="custom-video-frame"
                title="Видеоурок"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowfullscreen
              ></iframe>
              <video v-else :src="customVideoUrl" class="custom-video-frame" controls></video>
            </div>

            <div v-else class="video-player" :class="{ playing: isPlaying }">
              <div class="video-poster">
                <p class="video-kicker">УРОК {{ String(store.currentLesson.id).padStart(2, '0') }} / УЧЕБНЫЙ СЛАЙД</p>
                <h2 class="video-headline">Сначала —<br>главное.</h2>
                <p class="video-subtitle">Потом — всё остальное.</p>
                <div class="video-rule"></div>
                <p class="video-caption">Визуальная иерархия</p>
              </div>

              <button
                type="button"
                class="play-toggle"
                :aria-label="isPlaying ? 'Поставить видеоурок на паузу' : 'Воспроизвести видеоурок'"
                @click="toggleVideo"
              >
                {{ isPlaying ? '❚❚' : '▶' }}
              </button>

              <div class="video-controls">
                <span class="video-time">{{ formatTime(videoElapsed) }}</span>
                <div
                  class="video-track"
                  role="slider"
                  aria-label="Позиция воспроизведения"
                  aria-valuemin="0"
                  :aria-valuemax="videoDuration"
                  :aria-valuenow="videoElapsed"
                  tabindex="0"
                  @click="seekVideo"
                  @keydown.left.prevent="seekBy(-30)"
                  @keydown.right.prevent="seekBy(30)"
                >
                  <div class="video-fill" :style="{ width: videoPercent + '%' }"></div>
                </div>
                <span class="video-time">{{ formatTime(videoDuration) }}</span>
              </div>
            </div>
            <div class="text-block">
              <h3>О чём этот урок</h3>
              <p>{{ lessonIntro }}</p>
            </div>
          </div>

          <!-- Вкладка: Конспект -->
          <div v-if="currentTab === 'notes'" class="content-notes">
            <div v-if="customNotes.length" class="note-card">
              <p class="note-label">01 / КОНСПЕКТ УРОКА</p>
              <h3 class="note-title">{{ store.currentLesson.title }}</h3>
              <p v-for="(paragraph, index) in customNotes" :key="index" class="note-text">
                {{ paragraph }}
              </p>
            </div>

            <template v-else>
            <div class="note-card">
              <p class="note-label">
                01 / {{ isHierarchyLesson ? 'СОЗДАЙТЕ ТОЧКУ ВХОДА' : 'КЛЮЧЕВАЯ МЫСЛЬ' }}
              </p>
              <h3 class="note-title">
                {{ isHierarchyLesson ? 'Не всё должно говорить громко.' : store.currentLesson.title }}
              </h3>
              <p class="note-text">
                <template v-if="isHierarchyLesson">
                  Визуальная иерархия подсказывает, что прочитать первым.
                  Выделите один главный элемент — например, заголовок.
                  Остальные уровни поддерживают его, а не спорят с ним.
                </template>
                <template v-else>
                  {{ store.currentLesson.summary }}
                  Сначала определите главную мысль, затем подберите к ней
                  выразительные средства и проверьте результат на практике.
                </template>
              </p>
              <div class="note-highlight">
                <template v-if="isHierarchyLesson">
                  Меняйте размер и насыщенность осмысленно.
                  Контраст работает, когда у каждого уровня есть своя роль.
                </template>
                <template v-else>
                  Принцип важнее украшения: каждое решение должно помогать
                  читателю понять материал.
                </template>
              </div>
            </div>
            
            <div class="note-card">
              <p class="note-label">02 / ПРОВЕРЬТЕ РИТМ</p>
              <p class="note-text">
                Повторяйте интервалы между похожими элементами.
                Объединяйте связанное и отделяйте смысловые блоки воздухом.
              </p>
            </div>
            </template>
          </div>

          <!-- Вкладка: Домашнее задание -->
          <div v-if="currentTab === 'homework'" class="content-homework">
            <div class="homework-preview-card">
              <p class="note-label">ДОМАШНЕЕ ЗАДАНИЕ / МОДУЛЬ 02</p>
              <h3 class="note-title">Типографический плакат</h3>
              <p class="note-text">
                Создайте плакат о событии, используя только текст и один акцентный цвет.
                Три уровня иерархии, считываемый акцент и ритм интервалов.
              </p>
              <button class="btn-upload" @click="$router.push('/homework')">
                Открыть задание ↗
              </button>
            </div>
          </div>

        </div>

        <!-- Навигация внизу урока -->
        <div class="lesson-nav">
          <button
            class="btn-prev"
            :disabled="!store.previousLesson"
            @click="goToPreviousLesson"
          >
            ← Предыдущий урок
          </button>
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
          <li
            v-for="module in sidebarModules"
            :key="module.id"
            class="module-item"
            :class="{ 'active-module': module.id === store.currentModule.id }"
          >
            <div class="module-title">
              {{ String(module.id).padStart(2, '0') }} / {{ module.title }}
            </div>
            <ul class="lessons-sublist">
              <li
                v-for="lesson in store.moduleLessons(module.id)"
                :key="lesson.id"
                class="sub-lesson"
                :class="{
                  done: lesson.status === 'done',
                  active: lesson.status === 'active',
                  current: lesson.id === store.currentLessonId,
                  locked: lesson.status === 'locked'
                }"
              >
                <button
                  type="button"
                  class="sub-lesson-button"
                  :disabled="lesson.status === 'locked'"
                  @click="openLesson(lesson)"
                >
                  <span>{{ lesson.id }}. {{ lesson.title }}</span>
                  <span class="sub-lesson-mark">
                    {{ lesson.status === 'done' ? '✓' : lesson.status === 'locked' ? '🔒' : '' }}
                  </span>
                </button>
              </li>
            </ul>
          </li>
          
          <!-- Ссылки внизу сайдбара -->
          <div class="sidebar-links">
            <router-link
              :to="{ path: '/quiz', query: { lessonId: store.currentLessonId } }"
              class="sidebar-link"
            >
              Тест по модулю ↗
            </router-link>
            <router-link to="/homework" class="sidebar-link">Домашнее задание ↗</router-link>
            <router-link to="/course" class="sidebar-link">Вся программа ↗</router-link>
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
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { courseStore } from '@/stores/courseStore'

const router = useRouter()
const route = useRoute()
const store = courseStore
const showSuccess = ref(false)
const isPlaying = ref(false)
const videoElapsed = ref(0)
const videoDuration = 12 * 60

let videoTimer = null
let toastTimer = null

const tabs = [
  { id: 'video', name: 'Видеолекция' },
  { id: 'notes', name: 'Конспект' },
  { id: 'homework', name: 'Домашнее задание' }
]

const tabFromQuery = () => {
  const tab = route.query.tab
  return tabs.some(item => item.id === tab) ? String(tab) : 'video'
}

const currentTab = ref(tabFromQuery())

const isHierarchyLesson = computed(() => store.currentLesson.id === 7)
const lessonMeta = computed(() => {
  return `Типографика с нуля / Модуль ${String(store.currentModule.id).padStart(2, '0')} / Урок ${store.currentLesson.id}`
})
const lessonIntro = computed(() => {
  if (store.currentLesson.summary) {
    return store.currentLesson.summary
  }

  if (isHierarchyLesson.value) {
    return 'Как направлять взгляд через размер, насыщенность и интервалы. Разберём три уровня текста и соберём выразительный заголовок.'
  }

  return `${store.currentLesson.summary} Разберём пример и применим принцип в практическом задании.`
})

const customVideoUrl = computed(() => String(store.currentLesson.videoUrl || '').trim())
const hasCustomVideo = computed(() => Boolean(customVideoUrl.value))

const videoEmbed = computed(() => {
  const url = customVideoUrl.value
  const youtube = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]{6,})/)
  if (youtube) {
    return { isEmbed: true, url: `https://www.youtube.com/embed/${youtube[1]}` }
  }

  const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/)
  if (vimeo) {
    return { isEmbed: true, url: `https://player.vimeo.com/video/${vimeo[1]}` }
  }

  return { isEmbed: false, url }
})

const customNotes = computed(() => {
  return String(store.currentLesson.contentText || '')
    .split(/\n{2,}|\r\n\r\n/)
    .map(paragraph => paragraph.trim())
    .filter(Boolean)
})

const sidebarModules = computed(() => {
  const visibleModules = store.modules.slice(0, 2)

  if (!visibleModules.some(module => module.id === store.currentModule.id)) {
    visibleModules.push(store.currentModule)
  }

  return visibleModules
})

const videoPercent = computed(() => {
  return Math.min(100, (videoElapsed.value / videoDuration) * 100)
})

const formatTime = (seconds) => {
  const safeSeconds = Math.max(0, Math.min(videoDuration, Math.round(seconds)))
  const minutes = Math.floor(safeSeconds / 60)
  const rest = safeSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`
}

const stopVideo = () => {
  if (videoTimer) {
    clearInterval(videoTimer)
    videoTimer = null
  }
  isPlaying.value = false
}

const startVideo = () => {
  if (videoElapsed.value >= videoDuration) videoElapsed.value = 0
  isPlaying.value = true

  videoTimer = setInterval(() => {
    videoElapsed.value = Math.min(videoDuration, videoElapsed.value + 5)

    if (videoElapsed.value >= videoDuration) {
      stopVideo()
    }
  }, 1000)
}

const toggleVideo = () => {
  if (isPlaying.value) {
    stopVideo()
  } else {
    startVideo()
  }
}

const seekVideo = (event) => {
  const track = event.currentTarget
  const rect = track.getBoundingClientRect()
  const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width))
  videoElapsed.value = Math.round(ratio * videoDuration)
}

const seekBy = (seconds) => {
  videoElapsed.value = Math.max(0, Math.min(videoDuration, videoElapsed.value + seconds))
}

const resetVideo = () => {
  stopVideo()
  videoElapsed.value = 0
}

watch(() => route.query.tab, () => {
  currentTab.value = tabFromQuery()
})

watch(() => store.currentLessonId, resetVideo)

const applyLessonFromQuery = () => {
  const lessonId = Number(route.query.lesson)
  if (lessonId) store.selectLesson(lessonId)
}

onMounted(applyLessonFromQuery)

watch(() => route.query.lesson, applyLessonFromQuery)

const selectTab = (tabId) => {
  currentTab.value = tabId
  router.replace({
    path: '/lesson',
    query: tabId === 'video' ? {} : { tab: tabId }
  })
}

const openLesson = (lesson) => {
  if (lesson.status === 'locked' || lesson.id === store.currentLessonId) return

  store.currentLessonId = lesson.id
  router.replace({
    path: '/lesson',
    query: currentTab.value === 'video' ? {} : { tab: currentTab.value }
  })
}

const goToPreviousLesson = () => {
  if (!store.previousLesson) return
  store.selectLesson(store.previousLesson.id)
}

const completeLesson = async () => {
  resetVideo()
  await store.completeCurrentLesson()
  showSuccess.value = true

  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { showSuccess.value = false }, 3000)

  window.scrollTo({ top: 0, behavior: 'smooth' })
}

onBeforeUnmount(() => {
  stopVideo()
  if (toastTimer) clearTimeout(toastTimer)
})
</script>

<style scoped>
/* СТИЛИ УРОКА ПО РЕФЕРЕНСУ */
.lesson-page {
  min-height: calc(var(--app-vh) - 80px);
  background: var(--color-paper);
  padding: 40px 5vw;
  position: relative;
}

.lesson-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  gap: 40px;
  max-width: 1200px;
  margin: 0 auto;
}

.lesson-main { display: flex; flex-direction: column; min-width: 0; }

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
  min-width: 0;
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
.custom-video {
  width: 100%;
  border-radius: 4px;
  overflow: hidden;
  background: #1A1B18;
  aspect-ratio: 16 / 9;
}

.custom-video-frame {
  display: block;
  width: 100%;
  height: 100%;
  border: 0;
  object-fit: cover;
}

.video-player {
  position: relative;
  width: 100%;
  max-width: 100%;
  background: #1A1B18;
  border-radius: 4px;
  aspect-ratio: 16 / 9;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  overflow: hidden;
  color: #F2EFE7;
  margin-bottom: 32px;
}

.video-poster { padding: 7% 8% 0; }

.video-kicker {
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: rgba(242, 239, 231, 0.55);
  margin-bottom: 18px;
}

.video-headline {
  font-family: var(--font-display);
  font-size: clamp(32px, 4.5vw, 56px);
  font-weight: 500;
  line-height: 1.08;
  letter-spacing: -0.03em;
  color: #F2EFE7;
  margin: 0 0 18px;
}

.video-subtitle {
  font-size: 16px;
  color: rgba(242, 239, 231, 0.72);
  margin: 0 0 20px;
}

.video-rule {
  width: 60%;
  height: 1px;
  background: rgba(242, 239, 231, 0.22);
  margin-bottom: 14px;
}

.video-caption {
  font-size: 13px;
  color: rgba(242, 239, 231, 0.75);
  margin: 0;
}

.play-toggle {
  position: absolute;
  right: 20px;
  bottom: 58px;
  width: 52px;
  height: 52px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: 50%;
  background: var(--color-accent);
  color: white;
  font-size: 16px;
  cursor: pointer;
  transition: background 0.2s, transform 0.2s;
}

.play-toggle:hover {
  background: var(--color-accent-hover);
  transform: scale(1.04);
}

.video-controls {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 20px;
  background: rgba(0, 0, 0, 0.45);
  font-size: 11px;
  color: rgba(242, 239, 231, 0.75);
}

.video-time { font-variant-numeric: tabular-nums; white-space: nowrap; }

.video-track {
  flex: 1;
  height: 4px;
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.2);
  overflow: hidden;
  cursor: pointer;
  outline: none;
}

.video-track:focus-visible { box-shadow: 0 0 0 2px var(--color-lavender); }
.video-fill { height: 100%; background: var(--color-accent); transition: width 0.2s linear; }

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

/* Домашнее задание */
.homework-preview-card {
  background: white; border-radius: var(--radius-card); padding: 32px;
  box-shadow: 0 4px 20px rgba(0,0,0,0.03);
}
.btn-upload {
  background: var(--color-accent); color: white; border: none;
  padding: 14px 24px; border-radius: var(--radius-btn);
  font-family: var(--font-body); font-size: 14px; font-weight: 600; cursor: pointer;
  transition: background 0.2s;
}
.btn-upload:hover { background: var(--color-accent-hover); }

/* Навигация урока */
.lesson-nav {
  display: flex; justify-content: space-between; margin-top: 40px;
  padding-top: 32px; border-top: 1px solid #E5E2DA;
}
.btn-prev, .btn-complete {
  padding: 16px 32px; border-radius: var(--radius-btn); font-size: 15px; font-weight: 600; cursor: pointer; border: none;
}
.btn-prev { background: transparent; border: 1px solid #E5E2DA; color: var(--color-graphite); }
.btn-prev:disabled { opacity: 0.4; cursor: not-allowed; }
.btn-complete { background: var(--color-accent); color: white; transition: background 0.2s; }
.btn-complete:hover { background: var(--color-accent-hover); }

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
  font-size: 14px; color: var(--color-secondary);
  border-radius: 6px;
}
.sub-lesson.done { color: var(--color-graphite); }
.sub-lesson.current { background: var(--color-sage); color: var(--color-graphite); font-weight: 600; }
.sub-lesson.locked { opacity: 0.5; }

.sub-lesson-button {
  width: 100%;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 12px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: inherit;
  font-family: var(--font-body);
  font-size: 14px;
  line-height: 1.35;
  text-align: left;
  cursor: pointer;
}

.sub-lesson-button:hover { background: #F7F5F0; }
.sub-lesson.current .sub-lesson-button:hover { background: transparent; }
.sub-lesson.locked .sub-lesson-button { cursor: not-allowed; }
.sub-lesson-mark { flex-shrink: 0; }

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
  .lesson-layout { grid-template-columns: minmax(0, 1fr); }
  .course-sidebar { position: static; order: -1; }
}

@media (max-width: 640px) {
  .lesson-page { padding: 24px 20px 40px; }
  .lesson-title { font-size: 32px; }
  .tabs { gap: 18px; overflow-x: auto; scrollbar-width: none; }
  .tabs::-webkit-scrollbar { display: none; }
  .tab-btn { font-size: 14px; white-space: nowrap; }
  .video-player { min-height: 0; aspect-ratio: 4 / 3; }
  .video-poster { padding: 22px 20px 0; }
  .video-headline { font-size: 30px; margin-bottom: 12px; }
  .video-subtitle { font-size: 14px; margin-bottom: 15px; }
  .video-rule { width: 55%; margin-bottom: 10px; }
  .video-caption { font-size: 12px; }
  .play-toggle { width: 44px; height: 44px; right: 14px; bottom: 54px; }
  .video-controls { padding: 9px 12px; gap: 8px; }
  .text-block p { font-size: 16px; }
  .note-card, .homework-preview-card { padding: 24px; }
  .note-title { font-size: 24px; }
  .lesson-nav { flex-direction: column-reverse; gap: 12px; margin-top: 28px; }
  .btn-prev, .btn-complete { width: 100%; }
}
</style>