<!-- src/views/auth/LoginView.vue -->
<template>
  <div class="login-page">
    
    <!-- ЛЕВАЯ ЧАСТЬ: ТЕМНЫЙ БЛОК С ОТСТУПАМИ -->
    <div class="left-block-wrapper">
      <div class="dark-block">
        <div class="block-content">
          <p class="top-label">ТВОЙ СЛЕДУЮЩИЙ ШАГ</p>
          
          <h1 class="main-heading">Не бойтесь<br>чистого листа.</h1>
          
          <p class="sub-text">
            Всё начинается с любопытства.<br>
            А дальше — только практика.
          </p>

          <!-- Лавандовая плашка -->
          <div class="lavender-card">
            <span class="card-text">Без шаблона.<br>Зато с характером.</span>
          </div>
        </div>
      </div>
    </div>

    <!-- ПРАВАЯ ЧАСТЬ: ФОРМА НА СВЕТЛОМ ФОНЕ -->
    <div class="right-block">
      <div class="form-box">
        
        <div class="form-header">
          <p class="form-label">С ВОЗВРАЩЕНИЕМ</p>
          <h2 class="form-title">Рады вас видеть</h2>
          <p class="form-desc">Войдите, чтобы продолжить обучение.</p>
        </div>

        <!-- Добавили @submit.prevent="handleLogin" для перехвата отправки формы -->
        <form class="auth-form" @submit.prevent="handleLogin">
          <div class="input-wrapper">
            <label>Электронная почта</label>
            <input type="email" placeholder="student@example.ru" v-model="email" required />
          </div>
          
          <div class="input-wrapper">
            <label>Пароль</label>
            <input type="password" placeholder="••••••••" v-model="password" required />
          </div>

          <p v-if="error" class="form-error">{{ error }}</p>

          <button type="submit" class="btn-primary">
            Войти и продолжить →
          </button>

          <p class="disclaimer">Прототип: данные заполнены для демонстрации сценария.</p>

          <div class="demo-switch">
            <span>Демо-вход:</span>
            <button type="button" @click="fillDemo('student')">Студент</button>
            <button type="button" @click="fillDemo('teacher')">Преподаватель</button>
          </div>
        </form>

        <div class="form-footer">
          Нет аккаунта? <router-link to="/auth/register" class="link-register">Зарегистрироваться ↗</router-link>
        </div>

      </div>
    </div>

  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { authStore } from '@/stores/authStore'

const router = useRouter()
const route = useRoute()
const email = ref('student@example.ru')
const password = ref('demo1234')
const error = ref('')

const fillDemo = (role) => {
  if (role === 'teacher') {
    email.value = 'teacher@example.ru'
    password.value = 'teacher123'
  } else {
    email.value = 'student@example.ru'
    password.value = 'demo1234'
  }
  error.value = ''
}

// Вход через REST API: сессия и токен сохраняются в localStorage
const handleLogin = async () => {
  if (!email.value.trim() || !password.value.trim()) {
    error.value = 'Введите электронную почту и пароль.'
    return
  }

  if (!email.value.includes('@')) {
    error.value = 'Проверьте формат электронной почты.'
    return
  }

  error.value = ''

  try {
    await authStore.login(email.value.trim(), password.value)

    const fallback = authStore.isTeacher ? '/teacher' : '/dashboard'
    let redirect = typeof route.query.redirect === 'string' ? route.query.redirect : fallback

    if (authStore.isTeacher && !redirect.startsWith('/teacher')) {
      redirect = '/teacher'
    }
    if (!authStore.isTeacher && redirect.startsWith('/teacher')) {
      redirect = '/dashboard'
    }

    router.push(redirect)
  } catch (loginError) {
    error.value = loginError.message
  }
}
</script>

<style scoped>
/* ОСНОВНОЙ КОНТЕЙНЕР */
.login-page {
  display: flex;
  min-height: calc(var(--app-vh) - 78px - 58px); /* Высота экрана минус хедер и футер */
  width: 100%;
  overflow: visible;
  background-color: var(--color-paper);
  padding: 40px;
  box-sizing: border-box;
  gap: 40px;
}

