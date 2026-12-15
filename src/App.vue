<template>
  <!-- Глобальная обертка с теплым бумажным фоном -->
  <div class="min-h-screen bg-paper text-graphite font-body flex flex-col">

    <!-- Кабинет преподавателя использует собственный макет без шапки сайта -->
    <router-view v-if="isTeacherArea" />

    <template v-else>
    <!-- Шапка сайта (Header) -->
    <header class="site-header">
      <div class="site-shell header-inner">
        <router-link to="/" class="logo">
          без шаблона.
        </router-link>

        <button
          ref="menuToggle"
          type="button"
          class="menu-toggle"
          :class="{ open: mobileMenuOpen }"
          :aria-expanded="mobileMenuOpen"
          :aria-label="mobileMenuOpen ? 'Закрыть меню' : 'Открыть меню'"
          @click="mobileMenuOpen = !mobileMenuOpen"
        >
          <span></span>
          <span></span>
        </button>
        
        <!-- Навигация -->
        <nav ref="mainNav" class="main-nav" :class="{ open: mobileMenuOpen }">
          <router-link to="/" class="nav-link" @click="closeMobileMenu">Каталог</router-link>
          <router-link to="/dashboard" class="nav-link" @click="closeMobileMenu">Моё обучение</router-link>
        </nav>

        <!-- Личный кабинет / вход -->
        <div class="account-area">
          <details v-if="auth.isAuthenticated" ref="accountMenu" class="account-menu">
            <summary class="account-info">
              <span class="account-label">Личный кабинет</span>
              <span class="account-name">
                {{ auth.displayName }}
                <span class="account-chevron">⌄</span>
              </span>
            </summary>

            <div class="account-dropdown">
              <router-link to="/dashboard" class="dropdown-link" @click="closeAccountMenu">
                Моё обучение
              </router-link>
              <router-link to="/course" class="dropdown-link" @click="closeAccountMenu">
                О курсе
              </router-link>
              <button type="button" class="dropdown-logout" @click="logout">
                Выйти из аккаунта ↗
              </button>
            </div>
          </details>

          <router-link 
            v-else
            to="/auth/login" 
            class="login-btn"
          >
            Войти <span>↗</span>
          </router-link>
        </div>
      </div>
    </header>

    <!-- Основная область контента -->
    <main class="flex-grow">
      <router-view />
    </main>

    <!-- Подвал (Footer) -->
    <footer class="site-footer">
      <div class="site-shell footer-inner">
        <span>БЕЗ ШАБЛОНА / ОНЛАЙН-ШКОЛА</span>
        <span>Учиться. Пробовать. Делать по-своему.</span>
      </div>
    </footer>
    </template>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { authStore } from '@/stores/authStore'
import { courseStore } from '@/stores/courseStore'
import { teacherStore } from '@/stores/teacherStore'

const router = useRouter()
const route = useRoute()
const auth = authStore
const isTeacherArea = computed(() => route.meta.teacherArea === true)
const accountMenu = ref(null)
const menuToggle = ref(null)
const mainNav = ref(null)
const mobileMenuOpen = ref(false)

const closeAccountMenu = () => {
  if (accountMenu.value) accountMenu.value.open = false
}

const closeMobileMenu = () => {
  mobileMenuOpen.value = false
}

const logout = () => {
  auth.logout()
  courseStore.reset()
  teacherStore.reset()
  closeAccountMenu()
  closeMobileMenu()
  router.push('/')
}

const handleDocumentClick = (event) => {
  if (accountMenu.value && !accountMenu.value.contains(event.target)) {
    closeAccountMenu()
  }

  if (mobileMenuOpen.value) {
    const insideToggle = menuToggle.value?.contains(event.target)
    const insideNav = mainNav.value?.contains(event.target)

    if (!insideToggle && !insideNav) {
      closeMobileMenu()
    }
  }
}

watch(() => route.fullPath, () => {
  closeMobileMenu()
  closeAccountMenu()
})

watch(() => auth.isAuthenticated, (authenticated) => {
  if (!authenticated) {
    courseStore.reset()
    teacherStore.reset()
    return
  }

  if (auth.isTeacher) {
    courseStore.reset()
  } else {
    courseStore.init()
  }
})

onMounted(async () => {
  document.addEventListener('click', handleDocumentClick)
  await auth.init()
  if (auth.isAuthenticated && !auth.isTeacher) courseStore.init()
})
onBeforeUnmount(() => document.removeEventListener('click', handleDocumentClick))
</script>

<style scoped>
.site-shell {
  width: 100%;
  max-width: 1120px;
  margin: 0 auto;
  padding-left: 48px;
  padding-right: 48px;
  box-sizing: border-box;
}

.site-header {
  border-bottom: 1px solid #E5E2DA;
}

.header-inner {
  position: relative;
  width: 100%;
  max-width: none;
  min-height: 78px;
  display: flex;
  align-items: center;
  gap: 32px;
}

