<template>
  <div class="teacher-course-new">
    <router-link to="/teacher/courses" class="back-link">← Мои курсы</router-link>

    <header class="page-head">
      <p class="eyebrow">КОНСТРУКТОР / НОВЫЙ КУРС</p>
      <h1 class="page-title">Создать курс</h1>
      <p class="page-sub">
        Начните с названия и описания. Модули, уроки и тесты добавите на следующем шаге.
      </p>
    </header>

    <form class="course-form" @submit.prevent="submit">
      <div class="form-card">
        <div class="field">
          <label for="course-title">Название курса</label>
          <input
            id="course-title"
            v-model="title"
            type="text"
            maxlength="120"
            placeholder="Например, Типографика для начинающих"
            required
          />
        </div>

        <div class="field">
          <label for="course-description">Короткое описание</label>
          <textarea
            id="course-description"
            v-model="description"
            rows="4"
            maxlength="600"
            placeholder="Чему научится студент и для кого этот курс"
            required
          ></textarea>
          <span class="field-hint">{{ description.length }} / 600</span>
        </div>

        <div class="form-row">
          <div class="field">
            <label for="course-price">Стоимость, ₽</label>
            <input id="course-price" v-model.number="price" type="number" min="0" step="100" />
          </div>

          <label class="publish-toggle">
            <input v-model="isPublished" type="checkbox" class="sr-only" />
            <span class="toggle-switch" :class="{ on: isPublished }" aria-hidden="true">
              <span></span>
            </span>
            <span class="toggle-copy">
              <strong>Опубликовать сразу</strong>
              <small>Курс появится в каталоге для студентов</small>
            </span>
          </label>
        </div>

        <p v-if="error" class="form-error">{{ error }}</p>
      </div>

      <aside class="preview-card">
        <p class="preview-kicker">КАК БУДЕТ ВЫГЛЯДЕТЬ</p>
        <div class="preview-cover">
          <span class="preview-label">ОНЛАЙН-КУРС</span>
          <strong>{{ title.trim() || 'Название курса' }}</strong>
          <span class="preview-sign">без шаблона.</span>
        </div>
        <p class="preview-description">
          {{ description.trim() || 'Здесь появится описание курса для каталога.' }}
        </p>
        <span class="preview-status">{{ isPublished ? 'ОПУБЛИКОВАН' : 'ЧЕРНОВИК' }}</span>
      </aside>

      <div class="form-actions">
        <router-link to="/teacher/courses" class="btn-ghost">Отмена</router-link>
        <button type="submit" class="btn-primary" :disabled="saving">
          {{ saving ? 'Создаём…' : 'Создать курс →' }}
        </button>
      </div>
    </form>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { teacherStore } from '@/stores/teacherStore'

const router = useRouter()
const teacher = teacherStore

const title = ref('')
const description = ref('')
const price = ref(0)
const isPublished = ref(false)
const saving = ref(false)
const error = ref('')

const submit = async () => {
  error.value = ''

  if (!title.value.trim()) {
    error.value = 'Укажите название курса.'
    return
  }
  if (!description.value.trim()) {
    error.value = 'Добавьте короткое описание курса.'
    return
  }

  saving.value = true
  try {
    const course = await teacher.createCourse({
      title: title.value.trim(),
      description: description.value.trim(),
      price: Number(price.value) || 0,
      isPublished: isPublished.value
    })
    router.push(`/teacher/courses/${course.id}`)
  } catch (submitError) {
    error.value = submitError?.response?.data?.error || 'Не удалось создать курс.'
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.teacher-course-new {
  width: 100%;
  max-width: 1000px;
  margin: 0 auto;
}

.back-link {
  display: inline-block;
  margin-bottom: 20px;
  font-size: 10px;
  color: var(--color-secondary);
  text-decoration: none;
}

.back-link:hover {
  color: var(--color-graphite);
}

.eyebrow,
.preview-kicker {
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.15em;
  color: var(--color-secondary);
  text-transform: uppercase;
}

.page-title {
  margin-top: 10px;
  font-family: var(--font-display);
  font-size: clamp(27px, 3.2vw, 34px);
  line-height: 1.12;
  letter-spacing: -0.045em;
}

.page-sub {
  max-width: 560px;
  margin-top: 7px;
  font-size: 11px;
  line-height: 1.5;
  color: var(--color-secondary);
}

.course-form {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 280px;
  gap: 14px;
  margin-top: 25px;
}

.form-card,
.preview-card {
  border: 1px solid #E9E5DB;
  border-radius: 11px;
  background: #FFFFFF;
  padding: 20px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.field + .field {
  margin-top: 16px;
}

.field label {
  font-size: 9px;
  font-weight: 600;
  color: #5D5E58;
}

.field input,
.field textarea {
  width: 100%;
  min-height: 40px;
  padding: 10px 12px;
  border: 1px solid #D8D4C9;
  border-radius: 7px;
  background: #FFFFFF;
  color: var(--color-graphite);
  font: inherit;
  font-size: 12px;
  line-height: 1.5;
  box-sizing: border-box;
}

.field textarea {
  resize: vertical;
}

.field input:focus,
.field textarea:focus {
  outline: 2px solid rgba(241, 91, 53, 0.22);
  border-color: var(--color-accent);
}

.field-hint {
  align-self: flex-end;
  font-size: 8px;
  color: #A3A39B;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-top: 16px;
}

.form-row .field + .field {
  margin-top: 0;
}

.publish-toggle {
  display: flex;
  align-items: center;
  gap: 11px;
  padding-top: 16px;
  cursor: pointer;
}

.toggle-copy {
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
  line-height: 1.4;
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

.form-error {
  margin-top: 13px;
  font-size: 9px;
  color: var(--color-error);
}

.preview-card {
  align-self: start;
}

.preview-cover {
  min-height: 170px;
  margin-top: 10px;
  padding: 16px;
  border-radius: 7px;
  display: flex;
  flex-direction: column;
  background: #DDE4D2;
  color: #293026;
  box-sizing: border-box;
  overflow: hidden;
}

.preview-label {
  font-size: 7px;
  font-weight: 600;
  letter-spacing: 0.1em;
}

.preview-cover strong {
  margin-top: auto;
  font-family: var(--font-display);
  font-size: 20px;
  line-height: 1.02;
  letter-spacing: -0.06em;
  overflow-wrap: anywhere;
}

.preview-sign {
  margin-top: 13px;
  font-family: var(--font-display);
  font-size: 9px;
}

.preview-description {
  margin-top: 12px;
  font-size: 9px;
  line-height: 1.5;
  color: var(--color-secondary);
  overflow-wrap: anywhere;
}

.preview-status {
  display: inline-block;
  margin-top: 12px;
  font-size: 7px;
  font-weight: 600;
  letter-spacing: 0.1em;
  color: #7A8A62;
}

.form-actions {
  grid-column: 1 / -1;
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.btn-primary,
.btn-ghost {
  min-height: 38px;
  padding: 0 16px;
  display: inline-flex;
  align-items: center;
  border-radius: 99px;
  font: inherit;
  font-size: 10px;
  font-weight: 600;
  text-decoration: none;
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

.btn-ghost {
  border: 1px solid #D8D4C9;
  background: transparent;
  color: var(--color-graphite);
}

@media (max-width: 760px) {
  .course-form {
    grid-template-columns: 1fr;
  }

  .form-row {
    grid-template-columns: 1fr;
  }

  .form-actions {
    flex-direction: column-reverse;
  }

  .btn-primary,
  .btn-ghost {
    justify-content: center;
  }
}
</style>
