<template>
  <div class="quiz-page">
    <div class="quiz-layout" :class="{ 'is-result': isFinished }">
      
      <!-- ЛЕВАЯ ЧАСТЬ -->
      <main class="quiz-main">
        <button class="btn-back" @click="$router.push('/lesson')">← Вернуться к уроку</button>

        <!-- ЭКРАН ВОПРОСА -->
        <template v-if="!isFinished">
          <header class="quiz-header">
            <h1 class="page-title">Проверим главное</h1>
            <p class="page-subtitle">Тест к уроку «{{ lessonTitle }}» · Один правильный ответ</p>
          </header>

          <div class="question-view">
            <div class="question-card">
              <div class="question-meta">ВОПРОС {{ currentQuestionIndex + 1 }} / {{ questions.length }}</div>
              <h2 class="question-text">{{ currentQuestion.text }}</h2>
              
              <div class="options-list">
                <label 
                  v-for="(option, index) in currentQuestion.options" 
                  :key="index"
                  class="option-label"
                  :class="{ selected: selectedOption === index }"
                >
                  <input type="radio" name="answer" :value="index" v-model="selectedOption" class="radio-input" />
                  <span class="radio-custom"><span class="radio-dot"></span></span>
                  <span class="option-text">{{ option.text }}</span>
                </label>
              </div>
            </div>

            <div class="quiz-footer">
              <p class="footer-hint">
                {{ selectedOption !== null ? 'Ответ выбран. Его можно изменить до отправки.' : 'Выберите ответ, чтобы продолжить.' }}
              </p>
              
              <button 
                class="btn-submit" 
                :class="{ active: selectedOption !== null }"
                :disabled="selectedOption === null"
                @click="handleNext"
              >
                {{ isLastQuestion ? 'Завершить тест →' : 'Следующий вопрос →' }}
              </button>
            </div>
          </div>
        </template>

        <!-- ЭКРАН РЕЗУЛЬТАТОВ -->
        <div v-else class="result-view">
          <div class="result-banner" :class="{ success: isPassed, fail: !isPassed }">
            <p class="banner-label">
              {{ isPassed ? 'ТЕСТ ЗАВЕРШЁН / ОТЛИЧНАЯ РАБОТА' : 'ТЕСТ ЗАВЕРШЁН / ЕСТЬ ЧТО ПОВТОРИТЬ' }}
            </p>

            <div class="banner-main">
              <h2 class="banner-title">
                {{ isPassed ? 'Вы уловили принцип.' : 'Ошибаться — часть пути.' }}
              </h2>
              <span class="banner-score">{{ score }}/{{ maxScore }}</span>
            </div>

            <p class="banner-desc">
              {{ isPassed ? 'Правильный ответ. Теперь закрепим его в практике.' : 'Посмотрите разбор и попробуйте ещё раз.' }}
            </p>
          </div>

          <div class="breakdown-section">
            <h3 class="breakdown-title">{{ questions.length > 1 ? 'Разбор вопросов' : 'Разбор вопроса' }}</h3>

            <div v-for="(question, index) in questions" :key="question.id || index" class="breakdown-card">
              <p class="breakdown-question">{{ question.text }}</p>
              <h4 v-if="correctAnswerFor(question)" class="breakdown-answer-title">
                Верный ответ: {{ correctAnswerFor(question).toLowerCase() }}
              </h4>
              <p v-if="question.explanation" class="breakdown-text">{{ question.explanation }}</p>
            </div>
          </div>

          <div class="result-actions">
            <template v-if="isPassed">
              <button class="btn-orange" @click="goToHomework">К домашнему заданию →</button>
              <button class="btn-outline" @click="restartQuiz">Повторить тест</button>
            </template>

            <template v-else>
              <button class="btn-orange" @click="restartQuiz">Повторить тест →</button>
              <button class="btn-outline" @click="goToNotes">Повторить конспект ↗</button>
            </template>
          </div>
        </div>

      </main>

      <!-- ПРАВАЯ ЧАСТЬ: ПЛАШКА (только на экране вопроса) -->
      <aside v-if="!isFinished" class="quiz-sidebar">
        <div class="sidebar-content">
          <p class="sidebar-label">БЕЗ СТРАХА ОШИБИТЬСЯ</p>
          <h3 class="sidebar-title">Не оценка.<br>Точка роста.</h3>
          <p class="sidebar-text">
            Вопрос помогает закрепить принцип визуальной иерархии.
            После ответа вы увидите результат и объяснение.
          </p>
          <p class="sidebar-footer">Можно пройти повторно</p>
        </div>
      </aside>

    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '@/api/client'

