<!-- src/views/HomeView.vue -->
<template>
  <div class="home-page">
    
    <!-- === ГЛАВНЫЙ ЭКРАН === -->
    <section class="hero-section">
      <div class="hero-grid">
        
        <!-- Левая часть: Текст -->
        <div class="hero-text">
          <p class="subtitle">Независимая онлайн-школа / 2026</p>
          
          <h1 class="main-title">
            <div class="title-line">Навыки.</div>
            <div class="title-line no-wrap">С характером.</div>
          </h1>
          
          <p class="description">
            Учитесь дизайну, находите свой визуальный язык и превращайте идеи в проекты. Без шаблона.
          </p>
          
          <div class="cta-block">
            <button class="btn-primary" @click="scrollToCatalog">
              Выбрать курс <span class="arrow">↓</span>
            </button>
            <p class="caption">В своём темпе · С обратной связью</p>
          </div>
        </div>
        
        <!-- Правая часть: Лавандовый блок -->
        <a class="promo-card" href="#catalog" aria-label="Перейти к каталогу курсов">
          <div class="card-label">Практика важнее правил</div>
          <div class="card-graphic">Aa</div>
          <div class="card-footer">
            <div class="footer-text">Твой почерк.<br>Твои правила.</div>
            <span class="footer-arrow" aria-hidden="true">↗</span>
          </div>
        </a>

      </div>
    </section>

    <!-- === КАТАЛОГ КУРСОВ === -->
    <section id="catalog" class="catalog-section">
      <div class="catalog-inner">
        
        <div class="section-header">
          <p class="subtitle">01 / Выберите направление</p>
          <!-- ИСПРАВЛЕНИЕ: Запрет переноса для заголовка секции -->
          <h2 class="section-title no-wrap-title">От интереса — к практике</h2>
          <p class="section-desc">{{ catalogDescription }}</p>
        </div>

        <div v-if="loading" class="catalog-state">Загружаем каталог курсов…</div>

        <div v-else-if="error" class="catalog-state catalog-error">
          <p>{{ error }}</p>
          <button type="button" class="btn-secondary state-button" @click="loadCourses">Попробовать снова</button>
        </div>

        <div v-else-if="courses.length === 0" class="catalog-state">
          <p>Курсы ещё не опубликованы. Загляните чуть позже — преподаватели уже готовят материалы.</p>
        </div>

        <div v-else class="cards-grid">
          <article
            v-for="(course, index) in courses"
            :key="course.id"
            class="course-card active"
          >
            <div class="card-visual" :class="visualClass(index)">
              <span class="badge">Открыт набор</span>
              <div class="graphic">{{ graphicLabel(index) }}</div>
              <span v-if="course.price > 0" class="price-tag">{{ formatPrice(course.price) }}</span>
              <span v-else class="price-tag">Бесплатно</span>
            </div>
            <div class="card-content">
              <h3>{{ course.title }}</h3>
              <p>{{ course.description }}</p>
              <span class="meta">{{ metaLine(course) }}</span>
              <router-link :to="`/course/${course.id}`" class="btn-secondary">О курсе ↗</router-link>
            </div>
          </article>
        </div>
      </div>
    </section>

  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { api, apiErrorMessage } from '@/api/client'

const courses = ref([])
const loading = ref(true)
const error = ref('')

const catalogDescription = computed(() => {
  if (loading.value) return 'Загружаем опубликованные курсы платформы.'
  if (courses.value.length === 0) return 'Здесь появятся курсы, которые опубликуют администраторы.'
  const word = courses.value.length === 1 ? 'курс' : courses.value.length < 5 ? 'курса' : 'курсов'
  return `Опубликовано ${courses.value.length} ${word}. Выберите направление и начните учиться.`
})

const loadCourses = async () => {
  loading.value = true
  error.value = ''
  try {
    const { data } = await api.get('/courses')
    courses.value = Array.isArray(data.courses) ? data.courses : []
  } catch (requestError) {
    error.value = apiErrorMessage(requestError, 'Не удалось загрузить каталог курсов.')
    courses.value = []
  } finally {
    loading.value = false
  }
}

const visualClass = (index) => ['bg-sage', 'bg-accent', 'bg-lavender'][index % 3]

const graphicLabel = (index) => (index % 3 === 0 ? 'Aa' : String(index + 1).padStart(2, '0') + ' / ' + String(courses.value.length).padStart(2, '0'))

