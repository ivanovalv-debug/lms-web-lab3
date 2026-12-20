<template>
  <div class="teacher-course-editor">
    <router-link to="/teacher/courses" class="back-link">← Мои курсы</router-link>

    <div v-if="teacher.courseDetailLoading && !course" class="loading-state">
      <div class="loading-pulse"></div>
      <p>Открываем конструктор…</p>
    </div>

    <div v-else-if="!course" class="empty-card">
      <span class="empty-mark">!</span>
      <div>
        <h1>Курс не найден</h1>
        <p>Возможно, он удалён или принадлежит другому преподавателю.</p>
      </div>
    </div>

    <template v-else>
      <header class="page-head">
        <div class="head-main">
          <p class="eyebrow">КОНСТРУКТОР / {{ course.isPublished ? 'ОПУБЛИКОВАН' : 'ЧЕРНОВИК' }}</p>
          <h1 class="page-title">{{ course.title }}</h1>
          <p class="page-sub">
            {{ course.modulesCount }} {{ pluralize(course.modulesCount, 'модуль', 'модуля', 'модулей') }} ·
            {{ course.lessonsCount }} {{ pluralize(course.lessonsCount, 'урок', 'урока', 'уроков') }} ·
            {{ course.studentsCount }} {{ pluralize(course.studentsCount, 'студент', 'студента', 'студентов') }}
          </p>
        </div>

        <div class="head-actions">
          <span class="status-chip" :class="{ published: course.isPublished }">
            {{ course.isPublished ? 'ОПУБЛИКОВАН' : 'ЧЕРНОВИК' }}
          </span>
          <button type="button" class="btn-outline" @click="togglePublish">
            {{ course.isPublished ? 'Снять с публикации' : 'Опубликовать' }}
          </button>
        </div>
      </header>

      <div class="editor-grid">
        <section class="panel meta-panel">
          <div class="panel-head">
            <div>
              <p class="panel-kicker">О КУРСЕ</p>
              <h2 class="panel-title">Основные настройки</h2>
            </div>
          </div>

          <form class="meta-form" @submit.prevent="saveMeta">
            <label class="field">
              <span>Название</span>
              <input v-model="meta.title" type="text" maxlength="120" required />
            </label>

            <label class="field">
              <span>Описание</span>
              <textarea v-model="meta.description" rows="4" maxlength="600" required></textarea>
            </label>

            <div class="meta-row">
              <label class="field">
                <span>Стоимость, ₽</span>
                <input v-model.number="meta.price" type="number" min="0" step="100" />
              </label>

              <label class="publish-toggle">
                <input v-model="meta.isPublished" type="checkbox" class="sr-only" />
                <span class="toggle-switch" :class="{ on: meta.isPublished }" aria-hidden="true">
                  <span></span>
                </span>
                <span class="toggle-copy">
                  <strong>В каталоге</strong>
                  <small>Доступен студентам</small>
                </span>
              </label>
            </div>

            <p v-if="metaError" class="form-error">{{ metaError }}</p>

            <button type="submit" class="btn-primary" :disabled="metaSaving">
              {{ metaSaving ? 'Сохраняем…' : 'Сохранить настройки' }}
            </button>
          </form>

          <div class="danger-zone">
            <div>
              <strong>Удалить курс</strong>
              <p>Вместе с курсом удалятся модули, уроки и тесты.</p>
            </div>
            <button type="button" class="btn-danger" @click="removeCourse">Удалить</button>
          </div>
        </section>

        <section class="panel program-panel">
          <div class="panel-head program-head">
            <div>
              <p class="panel-kicker">ПРОГРАММА</p>
              <h2 class="panel-title">Модули и уроки</h2>
            </div>
            <span class="program-count">
              {{ course.lessonsCount }} {{ pluralize(course.lessonsCount, 'урок', 'урока', 'уроков') }}
            </span>
          </div>

          <div v-if="course.modules.length" class="module-list">
            <article v-for="(module, moduleIndex) in course.modules" :key="module.id" class="module-block">
              <header class="module-head">
                <template v-if="editingModuleId === module.id">
                  <span class="module-index">{{ String(moduleIndex + 1).padStart(2, '0') }}</span>
                  <input
                    v-model="moduleDraft"
                    type="text"
                    class="module-input"
                    maxlength="140"
                    @keyup.enter="saveModule(module)"
                    @keyup.esc="cancelModuleRename"
                  />
                  <button type="button" class="mini-btn save" :disabled="moduleSaving" @click="saveModule(module)">
                    Сохранить
                  </button>
                  <button type="button" class="mini-btn" @click="cancelModuleRename">Отмена</button>
                </template>

                <template v-else>
                  <span class="module-index">{{ String(moduleIndex + 1).padStart(2, '0') }}</span>
                  <h3 class="module-title">{{ module.title }}</h3>
                  <span class="module-meta">
                    {{ module.lessons.length }} {{ pluralize(module.lessons.length, 'урок', 'урока', 'уроков') }}
                  </span>
                  <button type="button" class="mini-btn" @click="startModuleRename(module)">Переименовать</button>
                  <button type="button" class="mini-btn danger" @click="removeModule(module)">Удалить</button>
                </template>
              </header>

              <ul v-if="module.lessons.length" class="lesson-list">
                <li v-for="lesson in module.lessons" :key="lesson.id" class="lesson-row">
                  <span class="lesson-type" :class="lesson.lessonType">
                    {{ lesson.lessonType === 'video' ? '▶' : 'Т' }}
                  </span>

                  <div class="lesson-info">
                    <strong>{{ lesson.title }}</strong>
                    <small>
                      {{ lesson.lessonType === 'video' ? 'Видеоурок' : 'Текстовый урок' }}
                      · {{ lesson.contentText ? 'материал добавлен' : 'без материала' }}
                    </small>
                  </div>

                  <span v-if="lesson.hasTest" class="test-badge">
                    Тест · {{ lesson.questionsCount }}
                  </span>
                  <span v-else class="test-badge muted">Без теста</span>

                  <div class="lesson-actions">
                    <button type="button" class="row-btn" @click="openLessonEditor(lesson, module.id)">
                      Урок
                    </button>
                    <button type="button" class="row-btn accent" @click="testLesson = lesson">
                      Тест
                    </button>
                    <button
                      type="button"
                      class="row-btn remove"
                      aria-label="Удалить урок"
                      @click="removeLesson(lesson)"
                    >
                      ×
                    </button>
                  </div>
                </li>
              </ul>

              <p v-else class="module-empty">В модуле пока нет уроков.</p>

              <button type="button" class="add-lesson" @click="openNewLesson(module.id)">
                + Добавить урок
              </button>
            </article>
          </div>

          <div v-else class="empty-program">
            <span class="empty-program-mark">01</span>
            <div>
              <h3>Добавьте первый модуль</h3>
              <p>Модуль объединяет уроки по теме. Внутри модуля можно создать видеоурок, текст и тест.</p>
            </div>
          </div>

          <form class="add-module" @submit.prevent="addModule">
            <label class="field">
              <span>Новый модуль</span>
              <input
                v-model="newModuleTitle"
                type="text"
                maxlength="140"
                placeholder="Например, Работа с сеткой"
              />
            </label>
            <button type="submit" class="btn-primary" :disabled="moduleSaving || !newModuleTitle.trim()">
              {{ moduleSaving ? 'Добавляем…' : '+ Добавить модуль' }}
            </button>
          </form>
        </section>
      </div>

      <Teleport to="body">
        <div v-if="lessonEditor" class="lesson-backdrop" @click.self="closeLessonEditor">
          <div class="lesson-modal" role="dialog" aria-modal="true" aria-labelledby="lesson-modal-title">
            <header class="lesson-modal-head">
              <div>
                <p class="panel-kicker">{{ lessonEditor.id ? 'РЕДАКТИРОВАНИЕ УРОКА' : 'НОВЫЙ УРОК' }}</p>
                <h2 id="lesson-modal-title" class="lesson-modal-title">
                  {{ lessonEditor.id ? lessonEditor.title : 'Добавить урок' }}
                </h2>
              </div>
              <button type="button" class="modal-close" aria-label="Закрыть" @click="closeLessonEditor">×</button>
            </header>

            <div class="lesson-modal-body">
              <label class="field">
                <span>Название урока</span>
                <input v-model="lessonEditor.title" type="text" maxlength="160" placeholder="Например, Иерархия и ритм" />
              </label>

              <div class="type-switch">
                <button
                  type="button"
                  class="type-btn"
                  :class="{ active: lessonEditor.lessonType === 'video' }"
                  @click="lessonEditor.lessonType = 'video'"
                >
                  <span>▶</span> Видеоурок
                </button>
                <button
                  type="button"
                  class="type-btn"
                  :class="{ active: lessonEditor.lessonType === 'text' }"
                  @click="lessonEditor.lessonType = 'text'"
                >
                  <span>Т</span> Текстовый урок
                </button>
              </div>

              <label v-if="lessonEditor.lessonType === 'video'" class="field">
                <span>Ссылка на видео</span>
                <input
                  v-model="lessonEditor.videoUrl"
                  type="url"
                  placeholder="https://www.youtube.com/watch?v=… или ссылка на mp4"
                />
                <small class="field-note">
                  Поддерживаются YouTube, Vimeo и прямые ссылки на видеофайлы.
                </small>
              </label>

              <label class="field">
                <span>Короткое описание для программы</span>
                <input
                  v-model="lessonEditor.summary"
                  type="text"
                  maxlength="220"
                  placeholder="О чём урок в одном предложении"
                />
              </label>

              <label class="field">
                <span>Текст урока / конспект</span>
                <textarea
                  v-model="lessonEditor.contentText"
                  rows="7"
                  placeholder="Материал, который увидит студент на вкладке «Конспект»"
                ></textarea>
              </label>

              <p v-if="lessonError" class="form-error">{{ lessonError }}</p>
            </div>

            <footer class="lesson-modal-actions">
              <button
                v-if="lessonEditor.id"
                type="button"
                class="btn-danger"
                @click="removeLesson(lessonEditor)"
              >
                Удалить урок
              </button>
              <span class="actions-spacer"></span>
              <button type="button" class="btn-outline" @click="closeLessonEditor">Отмена</button>
              <button type="button" class="btn-primary" :disabled="lessonSaving" @click="saveLesson">
                {{ lessonSaving ? 'Сохраняем…' : 'Сохранить урок' }}
              </button>
            </footer>
          </div>
        </div>
      </Teleport>

      <TestBuilderModal
        v-if="testLesson"
        :lesson="testLesson"
        @close="testLesson = null"
        @saved="onTestSaved"
      />

      <Transition name="toast">
        <div v-if="toast" class="teacher-toast">{{ toast }}</div>
      </Transition>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { teacherStore } from '@/stores/teacherStore'