const route = useRoute()
const router = useRouter()

const fallbackQuestions = [
  {
    text: 'Что помогает отделить заголовок от основного текста?',
    explanation: 'Контраст создаёт понятные уровни: сначала мы видим заголовок, затем — основной текст.\nЕсли все элементы набраны одинаково, взгляд не понимает, с чего начать.\nПопробуйте сделать заголовок крупнее, а основной текст — спокойнее.',
    options: [
      { text: 'Разница в размере и насыщенности', isCorrect: true },
      { text: 'Одинаковое начертание для всех уровней', isCorrect: false }
    ]
  }
]

const lessonId = computed(() => Number(route.query.lessonId) || 7)

const questions = ref(fallbackQuestions)
const maxScore = ref(1)
const lessonTitle = ref('Иерархия и ритм')
const currentQuestionIndex = ref(0)
const selectedAnswers = ref([])
const score = ref(0)
const isFinished = ref(false)

const currentQuestion = computed(() => questions.value[currentQuestionIndex.value])
const correctAnswerFor = (question) => question.options.find(option => option.isCorrect)?.text ?? ''
const isPassed = computed(() => score.value === maxScore.value && maxScore.value > 0)
const isLastQuestion = computed(() => currentQuestionIndex.value === questions.value.length - 1)

const selectedOption = computed({
  get: () => selectedAnswers.value[currentQuestionIndex.value] ?? null,
  set: (value) => {
    selectedAnswers.value[currentQuestionIndex.value] = value
  }
})

const loadTest = async () => {
  try {
    const [testResponse, lessonResponse] = await Promise.all([
      api.get(`/lessons/${lessonId.value}/test`),
      api.get(`/lessons/${lessonId.value}`).catch(() => null)
    ])

    if (lessonResponse?.data?.lesson?.title) {
      lessonTitle.value = lessonResponse.data.lesson.title
    }

    const apiQuestions = testResponse.data.test?.questions || []

    if (apiQuestions.length) {
      questions.value = apiQuestions.map((question) => ({
        id: question.id,
        text: question.text,
        // Пояснение пишет преподаватель в конструкторе теста; шаблонного текста больше нет.
        explanation: question.explanation || '',
        options: question.options.map(option => ({
          id: option.id,
          text: option.text,
          isCorrect: false
        }))
      }))
      maxScore.value = apiQuestions.length
      selectedAnswers.value = apiQuestions.map(() => null)
    }
  } catch {
    // Офлайн-демонстрация: остаёмся на локальном вопросе.
  }
}

const submitAttempt = async () => {
  const firstUnanswered = selectedAnswers.value.findIndex(answer => answer === null)
  if (firstUnanswered !== -1) {
    currentQuestionIndex.value = firstUnanswered
    return
  }

  const choiceIds = questions.value
    .map((question, index) => question.options[selectedAnswers.value[index]]?.id)
    .filter(Boolean)

  if (choiceIds.length) {
    try {
      const { data } = await api.post(`/lessons/${lessonId.value}/test/attempt`, { choiceIds })
      score.value = data.result.score
      maxScore.value = data.result.maxScore

      const correctIds = new Set((data.result.correctChoiceIds || []).map(Number))
      questions.value.forEach(question => {
        question.options.forEach(option => {
          option.isCorrect = correctIds.has(Number(option.id))
        })
      })

      currentQuestionIndex.value = 0
      isFinished.value = true
      return
    } catch {
      // Если API недоступен, показываем локальный результат.
    }
  }

  score.value = questions.value.reduce((sum, question, index) => {
    const option = question.options[selectedAnswers.value[index]]
    return sum + (option?.isCorrect ? 1 : 0)
  }, 0)
  maxScore.value = questions.value.length
  currentQuestionIndex.value = 0
  isFinished.value = true
}