const metaLine = (course) => {
  const parts = []
  if (course.modulesCount) parts.push(`${course.modulesCount} ${plural(course.modulesCount, 'модуль', 'модуля', 'модулей')}`)
  if (course.lessonsCount) parts.push(`${course.lessonsCount} ${plural(course.lessonsCount, 'урок', 'урока', 'уроков')}`)
  if (course.teacherName) parts.push(course.teacherName)
  return parts.length ? parts.join(' · ') : 'Программа формируется'
}

const plural = (number, one, few, many) => {
  const mod10 = number % 10
  const mod100 = number % 100
  if (mod10 === 1 && mod100 !== 11) return one
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few
  return many
}

const formatPrice = (price) => `${new Intl.NumberFormat('ru-RU').format(price)} ₽`

const scrollToCatalog = () => {
  document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

onMounted(async () => {
  await loadCourses()

  // Прямая ссылка /#catalog должна открывать каталог, даже если курсы загрузились
  // уже после того, как браузер обработал хэш в адресе.
  if (window.location.hash === '#catalog') {
    requestAnimationFrame(() => {
      document.getElementById('catalog')?.scrollIntoView({ block: 'start' })
    })
  }
})
</script>

<style scoped>
/* ПОЛНЫЕ СТИЛИ */

.home-page {
  width: 100%;
  min-height: var(--app-vh);
  background-color: var(--color-paper);
  overflow-x: hidden;
}

/* === HERO SECTION === */
.hero-section {
  display: flex;
  align-items: center;
  min-height: calc(var(--app-vh) - 80px);
  padding: 60px 5vw; 
}

.hero-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  /* УВЕЛИЧЕННЫЙ ОТСТУП МЕЖДУ КОЛОНКАМИ (80px вместо 40px) */
  gap: 80px; 
  align-items: center;
  width: 100%;
}

.subtitle {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.2em;
  color: var(--color-secondary);
  margin-bottom: 32px;
  font-weight: 500;
}

.main-title {
  font-family: var(--font-display);
  font-size: clamp(48px, 6vw, 80px);
  line-height: 1.1;
  color: var(--color-graphite);
  margin-bottom: 40px;
  letter-spacing: -0.02em;
  display: flex;
  flex-direction: column;
  width: 100%;
}

.title-line {
  display: block;
  width: 100%;
}

.title-line.no-wrap {
  white-space: nowrap;
}

.description {
  font-size: clamp(16px, 1.5vw, 20px);
  line-height: 1.6;
  color: var(--color-secondary);
  max-width: 60ch;
  margin-bottom: 48px;
}

.cta-block {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.btn-primary {
  background-color: var(--color-accent);
  color: white;
  border: none;
  padding: 18px 36px;
  border-radius: var(--radius-btn);
  font-size: 16px;
  font-weight: 500;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  width: fit-content;
  transition: background 0.2s;
}

.btn-primary:hover {
  background-color: var(--color-accent-hover);
}

.caption {
  font-size: 12px;
  color: var(--color-secondary);
  opacity: 0.7;
}

/* Promo Card */
.promo-card {
  background-color: var(--color-lavender);
  border-radius: var(--radius-card);
  aspect-ratio: 1 / 1;
  width: 100%;
  max-height: 70vh;
  padding: 5%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  position: relative;
  overflow: hidden;
  box-shadow: 0 20px 40px rgba(0,0,0,0.05);
  color: inherit;
  text-decoration: none;
  cursor: pointer;
  transition: transform 0.25s ease, box-shadow 0.25s ease;
}

.promo-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 28px 52px rgba(0,0,0,0.1);
}

.promo-card:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 4px;
}

.card-label {
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.2em;
  opacity: 0.6;
  font-weight: 700;
}

.card-graphic {
  font-family: var(--font-display);
  font-size: clamp(80px, 15vw, 200px);
  line-height: 1;
  color: var(--color-graphite);
  opacity: 0.9;
  margin-top: auto;
  margin-bottom: auto;
}

.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
}

.footer-text {
  font-family: var(--font-display);
  font-size: clamp(14px, 1.5vw, 20px);
  text-transform: uppercase;
  line-height: 1.3;
  font-weight: 700;
}

.footer-arrow {
  font-size: clamp(24px, 3vw, 40px);
  color: var(--color-accent);
  transition: transform 0.25s ease;
}

.promo-card:hover .footer-arrow {
  transform: translate(4px, -4px);
}

/* === CATALOG SECTION === */
.catalog-section {
  padding: clamp(56px, 5vw, 80px) 5vw;
  border-top: 1px solid #E5E2DA;
  width: 100%;
}

.section-header {
  margin-bottom: 64px;
  max-width: 100%; /* Разрешаем заголовку занимать всю ширину */
}

