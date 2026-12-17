<template>
  <div class="teacher-review-page">
    <router-link to="/teacher/reviews" class="back-link">← Все работы</router-link>

    <div v-if="teacher.reviewLoading" class="loading-state">
      <div class="loading-pulse"></div>
      <p>Открываем работу…</p>
    </div>

    <div v-else-if="!review" class="empty-card">
      <span class="empty-mark">!</span>
      <div>
        <h1>Работа не найдена</h1>
        <p>Возможно, она уже удалена или принадлежит другому преподавателю.</p>
      </div>
    </div>

    <template v-else>
      <header class="page-head">
        <div>
          <p class="eyebrow">ПРОВЕРКА РАБОТЫ / {{ statusLabel }}</p>
          <h1 class="page-title">{{ review.student.name }}</h1>
          <p class="page-sub">
            {{ review.course.title }} / {{ review.module.title }} / {{ review.lesson.title }}
          </p>
        </div>
        <span class="head-status" :class="review.status">{{ statusLabel }}</span>
      </header>

      <div class="review-grid">
        <div class="review-left">
          <section class="work-card">
            <div class="work-card-head">
              <div>
                <p class="card-kicker">РАБОТА СТУДЕНТА</p>
                <h2 class="card-title">{{ review.fileName }}</h2>
                <p class="card-meta">Сдано {{ formatDateTime(review.submittedAt) }}</p>
              </div>
              <button type="button" class="btn-outline" @click="fileOpen = true">
                Открыть файл ↗
              </button>
            </div>

            <button type="button" class="poster-wrap" :class="`poster-${posterVariant}`" @click="fileOpen = true">
              <span class="poster-kicker">УРОК {{ String(review.lesson.id).padStart(2, '0') }} / УЧЕБНЫЙ СЛАЙД</span>
              <strong class="poster-title">Сначала —<br>главное.</strong>
              <span class="poster-sub">Потом — всё остальное.</span>
              <span class="poster-rule"></span>
              <span class="poster-caption">Визуальная иерархия / 2026</span>
            </button>

            <div class="student-comment">
              <p class="card-kicker">КОММЕНТАРИЙ СТУДЕНТА</p>
              <blockquote>{{ review.comment || 'Студент не оставил комментарий к работе.' }}</blockquote>
            </div>
          </section>

          <section class="history-card">
            <div class="card-head-simple">
              <h2 class="card-title">История работ студента</h2>
              <span>{{ teacher.review.history.length }}</span>
            </div>
            <ul v-if="teacher.review.history.length" class="history-list">
              <li v-for="item in teacher.review.history" :key="item.id">
                <span class="history-dot"></span>
                <div>
                  <p>{{ item.fileName }}</p>
                  <span>{{ formatDateTime(item.submittedAt) }}</span>
                </div>
                <span class="history-grade">{{ item.grade ? `${item.grade}/5` : '—' }}</span>
              </li>
            </ul>
            <p v-else class="history-empty">Других работ этого студента пока нет.</p>
          </section>
        </div>

        <aside class="review-right">
          <section class="student-card">
            <span class="student-avatar">{{ initials(review.student.name) }}</span>
            <div>
              <h2 class="student-name">{{ review.student.name }}</h2>
              <p class="student-email">{{ review.student.email }}</p>
            </div>
            <div class="student-stats">
              <div>
                <span>Курс</span>
                <strong>{{ review.course.title }}</strong>
              </div>
              <div>
                <span>Модуль</span>
                <strong>{{ review.module.title }}</strong>
              </div>
              <div>
                <span>Урок</span>
                <strong>{{ review.lesson.title }}</strong>
              </div>
            </div>
          </section>

          <section class="grade-card">
            <p class="card-kicker">ОЦЕНКА И ОТЗЫВ</p>

            <div class="grade-row">
              <button
                v-for="value in [5, 4, 3, 2]"
                :key="value"
                type="button"
                class="grade-button"
                :class="{ active: grade === value }"
                @click="grade = value"
              >
                {{ value }}
              </button>
            </div>

            <div class="quick-phrases">
              <button
                v-for="phrase in quickPhrases"
                :key="phrase.label"
                type="button"
                @click="usePhrase(phrase.text)"
              >
                {{ phrase.label }}
              </button>
            </div>

            <label class="comment-label" for="teacher-comment">Комментарий студенту</label>
            <textarea
              id="teacher-comment"
              v-model="comment"
              class="comment-input"
              rows="6"
              placeholder="Что получилось хорошо и что стоит доработать?"
            ></textarea>

            <p v-if="error" class="form-error">{{ error }}</p>
            <p v-if="success" class="form-success">{{ success }}</p>

            <div class="grade-actions">
              <button type="button" class="btn-primary" :disabled="saving || !grade" @click="save('reviewed')">
                {{ saving && lastAction === 'reviewed' ? 'Сохраняем…' : 'Зачесть работу' }}
              </button>
              <button type="button" class="btn-rework" :disabled="saving || !comment.trim()" @click="save('rework')">
                На доработку
              </button>
            </div>
          </section>

          <section v-if="review.teacherComment" class="last-feedback">
            <p class="card-kicker">ПОСЛЕДНИЙ ОТЗЫВ</p>
            <p>{{ review.teacherComment }}</p>
          </section>
        </aside>
      </div>

      <Teleport to="body">
        <div v-if="fileOpen" class="file-backdrop" @click.self="fileOpen = false">
          <div class="file-modal">
            <button type="button" class="file-close" aria-label="Закрыть" @click="fileOpen = false">×</button>
            <p class="file-modal-label">ДЕМОНСТРАЦИОННЫЙ ФАЙЛ / {{ review.fileName }}</p>
            <div class="poster-wrap large-poster" :class="`poster-${posterVariant}`">
              <span class="poster-kicker">УРОК {{ String(review.lesson.id).padStart(2, '0') }} / УЧЕБНЫЙ СЛАЙД</span>
              <strong class="poster-title">Сначала —<br>главное.</strong>
              <span class="poster-sub">Потом — всё остальное.</span>
              <span class="poster-rule"></span>
              <span class="poster-caption">Визуальная иерархия / 2026</span>
            </div>
            <p class="file-note">В прототипе реальная загрузка файла заменена демонстрационным макетом.</p>
          </div>
        </div>
      </Teleport>

      <Transition name="toast">
        <div v-if="toast" class="teacher-toast">{{ toast }}</div>
      </Transition>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { teacherStore } from '@/stores/teacherStore'
