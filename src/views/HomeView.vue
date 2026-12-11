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
            <button class="btn-primary">
              Выбрать курс <span class="arrow">↓</span>
            </button>
            <p class="caption">В своём темпе · С обратной связью</p>
          </div>
        </div>
        
        <!-- Правая часть: Лавандовый блок -->
        <div class="promo-card">
          <div class="card-label">Практика важнее правил</div>
          <div class="card-graphic">Aa</div>
          <div class="card-footer">
            <div class="footer-text">Твой почерк.<br>Твои правила.</div>
            <span class="footer-arrow">↗</span>
          </div>
        </div>

      </div>
    </section>

    <!-- === КАТАЛОГ КУРСОВ === -->
    <section class="catalog-section">
      <div class="catalog-inner">
        
        <div class="section-header">
          <p class="subtitle">01 / Выберите направление</p>
          <!-- ИСПРАВЛЕНИЕ: Запрет переноса для заголовка секции -->
          <h2 class="section-title no-wrap-title">От интереса — к практике</h2>
          <p class="section-desc">Один курс уже открыт. Два новых направления — совсем скоро.</p>
        </div>

        <div class="cards-grid">
          
          <!-- Карточка 1 -->
          <article class="course-card active">
            <div class="card-visual bg-sage">
              <span class="badge">Открыт набор</span>
              <div class="graphic">Aa</div>
            </div>
            <div class="card-content">
              <h3>Типографика с нуля</h3>
              <p>Шрифт, ритм и визуальная иерархия</p>
              <span class="meta">6 модулей · 24 урока · Для начинающих</span>
              <button class="btn-secondary">О курсе ↗</button>
            </div>
          </article>

          <!-- Карточка 2 -->
          <article class="course-card soon">
            <div class="card-visual bg-accent">
              <span class="badge-light">Скоро</span>
              <div class="graphic">01 / 02</div>
            </div>
            <div class="card-content">
              <h3>Композиция и цвет</h3>
              <p>Соберите свой визуальный язык</p>
              <span class="meta-line">Старт нового потока – скоро</span>
            </div>
          </article>

          <!-- Карточка 3 -->
          <article class="course-card soon">
            <div class="card-visual bg-lavender">
              <span class="badge-dark">Скоро</span>
              <div class="graphic">ИДЕЯ</div>
            </div>
            <div class="card-content">
              <h3>Визуальное мышление</h3>
              <p>От наблюдения к сильной идее</p>
              <span class="meta-line">Старт нового потока – скоро</span>
            </div>
          </article>

        </div>
      </div>
    </section>

  </div>
</template>

<style scoped>
/* ПОЛНЫЕ СТИЛИ */

.home-page {
  width: 100%;
  min-height: 100vh;
  background-color: var(--color-paper);
  overflow-x: hidden;
}

/* === HERO SECTION === */
.hero-section {
  display: flex;
  align-items: center;
  min-height: calc(100vh - 80px);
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
}

/* === CATALOG SECTION === */
.catalog-section {
  padding: 100px 5vw;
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
  grid-template-columns: repeat(3, 1fr); 
  gap: 3vw;
  width: 100%;
}

.course-card {
  display: flex;
  flex-direction: column;
  width: 100%;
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
  .section-title {
    white-space: normal;
  }
}
</style>