.section-title {
  font-family: var(--font-display);
  font-size: clamp(32px, 5vw, 56px);
  margin: 16px 0;
  letter-spacing: -0.02em;
  /* ЗАПРЕТ ПЕРЕНОСА ДЛЯ ЗАГОЛОВКА КАТАЛОГА */
  white-space: nowrap; 
}

.section-desc {
  font-size: 18px;
  color: var(--color-secondary);
  max-width: 600px;
}

.cards-grid {
  display: grid;
  /* Карточки сами подстраиваются под ширину экрана и количество курсов,
     поэтому новый курс не оставляет «дыру» в сетке и не съезжает. */
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
  gap: clamp(24px, 2.6vw, 44px);
  align-items: stretch;
  width: 100%;
}

.course-card {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
}

.card-visual {
  border-radius: var(--radius-card);
  aspect-ratio: 4/3;
  padding: 8%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  margin-bottom: 24px;
  position: relative;
  overflow: hidden;
  width: 100%;
}

.bg-sage { background-color: var(--color-sage); }
.bg-accent { background-color: var(--color-accent); }
.bg-lavender { background-color: var(--color-lavender); }

.badge {
  background: rgba(255,255,255,0.8);
  backdrop-filter: blur(4px);
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 9px;
  font-weight: 700;
  text-transform: uppercase;
  width: fit-content;
}

.badge-light { color: white; font-size: 9px; font-weight: 700; text-transform: uppercase; }
.badge-dark { color: var(--color-graphite); opacity: 0.6; font-size: 9px; font-weight: 700; text-transform: uppercase; }

.card-visual .graphic {
  font-family: var(--font-display);
  font-size: clamp(40px, 6vw, 90px);
  line-height: 1;
  color: var(--color-graphite);
  opacity: 0.9;
}
.bg-accent .graphic { color: white; }

.price-tag {
  position: absolute;
  right: 8%;
  bottom: 8%;
  padding: 6px 12px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.82);
  color: var(--color-graphite);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.02em;
}

.catalog-state {
  padding: 48px 24px;
  border: 1px dashed #DAD5C9;
  border-radius: var(--radius-card);
  color: var(--color-secondary);
  font-size: 15px;
  line-height: 1.6;
  text-align: center;
}

.catalog-state p { margin: 0 0 16px; }
.catalog-state p:last-child { margin-bottom: 0; }

.catalog-error {
  border-color: #E5BDB3;
  color: var(--color-graphite);
}

.state-button {
  width: fit-content;
  min-width: 180px;
  margin: 0 auto;
}

.card-content p {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* Текстовый блок тянется на всю высоту карточки — кнопки «О курсе»
   у курсов с разным описанием стоят на одной линии. */
.card-content {
  display: flex;
  flex-direction: column;
  flex: 1;
}

.card-content h3 {
  font-family: var(--font-display);
  font-size: clamp(18px, 2vw, 24px);
  margin-bottom: 8px;
}

.card-content p {
  font-size: 14px;
  color: var(--color-secondary);
  margin-bottom: 8px;
}

.meta {
  font-size: 12px;
  color: var(--color-secondary);
  opacity: 0.7;
  display: block;
  margin-bottom: 24px;
}

.btn-secondary {
  margin-top: auto;
  display: block;
  background: var(--color-graphite);
  color: white;
  border: none;
  padding: 16px;
  border-radius: var(--radius-btn);
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  cursor: pointer;
  width: 100%;
  box-sizing: border-box;
  text-align: center;
  text-decoration: none;
  transition: background 0.2s;
}

.btn-secondary:hover { background: black; }

.meta-line {
  display: block;
  margin-top: auto;
  padding-top: 24px;
  border-top: 1px solid #E5E2DA;
  font-size: 12px;
  color: var(--color-secondary);
}

/* Адаптивность */
@media (max-width: 1024px) {
  .hero-grid {
    grid-template-columns: 1fr;
    gap: 40px;
  }
  .promo-card {
    max-height: 50vh;
    order: -1;
  }
  .cards-grid {
    grid-template-columns: 1fr;
    gap: 40px;
  }
  .hero-section, .catalog-section {
    padding-left: 20px;
    padding-right: 20px;
  }
  
  /* На мобильных разрешаем перенос заголовка каталога, иначе он уедет за экран */
  .section-title,
  .title-line.no-wrap {
    white-space: normal;
  }
}

@media (max-width: 640px) {
  .hero-section,
  .catalog-section {
    padding-left: 16px;
    padding-right: 16px;
  }

  .main-title {
    font-size: 36px;
    margin-bottom: 28px;
    overflow-wrap: break-word;
  }

  .hero-text .eyebrow {
    font-size: 12px;
  }
}
</style>