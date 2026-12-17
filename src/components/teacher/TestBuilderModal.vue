<template>
  <Teleport to="body">
    <div class="test-backdrop" @click.self="close">
      <div class="test-modal" role="dialog" aria-modal="true" aria-labelledby="test-modal-title">
        <header class="test-head">
          <div>
            <p class="test-kicker">КОНСТРУКТОР ТЕСТА</p>
            <h2 id="test-modal-title" class="test-title">{{ lesson.title }}</h2>
            <p class="test-sub">Вопросы, варианты ответов и правильные ключи</p>
          </div>
          <button type="button" class="test-close" aria-label="Закрыть" @click="close">×</button>
        </header>

        <div v-if="loading" class="test-loading">
          <div class="loading-pulse"></div>
          <p>Загружаем вопросы…</p>
        </div>

        <template v-else>
          <div class="test-body">
            <article v-for="(question, questionIndex) in questions" :key="questionIndex" class="question-card">
              <div class="question-head">
                <span class="question-number">ВОПРОС {{ String(questionIndex + 1).padStart(2, '0') }}</span>
                <button
                  v-if="questions.length > 1"
                  type="button"
                  class="remove-question"
                  @click="removeQuestion(questionIndex)"
                >
                  Удалить вопрос
                </button>
              </div>

              <label class="field">
                <span>Текст вопроса</span>
                <textarea
                  v-model="question.text"
                  rows="2"
                  placeholder="Например: что помогает отделить заголовок от основного текста?"
                ></textarea>
              </label>

              <label class="field">
                <span>Пояснение к ответу</span>
                <textarea
                  v-model="question.explanation"
                  rows="3"
                  placeholder="Почему правильный вариант верен. Этот текст студент увидит на экране разбора — он должен относиться именно к этому вопросу."
                ></textarea>
              </label>

              <div class="choices-head">
                <span>Варианты ответов</span>
                <span class="choices-hint">Отметьте один правильный</span>
              </div>

              <div class="choice-list">
                <div
                  v-for="(choice, choiceIndex) in question.choices"
                  :key="choiceIndex"
                  class="choice-row"
                  :class="{ correct: choice.isCorrect }"
                >
                  <label class="choice-radio">
                    <input
                      type="radio"
                      :name="`correct-${questionIndex}`"
                      :checked="choice.isCorrect"
                      @change="setCorrect(questionIndex, choiceIndex)"
                    />
                    <span class="radio-mark" aria-hidden="true"></span>
                  </label>

                  <input
                    v-model="choice.text"
                    type="text"
                    class="choice-input"
                    :placeholder="`Вариант ${choiceIndex + 1}`"
                  />

                  <button
                    v-if="question.choices.length > 2"
                    type="button"
                    class="remove-choice"
                    aria-label="Удалить вариант"
                    @click="removeChoice(questionIndex, choiceIndex)"
                  >
                    ×
                  </button>
                </div>
              </div>

              <button type="button" class="add-choice" @click="addChoice(questionIndex)">
                + Добавить вариант
              </button>
            </article>

            <button type="button" class="add-question" @click="addQuestion">
              <span>+</span> Добавить вопрос
            </button>
          </div>

          <p v-if="error" class="test-error">{{ error }}</p>

          <footer class="test-actions">
            <span class="test-summary">
              {{ questions.length }} {{ pluralize(questions.length, 'вопрос', 'вопроса', 'вопросов') }}
              · {{ totalChoices }} {{ pluralize(totalChoices, 'вариант', 'варианта', 'вариантов') }}
            </span>
            <div class="test-buttons">
              <button type="button" class="btn-ghost" :disabled="saving" @click="close">Отмена</button>
              <button type="button" class="btn-primary" :disabled="saving" @click="save">
                {{ saving ? 'Сохраняем…' : 'Сохранить тест' }}
              </button>
            </div>
          </footer>
        </template>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { teacherStore } from '@/stores/teacherStore'
import { pluralize } from '@/utils/format'

const props = defineProps({
  lesson: { type: Object, required: true }
})

const emit = defineEmits(['close', 'saved'])
const teacher = teacherStore

const questions = ref([])
const loading = ref(true)
const saving = ref(false)
const error = ref('')

const totalChoices = computed(() =>
  questions.value.reduce((sum, question) => sum + question.choices.length, 0)
)

