<!-- src/views/HomeworkView.vue -->
<template>
  <div class="homework-page">
    <div class="homework-shell">
      <button class="btn-back" @click="$router.push('/lesson')">← Вернуться к уроку</button>

      <header class="homework-header">
        <h1 class="homework-title">Типографический плакат</h1>
        <p class="homework-meta">Домашнее задание / Модуль 02 · Иерархия и ритм</p>
        <span class="status-chip" :class="statusClass">{{ statusLabel }}</span>
      </header>

      <div class="homework-grid">
        <!-- ЛЕВАЯ ЧАСТЬ: РАБОТА -->
        <main class="homework-main">
          <!-- ЧЕРНОВИК -->
          <template v-if="store.homework.status === 'draft'">
            <section class="work-section">
              <h2 class="section-title">Ваша работа</h2>
              <p class="section-desc">Прикрепите макет или опишите решение в комментарии.</p>

              <!-- Работа ещё не добавлена -->
              <div v-if="!hasWork" class="work-card empty">
                <h3 class="card-title">Работа пока не добавлена</h3>
                <div class="card-text">
                  <p>В рабочем сайте здесь можно загрузить файл или ввести текст.</p>
                  <p>В прототипе используйте готовый пример ответа.</p>
                </div>
                <button class="btn-example" @click="store.addHomeworkExample()">
                  Добавить пример работы +
                </button>
              </div>

              <!-- Пример добавлен -->
              <div v-else class="work-card">
                <div class="file-row">
                  <span class="file-icon">PDF</span>
                  <div class="file-info">
                    <span class="file-name">{{ store.homework.fileName }}</span>
                    <span class="file-note">PDF · 2,4 МБ · Демонстрационный файл</span>
                  </div>
                </div>

                <div class="card-divider"></div>

                <label class="comment-label" for="homework-comment">Комментарий к решению</label>
                <textarea
                  id="homework-comment"
                  v-model="store.homework.comment"
                  class="comment-input"
                  rows="4"
                  placeholder="Опишите идею и решение"
                ></textarea>
              </div>
            </section>

            <div class="actions">
              <button
                class="btn-submit"
                :class="{ active: hasWork }"
                :disabled="!hasWork"
                @click="store.submitHomework()"
              >
                Отправить на проверку →
              </button>

              <button v-if="hasWork" class="btn-outline" @click="store.resetHomework()">
                Убрать пример
              </button>
            </div>

            <p class="demo-note">Демонстрационный сценарий: реальный файл не загружается.</p>
          </template>

          <!-- ОТПРАВЛЕНО НА ПРОВЕРКУ -->
          <template v-else-if="store.homework.status === 'submitted'">
            <div class="work-card submitted-card">
              <h2 class="result-card-title">Работа отправлена</h2>
              <p class="submitted-file">{{ store.homework.fileName }}</p>
              <p class="result-card-text">
                Ваш комментарий сохранён. Преподаватель посмотрит
                на иерархию, акценты и интервалы в макете.
              </p>

              <div class="next-block">
                <h3 class="next-title">Что дальше?</h3>
                <p class="next-text">
                  Отзыв появится в карточке задания.<br>
                  В прототипе можно сразу открыть пример проверки.
                </p>
              </div>
            </div>

            <div class="actions">
              <button class="btn-orange" @click="store.showHomeworkReview()">
                Показать пример проверки →
              </button>
              <button class="btn-outline" @click="$router.push('/dashboard')">
                Моё обучение ↗
              </button>
            </div>
          </template>

          <!-- ОТЗЫВ ПРЕПОДАВАТЕЛЯ -->
          <template v-else>
            <div class="work-card review-card">
              <h2 class="result-card-title">Работа зачтена. Хороший ритм!</h2>
              <p class="review-author">АННА МИРОНОВА / ПРЕПОДАВАТЕЛЬ</p>

              <blockquote class="review-quote">
                «Заголовок сразу привлекает внимание, а дата и описание
                читаются во вторую очередь — иерархия работает.
                Хорошо, что вы ограничились одним акцентным цветом.
                <br><br>
                На будущее: добавьте немного воздуха между датой
                и основным описанием. Так блоки будут ещё яснее.
                Продолжайте экспериментировать!»
              </blockquote>

              <p class="review-footer">Демонстрационный отзыв к отправленному примеру</p>
            </div>

            <div class="actions">
              <button class="btn-orange" @click="$router.push('/dashboard')">
                Вернуться к обучению →
              </button>
              <button class="btn-outline" @click="$router.push('/lesson')">
                Открыть урок ↗
              </button>
            </div>
          </template>
        </main>

        <!-- ПРАВАЯ ЧАСТЬ: ЗАДАНИЕ -->
        <aside class="practice-card">
          <p class="practice-label">ПРАКТИКА / 01</p>
          <h2 class="practice-title">Соберите<br>свой акцент.</h2>
          <p class="practice-text">
            Создайте плакат о событии.<br>
            Используйте только текст<br>
            и один акцентный цвет.
          </p>

          <div class="practice-divider"></div>

          <h3 class="criteria-title">Критерии проверки</h3>
          <ol class="criteria-list">
            <li><span>01</span>Есть три уровня иерархии</li>
            <li><span>02</span>Главный акцент считывается</li>
            <li><span>03</span>Интервалы задают ритм</li>
          </ol>

          <p class="practice-format">Формат: PDF, PNG или ссылка</p>
        </aside>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { courseStore } from '@/stores/courseStore'

