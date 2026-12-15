import { reactive } from 'vue'
import { api, apiErrorMessage } from '@/api/client'

const emptyDashboard = () => ({
  pendingCount: 0,
  activeStudents: 0,
  averageGrade: 0,
  pendingWorks: [],
  activity: []
})

const emptyStudents = () => ({
  courses: [],
  selectedCourseId: null,
  selectedCourseTitle: '',
  totalLessons: 0,
  items: []
})

const emptyAnalytics = () => ({
  courses: [],
  selectedCourseId: null,
  selectedCourseTitle: '',
  metrics: {
    students: 0,
    averageProgress: 0,
    averageGrade: 0,
    completionRate: 0,
    pending: 0
  },
  distribution: [],
  activity: [],
  topStudents: []
})

export const teacherStore = reactive({
  dashboard: emptyDashboard(),
  dashboardLoading: false,
  dashboardLoaded: false,

  reviews: {
    counts: { pending: 0, reviewed: 0, rework: 0, all: 0 },
    items: []
  },
  reviewsLoading: false,

  review: {
    item: null,
    history: []
  },
  reviewLoading: false,

  studentsData: emptyStudents(),
  studentsLoading: false,

  courseList: [],
  coursesLoading: false,

  courseDetail: null,
  courseDetailLoading: false,

  lessonTest: { lessonId: null, questions: [] },
  lessonTestLoading: false,

  analytics: emptyAnalytics(),
  analyticsLoading: false,

  error: '',

  async loadDashboard() {
    this.dashboardLoading = true
    try {
      const { data } = await api.get('/teacher/dashboard')
      this.dashboard = {
        pendingCount: data.pendingCount || 0,
        activeStudents: data.activeStudents || 0,
        averageGrade: data.averageGrade || 0,
        pendingWorks: data.pendingWorks || [],
        activity: data.activity || []
      }
      this.dashboardLoaded = true
      this.error = ''
    } catch (error) {
      this.error = apiErrorMessage(error, 'Не удалось загрузить кабинет преподавателя.')
    } finally {
      this.dashboardLoading = false
    }
  },

  async loadReviews(status = 'pending', studentId = '') {
    this.reviewsLoading = true
    try {
      const { data } = await api.get('/teacher/reviews', {
        params: { status, student: studentId || undefined }
      })
      this.reviews = {
        counts: data.counts || { pending: 0, reviewed: 0, rework: 0, all: 0 },
        items: data.items || []
      }
      this.error = ''
    } catch (error) {
      this.error = apiErrorMessage(error, 'Не удалось загрузить работы.')
    } finally {
      this.reviewsLoading = false
    }
  },

  async loadReview(id) {
    this.reviewLoading = true
    this.review = { item: null, history: [] }
    try {
      const { data } = await api.get(`/teacher/reviews/${id}`)
      this.review = {
        item: data.review,
        history: data.history || []
      }
      this.error = ''
      return data.review
    } catch (error) {
      this.error = apiErrorMessage(error, 'Не удалось открыть работу.')
      return null
    } finally {
      this.reviewLoading = false
    }
  },

  async saveReview(id, payload) {
    const { data } = await api.post(`/teacher/reviews/${id}`, payload)
    this.review = {
      ...this.review,
      item: data.review
    }
    await this.loadDashboard()
    return data.review
  },

  async loadStudents(courseId = null) {
    this.studentsLoading = true
    try {
      const { data } = await api.get('/teacher/students', {
        params: courseId ? { courseId } : undefined
      })
      this.studentsData = {
        courses: data.courses || [],
        selectedCourseId: data.selectedCourseId,
        selectedCourseTitle: data.selectedCourseTitle || '',
        totalLessons: data.totalLessons || 0,
        items: data.students || []
      }
      this.error = ''
    } catch (error) {
      this.error = apiErrorMessage(error, 'Не удалось загрузить список студентов.')
    } finally {
      this.studentsLoading = false
    }
  },

  async loadCourses() {
    this.coursesLoading = true
    try {
      const { data } = await api.get('/teacher/courses')
      this.courseList = data.courses || []
      this.error = ''
    } catch (error) {
      this.error = apiErrorMessage(error, 'Не удалось загрузить курсы.')
    } finally {
      this.coursesLoading = false
    }
  },

  async loadCourseDetail(courseId) {
    this.courseDetailLoading = true
    try {
      const { data } = await api.get(`/teacher/courses/${courseId}`)
      this.courseDetail = data.course
      this.error = ''
      return data.course
    } catch (error) {
      this.courseDetail = null
      this.error = apiErrorMessage(error, 'Не удалось загрузить курс.')
      return null
    } finally {
      this.courseDetailLoading = false
    }
  },

  async createCourse(payload) {
    const { data } = await api.post('/teacher/courses', payload)
    this.courseDetail = data.course
    await this.loadCourses()
    return data.course
  },

  async updateCourse(courseId, payload) {
    const { data } = await api.patch(`/teacher/courses/${courseId}`, payload)
    this.courseDetail = data.course
    await this.loadCourses()
    return data.course
  },

  async deleteCourse(courseId) {
    await api.delete(`/teacher/courses/${courseId}`)
    this.courseDetail = null
    await this.loadCourses()
  },

  async createModule(courseId, title) {
    const { data } = await api.post(`/teacher/courses/${courseId}/modules`, { title })
    this.courseDetail = data.course
    await this.loadCourses()
    return data.course
  },

  async updateModule(moduleId, title) {
    const { data } = await api.patch(`/teacher/modules/${moduleId}`, { title })
    this.courseDetail = data.course
    return data.course
  },

  async deleteModule(moduleId) {
    const { data } = await api.delete(`/teacher/modules/${moduleId}`)
    this.courseDetail = data.course
    await this.loadCourses()
    return data.course
  },

  async createLesson(moduleId, payload) {
    const { data } = await api.post(`/teacher/modules/${moduleId}/lessons`, payload)
    this.courseDetail = data.course
    await this.loadCourses()
    return data.course
  },

  async updateLesson(lessonId, payload) {
    const { data } = await api.patch(`/teacher/lessons/${lessonId}`, payload)
    this.courseDetail = data.course
    return data.course
  },

  async deleteLesson(lessonId) {
    const { data } = await api.delete(`/teacher/lessons/${lessonId}`)
    this.courseDetail = data.course
    await this.loadCourses()
    return data.course
  },

  async loadLessonTest(lessonId) {
    this.lessonTestLoading = true
    try {
      const { data } = await api.get(`/teacher/lessons/${lessonId}/test`)
      this.lessonTest = data.test || { lessonId: Number(lessonId), questions: [] }
      this.error = ''
      return this.lessonTest
    } catch (error) {
      this.lessonTest = { lessonId: Number(lessonId), questions: [] }
      this.error = apiErrorMessage(error, 'Не удалось загрузить тест урока.')
      return this.lessonTest
    } finally {
      this.lessonTestLoading = false
    }
  },

  async saveLessonTest(lessonId, questions) {
    const { data } = await api.put(`/teacher/lessons/${lessonId}/test`, { questions })
    this.lessonTest = data.test || { lessonId: Number(lessonId), questions: [] }
    if (this.courseDetail) {
      await this.loadCourseDetail(this.courseDetail.id)
    }
    return this.lessonTest
  },

  async loadAnalytics(courseId = null) {
    this.analyticsLoading = true
    try {
      const { data } = await api.get('/teacher/analytics', {
        params: courseId ? { courseId } : undefined
      })
      this.analytics = {
        courses: data.courses || [],
        selectedCourseId: data.selectedCourseId,
        selectedCourseTitle: data.selectedCourseTitle || '',
        metrics: data.metrics || emptyAnalytics().metrics,
        distribution: data.distribution || [],
        activity: data.activity || [],
        topStudents: data.topStudents || []
      }
      this.error = ''
    } catch (error) {
      this.error = apiErrorMessage(error, 'Не удалось загрузить аналитику.')
    } finally {
      this.analyticsLoading = false
    }
  },

  reset() {
    this.dashboard = emptyDashboard()
    this.dashboardLoaded = false
    this.reviews = { counts: { pending: 0, reviewed: 0, rework: 0, all: 0 }, items: [] }
    this.review = { item: null, history: [] }
    this.studentsData = emptyStudents()
    this.courseList = []
    this.courseDetail = null
    this.lessonTest = { lessonId: null, questions: [] }
    this.analytics = emptyAnalytics()
    this.error = ''
  }
})
