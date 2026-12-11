<!-- src/views/QuizView.vue -->
<template>
  <div class="quiz-page">
    <div class="quiz-layout">
      
      <!-- ЛЕВАЯ ЧАСТЬ: ВОПРОСЫ И РЕЗУЛЬТАТЫ -->
      <main class="quiz-main">
        <button class="btn-back" @click="$router.push('/lesson')">← Вернуться к уроку</button>
        
        <!-- ЗАГОЛОВОК ТЕСТА -->
        <header class="quiz-header">
          <h1 class="page-title">Проверим главное</h1>
          <p class="page-subtitle">Тест к уроку «Иерархия и ритм» · Один правильный ответ</p>
        </header>

        <!-- ЭКРАН ВОПРОСА -->
        <div v-if="!isFinished" class="question-card">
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

        <!-- ЭКРАН РЕЗУЛЬТАТОВ -->
        <div v-else class="result-view">
          <!-- Баннер результата -->
          <div class="result-banner" :class="{ success: isPassed, fail: !isPassed }">
            <div class="banner-content">
              <p class="banner-label">{{ isPassed ? 'ТЕСТ ЗАВЕРШЁН / ОТЛИЧНАЯ РАБОТА' : 'ТЕСТ ЗАВЕРШЁН / ЕСТЬ ЧТО ПОВТОРИТЬ' }}</p>
              <div class="banner-main">
                <h2 class="banner-title">{{ isPassed ? 'Вы уловили принцип.' : 'Ошибаться — часть пути.' }}</h2>
                <span class="banner-score">{{ score }}/{{ questions.length }}</span>
              </div>
              <p class="banner-desc">{{ isPassed ? 'Правильный ответ. Теперь закрепим его в практике.' : 'Посмотрите разбор ошибок ниже.' }}</p>
            </div>
          </div>

          <!-- Разбор вопросов -->
          <div class="breakdown-section">
            <h3 class="breakdown-title">Разбор вопросов</h3>
            
            <!-- Показываем ТОЛЬКО ошибочные ответы -->
            <div 
              v-for="(q, index) in questions" 
              :key="index" 
              v-if="userAnswers[index] !== q.options.findIndex(o => o.isCorrect)"
              class="breakdown-item is-error"
            >
              <div class="breakdown-q">
                <span class="q-num">{{ index + 1 }}.</span>
                <p class="q-text">{{ q.text }}</p>
              </div>
              
              <div class="breakdown-answer">
                <p class="your-answer">
                  <span class="label">ВАШ ОТВЕТ:</span> 
                  {{ q.options[userAnswers[index]]?.text || 'Нет ответа' }}
                </p>
                <p class="correct-answer">
                  <span class="label">ВЕРНО:</span> 
                  {{ q.options.find(o => o.isCorrect).text }}
                </p>
                <p class="explanation-text">
                  {{ q.explanation }}
                </p>
              </div>
            </div>

            <!-- Если ошибок нет -->
            <div v-if="score === questions.length" class="perfect-score-msg">
              🎉 Ошибок нет! Вы отлично справились.
            </div>
          </div>

          <!-- Кнопки действий -->
          <div class="result-actions">
            <button class="btn-orange" @click="goToHomework">К домашнему заданию →</button>
            <button class="btn-outline-gray" @click="restartQuiz">Повторить тест</button>
          </div>
        </div>

        <!-- ФУТЕР С КНОПКОЙ (только для экрана вопроса) -->
        <div v-if="!isFinished" class="quiz-footer">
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

      </main>

      <!-- ПРАВАЯ ЧАСТЬ: МОТИВАЦИОННАЯ ПЛАШКА (ВСЕГДА ВИДНА) -->
      <aside class="quiz-sidebar">
        <div class="sidebar-content">
          <p class="sidebar-label">БЕЗ СТРАХА ОШИБИТЬСЯ</p>
          <h3 class="sidebar-title">Не оценка.<br>Точка роста.</h3>
          <p class="sidebar-text">
            Вопрос помогает закрепить принцип<br>
            визуальной иерархии. После ответа<br>
            вы увидите результат и объяснение.
          </p>
          <p class="sidebar-footer">Можно пройти повторно</p>
        </div>
      </aside>

    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()