const store = courseStore
const route = useRoute()

const hasWork = computed(() => Boolean(store.homework.fileName))

const statusLabel = computed(() => {
  if (store.homework.status === 'submitted') return 'НА ПРОВЕРКЕ'
  if (store.homework.status === 'reviewed') return 'ЗАЧТЕНО'
  return hasWork.value ? 'ЧЕРНОВИК' : 'ОЖИДАЕТ ОТПРАВКИ'
})

const statusClass = computed(() => store.homework.status)

// Позволяет открыть любой сценарий напрямую: /homework?state=submitted
const applyScenarioFromQuery = async () => {
  const scenario = route.query.state

  if (scenario === 'draft') {
    await store.resetHomework()
    return
  }

  if (scenario === 'submitted' || scenario === 'reviewed') {
    if (!store.homework.fileName) await store.addHomeworkExample()
    store.homework.status = scenario
  }
}

onMounted(async () => {
  // Дожидаемся загрузки курса, иначе init() из App.vue может перезаписать
  // демонстрационное состояние данными из базы после его применения.
  await store.init()

  if (route.query.state) {
    await applyScenarioFromQuery()
  } else {
    await store.loadHomework()
  }
})

watch(() => route.query.state, async (state) => {
  if (state) {
    await applyScenarioFromQuery()
  } else {
    await store.loadHomework()
  }
})
</script>

<style scoped>
.homework-page {
  background: var(--color-paper);
  padding: 20px 5vw 14px;
}

.homework-shell {
  max-width: 1024px;
  margin: 0 auto;
}

.btn-back {
  background: none;
  border: none;
  color: var(--color-secondary);
  font-size: 14px;
  cursor: pointer;
  padding: 0;
  margin-bottom: 20px;
  transition: color 0.2s;
}

.btn-back:hover { color: var(--color-graphite); }

.homework-header { margin-bottom: 24px; }

.homework-title {
  font-family: var(--font-display);
  font-size: 34px;
  font-weight: 500;
  letter-spacing: -0.02em;
  line-height: 1.1;
  margin: 0 0 10px;
  overflow-wrap: break-word;
}

.homework-meta {
  font-size: 15px;
  color: var(--color-secondary);
  margin: 0 0 16px;
}

.status-chip {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  padding: 5px 14px;
  border-radius: 2px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-graphite);
}

.status-chip.draft { background: #E3E0D6; }
.status-chip.submitted { background: var(--color-lavender); }
.status-chip.reviewed { background: var(--color-sage); }

.homework-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 328px;
  gap: 24px;
  align-items: start;
}

.homework-main { min-width: 0; }

.section-title {
  font-family: var(--font-display);
  font-size: 24px;
  font-weight: 500;
  letter-spacing: -0.02em;
  margin: 0 0 8px;
}

.section-desc {
  font-size: 15px;
  color: var(--color-secondary);
  margin: 0 0 20px;
}

.work-card {
  background: white;
  border-radius: 4px;
  padding: 26px 32px 28px;
}

.card-title {
  font-size: 18px;
  font-weight: 600;
  margin: 0 0 14px;
}

.card-text {
  font-size: 15px;
  line-height: 1.55;
  color: var(--color-secondary);
  margin-bottom: 20px;
}

.card-text p { margin: 0; }

.btn-example {
  width: 100%;
  max-width: 280px;
  padding: 13px 20px;
  border: 1px solid var(--color-graphite);
  border-radius: 4px;
  background: transparent;
  color: var(--color-graphite);
  font-family: var(--font-body);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s;
}

.btn-example:hover { background: rgba(34, 35, 32, 0.05); }

/* Добавленный пример */
.file-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 18px;
}

.file-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: 3px;
  background: var(--color-lavender);
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.05em;
}

