<template>
  <div class="teacher-shell">
    <button
      type="button"
      class="teacher-mobile-toggle"
      :class="{ open: mobileOpen }"
      :aria-expanded="mobileOpen"
      aria-label="Меню преподавателя"
      @click="mobileOpen = !mobileOpen"
    >
      <span></span>
      <span></span>
    </button>

    <div v-if="mobileOpen" class="teacher-overlay" @click="mobileOpen = false"></div>

    <aside class="teacher-sidebar" :class="{ open: mobileOpen }">
      <router-link to="/teacher" class="teacher-logo" @click="mobileOpen = false">
        <span class="teacher-logo-text">без шаблона.</span>
        <span class="teacher-logo-sub">ШКОЛА ТИПОГРАФИКИ</span>
      </router-link>

      <router-link to="/teacher/courses/new" class="teacher-create" @click="mobileOpen = false">
        <span class="teacher-create-plus">+</span>
        Создать курс
      </router-link>

      <nav class="teacher-nav">
        <router-link
          v-for="item in menuItems"
          :key="item.label"
          :to="item.to"
          class="teacher-nav-item"
          :class="{ active: isActive(item) }"
          @click="mobileOpen = false"
        >
          <span class="teacher-nav-icon" v-html="item.icon"></span>
          <span class="teacher-nav-label">{{ item.label }}</span>
          <span v-if="item.badge" class="teacher-nav-badge">
            {{ teacher.dashboard.pendingCount }}
          </span>
        </router-link>
      </nav>

      <div class="teacher-sidebar-footer">
        <div class="teacher-profile">
          <span class="teacher-avatar">{{ initials(auth.user?.name) }}</span>
          <span class="teacher-profile-text">
            <small>Преподаватель</small>
            <strong>{{ auth.user?.name || 'Анна Миронова' }}</strong>
          </span>
        </div>
        <button type="button" class="teacher-logout" @click="logout">
          Выйти ↗
        </button>
      </div>
    </aside>

    <main class="teacher-main">
      <router-view />
    </main>
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { authStore } from '@/stores/authStore'
import { teacherStore } from '@/stores/teacherStore'
import { initials } from '@/utils/format'

const route = useRoute()
const router = useRouter()
const auth = authStore
const teacher = teacherStore
const mobileOpen = ref(false)

const icons = {
  courses: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5v-16Z"/><path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20"/><path d="M8 7h8M8 10.5h5"/></svg>',
  students: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M16 20v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20"/><circle cx="9.5" cy="7.5" r="3.5"/><path d="M17 4.2a3.5 3.5 0 0 1 0 6.6M21 20v-1.4a4 4 0 0 0-2.7-3.7"/></svg>',
  reviews: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="m8 12 2.5 2.5L16 9"/></svg>',
  analytics: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.83 2.83-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 .6 1.7 1.7 0 0 0-.4 1.1V21h-4v-.1A1.7 1.7 0 0 0 8.6 19.4a1.7 1.7 0 0 0-1.88.34l-.06.06-2.83-2.83.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-.6-1 1.7 1.7 0 0 0-1.1-.4H3v-4h.1A1.7 1.7 0 0 0 4.6 8.6a1.7 1.7 0 0 0-.34-1.88l-.06-.06 2.83-2.83.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-.6 1.7 1.7 0 0 0 .4-1.1V3h4v.1A1.7 1.7 0 0 0 15.4 4.6a1.7 1.7 0 0 0 1.88-.34l.06-.06 2.83 2.83-.06.06A1.7 1.7 0 0 0 19.4 9c.2.4.4.7.7.9.3.2.7.3 1.1.3h.1v4h-.1c-.4 0-.8.1-1.1.3-.3.2-.5.5-.7.9Z"/></svg>'
}

const menuItems = [
  { label: 'Мои курсы', to: '/teacher/courses', icon: icons.courses, match: ['teacher-courses', 'teacher-course-new', 'teacher-course-editor'] },
  { label: 'Студенты', to: '/teacher/students', icon: icons.students, match: ['teacher-students'] },
  { label: 'Проверка работ', to: '/teacher/reviews', icon: icons.reviews, match: ['teacher-reviews', 'teacher-review'], badge: true },
  { label: 'Аналитика', to: '/teacher/analytics', icon: icons.analytics, match: ['teacher-analytics'] },
  { label: 'Настройки', to: '/teacher/settings', icon: icons.settings, match: ['teacher-settings'] }
]

const isActive = (item) => item.match.includes(String(route.name))

const logout = () => {
  auth.logout()
  teacher.reset()
  router.push('/')
}

const closeOnEscape = (event) => {
  if (event.key === 'Escape') mobileOpen.value = false
}

onMounted(() => {
  document.addEventListener('keydown', closeOnEscape)
  if (!teacher.dashboardLoaded) teacher.loadDashboard()
})

onBeforeUnmount(() => {
  document.removeEventListener('keydown', closeOnEscape)
})

