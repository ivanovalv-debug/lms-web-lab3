<template>
  <div class="teacher-settings">
    <header class="page-head">
      <p class="eyebrow">ЛИЧНЫЙ КАБИНЕТ / ПРЕПОДАВАТЕЛЬ</p>
      <h1 class="page-title">Настройки</h1>
      <p class="page-sub">Профиль преподавателя и уведомления о работах студентов.</p>
    </header>

    <div class="settings-grid">
      <section class="settings-card profile-card">
        <div class="card-head">
          <div>
            <p class="card-kicker">ПРОФИЛЬ</p>
            <h2>Данные преподавателя</h2>
          </div>
          <span class="profile-avatar">{{ initials(auth.user?.name) }}</span>
        </div>

        <form class="profile-form" @submit.prevent="saveProfile">
          <label>
            <span>Имя и фамилия</span>
            <input v-model="name" type="text" autocomplete="name" required />
          </label>

          <label>
            <span>Электронная почта</span>
            <input v-model="email" type="email" autocomplete="email" required />
          </label>

          <label>
            <span>Роль</span>
            <input :value="'Преподаватель'" type="text" disabled />
          </label>

          <p v-if="profileError" class="form-error">{{ profileError }}</p>
          <p v-if="profileSuccess" class="form-success">{{ profileSuccess }}</p>

          <button type="submit" class="btn-primary" :disabled="profileSaving">
            {{ profileSaving ? 'Сохраняем…' : 'Сохранить профиль' }}
          </button>
        </form>
      </section>

      <section class="settings-card notifications-card">
        <div class="card-head">
          <div>
            <p class="card-kicker">УВЕДОМЛЕНИЯ</p>
            <h2>Что присылать на почту</h2>
          </div>
        </div>

        <div class="toggle-list">
          <label v-for="item in notificationItems" :key="item.key" class="toggle-row">
            <span class="toggle-copy">
              <strong>{{ item.title }}</strong>
              <small>{{ item.description }}</small>
            </span>
            <input v-model="notifications[item.key]" type="checkbox" class="sr-only" />
            <span class="toggle-switch" :class="{ on: notifications[item.key] }" aria-hidden="true">
              <span></span>
            </span>
          </label>
        </div>

        <p class="settings-note">
          Настройки уведомлений сохраняются локально в демонстрационном прототипе.
        </p>
      </section>

      <section class="settings-card account-card">
        <div class="card-head">
          <div>
            <p class="card-kicker">АККАУНТ</p>
            <h2>Сессия</h2>
          </div>
        </div>

        <div class="account-row">
          <div>
            <strong>{{ auth.user?.name }}</strong>
            <small>{{ auth.user?.email }}</small>
          </div>
          <button type="button" class="btn-outline danger" @click="logout">Выйти из аккаунта ↗</button>
        </div>
      </section>
    </div>

    <div class="save-bar">
      <p v-if="saved" class="save-message">Настройки сохранены</p>
      <button type="button" class="btn-primary wide" :disabled="saving" @click="saveAll">
        {{ saving ? 'Сохраняем…' : 'Сохранить настройки' }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '@/api/client'
import { authStore } from '@/stores/authStore'
import { teacherStore } from '@/stores/teacherStore'
import { initials } from '@/utils/format'

const router = useRouter()
const auth = authStore
const teacher = teacherStore

const STORAGE_KEY = 'lms-teacher-notifications'
const defaultNotifications = {
  newWorks: true,
  deadlines: true,
  weeklyDigest: false
}

const loadNotifications = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? { ...defaultNotifications, ...JSON.parse(saved) } : { ...defaultNotifications }
  } catch {
    return { ...defaultNotifications }
  }
}

const name = ref(auth.user?.name || '')
const email = ref(auth.user?.email || '')
const notifications = reactive(loadNotifications())
const profileSaving = ref(false)
const saving = ref(false)
const saved = ref(false)
const profileError = ref('')
const profileSuccess = ref('')

const notificationItems = [
  {
    key: 'newWorks',
    title: 'Новые работы',
    description: 'Письмо, когда студент отправляет задание на проверку.'
  },
  {
    key: 'deadlines',
    title: 'Приближение дедлайнов',
    description: 'Напоминание за день до окончания срока сдачи.'
  },
  {
    key: 'weeklyDigest',
    title: 'Недельная сводка',
    description: 'Короткий отчёт по активности группы каждый понедельник.'
  }
]

const saveProfile = async () => {
  profileError.value = ''
  profileSuccess.value = ''

  if (!name.value.trim() || !email.value.trim() || !email.value.includes('@')) {
    profileError.value = 'Укажите имя и корректную электронную почту.'
    return
  }

  profileSaving.value = true
  try {
    const { data } = await api.patch('/teacher/profile', {
      name: name.value.trim(),
      email: email.value.trim()
    })

    auth.updateUser({
      ...auth.user,
      name: data.user.name,
      email: data.user.email,
      role: data.user.role,
      roles: data.user.roles
    })

    name.value = data.user.name
    email.value = data.user.email
    profileSuccess.value = 'Профиль обновлён.'
  } catch (error) {
    profileError.value = error?.response?.data?.error || 'Не удалось сохранить профиль.'
  } finally {
    profileSaving.value = false
  }
}