import { formatDateTime, initials } from '@/utils/format'

const route = useRoute()
const teacher = teacherStore
const grade = ref(null)
const comment = ref('')
const error = ref('')
const success = ref('')
const saving = ref(false)
const lastAction = ref('')
const fileOpen = ref(false)
const toast = ref('')
let toastTimer = null

const quickPhrases = [
  { label: 'Хорошая иерархия', text: 'Хорошая иерархия: взгляд идёт от заголовка к дате и описанию. Продолжайте в том же духе.' },
  { label: 'Добавить воздух', text: 'Композиция работает. Добавьте немного больше воздуха между смысловыми блоками — станет легче читать.' },
  { label: 'Усилить акцент', text: 'Главный акцент пока читается не сразу. Попробуйте усилить разницу между заголовком и второстепенным текстом.' }
]

const review = computed(() => teacher.review.item)
const posterVariant = computed(() => (Number(review.value?.id || 1) % 4))
const statusLabel = computed(() => {
  if (review.value?.status === 'reviewed') return 'ПРОВЕРЕНО'
  if (review.value?.status === 'rework') return 'НА ДОРАБОТКУ'
  return 'НА ПРОВЕРКЕ'
})

const syncForm = () => {
  grade.value = review.value?.grade || null
  comment.value = review.value?.teacherComment || ''
  error.value = ''
  success.value = ''
}

const load = async () => {
  const loaded = await teacher.loadReview(route.params.id)

  if (loaded) {
    syncForm()
    document.title = `${loaded.student.name} — проверка работы`
  }
}

const usePhrase = (text) => {
  comment.value = text
}

const save = async (action) => {
  if (!review.value) return

  error.value = ''
  success.value = ''

  if (action === 'reviewed' && !grade.value) {
    error.value = 'Поставьте оценку от 2 до 5.'
    return
  }
  if (!comment.value.trim()) {
    error.value = 'Добавьте комментарий для студента.'
    return
  }

  saving.value = true
  lastAction.value = action

  try {
    await teacher.saveReview(review.value.id, {
      action,
      grade: action === 'reviewed' ? grade.value : null,
      comment: comment.value.trim()
    })

    syncForm()
    success.value = action === 'reviewed'
      ? 'Работа проверена. Оценка и комментарий сохранены.'
      : 'Работа отправлена на доработку.'
    toast.value = success.value

    if (action === 'reviewed') {
      await teacher.loadDashboard()
    }

    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => { toast.value = '' }, 2800)
  } catch (saveError) {
    error.value = saveError?.response?.data?.error || 'Не удалось сохранить проверку.'
  } finally {
    saving.value = false
    lastAction.value = ''
  }
}

onMounted(load)
watch(() => route.params.id, load)
</script>

