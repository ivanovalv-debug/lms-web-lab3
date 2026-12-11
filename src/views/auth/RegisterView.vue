<!-- src/views/auth/RegisterView.vue -->
<template>
  <div class="register-page">
    <!-- Левая часть (такая же как на входе) -->
    <div class="left-block-wrapper">
      <div class="dark-block">
        <div class="block-content">
          <p class="top-label">НАЧНИ СВОЙ ПУТЬ</p>
          <h1 class="main-heading">Создай свой<br>визуальный язык.</h1>
          <p class="sub-text">Присоединяйся к сообществу дизайнеров,<br>которые учатся делать по-своему.</p>
          <div class="lavender-card">
            <span class="card-text">Без шаблона.<br>Зато с характером.</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Правая часть: Форма регистрации -->
    <div class="right-block">
      <div class="form-box">
        <div class="form-header">
          <p class="form-label">РЕГИСТРАЦИЯ</p>
          <h2 class="form-title">Создать аккаунт</h2>
          <p class="form-desc">Заполните данные, чтобы начать обучение.</p>
        </div>

        <form class="auth-form" @submit.prevent>
          <div class="input-wrapper">
            <label>Как вас зовут?</label>
            <input type="text" placeholder="Иван Иванов" />
          </div>
          <div class="input-wrapper">
            <label>Электронная почта</label>
            <input type="email" placeholder="student@example.ru" />
          </div>
          <div class="input-wrapper">
            <label>Придумайте пароль</label>
            <input type="password" placeholder="••••••••" />
          </div>
          
          <button type="submit" class="btn-primary">Зарегистрироваться →</button>
        </form>

        <div class="form-footer">
          Уже есть аккаунт? <router-link to="/auth/login" class="link-login">Войти ↗</router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Стили полностью копируем со страницы входа, меняем только классы если нужно */
.register-page {
  display: flex;
  height: calc(100vh - 80px - 80px);
  width: 100%;
  overflow: hidden;
  background-color: var(--color-paper);
  padding: 40px;
  box-sizing: border-box;
  gap: 40px;
}
.left-block-wrapper { flex: 1; display: flex; align-items: stretch; }
.dark-block {
  background-color: #1A1B18; width: 100%; padding: 50px; box-sizing: border-box;
  display: flex; flex-direction: column; justify-content: space-between; border-radius: 4px;
}
.block-content { display: flex; flex-direction: column; height: 100%; justify-content: space-between; }
.top-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.15em; color: rgba(255, 255, 255, 0.4); margin: 0; }
.main-heading { font-family: var(--font-display); font-size: clamp(36px, 4vw, 52px); line-height: 1.1; color: #F2EFE7; margin: 30px 0; }
.sub-text { font-size: 16px; line-height: 1.5; color: rgba(242, 239, 231, 0.7); margin-bottom: 40px; }
.lavender-card { background-color: var(--color-lavender); padding: 28px 32px; border-radius: 4px; width: fit-content; }
.card-text { font-family: var(--font-display); font-size: 22px; line-height: 1.2; color: var(--color-graphite); font-weight: 700; display: block; }
.right-block { flex: 1; background-color: var(--color-paper); display: flex; align-items: center; justify-content: center; }
.form-box { width: 100%; max-width: 420px; }
.form-header { margin-bottom: 24px; }
.form-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.15em; color: var(--color-secondary); font-weight: 600; margin-bottom: 8px; display: block; }
.form-title { font-family: var(--font-display); font-size: 36px; margin: 0 0 8px 0; }
.form-desc { color: var(--color-secondary); font-size: 15px; margin: 0; }
.auth-form { display: flex; flex-direction: column; gap: 16px; }
.input-wrapper { display: flex; flex-direction: column; gap: 6px; }
.input-wrapper label { font-size: 12px; font-weight: 600; color: var(--color-graphite); }
.input-wrapper input { background: #FFFFFF; border: 1px solid #E5E2DA; border-radius: 8px; padding: 14px 16px; font-size: 15px; outline: none; width: 100%; box-sizing: border-box; }
.btn-primary { background-color: var(--color-accent); color: white; border: none; padding: 16px; border-radius: var(--radius-btn); font-size: 15px; font-weight: 600; cursor: pointer; margin-top: 8px; width: 100%; }
.form-footer { margin-top: 24px; font-size: 14px; color: var(--color-graphite); text-align: center; }
.link-login { color: var(--color-graphite); font-weight: 700; text-decoration: none; margin-left: 4px; }
@media (max-width: 900px) { .register-page { flex-direction: column; height: auto; overflow: visible; padding: 20px; } .dark-block { min-height: 40vh; } }
</style>