watch(() => route.fullPath, () => {
  mobileOpen.value = false
})
</script>

<style scoped>
.teacher-shell {
  min-height: var(--app-vh);
  background: #F4F2EB;
  color: var(--color-graphite);
}

.teacher-sidebar {
  position: fixed;
  inset: 0 auto 0 0;
  width: 228px;
  display: flex;
  flex-direction: column;
  padding: 28px 18px 22px;
  border-right: 1px solid #E2DED3;
  background: #F4F2EB;
  z-index: 30;
  box-sizing: border-box;
}

.teacher-logo {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 0 10px 28px;
  color: var(--color-graphite);
  text-decoration: none;
}

.teacher-logo-text {
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 500;
  letter-spacing: -0.04em;
}

.teacher-logo-sub {
  font-size: 8px;
  letter-spacing: 0.17em;
  font-weight: 600;
  color: var(--color-secondary);
}

.teacher-create {
  min-height: 36px;
  margin: 0 10px 14px;
  padding: 0 11px;
  display: flex;
  align-items: center;
  gap: 7px;
  border-radius: 99px;
  background: #222320;
  color: #FFFFFF;
  font-size: 10px;
  font-weight: 600;
  text-decoration: none;
  transition: background 0.18s;
}

.teacher-create:hover {
  background: #3A3B36;
}

.teacher-create-plus {
  font-size: 14px;
  line-height: 1;
  font-weight: 400;
}

.teacher-nav {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.teacher-nav-item {
  display: flex;
  align-items: center;
  gap: 11px;
  min-height: 39px;
  padding: 0 10px;
  border-radius: 8px;
  color: #3B3C38;
  font-size: 13px;
  font-weight: 500;
  text-decoration: none;
  transition: background 0.18s, color 0.18s;
}

.teacher-nav-item:hover {
  background: rgba(34, 35, 32, 0.04);
}

.teacher-nav-item.active {
  background: #C7CCAF;
  font-weight: 600;
}

.teacher-nav-icon {
  width: 17px;
  height: 17px;
  display: inline-flex;
  flex-shrink: 0;
}

.teacher-nav-icon :deep(svg) {
  width: 100%;
  height: 100%;
}

.teacher-nav-label {
  flex: 1;
}

.teacher-nav-badge {
  min-width: 20px;
  height: 20px;
  padding: 0 5px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 99px;
  background: #F6D1B5;
  color: #9A3C1D;
  font-size: 10px;
  font-weight: 700;
  box-sizing: border-box;
}

.teacher-sidebar-footer {
  margin-top: auto;
  padding: 20px 9px 0;
  border-top: 1px solid #E2DED3;
}

.teacher-profile {
  display: flex;
  align-items: center;
  gap: 10px;
}

.teacher-avatar {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: linear-gradient(135deg, #E4D4C9, #B9C7A5);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  font-weight: 700;
  color: #48433B;
  flex-shrink: 0;
}

.teacher-profile-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.teacher-profile-text small {
  font-size: 9px;
  color: var(--color-secondary);
}

.teacher-profile-text strong {
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.teacher-logout {
  margin-top: 9px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--color-secondary);
  font: inherit;
  font-size: 10px;
  cursor: pointer;
}

.teacher-logout:hover {
  color: var(--color-accent);
}

.teacher-main {
  margin-left: 228px;
  min-height: var(--app-vh);
  padding: 38px 46px 70px;
  box-sizing: border-box;
}

.teacher-mobile-toggle,
.teacher-overlay {
  display: none;
}

@media (max-width: 800px) {
  .teacher-sidebar {
    width: 260px;
    transform: translateX(-100%);
    transition: transform 0.22s ease;
    box-shadow: 20px 0 50px rgba(28, 27, 23, 0.1);
  }

  .teacher-sidebar.open {
    transform: translateX(0);
  }

  .teacher-main {
    margin-left: 0;
    padding: 76px 20px 52px;
  }

  .teacher-mobile-toggle {
    position: fixed;
    top: 20px;
    left: 20px;
    z-index: 50;
    width: 38px;
    height: 38px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 5px;
    border: 1px solid #D8D4C9;
    border-radius: 8px;
    background: #F4F2EB;
    cursor: pointer;
  }

  .teacher-mobile-toggle span {
    width: 16px;
    height: 1.5px;
    background: var(--color-graphite);
    transition: transform 0.2s;
  }

  .teacher-mobile-toggle.open span:first-child {
    transform: translateY(3.25px) rotate(45deg);
  }

  .teacher-mobile-toggle.open span:last-child {
    transform: translateY(-3.25px) rotate(-45deg);
  }

  .teacher-overlay {
    display: block;
    position: fixed;
    inset: 0;
    z-index: 20;
    background: rgba(32, 31, 27, 0.28);
  }
}

@media (max-width: 420px) {
  .teacher-main {
    padding-left: 16px;
    padding-right: 16px;
  }
}
</style>