.menu-toggle {
  display: none;
  width: 38px;
  height: 38px;
  padding: 0;
  border: 1px solid #D8D4C9;
  border-radius: 4px;
  background: transparent;
  cursor: pointer;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  flex-shrink: 0;
}

.menu-toggle span {
  display: block;
  width: 16px;
  height: 1.5px;
  background: var(--color-graphite);
  transition: transform 0.2s, opacity 0.2s;
}

.menu-toggle.open span:first-child { transform: translateY(3.25px) rotate(45deg); }
.menu-toggle.open span:last-child { transform: translateY(-3.25px) rotate(-45deg); }

.logo {
  flex: 1;
  font-family: var(--font-display);
  font-size: 22px;
  font-weight: 500;
  letter-spacing: -0.03em;
  color: var(--color-graphite);
  text-decoration: none;
  white-space: nowrap;
}

.main-nav {
  display: flex;
  gap: 48px;
}

.nav-link {
  font-size: 15px;
  font-weight: 500;
  color: var(--color-graphite);
  text-decoration: none;
  transition: color 0.2s;
}

.nav-link:hover {
  color: var(--color-accent);
}

.account-area {
  flex: 1;
  display: flex;
  justify-content: flex-end;
}

.account-menu {
  position: relative;
}

.account-info {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  text-decoration: none;
  cursor: pointer;
  list-style: none;
}

.account-info::-webkit-details-marker {
  display: none;
}

.account-label {
  font-size: 11px;
  color: var(--color-secondary);
  line-height: 1.3;
}

.account-name {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  font-weight: 600;
  color: var(--color-graphite);
  line-height: 1.3;
}

.account-chevron {
  font-size: 12px;
  color: var(--color-secondary);
  transition: transform 0.2s;
}

.account-menu[open] .account-chevron {
  transform: rotate(180deg);
}

.account-dropdown {
  position: absolute;
  top: calc(100% + 12px);
  right: 0;
  z-index: 50;
  min-width: 214px;
  background: white;
  border: 1px solid #E5E2DA;
  border-radius: 4px;
  padding: 8px;
  box-shadow: 0 12px 30px rgba(34, 35, 32, 0.1);
}

.dropdown-link,
.dropdown-logout {
  display: flex;
  width: 100%;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  border: none;
  border-radius: 3px;
  background: transparent;
  color: var(--color-graphite);
  font-family: var(--font-body);
  font-size: 13px;
  font-weight: 500;
  text-decoration: none;
  text-align: left;
  cursor: pointer;
}

.dropdown-link:hover,
.dropdown-logout:hover {
  background: #F7F5F0;
}

.dropdown-logout {
  margin-top: 4px;
  border-top: 1px solid #E5E2DA;
  border-radius: 0 0 3px 3px;
  color: var(--color-accent);
  font-weight: 600;
  padding-top: 12px;
}

.login-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 12px 24px;
  border-radius: var(--radius-btn);
  background: var(--color-graphite);
  color: white;
  text-decoration: none;
  font-size: 14px;
  font-weight: 500;
  transition: background 0.2s;
}

.login-btn:hover {
  background: #000;
}

.site-footer {
  border-top: 1px solid #E5E2DA;
}

.footer-inner {
  min-height: 58px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  font-size: 10px;
  letter-spacing: 0.02em;
  color: var(--color-secondary);
}

@media (max-width: 900px) {
  .site-shell {
    padding-left: 20px;
    padding-right: 20px;
  }

  .header-inner {
    min-height: 68px;
    gap: 20px;
  }

  .main-nav {
    gap: 20px;
  }

  .logo {
    font-size: 20px;
  }

  .account-label {
    display: none;
  }

  .footer-inner {
    min-height: 52px;
    font-size: 9px;
  }
}

@media (max-width: 640px) {
  .site-shell {
    padding-left: 16px;
    padding-right: 16px;
  }

  .header-inner {
    min-height: 64px;
    gap: 10px;
  }

  .logo {
    font-size: 18px;
  }

  .main-nav {
    display: none;
  }

  .main-nav.open {
    position: absolute;
    top: calc(100% + 1px);
    left: 0;
    right: 0;
    z-index: 60;
    display: flex;
    flex-direction: column;
    gap: 0;
    padding: 8px 16px;
    background: white;
    border: 1px solid #E5E2DA;
    border-top: none;
    border-radius: 0 0 4px 4px;
    box-shadow: 0 16px 28px rgba(34, 35, 32, 0.1);
  }

  .main-nav.open .nav-link {
    padding: 12px 4px;
  }

  .main-nav.open .nav-link + .nav-link {
    border-top: 1px solid #F0EDE5;
  }

  .menu-toggle {
    display: inline-flex;
  }

  .account-name {
    font-size: 13px;
  }

  .footer-inner {
    min-height: 0;
    padding-top: 12px;
    padding-bottom: 12px;
    flex-direction: column;
    align-items: flex-start;
    justify-content: flex-start;
    gap: 4px;
  }
}
</style>