const handleNext = async () => {
  if (selectedOption.value === null) return

  if (!isLastQuestion.value) {
    currentQuestionIndex.value += 1
    return
  }

  await submitAttempt()
}

const restartQuiz = () => {
  currentQuestionIndex.value = 0
  selectedAnswers.value = questions.value.map(() => null)
  score.value = 0
  maxScore.value = questions.value.length
  isFinished.value = false

  // Убираем демонстрационный query, чтобы после перезапуска открывался обычный тест.
  if (route.query.result) {
    router.replace({ path: '/quiz' })
  }
}

const goToHomework = () => router.push('/homework')
const goToNotes = () => router.push({ path: '/lesson', query: { tab: 'notes' } })

// Позволяет открыть экран результата напрямую: /quiz?result=success или /quiz?result=fail
onMounted(async () => {
  await loadTest()

  const scenario = route.query.result

  if (scenario === 'success') {
    score.value = maxScore.value
    isFinished.value = true
  } else if (scenario === 'fail') {
    score.value = 0
    isFinished.value = true
  }
})
</script>

<style scoped>
.quiz-page { 
  background: var(--color-paper); 
  padding: 20px 5vw 24px; 
}

.quiz-layout { 
  display: grid; 
  grid-template-columns: 1fr 300px; 
  gap: 40px; 
  width: 100%; 
  max-width: 1024px; 
  margin: 0 auto;
}

.quiz-layout.is-result {
  grid-template-columns: 1fr;
}

.quiz-main { display: flex; flex-direction: column; min-width: 0; }

.btn-back {
  background: none;
  border: none;
  color: var(--color-secondary);
  font-size: 14px;
  cursor: pointer;
  padding: 0;
  margin-bottom: 24px;
  align-self: flex-start;
  transition: color 0.2s;
}

.btn-back:hover { color: var(--color-graphite); }

.page-title {
  font-family: var(--font-display);
  font-size: 40px;
  margin: 0 0 8px 0;
  line-height: 1.1;
  letter-spacing: -0.02em;
}

.page-subtitle {
  color: var(--color-secondary);
  font-size: 16px;
  margin: 0 0 40px 0;
}

/* Экран вопроса */
.question-card {
  background: white;
  border-radius: 4px;
  padding: 40px;
  margin-bottom: 32px;
}

.question-meta {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--color-secondary);
  margin-bottom: 16px;
  font-weight: 600;
}

.question-text {
  font-family: var(--font-display);
  font-size: 28px;
  margin: 0 0 32px 0;
  line-height: 1.3;
  font-weight: 500;
}

.options-list { display: flex; flex-direction: column; gap: 12px; }

.option-label {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px 24px;
  background: #F7F5F0;
  border-radius: 4px;
  cursor: pointer;
  transition: background 0.2s, border-color 0.2s;
  border: 2px solid transparent;
}

.option-label:hover { background: #F0EDE5; }
.option-label.selected { background: var(--color-sage); border-color: var(--color-sage); }
.radio-input { display: none; }

.radio-custom {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 2px solid #D0CCC0;
  background: white;
  flex-shrink: 0;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}

.radio-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--color-graphite);
  opacity: 0;
  transform: scale(0.5);
  transition: all 0.2s;
}

.option-label.selected .radio-custom { border-color: var(--color-graphite); }
.option-label.selected .radio-dot { opacity: 1; transform: scale(1); }
.option-text { font-size: 16px; color: var(--color-graphite); line-height: 1.4; font-weight: 500; }

.quiz-footer { margin-top: auto; }
.footer-hint { font-size: 14px; color: var(--color-secondary); margin-bottom: 16px; }

.btn-submit {
  background: #E5E2DA;
  color: #A0A0A0;
  border: none;
  padding: 15px 32px;
  border-radius: 4px;
  font-size: 15px;
  font-weight: 600;
  cursor: not-allowed;
  transition: all 0.2s;
  width: 100%;
  max-width: 300px;
  text-align: center;
}

.btn-submit.active { background: var(--color-accent); color: white; cursor: pointer; }
.btn-submit.active:hover { background: var(--color-accent-hover); }

/* Плашка */
.quiz-sidebar {
  background: var(--color-lavender);
  border-radius: 4px;
  padding: 32px;
  height: fit-content;
  position: sticky;
  top: 24px;
}

