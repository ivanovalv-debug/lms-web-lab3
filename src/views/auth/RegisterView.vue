<!-- src/views/auth/RegisterView.vue -->
<template>
  <div class="register-page">
    <!-- Левая часть (такая же как на входе) -->
    <div class="left-block-wrapper">
      <div class="dark-block">
        <div class="block-content">
          <p class="top-label">ТВОЙ СЛЕДУЮЩИЙ ШАГ</p>
          <h1 class="main-heading">Не бойтесь<br>чистого листа.</h1>
          <p class="sub-text">Всё начинается с любопытства.<br>А дальше — только практика.</p>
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
          <p class="form-label">СОЗДАТЬ АККАУНТ</p>
          <h2 class="form-title">Начнём?</h2>
          <p class="form-desc">Сохраните прогресс и получайте обратную связь.</p>
        </div>

        <form class="auth-form" @submit.prevent="handleRegister">
          <div class="input-wrapper">
            <label>Как вас зовут?</label>
            <input type="text" placeholder="Александра" v-model="name" required />
          </div>
          <div class="input-wrapper">
            <label>Электронная почта</label>
            <input type="email" placeholder="student@example.ru" v-model="email" required />
          </div>
          <div class="input-wrapper">
            <label>Пароль</label>
            <input type="password" placeholder="••••••••" v-model="password" required />
          </div>

          <p v-if="error" class="form-error">{{ error }}</p>

          <p class="terms">
            Регистрируясь, вы соглашаетесь с правилами
            учебной платформы и политикой конфиденциальности.
          </p>

          <button type="submit" class="btn-primary">Зарегистрироваться →</button>

          <p class="disclaimer">Прототип: данные заполнены для демонстрации сценария.</p>
        </form>

        <div class="form-footer">
          Уже есть аккаунт? <router-link to="/auth/login" class="link-login">Войти ↗</router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { authStore } from '@/stores/authStore'

const router = useRouter()
const name = ref('Александра')
const email = ref('student@example.ru')
const password = ref('demo1234')
const error = ref('')

const handleRegister = async () => {
  if (!name.value.trim() || !email.value.trim() || !password.value.trim()) {
    error.value = 'Заполните имя, электронную почту и пароль.'
    return
  }

  if (!email.value.includes('@')) {
    error.value = 'Проверьте формат электронной почты.'
    return
  }

  if (password.value.length < 6) {
    error.value = 'Пароль должен содержать минимум 6 символов.'
    return
  }

  error.value = ''

  try {
    await authStore.register({
      name: name.value.trim(),
      email: email.value.trim(),
      password: password.value
    })
    router.push('/dashboard')
  } catch (registerError) {
    error.value = registerError.message
  }
}
</script>

<style scoped>
/* Стили полностью копируем со страницы входа, меняем только классы если нужно */
.register-page {
  display: flex;
  min-height: calc(var(--app-vh) - 78px - 58px);
  width: 100%;
  overflow: visible;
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
.form-error { font-size: 13px; line-height: 1.4; color: var(--color-error, #C93B2B); margin: -2px 0 0; }
.terms { font-size: 11px; line-height: 1.45; color: var(--color-secondary); margin: -2px 0 0; }
.disclaimer { font-size: 12px; color: #A0A0A0; margin: 2px 0 0; }
.btn-primary { background-color: var(--color-accent); color: white; border: none; padding: 16px; border-radius: var(--radius-btn); font-size: 15px; font-weight: 600; cursor: pointer; margin-top: 8px; width: 100%; transition: background 0.2s; }
.btn-primary:hover { background: var(--color-accent-hover); }
.form-footer { margin-top: 24px; font-size: 14px; color: var(--color-graphite); text-align: center; }
.link-login { color: var(--color-graphite); font-weight: 700; text-decoration: none; margin-left: 4px; }
@media (max-width: 900px) { .register-page { flex-direction: column; height: auto; overflow: visible; padding: 20px; } .dark-block { min-height: 40vh; } }
</style>