import { pluralize } from '@/utils/format'
import TestBuilderModal from '@/components/teacher/TestBuilderModal.vue'

const route = useRoute()
const router = useRouter()
const teacher = teacherStore

const course = computed(() => teacher.courseDetail)
const meta = reactive({ title: '', description: '', price: 0, isPublished: false })
const metaSaving = ref(false)
const metaError = ref('')

const newModuleTitle = ref('')
const moduleSaving = ref(false)
const editingModuleId = ref(null)
const moduleDraft = ref('')

const lessonEditor = ref(null)
const lessonSaving = ref(false)
const lessonError = ref('')

const testLesson = ref(null)
const toast = ref('')
let toastTimer = null

const notify = (message) => {
  toast.value = message
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { toast.value = '' }, 2800)
}

const syncMeta = (value) => {
  meta.title = value.title
  meta.description = value.description
  meta.price = value.price
  meta.isPublished = value.isPublished
}

const load = async () => {
  const loaded = await teacher.loadCourseDetail(route.params.id)
  if (loaded) syncMeta(loaded)
}

const saveMeta = async () => {
  metaError.value = ''

  if (!meta.title.trim() || !meta.description.trim()) {
    metaError.value = 'Название и описание не могут быть пустыми.'
    return
  }

  metaSaving.value = true
  try {
    const updated = await teacher.updateCourse(course.value.id, {
      title: meta.title.trim(),
      description: meta.description.trim(),
      price: Number(meta.price) || 0,
      isPublished: meta.isPublished
    })
    syncMeta(updated)
    notify('Настройки курса сохранены')
  } catch (error) {
    metaError.value = error?.response?.data?.error || 'Не удалось сохранить настройки курса.'
  } finally {
    metaSaving.value = false
  }
}

