// src/stores/courseStore.js
import { reactive } from 'vue'

export const courseStore = reactive({
  // Список уроков (теперь их количество может быть любым)
  lessons: [
    { id: 1, title: 'Введение в профессию', status: 'done' },
    { id: 2, title: 'Анатомия буквы', status: 'done' },
    { id: 3, title: 'Кегль и интерлиньяж', status: 'done' },
    { id: 4, title: 'Гарнитуры и настроения', status: 'done' },
    { id: 5, title: 'Верстка текста', status: 'done' },
    { id: 6, title: 'Работа с сеткой', status: 'done' },
    { id: 7, title: 'Иерархия и ритм', status: 'active' },
    { id: 8, title: 'Цвет в типографике', status: 'locked' },
    { id: 9, title: 'Финальный проект', status: 'locked' },
  ],

  // ДИНАМИЧЕСКИЙ подсчет общего количества уроков
  get totalLessons() {
    return this.lessons.length
  },

  // Количество пройденных
  get completedCount() {
    return this.lessons.filter(l => l.status === 'done').length
  },

  // Процент прохождения (всегда точный!)
  get progressPercent() {
    if (this.totalLessons === 0) return 0
    return Math.round((this.completedCount / this.totalLessons) * 100)
  },

  // Метод завершения урока
  completeCurrentLesson() {
    const activeIndex = this.lessons.findIndex(l => l.status === 'active')
    
    if (activeIndex !== -1) {
      // 1. Текущий урок становится пройденным
      this.lessons[activeIndex].status = 'done'
      
      // 2. Следующий урок разблокируется (если он существует)
      if (activeIndex < this.lessons.length - 1) {
        this.lessons[activeIndex + 1].status = 'active'
      }
      // Если это был последний урок, просто помечаем его done, активного больше не будет
    }
  },

  // Метод выбора урока из списка
  selectLesson(index) {
    if (this.lessons[index].status !== 'locked') {
      // Сбрасываем текущий активный в done (для демо-логики)
      const currentActive = this.lessons.findIndex(l => l.status === 'active')
      if (currentActive !== -1 && currentActive !== index) {
         this.lessons[currentActive].status = 'done'
      }
      
      // Делаем выбранный активным
      this.lessons[index].status = 'active'
    }
  }
})