/* === ОБЕРТКА ЛЕВОГО БЛОКА === */
.left-block-wrapper {
  flex: 1;
  display: flex;
  align-items: stretch;
}

/* ТЕМНЫЙ БЛОК */
.dark-block {
  background-color: #1A1B18;
  width: 100%;
  padding: 50px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  border-radius: 4px;
}

.block-content {
  display: flex;
  flex-direction: column;
  height: 100%;
  justify-content: space-between;
}

.top-label {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.15em;
  color: rgba(255, 255, 255, 0.4);
  margin: 0;
}

.main-heading {
  font-family: var(--font-display);
  font-size: clamp(36px, 4vw, 52px);
  line-height: 1.1;
  color: #F2EFE7;
  margin: 30px 0;
  letter-spacing: -0.02em;
}

.sub-text {
  font-size: 16px;
  line-height: 1.5;
  color: rgba(242, 239, 231, 0.7);
  margin-bottom: 40px;
}

/* ЛАВАНДОВАЯ КАРТОЧКА */
.lavender-card {
  background-color: var(--color-lavender);
  padding: 28px 32px;
  border-radius: 4px;
  width: fit-content;
}

.card-text {
  font-family: var(--font-display);
  font-size: 22px;
  line-height: 1.2;
  color: var(--color-graphite);
  font-weight: 700;
  display: block;
}

/* === ПРАВАЯ ЧАСТЬ === */
.right-block {
  flex: 1;
  background-color: var(--color-paper);
  display: flex;
  align-items: center;
  justify-content: center;
}

.form-box {
  width: 100%;
  max-width: 420px;
}

.form-header {
  margin-bottom: 32px;
}

.form-label {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.15em;
  color: var(--color-secondary);
  font-weight: 600;
  margin-bottom: 12px;
  display: block;
}

.form-title {
  font-family: var(--font-display);
  font-size: 36px;
  margin: 0 0 12px 0;
  letter-spacing: -0.02em;
  line-height: 1.1;
}

.form-desc {
  color: var(--color-secondary);
  font-size: 16px;
  margin: 0;
}

/* ФОРМА */
.auth-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.input-wrapper {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.input-wrapper label {
  font-size: 13px;
  font-weight: 600;
  color: var(--color-graphite);
}

.input-wrapper input {
  background: #FFFFFF;
  border: 1px solid #E5E2DA;
  border-radius: 8px;
  padding: 16px;
  font-size: 16px;
  font-family: var(--font-body);
  color: var(--color-graphite);
  outline: none;
  transition: border-color 0.2s;
  width: 100%;
  box-sizing: border-box;
}

.input-wrapper input:focus {
  border-color: var(--color-graphite);
}

.btn-primary {
  background-color: var(--color-accent);
  color: white;
  border: none;
  padding: 18px;
  border-radius: var(--radius-btn);
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  margin-top: 8px;
  width: 100%;
  transition: background 0.2s;
}

.btn-primary:hover {
  background-color: var(--color-accent-hover);
}

.form-error {
  font-size: 13px;
  line-height: 1.4;
  color: var(--color-error, #C93B2B);
  margin: -4px 0 0;
}

.disclaimer {
  font-size: 12px;
  color: #A0A0A0;
  margin: 4px 0 0 0;
}

.demo-switch {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
  margin-top: 10px;
  font-size: 11px;
  color: #8A8B84;
}

.demo-switch button {
  min-height: 25px;
  padding: 0 10px;
  border: 1px solid #DEDAD0;
  border-radius: 99px;
  background: transparent;
  color: #4D4E48;
  font: inherit;
  font-size: 10px;
  cursor: pointer;
}

.demo-switch button:hover {
  background: #F4F1E9;
}

.form-footer {
  margin-top: 32px;
  font-size: 14px;
  color: var(--color-graphite);
}

.link-register {
  color: var(--color-graphite);
  font-weight: 700;
  text-decoration: none;
  margin-left: 4px;
}

/* Адаптив */
@media (max-width: 900px) {
  .login-page {
    flex-direction: column;
    height: auto;
    overflow: visible;
    padding: 20px;
    gap: 20px;
  }
  .dark-block {
    padding: 30px;
  }
}
</style>