const togglePublish = async () => {
  metaSaving.value = true
  try {
    const updated = await teacher.updateCourse(course.value.id, {
      isPublished: !course.value.isPublished
    })
    syncMeta(updated)
    notify(updated.isPublished ? 'Курс опубликован' : 'Курс снят с публикации')
  } catch (error) {
    metaError.value = error?.response?.data?.error || 'Не удалось изменить статус курса.'
  } finally {
    metaSaving.value = false
  }
}

const addModule = async () => {
  if (!newModuleTitle.value.trim()) return
  moduleSaving.value = true
  try {
    await teacher.createModule(course.value.id, newModuleTitle.value.trim())
    newModuleTitle.value = ''
    notify('Модуль добавлен')
  } catch (error) {
    metaError.value = error?.response?.data?.error || 'Не удалось добавить модуль.'
  } finally {
    moduleSaving.value = false
  }
}

const startModuleRename = (module) => {
  editingModuleId.value = module.id
  moduleDraft.value = module.title
}

const cancelModuleRename = () => {
  editingModuleId.value = null
  moduleDraft.value = ''
}

const saveModule = async (module) => {
  if (!moduleDraft.value.trim()) return
  moduleSaving.value = true
  try {
    await teacher.updateModule(module.id, moduleDraft.value.trim())
    cancelModuleRename()
    notify('Название модуля обновлено')
  } catch (error) {
    metaError.value = error?.response?.data?.error || 'Не удалось переименовать модуль.'
  } finally {
    moduleSaving.value = false
  }
}