const saveAll = async () => {
  saving.value = true
  saved.value = false
  profileError.value = ''
  profileSuccess.value = ''

  try {
    if (name.value.trim() !== auth.user?.name || email.value.trim() !== auth.user?.email) {
      const { data } = await api.patch('/teacher/profile', {
        name: name.value.trim(),
        email: email.value.trim()
      })
      auth.updateUser({
        ...auth.user,
        name: data.user.name,
        email: data.user.email,
        role: data.user.role,
        roles: data.user.roles
      })
      name.value = data.user.name
      email.value = data.user.email
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(notifications))
    saved.value = true
    setTimeout(() => { saved.value = false }, 2600)
  } catch (error) {
    profileError.value = error?.response?.data?.error || 'Не удалось сохранить настройки.'
  } finally {
    saving.value = false
  }
}

const logout = () => {
  auth.logout()
  teacher.reset()
  router.push('/')
}
</script>

<style scoped>
.teacher-settings {
  width: 100%;
  max-width: 980px;
  margin: 0 auto;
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
  margin-bottom: 23px;
}

.page-title {
  margin-top: 10px;
  font-family: var(--font-display);
  font-size: clamp(27px, 3.2vw, 34px);
  line-height: 1.12;
  letter-spacing: -0.045em;
}

.page-sub {
  margin-top: 7px;
  font-size: 11px;
  color: var(--color-secondary);
}

.settings-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(290px, 0.9fr);
  gap: 14px;
  align-items: start;
}

.settings-card {
  border: 1px solid #E9E5DB;
  border-radius: 11px;
  background: #FFFFFF;
  padding: 19px;
}

.card-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 14px;
  border-bottom: 1px solid #ECE9E0;
}

.card-head h2 {
  margin-top: 6px;
  font-family: var(--font-body);
  font-size: 12px;
  font-weight: 600;
}

.profile-avatar {
  width: 42px;
  height: 42px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: linear-gradient(135deg, #E4D4C9, #B9C7A5);
  font-size: 10px;
  font-weight: 700;
  color: #48433B;
  flex-shrink: 0;
}

.profile-form {
  display: flex;
  flex-direction: column;
  gap: 13px;
  margin-top: 15px;
}

.profile-form label {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.profile-form label > span {
  font-size: 9px;
  font-weight: 600;
  color: #5D5E58;
}

.profile-form input {
  min-height: 38px;
  padding: 0 11px;
  border: 1px solid #D8D4C9;
  border-radius: 7px;
  background: #FFFFFF;
  color: var(--color-graphite);
  font: inherit;
  font-size: 11px;
  box-sizing: border-box;
}

.profile-form input:disabled {
  background: #F7F5EF;
  color: #85867F;
}

.profile-form input:focus {
  outline: 2px solid rgba(241, 91, 53, 0.22);
  border-color: var(--color-accent);
}

.btn-primary,
.btn-outline {
  min-height: 38px;
  padding: 0 15px;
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

.btn-primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-primary.wide {
  min-width: 160px;
}

.btn-outline {
  border: 1px solid #D8D4C9;
  background: transparent;
  color: var(--color-graphite);
}

.btn-outline.danger:hover {
  border-color: #E0B4A9;
  color: var(--color-error);
}

.form-error,
.form-success {
  font-size: 9px;
  line-height: 1.4;
}

.form-error {
  color: var(--color-error);
}

.form-success {
  color: #4A6B38;
}

.toggle-list {
  margin-top: 8px;
}

.toggle-row {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 12px 0;
  cursor: pointer;
}

.toggle-row + .toggle-row {
  border-top: 1px solid #F0EDE5;
}

.toggle-copy {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.toggle-copy strong {
  font-size: 10px;
  font-weight: 600;
}

.toggle-copy small {
  font-size: 8px;
  line-height: 1.45;
  color: #999990;
}

.toggle-switch {
  width: 34px;
  height: 19px;
  padding: 2px;
  border-radius: 99px;
  background: #E4E0D6;
  box-sizing: border-box;
  transition: background 0.18s;
  flex-shrink: 0;
}

.toggle-switch span {
  display: block;
  width: 15px;
  height: 15px;
  border-radius: 50%;
  background: #FFFFFF;
  transition: transform 0.18s;
  box-shadow: 0 1px 3px rgba(28, 27, 23, 0.18);
}

.toggle-switch.on {
  background: #AAB690;
}

.toggle-switch.on span {
  transform: translateX(15px);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.settings-note {
  margin-top: 9px;
  font-size: 8px;
  line-height: 1.5;
  color: #A3A39B;
}

.account-card {
  grid-column: 1 / -1;
}

.account-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding-top: 14px;
}

.account-row > div {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.account-row strong {
  font-size: 11px;
  font-weight: 600;
}

.account-row small {
  font-size: 9px;
  color: #999990;
}

.save-bar {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 14px;
  margin-top: 17px;
}

.save-message {
  font-size: 10px;
  color: #4A6B38;
}

@media (max-width: 760px) {
  .settings-grid {
    grid-template-columns: 1fr;
  }

  .account-card {
    grid-column: auto;
  }

  .account-row {
    align-items: flex-start;
    flex-direction: column;
  }

  .save-bar {
    justify-content: stretch;
  }

  .btn-primary.wide {
    width: 100%;
  }
}
</style>