<style scoped>
.teacher-review-page {
  width: 100%;
  max-width: 1120px;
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
.card-kicker {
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
  margin-bottom: 22px;
}

.page-title {
  margin-top: 8px;
  font-family: var(--font-display);
  font-size: clamp(26px, 3.1vw, 33px);
  line-height: 1.1;
  letter-spacing: -0.045em;
}

.page-sub {
  margin-top: 7px;
  font-size: 11px;
  color: var(--color-secondary);
}

.head-status {
  margin-top: 6px;
  min-height: 24px;
  padding: 0 9px;
  display: inline-flex;
  align-items: center;
  border-radius: 4px;
  background: #E8E5DE;
  color: #625F57;
  font-size: 8px;
  font-weight: 700;
  letter-spacing: 0.05em;
  white-space: nowrap;
}

.head-status.reviewed {
  background: #DCE8D0;
  color: #47613A;
}

.head-status.rework {
  background: #F6D9C9;
  color: #8C3F22;
}

.review-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 318px;
  align-items: start;
  gap: 18px;
}

.review-left {
  display: flex;
  flex-direction: column;
  gap: 15px;
  min-width: 0;
}

.work-card,
.history-card,
.student-card,
.grade-card,
.last-feedback {
  border: 1px solid #E9E5DB;
  border-radius: 12px;
  background: #FFFFFF;
}

.work-card {
  padding: 18px;
}

.work-card-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
}

.card-title {
  margin-top: 6px;
  font-family: var(--font-body);
  font-size: 13px;
  font-weight: 600;
  line-height: 1.3;
}

.card-meta {
  margin-top: 4px;
  font-size: 9px;
  color: #999990;
}