const removeModule = async (module) => {
  const confirmed = window.confirm(`Удалить модуль «${module.title}» вместе с уроками?`)
  if (!confirmed) return

  try {
    await teacher.deleteModule(module.id)
    notify('Модуль удалён')
  } catch (error) {
    metaError.value = error?.response?.data?.error || 'Не удалось удалить модуль.'
  }
}

const openNewLesson = (moduleId) => {
  lessonError.value = ''
  lessonEditor.value = {
    id: null,
    moduleId,
    title: '',
    lessonType: 'video',
    videoUrl: '',
    summary: '',
    contentText: ''
  }
}

const openLessonEditor = (lesson, moduleId) => {
  lessonError.value = ''
  lessonEditor.value = {
    id: lesson.id,
    moduleId,
    title: lesson.title,
    lessonType: lesson.lessonType || 'text',
    videoUrl: lesson.videoUrl || '',
    summary: lesson.summary || '',
    contentText: lesson.contentText || ''
  }
}

const closeLessonEditor = () => {
  if (lessonSaving.value) return
  lessonEditor.value = null
  lessonError.value = ''
}

const saveLesson = async () => {
  const editor = lessonEditor.value
  if (!editor) return

  lessonError.value = ''
  if (!editor.title.trim()) {
    lessonError.value = 'Укажите название урока.'
    return
  }
  if (editor.lessonType === 'video' && !editor.videoUrl.trim()) {
    lessonError.value = 'Добавьте ссылку на видео.'
    return
  }

  lessonSaving.value = true
  try {
    const payload = {
      title: editor.title.trim(),
      lessonType: editor.lessonType,
      videoUrl: editor.videoUrl.trim(),
      summary: editor.summary.trim(),
      contentText: editor.contentText.trim()
    }

    if (editor.id) {
      await teacher.updateLesson(editor.id, payload)
      notify('Урок обновлён')
    } else {
      await teacher.createLesson(editor.moduleId, payload)
      notify('Урок добавлен')
    }

    lessonEditor.value = null
  } catch (error) {
    lessonError.value = error?.response?.data?.error || 'Не удалось сохранить урок.'
  } finally {
    lessonSaving.value = false
  }
}

const removeLesson = async (lesson) => {
  const confirmed = window.confirm(`Удалить урок «${lesson.title}»?`)
  if (!confirmed) return

  try {
    await teacher.deleteLesson(lesson.id)
    lessonEditor.value = null
    notify('Урок удалён')
  } catch (error) {
    lessonError.value = error?.response?.data?.error || 'Не удалось удалить урок.'
  }
}

const removeCourse = async () => {
  const confirmed = window.confirm(`Удалить курс «${course.value.title}»? Это действие необратимо.`)
  if (!confirmed) return

  try {
    await teacher.deleteCourse(course.value.id)
    router.push('/teacher/courses')
  } catch (error) {
    metaError.value = error?.response?.data?.error || 'Не удалось удалить курс.'
  }
}

const onTestSaved = () => {
  testLesson.value = null
  notify('Тест сохранён: вопросы и правильные ключи обновлены')
}

onMounted(load)
watch(() => route.params.id, load)
</script>

<style scoped>
.teacher-course-editor {
  width: 100%;
  max-width: 1160px;
  margin: 0 auto;
}