const questions = [
  {
    text: 'Что помогает отделить заголовок от основного текста?',
    explanation: 'Контраст размера и насыщенности создает визуальную иерархию. Если всё одинаковое, глаз не понимает, с чего начать чтение.',
    options: [
      { text: 'Разница в размере и насыщенности', isCorrect: true },
      { text: 'Одинаковое начертание для всех уровней', isCorrect: false },
      { text: 'Использование только курсива', isCorrect: false },
      { text: 'Отсутствие пробелов между строками', isCorrect: false }
    ]
  },
  {
    text: 'Какую роль играет «воздух» (негативное пространство)?',
    explanation: 'Воздух — это активный элемент дизайна. Он группирует связанные объекты и дает глазу зрителя передышку между смысловыми блоками.',
    options: [
      { text: 'Заполняет пустоту для красоты', isCorrect: false },
      { text: 'Группирует элементы и дает глазу отдохнуть', isCorrect: true },
      { text: 'Нужен только для рамок', isCorrect: false },
      { text: 'Увеличивает количество текста', isCorrect: false }
    ]
  },
  {
    text: 'Что такое визуальный ритм?',
    explanation: 'Ритм создается за счет повторения элементов (отступов, размеров, цветов) через определенные интервалы. Это ведет взгляд по макету.',
    options: [
      { text: 'Музыкальное сопровождение', isCorrect: false },
      { text: 'Хаос в расположении', isCorrect: false },
      { text: 'Чередование элементов с интервалами', isCorrect: true },
      { text: 'Выделение важного красным', isCorrect: false }
    ]
  },
  {
    text: 'Какой принцип нарушен при разном выравнивании блоков?',
    explanation: 'Выравнивание создает невидимую связь между элементами. Если блоки выровнены по разным осям, макет выглядит рассыпанным и неорганизованным.',
    options: [
      { text: 'Контраст', isCorrect: false },
      { text: 'Выравнивание и порядок', isCorrect: true },
      { text: 'Повторение', isCorrect: false },
      { text: 'Близость', isCorrect: false }
    ]
  },
  {
    text: 'Сколько шрифтовых гарнитур рекомендуется в одном макете?',
    explanation: 'Использование более 2-3 гарнитур создает визуальный шум и затрудняет чтение. Лучше играть с начертаниями (Bold, Regular) одного семейства.',
    options: [
      { text: 'Не более 2-3', isCorrect: true },
      { text: 'Столько, сколько хочется', isCorrect: false },
      { text: 'Только одну', isCorrect: false },
      { text: 'Минимум 5', isCorrect: false }
    ]
  }
]

const currentQuestionIndex = ref(0)
const selectedOption = ref(null)
const score = ref(0)
const isFinished = ref(false)
const userAnswers = ref([]) 

const currentQuestion = computed(() => questions[currentQuestionIndex.value])
const isLastQuestion = computed(() => currentQuestionIndex.value === questions.length - 1)
const isPassed = computed(() => score.value >= Math.ceil(questions.length / 2))

const handleNext = () => {
  userAnswers.value[currentQuestionIndex.value] = selectedOption.value
  
  if (currentQuestion.value.options[selectedOption.value].isCorrect) {
    score.value++
  }

  if (isLastQuestion.value) {
    isFinished.value = true
  } else {
    currentQuestionIndex.value++
    selectedOption.value = null
  }
}

const restartQuiz = () => {
  currentQuestionIndex.value = 0
  selectedOption.value = null
  score.value = 0
  isFinished.value = false
  userAnswers.value = []
}

const goToHomework = () => console.log('Переход к ДЗ')
</script>

<style scoped>
/* ИСПРАВЛЕННЫЕ СТИЛИ С ПЛАШКОЙ */

.quiz-page {
  min-height: calc(100vh - 80px);
  background: var(--color-paper);
  padding: 40px 5vw;
  display: flex;
  justify-content: center;
}

.quiz-layout {
  display: grid;
  /* Левая часть гибкая, правая фиксированная */
  grid-template-columns: 1fr 300px; 
  gap: 40px;
  width: 100%;
  max-width: 1000px; /* Ограничиваем общую ширину */
}

/* === ЛЕВАЯ ЧАСТЬ === */
.quiz-main { display: flex; flex-direction: column; }

.btn-back {
  background: none; border: none; color: var(--color-secondary);
  font-size: 14px; cursor: pointer; padding: 0; margin-bottom: 24px;
  align-self: flex-start; transition: color 0.2s;
}
.btn-back:hover { color: var(--color-graphite); }

.page-title { font-family: var(--font-display); font-size: 40px; margin: 0 0 8px 0; line-height: 1.1; }
.page-subtitle { color: var(--color-secondary); font-size: 16px; margin: 0 0 40px 0; }

.question-card {
  background: white; border-radius: var(--radius-card);
  padding: 40px; box-shadow: 0 4px 20px rgba(0,0,0,0.03); margin-bottom: 32px;
}

.question-meta { font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; color: var(--color-secondary); margin-bottom: 16px; font-weight: 600; }
.question-text { font-family: var(--font-display); font-size: 28px; margin: 0 0 32px 0; line-height: 1.3; font-weight: 700; }