const cloneQuestions = (items) => items.map(item => ({
  title: item.title || '',
  text: item.text || '',
  explanation: item.explanation || '',
  choices: (item.choices || []).map(choice => ({
    text: choice.text || '',
    isCorrect: Boolean(choice.isCorrect)
  }))
}))

const load = async () => {
  const test = await teacher.loadLessonTest(props.lesson.id)
  questions.value = cloneQuestions(test?.questions || [])
  if (!questions.value.length) addQuestion()
  loading.value = false
}

const addQuestion = () => {
  questions.value.push({
    title: '',
    text: '',
    explanation: '',
    choices: [
      { text: '', isCorrect: true },
      { text: '', isCorrect: false }
    ]
  })
}

const removeQuestion = (index) => {
  questions.value.splice(index, 1)
}

const addChoice = (questionIndex) => {
  questions.value[questionIndex].choices.push({ text: '', isCorrect: false })
}

const removeChoice = (questionIndex, choiceIndex) => {
  const choices = questions.value[questionIndex].choices
  const removed = choices[choiceIndex]
  choices.splice(choiceIndex, 1)
  if (removed.isCorrect && choices.length) choices[0].isCorrect = true
}

const setCorrect = (questionIndex, choiceIndex) => {
  questions.value[questionIndex].choices.forEach((choice, index) => {
    choice.isCorrect = index === choiceIndex
  })
}

const validate = () => {
  for (let index = 0; index < questions.value.length; index += 1) {
    const question = questions.value[index]
    if (!question.text.trim()) return `Заполните текст вопроса ${index + 1}.`
    if (!question.explanation.trim()) return `Добавьте пояснение к ответу в вопросе ${index + 1}.`
    const filled = question.choices.filter(choice => choice.text.trim())
    if (filled.length < 2) return `Добавьте минимум два варианта в вопросе ${index + 1}.`
    if (!question.choices.some(choice => choice.isCorrect && choice.text.trim())) {
      return `Отметьте правильный вариант в вопросе ${index + 1}.`
    }
  }
  return ''
}

const save = async () => {
  error.value = validate()
  if (error.value) return

  saving.value = true
  try {
    await teacher.saveLessonTest(props.lesson.id, questions.value)
    emit('saved')
  } catch (saveError) {
    error.value = saveError?.response?.data?.error || 'Не удалось сохранить тест.'
  } finally {
    saving.value = false
  }
}

const close = () => {
  if (!saving.value) emit('close')
}

const onEscape = (event) => {
  if (event.key === 'Escape') close()
}

onMounted(() => {
  document.addEventListener('keydown', onEscape)
  load()
})

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onEscape)
})
</script>

<style scoped>
.test-backdrop {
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

.test-modal {
  width: min(720px, 100%);
  max-height: calc(var(--app-vh) - 44px);
  display: flex;
  flex-direction: column;
  border-radius: 14px;
  background: #FBFAF6;
  box-shadow: 0 24px 80px rgba(28, 27, 23, 0.2);
  overflow: hidden;
}

.test-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18px;
  padding: 22px 24px 16px;
  border-bottom: 1px solid #ECE9E0;
}

.test-kicker {
  font-size: 8px;
  font-weight: 600;
  letter-spacing: 0.14em;
  color: var(--color-secondary);
}

.test-title {
  margin-top: 7px;
  font-family: var(--font-display);
  font-size: 23px;
  letter-spacing: -0.04em;
}

.test-sub {
  margin-top: 4px;
  font-size: 9px;
  color: var(--color-secondary);
}

.test-close {
  width: 30px;
  height: 30px;
  border: 0;
  background: transparent;
  color: var(--color-secondary);
  font-size: 23px;
  cursor: pointer;
}

.test-body {
  flex: 1;
  padding: 16px 24px;
  overflow-y: auto;
}

.question-card {
  padding: 15px;
  border: 1px solid #E7E2D7;
  border-radius: 9px;
  background: #FFFFFF;
}

.question-card + .question-card {
  margin-top: 12px;
}

.question-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}

.question-number {
  font-size: 8px;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: var(--color-secondary);
}

.remove-question {
  border: 0;
  background: transparent;
  color: #9B9C94;
  font: inherit;
  font-size: 8px;
  cursor: pointer;
}