.back-link {
  display: inline-block;
  margin-bottom: 20px;
  font-size: 10px;
  color: var(--color-secondary);
  text-decoration: none;
}

.back-link:hover {
  color: var(--color-graphite);
}

.eyebrow,
.panel-kicker {
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.14em;
  color: var(--color-secondary);
  text-transform: uppercase;
}

.page-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24px;
}

.page-title {
  margin-top: 9px;
  font-family: var(--font-display);
  font-size: clamp(27px, 3.2vw, 34px);
  line-height: 1.12;
  letter-spacing: -0.045em;
  overflow-wrap: anywhere;
}

.page-sub {
  margin-top: 7px;
  font-size: 10px;
  color: var(--color-secondary);
}

.head-actions {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-shrink: 0;
}

.status-chip {
  min-height: 25px;
  padding: 0 9px;
  display: inline-flex;
  align-items: center;
  border-radius: 4px;
  background: #E8E5DE;
  color: #625F57;
  font-size: 7px;
  font-weight: 700;
  letter-spacing: 0.05em;
  white-space: nowrap;
}

.status-chip.published {
  background: #DCE8D0;
  color: #47613A;
}

.btn-primary,
.btn-outline,
.btn-danger {
  min-height: 34px;
  padding: 0 14px;
  border-radius: 99px;
  font: inherit;
  font-size: 9px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.btn-primary {
  border: 0;
  background: #222320;
  color: #FFFFFF;
}

.btn-primary:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.btn-outline {
  border: 1px solid #D8D4C9;
  background: transparent;
  color: var(--color-graphite);
}

.btn-outline:hover {
  background: #F7F5EF;
}

.btn-danger {
  border: 1px solid #E4C8BF;
  background: transparent;
  color: #A0462C;
}

.btn-danger:hover {
  background: #FBECE6;
}

.editor-grid {
  display: grid;
  grid-template-columns: minmax(280px, 0.8fr) minmax(0, 1.35fr);
  align-items: start;
  gap: 14px;
  margin-top: 24px;
}

.panel {
  border: 1px solid #E9E5DB;
  border-radius: 11px;
  background: #FFFFFF;
  padding: 18px;
}

.panel-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 13px;
  border-bottom: 1px solid #ECE9E0;
}

.panel-title {
  margin-top: 5px;
  font-family: var(--font-body);
  font-size: 12px;
  font-weight: 600;
}

.meta-form {
  display: flex;
  flex-direction: column;
  gap: 13px;
  margin-top: 15px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field > span {
  font-size: 9px;
  font-weight: 600;
  color: #5D5E58;
}

.field input,
.field textarea {
  width: 100%;
  min-height: 38px;
  padding: 9px 10px;
  border: 1px solid #D8D4C9;
  border-radius: 7px;
  background: #FFFFFF;
  color: var(--color-graphite);
  font: inherit;
  font-size: 11px;
  line-height: 1.5;
  box-sizing: border-box;
}

.field textarea {
  resize: vertical;
}

.field input:focus,
.field textarea:focus,
.module-input:focus,
.choice-input:focus {
  outline: 2px solid rgba(241, 91, 53, 0.2);
  border-color: var(--color-accent);
}

.field-note {
  font-size: 8px;
  line-height: 1.4;
  color: #999990;
}

.meta-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  align-items: start;
}

.publish-toggle {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-top: 16px;
  cursor: pointer;
}

.toggle-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.toggle-copy strong {
  font-size: 9px;
  font-weight: 600;
}

.toggle-copy small {
  font-size: 8px;
  color: #999990;
}

.toggle-switch {
  width: 32px;
  height: 18px;
  padding: 2px;
  border-radius: 99px;
  background: #E4E0D6;
  box-sizing: border-box;
  transition: background 0.18s;
  flex-shrink: 0;
}

.toggle-switch span {
  display: block;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #FFFFFF;
  transition: transform 0.18s;
  box-shadow: 0 1px 3px rgba(28, 27, 23, 0.18);
}

.toggle-switch.on {
  background: #AAB690;
}