.options-list { display: flex; flex-direction: column; gap: 12px; }
.option-label { display: flex; align-items: center; gap: 16px; padding: 20px 24px; background: #F7F5F0; border-radius: 12px; cursor: pointer; transition: all 0.2s; border: 2px solid transparent; }
.option-label:hover { background: #F0EDE5; }
.option-label.selected { background: var(--color-sage); border-color: var(--color-sage); }
.radio-input { display: none; }
.radio-custom { width: 24px; height: 24px; border-radius: 50%; border: 2px solid #D0CCC0; background: white; flex-shrink: 0; position: relative; display: flex; align-items: center; justify-content: center; }
.radio-dot { width: 10px; height: 10px; border-radius: 50%; background: var(--color-graphite); opacity: 0; transform: scale(0.5); transition: all 0.2s; }
.option-label.selected .radio-custom { border-color: var(--color-graphite); }
.option-label.selected .radio-dot { opacity: 1; transform: scale(1); }
.option-text { font-size: 16px; color: var(--color-graphite); line-height: 1.4; font-weight: 500; }

.quiz-footer { margin-top: auto; }
.footer-hint { font-size: 14px; color: var(--color-secondary); margin-bottom: 16px; }
.btn-submit { background: #E5E2DA; color: #A0A0A0; border: none; padding: 18px 32px; border-radius: var(--radius-btn); font-size: 16px; font-weight: 600; cursor: not-allowed; transition: all 0.2s; width: 100%; max-width: 300px; text-align: center; }
.btn-submit.active { background: var(--color-accent); color: white; cursor: pointer; }
.btn-submit.active:hover { background: var(--color-accent-hover); }

/* === ПРАВАЯ ЧАСТЬ (ПЛАШКА) === */
.quiz-sidebar {
  background: var(--color-lavender);
  border-radius: var(--radius-card);
  padding: 32px;
  height: fit-content;
  position: sticky;
  top: 120px;
}

.sidebar-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.1em; color: var(--color-graphite); opacity: 0.6; margin-bottom: 20px; font-weight: 600; }
.sidebar-title { font-family: var(--font-display); font-size: 28px; line-height: 1.2; margin: 0 0 20px 0; color: var(--color-graphite); }
.sidebar-text { font-size: 14px; line-height: 1.5; color: var(--color-graphite); margin-bottom: 32px; }
.sidebar-footer { font-size: 12px; font-weight: 600; color: var(--color-graphite); opacity: 0.8; border-top: 1px solid rgba(0,0,0,0.1); padding-top: 20px; }

/* === ЭКРАН РЕЗУЛЬТАТОВ === */
.result-view { width: 100%; }

.result-banner {
  width: 100%;
  border-radius: var(--radius-card); padding: 48px; margin-bottom: 40px; color: var(--color-graphite); box-sizing: border-box;
}
.result-banner.success { background-color: var(--color-sage); }
.result-banner.fail { background-color: var(--color-lavender); }

.banner-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; font-weight: 700; margin-bottom: 24px; opacity: 0.8; }
.banner-main { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; }
.banner-title { font-family: var(--font-display); font-size: 40px; line-height: 1.1; margin: 0; max-width: 70%; }
.banner-score { font-family: var(--font-display); font-size: 64px; font-weight: 700; line-height: 1; }
.banner-desc { font-size: 18px; line-height: 1.5; margin: 0; opacity: 0.9; }

.breakdown-section { margin-bottom: 40px; width: 100%; }
.breakdown-title { font-family: var(--font-display); font-size: 24px; margin: 0 0 24px 0; }

.breakdown-item {
  background: white; border-radius: var(--radius-card); padding: 24px;
  margin-bottom: 16px; border-left: 4px solid var(--color-accent);
  box-shadow: 0 2px 10px rgba(0,0,0,0.02);
}

.breakdown-q { display: flex; gap: 12px; margin-bottom: 16px; }
.q-num { font-weight: 700; color: var(--color-secondary); min-width: 24px; }
.q-text { font-size: 18px; font-weight: 600; color: var(--color-graphite); margin: 0; }

.breakdown-answer { padding-left: 36px; }
.label { font-size: 12px; text-transform: uppercase; color: var(--color-secondary); display: block; margin-bottom: 4px; font-weight: 600; }
.your-answer { font-size: 16px; color: var(--color-accent); margin: 0 0 12px 0; font-weight: 500; }
.correct-answer { font-size: 16px; color: #4A5D23; margin: 0 0 12px 0; font-weight: 500; }
.explanation-text { font-size: 14px; color: var(--color-secondary); line-height: 1.5; margin: 0; font-style: italic; }

.perfect-score-msg { text-align: center; font-size: 20px; padding: 40px; background: white; border-radius: var(--radius-card); width: 100%; }

.result-actions { display: flex; gap: 16px; width: 100%; }
.btn-orange, .btn-outline-gray { padding: 18px 32px; border-radius: var(--radius-btn); font-size: 16px; font-weight: 600; cursor: pointer; transition: all 0.2s; flex: 1; text-align: center; border: none; }
.btn-orange { background: var(--color-accent); color: white; }
.btn-orange:hover { background: var(--color-accent-hover); }
.btn-outline-gray { background: transparent; border: 2px solid #E5E2DA; color: var(--color-graphite); }
.btn-outline-gray:hover { border-color: var(--color-graphite); background: rgba(0,0,0,0.02); }

/* Адаптив: на планшетах убираем сайдбар или ставим вниз */
@media (max-width: 900px) {
  .quiz-layout { grid-template-columns: 1fr; }
  .quiz-sidebar { display: none; /* Или order: -1; если хочешь его сверху */ }
  .banner-main { flex-direction: column; gap: 16px; }
  .banner-title { max-width: 100%; font-size: 32px; }
  .banner-score { font-size: 48px; }
  .result-actions { flex-direction: column; }
}
</style>