.remove-question:hover {
  color: var(--color-error);
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field + .field {
  margin-top: 11px;
}

.field > span,
.choices-head > span:first-child {
  font-size: 8px;
  font-weight: 600;
  color: #5D5E58;
}

.field textarea {
  width: 100%;
  padding: 9px 10px;
  border: 1px solid #D8D4C9;
  border-radius: 6px;
  background: #FFFFFF;
  color: var(--color-graphite);
  font: inherit;
  font-size: 11px;
  line-height: 1.45;
  resize: vertical;
  box-sizing: border-box;
}

.field textarea:focus,
.choice-input:focus {
  outline: 2px solid rgba(241, 91, 53, 0.2);
  border-color: var(--color-accent);
}

.choices-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-top: 13px;
  margin-bottom: 7px;
}

.choices-hint {
  font-size: 8px;
  color: #A3A39B;
}

.choice-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.choice-row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 34px;
  padding: 3px 6px 3px 9px;
  border: 1px solid #E7E2D7;
  border-radius: 6px;
  background: #FCFBF8;
}

.choice-row.correct {
  border-color: #B9C79E;
  background: #F3F6EC;
}

.choice-radio {
  display: inline-flex;
  cursor: pointer;
}

.choice-radio input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}

.radio-mark {
  width: 13px;
  height: 13px;
  border: 1px solid #C9C4B7;
  border-radius: 50%;
  background: #FFFFFF;
  box-sizing: border-box;
}

.choice-row.correct .radio-mark {
  border: 4px solid #7E9060;
}

.choice-input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--color-graphite);
  font: inherit;
  font-size: 10px;
}

.remove-choice {
  width: 22px;
  height: 22px;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: #A3A39B;
  font-size: 14px;
  cursor: pointer;
}

.remove-choice:hover {
  background: #F0ECE3;
  color: var(--color-graphite);
}

.add-choice {
  margin-top: 8px;
  padding: 0;
  border: 0;
  background: transparent;
  color: #72736C;
  font: inherit;
  font-size: 8.5px;
  font-weight: 600;
  cursor: pointer;
}

.add-choice:hover {
  color: var(--color-accent);
}

.add-question {
  width: 100%;
  min-height: 42px;
  margin-top: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 1px dashed #CFC9B8;
  border-radius: 8px;
  background: transparent;
  color: #5F605A;
  font: inherit;
  font-size: 10px;
  font-weight: 600;
  cursor: pointer;
}

.add-question:hover {
  border-color: var(--color-accent);
  color: var(--color-accent);
}

.add-question span {
  font-size: 15px;
}

.test-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 24px;
  border-top: 1px solid #ECE9E0;
  background: #FBFAF6;
}

.test-summary {
  font-size: 8px;
  color: #999990;
}

.test-buttons {
  display: flex;
  gap: 7px;
}

.btn-primary,
.btn-ghost {
  min-height: 35px;
  padding: 0 14px;
  border-radius: 99px;
  font: inherit;
  font-size: 9.5px;
  font-weight: 600;
  cursor: pointer;
}

.btn-primary {
  border: 0;
  background: #222320;
  color: #FFFFFF;
}

.btn-primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-ghost {
  border: 1px solid #D8D4C9;
  background: transparent;
  color: var(--color-graphite);
}

.test-error {
  margin: 0 24px 12px;
  font-size: 9px;
  color: var(--color-error);
}

.test-loading {
  min-height: 260px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  font-size: 10px;
  color: var(--color-secondary);
}

.loading-pulse {
  width: 24px;
  height: 24px;
  border: 2px solid #D8D4C9;
  border-top-color: var(--color-accent);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

@media (max-width: 640px) {
  .test-backdrop {
    padding: 0;
  }

  .test-modal {
    width: 100%;
    height: 100%;
    max-height: var(--app-vh);
    border-radius: 0;
  }

  .test-head,
  .test-body {
    padding-left: 16px;
    padding-right: 16px;
  }

  .test-actions {
    padding: 12px 16px;
    flex-direction: column;
    align-items: stretch;
  }

  .test-buttons {
    flex-direction: column-reverse;
  }

  .btn-primary,
  .btn-ghost {
    justify-content: center;
  }
}
</style>