.toggle-switch.on span {
  transform: translateX(14px);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.form-error {
  font-size: 9px;
  color: var(--color-error);
}

.danger-zone {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px solid #ECE9E0;
}

.danger-zone strong {
  font-size: 9px;
  font-weight: 600;
}

.danger-zone p {
  margin-top: 3px;
  font-size: 8px;
  line-height: 1.4;
  color: #999990;
}

.program-head {
  align-items: center;
}

.program-count {
  font-size: 8px;
  color: #999990;
  white-space: nowrap;
}

.module-list {
  margin-top: 13px;
}

.module-block {
  border: 1px solid #ECE9E0;
  border-radius: 8px;
  overflow: hidden;
}

.module-block + .module-block {
  margin-top: 9px;
}

.module-head {
  display: flex;
  align-items: center;
  gap: 9px;
  min-height: 42px;
  padding: 6px 9px;
  background: #FBFAF6;
}

.module-index {
  width: 22px;
  flex-shrink: 0;
  font-size: 8px;
  color: #999990;
}

.module-title {
  flex: 1;
  min-width: 0;
  font-family: var(--font-body);
  font-size: 10px;
  font-weight: 600;
  overflow-wrap: anywhere;
}

.module-meta {
  font-size: 8px;
  color: #999990;
  white-space: nowrap;
}

.module-input {
  flex: 1;
  min-width: 0;
  min-height: 28px;
  padding: 0 8px;
  border: 1px solid #D8D4C9;
  border-radius: 5px;
  background: #FFFFFF;
  color: var(--color-graphite);
  font: inherit;
  font-size: 10px;
  box-sizing: border-box;
}

.mini-btn {
  min-height: 24px;
  padding: 0 8px;
  border: 1px solid #DED9CC;
  border-radius: 99px;
  background: transparent;
  color: #6C6D67;
  font: inherit;
  font-size: 7.5px;
  cursor: pointer;
  white-space: nowrap;
}

.mini-btn:hover {
  background: #F3F0E8;
}

.mini-btn.save {
  border-color: #222320;
  background: #222320;
  color: #FFFFFF;
}

.mini-btn.danger:hover {
  border-color: #E4C8BF;
  color: #A0462C;
}

.lesson-list {
  list-style: none;
}

.lesson-row {
  display: flex;
  align-items: center;
  gap: 9px;
  min-height: 48px;
  padding: 7px 9px;
  border-top: 1px solid #F1EEE7;
}

.lesson-type {
  width: 24px;
  height: 24px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 5px;
  background: #EEE4F7;
  color: #5F4875;
  font-size: 8px;
  font-weight: 700;
  flex-shrink: 0;
}

.lesson-type.video {
  background: #E4E9D3;
  color: #4C563A;
}

.lesson-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.lesson-info strong {
  font-size: 9.5px;
  font-weight: 600;
  overflow-wrap: anywhere;
}

.lesson-info small {
  font-size: 7.5px;
  color: #999990;
}

.test-badge {
  min-height: 18px;
  padding: 0 6px;
  display: inline-flex;
  align-items: center;
  border-radius: 3px;
  background: #E4E9D3;
  color: #4C563A;
  font-size: 7px;
  font-weight: 600;
  white-space: nowrap;
}

.test-badge.muted {
  background: #F1EEE7;
  color: #9A9A92;
}

.lesson-actions {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

.row-btn {
  min-height: 24px;
  padding: 0 8px;
  border: 1px solid #E1DDD2;
  border-radius: 99px;
  background: transparent;
  color: #55564F;
  font: inherit;
  font-size: 7.5px;
  font-weight: 600;
  cursor: pointer;
}

.row-btn:hover {
  background: #F6F3EB;
}

.row-btn.accent {
  border-color: #C9D1B5;
  color: #4C563A;
}

.row-btn.remove {
  width: 22px;
  padding: 0;
  border-color: transparent;
  color: #A3A39B;
  font-size: 13px;
}

.row-btn.remove:hover {
  color: var(--color-error);
}

.module-empty {
  padding: 12px 9px;
  border-top: 1px solid #F1EEE7;
  font-size: 8.5px;
  color: #999990;
}

.add-lesson {
  width: 100%;
  min-height: 32px;
  padding: 0 9px;
  border: 0;
  border-top: 1px dashed #E4E0D6;
  background: transparent;
  color: #6C6D67;
  font: inherit;
  font-size: 8.5px;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
}

.add-lesson:hover {
  background: #F9F7F1;
  color: var(--color-accent);
}

.empty-program {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-top: 14px;
  padding: 20px;
  border: 1px dashed #D8D4C9;
  border-radius: 8px;
}

.empty-program-mark {
  width: 36px;
  height: 36px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: #E4E9D3;
  color: #4C563A;
  font-size: 9px;
  font-weight: 700;
  flex-shrink: 0;
}

.empty-program h3 {
  font-family: var(--font-body);
  font-size: 10.5px;
  font-weight: 600;
}

.empty-program p {
  max-width: 380px;
  margin-top: 3px;
  font-size: 8.5px;
  line-height: 1.5;
  color: var(--color-secondary);
}

.add-module {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  margin-top: 16px;
  padding-top: 15px;
  border-top: 1px solid #ECE9E0;
}

.add-module .field {
  flex: 1;
}

.lesson-backdrop {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 22px;
  background: rgba(28, 27, 23, 0.42);
  backdrop-filter: blur(2px);
}

.lesson-modal {
  width: min(620px, 100%);
  max-height: calc(var(--app-vh) - 44px);
  display: flex;
  flex-direction: column;
  border-radius: 14px;
  background: #FBFAF6;
  box-shadow: 0 24px 80px rgba(28, 27, 23, 0.2);
  overflow: hidden;
}

.lesson-modal-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18px;
  padding: 21px 23px 15px;
  border-bottom: 1px solid #ECE9E0;
}

.lesson-modal-title {
  margin-top: 6px;
  font-family: var(--font-display);
  font-size: 21px;
  letter-spacing: -0.04em;
  overflow-wrap: anywhere;
}

.modal-close {
  width: 30px;
  height: 30px;
  border: 0;
  background: transparent;
  color: var(--color-secondary);
  font-size: 23px;
  cursor: pointer;
}

.lesson-modal-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 13px;
  padding: 16px 23px;
  overflow-y: auto;
}