.file-info { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.file-name { font-size: 15px; font-weight: 600; }
.file-note { font-size: 12px; color: var(--color-secondary); }

.card-divider {
  height: 1px;
  background: #E5E2DA;
  margin-bottom: 18px;
}

.comment-label {
  display: block;
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 8px;
}

.comment-input {
  width: 100%;
  box-sizing: border-box;
  resize: vertical;
  min-height: 104px;
  border: 1px solid #E5E2DA;
  border-radius: 4px;
  background: #FDFCF9;
  padding: 14px 16px;
  font-family: var(--font-body);
  font-size: 14px;
  line-height: 1.5;
  color: var(--color-graphite);
  outline: none;
}

.comment-input:focus { border-color: var(--color-graphite); }

.actions {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
  margin-top: 20px;
}

.btn-submit,
.btn-orange,
.btn-outline {
  min-height: 46px;
  padding: 12px 24px;
  border-radius: 4px;
  font-family: var(--font-body);
  font-size: 14px;
  font-weight: 600;
  border: 1px solid transparent;
  transition: all 0.2s;
}

.btn-submit {
  min-width: 279px;
  background: #E3E0D6;
  color: #9A9A94;
  cursor: not-allowed;
}

.btn-submit.active {
  background: var(--color-accent);
  color: white;
  cursor: pointer;
}

.btn-submit.active:hover { background: var(--color-accent-hover); }

.btn-orange {
  min-width: 298px;
  background: var(--color-accent);
  color: white;
  cursor: pointer;
}

.btn-orange:hover { background: var(--color-accent-hover); }

.btn-outline {
  min-width: 222px;
  background: transparent;
  border-color: var(--color-graphite);
  color: var(--color-graphite);
  cursor: pointer;
}

.btn-outline:hover { background: rgba(34, 35, 32, 0.05); }

.demo-note {
  font-size: 12px;
  color: #9B9B95;
  margin-top: 14px;
}

/* Отправлено на проверку */
.submitted-card { padding: 28px 32px; }

.result-card-title {
  font-family: var(--font-display);
  font-size: 26px;
  font-weight: 500;
  letter-spacing: -0.02em;
  line-height: 1.2;
  margin: 0 0 16px;
}

.submitted-file {
  font-size: 15px;
  font-weight: 500;
  margin: 0 0 12px;
}

.result-card-text {
  font-size: 15px;
  line-height: 1.55;
  color: var(--color-secondary);
  margin: 0 0 18px;
}

.next-block {
  background: var(--color-lavender);
  border-radius: 2px;
  padding: 16px 18px;
}

.next-title {
  font-size: 15px;
  font-weight: 600;
  margin: 0 0 6px;
}

.next-text {
  font-size: 13px;
  line-height: 1.5;
  color: var(--color-graphite);
  margin: 0;
}

/* Отзыв */
.review-card { padding: 26px 32px 22px; }

.review-author {
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--color-secondary);
  margin: 0 0 16px;
}

.review-quote {
  font-size: 15px;
  line-height: 1.55;
  color: var(--color-graphite);
  margin: 0 0 14px;
}

.review-footer {
  font-size: 12px;
  color: var(--color-secondary);
  border-top: 1px solid #E5E2DA;
  padding-top: 12px;
  margin: 0;
}

/* Правая колонка */
.practice-card {
  background: var(--color-sage);
  border-radius: 4px;
  padding: 24px 28px;
}

.practice-label {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-graphite);
  opacity: 0.72;
  margin: 0 0 20px;
}

.practice-title {
  font-family: var(--font-display);
  font-size: 30px;
  font-weight: 500;
  line-height: 1.1;
  letter-spacing: -0.03em;
  margin: 0 0 18px;
}

.practice-text {
  font-size: 15px;
  line-height: 1.45;
  color: var(--color-graphite);
  margin: 0 0 18px;
}

.practice-divider {
  height: 1px;
  background: rgba(34, 35, 32, 0.12);
  margin-bottom: 18px;
}

.criteria-title {
  font-size: 15px;
  font-weight: 600;
  margin: 0 0 12px;
}

.criteria-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.criteria-list li {
  display: flex;
  gap: 12px;
  font-size: 14px;
  line-height: 1.45;
}

.criteria-list li span {
  color: var(--color-graphite);
  opacity: 0.55;
  font-size: 13px;
}

.practice-format {
  font-size: 12px;
  color: var(--color-graphite);
  opacity: 0.78;
  margin: 20px 0 0;
}

@media (max-width: 900px) {
  .homework-grid { grid-template-columns: minmax(0, 1fr); }
  .homework-main,
  .practice-card { min-width: 0; }
  .practice-card { order: -1; }
}

@media (max-width: 640px) {
  .homework-page { padding: 24px 20px 40px; }
  .homework-title { font-size: 24px; }
  .homework-meta { font-size: 14px; overflow-wrap: break-word; }
  .work-card { padding: 24px 20px; }
  .practice-card { padding: 24px 20px; }
  .actions { flex-direction: column; }
  .btn-submit, .btn-orange, .btn-outline { width: 100%; min-width: 0; }
  .btn-example { max-width: none; }
  .practice-title { font-size: 27px; }
}
</style>