.sidebar-label {
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--color-graphite);
  opacity: 0.6;
  margin-bottom: 20px;
  font-weight: 600;
}

.sidebar-title {
  font-family: var(--font-display);
  font-size: 28px;
  line-height: 1.2;
  margin: 0 0 20px 0;
  color: var(--color-graphite);
  letter-spacing: -0.02em;
}

.sidebar-text {
  font-size: 14px;
  line-height: 1.5;
  color: var(--color-graphite);
  margin-bottom: 32px;
}

.sidebar-footer {
  font-size: 12px;
  font-weight: 600;
  color: var(--color-graphite);
  opacity: 0.8;
  border-top: 1px solid rgba(0, 0, 0, 0.12);
  padding-top: 20px;
}

/* Результат */
.result-view { width: 100%; }

.result-banner {
  width: 100%;
  border-radius: 4px;
  padding: 28px 80px 42px 20px;
  margin-bottom: 32px;
  color: var(--color-graphite);
  box-sizing: border-box;
}

.result-banner.success { background-color: var(--color-sage); }
.result-banner.fail { background-color: var(--color-lavender); }

.banner-label {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  font-weight: 700;
  margin-bottom: 18px;
  opacity: 0.75;
}

.banner-main {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 32px;
  margin-bottom: 12px;
}

.banner-title {
  font-family: var(--font-display);
  font-size: 38px;
  font-weight: 500;
  line-height: 1.1;
  margin: 0;
  letter-spacing: -0.02em;
}

.banner-score {
  font-family: var(--font-display);
  font-size: 56px;
  font-weight: 700;
  line-height: 1;
  white-space: nowrap;
}

.banner-desc {
  font-size: 18px;
  line-height: 1.5;
  margin: 0;
  opacity: 0.85;
}

.breakdown-section { margin-bottom: 24px; width: 100%; }

.breakdown-title {
  font-family: var(--font-display);
  font-size: 28px;
  font-weight: 500;
  letter-spacing: -0.02em;
  margin: 0 0 18px 0;
}

.breakdown-card {
  background: white;
  border-radius: 4px;
  padding: 26px 20px 28px;
}

.breakdown-card + .breakdown-card {
  margin-top: 12px;
}

.breakdown-question {
  font-size: 13px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--color-secondary);
  margin: 0 0 10px 0;
}

.breakdown-answer-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--color-graphite);
  margin: 0 0 14px 0;
}

.breakdown-text {
  font-size: 15px;
  line-height: 1.55;
  color: var(--color-secondary);
  margin: 0;
  max-width: 900px;
  white-space: pre-line;
}

.result-actions {
  display: flex;
  gap: 16px;
  width: 100%;
}

.btn-orange,
.btn-outline {
  min-height: 46px;
  padding: 12px 28px;
  border-radius: 4px;
  font-size: 14px;
  font-weight: 600;
  font-family: var(--font-body);
  cursor: pointer;
  transition: all 0.2s;
  border: 1px solid transparent;
}

.btn-orange { background: var(--color-accent); color: white; min-width: 260px; }
.btn-orange:hover { background: var(--color-accent-hover); }

.btn-outline {
  background: transparent;
  border-color: var(--color-graphite);
  color: var(--color-graphite);
  min-width: 250px;
}

.btn-outline:hover { background: rgba(34, 35, 32, 0.05); }

@media (max-width: 900px) {
  .quiz-layout { grid-template-columns: 1fr; }
  .quiz-sidebar { display: none; }
  .banner-main { flex-direction: column; align-items: flex-start; gap: 12px; }
  .banner-title { font-size: 32px; }
  .banner-score { font-size: 48px; }
  .result-actions { flex-direction: column; }
  .btn-orange, .btn-outline { width: 100%; min-width: 0; }
}

@media (max-width: 640px) {
  .quiz-page { padding: 24px 20px 40px; }
  .page-title { font-size: 32px; }
  .question-card { padding: 24px; }
  .result-banner { padding: 28px 24px 32px; }
  .banner-title { font-size: 28px; }
  .breakdown-title { font-size: 26px; }
  .breakdown-card { padding: 24px; }
}
</style>