.btn-outline {
  min-height: 29px;
  padding: 0 11px;
  border: 1px solid #D8D4C9;
  border-radius: 99px;
  background: transparent;
  color: var(--color-graphite);
  font: inherit;
  font-size: 9px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.btn-outline:hover {
  background: #F7F5EF;
}

.poster-wrap {
  width: 100%;
  margin-top: 16px;
  border: 0;
  border-radius: 7px;
  padding: 34px 36px 30px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  text-align: left;
  cursor: pointer;
  box-sizing: border-box;
  background: #232421;
  color: #F3F0E8;
  min-height: 300px;
  overflow: hidden;
}

.poster-0 {
  background: #232421;
  color: #F3F0E8;
}

.poster-1 {
  background: #E9E2F6;
  color: #302A3A;
}

.poster-2 {
  background: #F0D9CD;
  color: #5A3120;
}

.poster-3 {
  background: #DDE4D2;
  color: #31382B;
}

.poster-kicker {
  font-size: 8px;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  opacity: 0.65;
}

.poster-title {
  margin-top: auto;
  font-family: var(--font-display);
  font-size: clamp(36px, 5.2vw, 62px);
  font-weight: 700;
  line-height: 0.94;
  letter-spacing: -0.075em;
}

.poster-sub {
  margin-top: 18px;
  font-size: 13px;
  opacity: 0.85;
}

.poster-rule {
  width: 50%;
  height: 1px;
  margin: 20px 0 12px;
  background: currentColor;
  opacity: 0.3;
}

.poster-caption {
  font-size: 8px;
  letter-spacing: 0.05em;
  opacity: 0.55;
  text-transform: uppercase;
}

.student-comment {
  margin-top: 18px;
  padding-top: 16px;
  border-top: 1px solid #ECE9E0;
}

.student-comment blockquote {
  margin: 8px 0 0;
  font-size: 11px;
  line-height: 1.55;
  color: #4F504A;
}

.history-card {
  padding: 17px 18px;
}

.card-head-simple {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.card-head-simple .card-title {
  margin: 0;
}

.card-head-simple > span {
  font-size: 9px;
  color: #999990;
}

.history-list {
  list-style: none;
  margin-top: 12px;
}

.history-list li {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 9px 0;
}

.history-list li + li {
  border-top: 1px solid #F0EDE5;
}

.history-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #C6CBAD;
  flex-shrink: 0;
}

.history-list li > div {
  flex: 1;
  min-width: 0;
}

.history-list p {
  font-size: 10px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.history-list li > div span {
  font-size: 8px;
  color: #9A9A92;
}

.history-grade {
  font-size: 10px;
  font-weight: 600;
}

.history-empty {
  margin-top: 12px;
  font-size: 10px;
  color: var(--color-secondary);
}

.review-right {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.student-card {
  padding: 17px;
}

.student-avatar {
  width: 42px;
  height: 42px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: linear-gradient(135deg, #E4D4C9, #B9C7A5);
  font-size: 11px;
  font-weight: 700;
  color: #48433B;
}

.student-name {
  margin-top: 9px;
  font-family: var(--font-display);
  font-size: 15px;
  letter-spacing: -0.03em;
}

.student-email {
  margin-top: 3px;
  font-size: 9px;
  color: var(--color-secondary);
}

.student-stats {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 14px;
  padding-top: 13px;
  border-top: 1px solid #ECE9E0;
}

.student-stats div {
  display: flex;
  justify-content: space-between;
  gap: 14px;
}

.student-stats span {
  font-size: 8.5px;
  color: #999990;
}

.student-stats strong {
  font-size: 9px;
  font-weight: 600;
  text-align: right;
}

.grade-card {
  padding: 17px;
}

.grade-row {
  display: flex;
  gap: 5px;
  margin-top: 13px;
}

.grade-button {
  width: 39px;
  height: 36px;
  border: 1px solid #E0DCD1;
  border-radius: 6px;
  background: #FBFAF6;
  color: var(--color-graphite);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.grade-button.active {
  background: #222320;
  border-color: #222320;
  color: #FFFFFF;
}

.quick-phrases {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 14px;
}

.quick-phrases button {
  min-height: 24px;
  padding: 0 8px;
  border: 1px solid #E4E0D6;
  border-radius: 99px;
  background: transparent;
  color: #6C6D67;
  font: inherit;
  font-size: 8px;
  cursor: pointer;
}

.quick-phrases button:hover {
  background: #F5F2EA;
}

.comment-label {
  display: block;
  margin: 15px 0 7px;
  font-size: 9px;
  font-weight: 600;
}

.comment-input {
  width: 100%;
  min-height: 108px;
  padding: 10px 11px;
  border: 1px solid #D8D4C9;
  border-radius: 7px;
  background: #FFFFFF;
  color: var(--color-graphite);
  font: inherit;
  font-size: 10px;
  line-height: 1.5;
  resize: vertical;
  box-sizing: border-box;
}

.comment-input:focus {
  outline: 2px solid rgba(241, 91, 53, 0.24);
  border-color: var(--color-accent);
}

.form-error,
.form-success {
  margin-top: 8px;
  font-size: 9px;
  line-height: 1.4;
}

.form-error {
  color: var(--color-error);
}

.form-success {
  color: #4A6B38;
}

.grade-actions {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 13px;
}

.btn-primary,
.btn-rework {
  min-height: 35px;
  border-radius: 99px;
  font: inherit;
  font-size: 10px;
  font-weight: 600;
  cursor: pointer;
}

.btn-primary {
  border: 0;
  background: #222320;
  color: #FFFFFF;
}

.btn-primary:hover {
  background: #3A3B36;
}

.btn-primary:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.btn-rework {
  border: 1px solid #D8D4C9;
  background: transparent;
  color: var(--color-graphite);
}

.btn-rework:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.last-feedback {
  padding: 17px;
}

.last-feedback > p:last-child {
  margin-top: 8px;
  font-size: 10px;
  line-height: 1.55;
  color: #4F504A;
}

.loading-state {
  min-height: 300px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: var(--color-secondary);
  font-size: 11px;
}

.loading-pulse {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 2px solid #D8D4C9;
  border-top-color: var(--color-accent);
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

.file-backdrop {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(28, 27, 23, 0.55);
}

.file-modal {
  position: relative;
  width: min(760px, 100%);
  max-height: calc(var(--app-vh) - 48px);
  overflow: auto;
  padding: 22px;
  border-radius: 13px;
  background: #F8F6EF;
  box-sizing: border-box;
}

.file-close {
  position: absolute;
  top: 12px;
  right: 15px;
  width: 30px;
  height: 30px;
  border: 0;
  background: transparent;
  color: var(--color-secondary);
  font-size: 23px;
  cursor: pointer;
}

.file-modal-label {
  margin-bottom: 12px;
  font-size: 9px;
  letter-spacing: 0.1em;
  color: var(--color-secondary);
}

.large-poster {
  margin-top: 0;
  min-height: 390px;
}

.file-note {
  margin-top: 10px;
  font-size: 9px;
  color: #9A9A92;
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

@keyframes spin {
  to { transform: rotate(360deg); }
}

@media (max-width: 920px) {
  .review-grid {
    grid-template-columns: 1fr;
  }

  .review-right {
    display: grid;
    grid-template-columns: 1fr 1fr;
    align-items: start;
  }

  .last-feedback {
    grid-column: 1 / -1;
  }
}

@media (max-width: 650px) {
  .page-head,
  .work-card-head {
    flex-direction: column;
  }

  .review-right {
    grid-template-columns: 1fr;
  }

  .poster-wrap {
    min-height: 240px;
    padding: 24px 22px 22px;
  }

  .large-poster {
    min-height: 280px;
  }
}
</style>