.type-switch {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 7px;
}

.type-btn {
  min-height: 40px;
  padding: 0 11px;
  display: flex;
  align-items: center;
  gap: 8px;
  border: 1px solid #DED9CC;
  border-radius: 7px;
  background: #FFFFFF;
  color: #55564F;
  font: inherit;
  font-size: 9.5px;
  font-weight: 600;
  cursor: pointer;
}

.type-btn span {
  width: 21px;
  height: 21px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  background: #F1EEE7;
  font-size: 8px;
}

.type-btn.active {
  border-color: #222320;
  background: #222320;
  color: #FFFFFF;
}

.type-btn.active span {
  background: rgba(255, 255, 255, 0.14);
}

.lesson-modal-actions {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 13px 23px;
  border-top: 1px solid #ECE9E0;
}

.actions-spacer {
  flex: 1;
}

.loading-state {
  min-height: 320px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  font-size: 11px;
  color: var(--color-secondary);
}

.loading-pulse {
  width: 28px;
  height: 28px;
  border: 2px solid #D8D4C9;
  border-top-color: var(--color-accent);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

.empty-card {
  display: flex;
  align-items: center;
  gap: 14px;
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
  background: #F6D9C9;
  color: #8C3F22;
  font-weight: 700;
}

.empty-card h1 {
  font-family: var(--font-body);
  font-size: 13px;
  font-weight: 600;
}

.empty-card p {
  margin-top: 3px;
  font-size: 10px;
  color: var(--color-secondary);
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

@keyframes spin {
  to { transform: rotate(360deg); }
}

@media (max-width: 980px) {
  .editor-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 760px) {
  .page-head {
    flex-direction: column;
  }

  .head-actions {
    flex-wrap: wrap;
  }

  .lesson-row {
    flex-wrap: wrap;
  }

  .lesson-actions {
    width: 100%;
    padding-left: 33px;
  }

  .add-module {
    flex-direction: column;
    align-items: stretch;
  }
}

@media (max-width: 560px) {
  .meta-row,
  .type-switch {
    grid-template-columns: 1fr;
  }

  .module-head {
    flex-wrap: wrap;
  }

  .module-title {
    flex-basis: calc(100% - 31px);
  }

  .module-meta {
    margin-left: 31px;
  }

  .lesson-backdrop {
    padding: 0;
  }

  .lesson-modal {
    width: 100%;
    height: 100%;
    max-height: var(--app-vh);
    border-radius: 0;
  }

  .lesson-modal-head,
  .lesson-modal-body,
  .lesson-modal-actions {
    padding-left: 16px;
    padding-right: 16px;
  }

  .lesson-modal-actions {
    flex-wrap: wrap;
  }
}
</style>
