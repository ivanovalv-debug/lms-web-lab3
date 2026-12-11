// src/router/index.ts
import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    // Главная страница (Каталог)
    { 
      path: '/', 
      name: 'home',
      component: () => import('@/views/HomeView.vue') 
    },
    
    // Страница входа
    { 
      path: '/auth/login', 
      name: 'login',
      component: () => import('@/views/auth/LoginView.vue') 
    },

    // === ДОБАВЛЕННЫЙ МАРШРУТ РЕГИСТРАЦИИ ===
    { 
      path: '/auth/register', 
      name: 'register',
      component: () => import('@/views/auth/RegisterView.vue') 
    },
    
    // Личный кабинет
    { 
      path: '/dashboard', 
      name: 'dashboard',
      component: () => import('@/views/DashboardView.vue') 
    },

    { 
      path: '/lesson', 
      name: 'lesson',
      component: () => import('@/views/LessonView.vue') 
    },

    { 
      path: '/quiz', 
      name: 'quiz',
      component: () => import('@/views/QuizView.vue') 
    },
  ]
})

export default router