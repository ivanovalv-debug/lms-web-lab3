// src/router/index.ts
import { createRouter, createWebHistory } from 'vue-router'
import { authStore } from '../stores/authStore'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    // Главная страница (Каталог)
    { 
      path: '/', 
      name: 'home',
      component: () => import('@/views/HomeView.vue') 
    },

    // Страница курса и программы обучения
    {
      path: '/course/:id?',
      name: 'course',
      component: () => import('@/views/CourseView.vue')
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
      component: () => import('@/views/DashboardView.vue'),
      meta: { authorized: true, student: true }
    },

    { 
      path: '/lesson', 
      name: 'lesson',
      component: () => import('@/views/LessonView.vue'),
      meta: { authorized: true, student: true }
    },

    { 
      path: '/quiz', 
      name: 'quiz',
      component: () => import('@/views/QuizView.vue'),
      meta: { authorized: true, student: true }
    },

    // Домашнее задание: черновик, проверка и отзыв
    {
      path: '/homework',
      name: 'homework',
      component: () => import('@/views/HomeworkView.vue'),
      meta: { authorized: true, student: true }
    },

    // Кабинет преподавателя
    {
      path: '/teacher',
      component: () => import('@/views/teacher/TeacherLayout.vue'),
      meta: { authorized: true, teacher: true, teacherArea: true },
      children: [
        {
          path: '',
          name: 'teacher-dashboard',
          component: () => import('@/views/teacher/TeacherDashboardView.vue')
        },
        {
          path: 'reviews',
          name: 'teacher-reviews',
          component: () => import('@/views/teacher/TeacherReviewsView.vue')
        },
        {
          path: 'reviews/:id',
          name: 'teacher-review',
          component: () => import('@/views/teacher/TeacherReviewView.vue')
        },
        {
          path: 'students',
          name: 'teacher-students',
          component: () => import('@/views/teacher/TeacherStudentsView.vue')
        },
        {
          path: 'courses',
          name: 'teacher-courses',
          component: () => import('@/views/teacher/TeacherCoursesView.vue')
        },
        {
          path: 'courses/new',
          name: 'teacher-course-new',
          component: () => import('@/views/teacher/TeacherCourseNewView.vue')
        },
        {
          path: 'courses/:id',
          name: 'teacher-course-editor',
          component: () => import('@/views/teacher/TeacherCourseEditorView.vue')
        },
        {
          path: 'analytics',
          name: 'teacher-analytics',
          component: () => import('@/views/teacher/TeacherAnalyticsView.vue')
        },
        {
          path: 'settings',
          name: 'teacher-settings',
          component: () => import('@/views/teacher/TeacherSettingsView.vue')
        }
      ]
    },
  ]
})

router.beforeEach(async (to) => {
  await authStore.init()

  if (to.meta.authorized && !authStore.isAuthenticated) {
    return {
      name: 'login',
      query: { redirect: to.fullPath }
    }
  }

  if (to.meta.teacher && !authStore.isTeacher) {
    return authStore.isAuthenticated ? { name: 'dashboard' } : { name: 'login' }
  }

  if (to.meta.student && authStore.isTeacher) {
    return { name: 'teacher-dashboard' }
  }

  return true
})

export default router