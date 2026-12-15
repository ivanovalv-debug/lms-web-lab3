<template>
  <Teleport to="body">
    <div class="modal-backdrop" @click.self="close">
      <div class="quick-modal" role="dialog" aria-modal="true" aria-labelledby="quick-modal-title">
        <button type="button" class="modal-close" aria-label="Закрыть" @click="close">×</button>

        <p class="modal-kicker">БЫСТРЫЙ КОММЕНТАРИЙ</p>
        <h2 id="quick-modal-title" class="modal-title">{{ work?.student?.name }}</h2>
        <p class="modal-context">
          {{ work?.course?.title }} / {{ work?.lesson?.title }}
        </p>

        <label class="modal-label" for="quick-comment">Комментарий студенту</label>
        <textarea
          id="quick-comment"
          v-model="comment"
          class="modal-textarea"
          rows="5"
          placeholder="Что получилось хорошо и что стоит доработать?"
          @keydown.meta.enter="submit"
          @keydown.ctrl.enter="submit"
        ></textarea>

        <p v-if="error" class="modal-error">{{ error }}</p>

        <div class="modal-actions">
          <button type="button" class="modal-secondary" @click="close">Отмена</button>
          <button type="button" class="modal-primary" :disabled="saving || !comment.trim()" @click="submit">
            {{ saving ? 'Сохраняем…' : 'Сохранить комментарий' }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { teacherStore } from '@/stores/teacherStore'

const props = defineProps({
  work: { type: Object, default: null }
})

const emit = defineEmits(['close', 'saved'])
const comment = ref('')
const saving = ref(false)
const error = ref('')

const close = () => {
  if (saving.value) return
  emit('close')
}

const submit = async () => {
  if (!comment.value.trim() || saving.value || !props.work) return

  saving.value = true
  error.value = ''
  try {
    await teacherStore.saveReview(props.work.id, {
      action: 'comment',
      comment: comment.value.trim()
    })
    emit('saved')
  } catch (submitError) {
    error.value = submitError?.response?.data?.error || 'Не удалось сохранить комментарий.'
  } finally {
    saving.value = false
  }
}

const onEscape = (event) => {
  if (event.key === 'Escape') close()
}

onMounted(() => document.addEventListener('keydown', onEscape))
onBeforeUnmount(() => document.removeEventListener('keydown', onEscape))
</script>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(28, 27, 23, 0.34);
  backdrop-filter: blur(2px);
}

.quick-modal {
  position: relative;
  width: min(480px, 100%);
  background: #FBFAF6;
  border-radius: 14px;
  padding: 30px;
  box-shadow: 0 24px 80px rgba(28, 27, 23, 0.18);
  box-sizing: border-box;
}

.modal-close {
  position: absolute;
  top: 15px;
  right: 17px;
  width: 30px;
  height: 30px;
  border: 0;
  background: transparent;
  color: var(--color-secondary);
  font-size: 22px;
  cursor: pointer;
}

.modal-kicker {
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.14em;
  color: var(--color-secondary);
}

.modal-title {
  margin-top: 9px;
  font-family: var(--font-display);
  font-size: 23px;
  letter-spacing: -0.04em;
}

.modal-context {
  margin-top: 6px;
  font-size: 12px;
  color: var(--color-secondary);
}

.modal-label {
  display: block;
  margin: 24px 0 8px;
  font-size: 11px;
  font-weight: 600;
}

.modal-textarea {
  width: 100%;
  min-height: 116px;
  padding: 13px 14px;
  border: 1px solid #D8D4C9;
  border-radius: 8px;
  background: #FFFFFF;
  color: var(--color-graphite);
  font: inherit;
  font-size: 13px;
  line-height: 1.5;
  resize: vertical;
  box-sizing: border-box;
}

.modal-textarea:focus {
  outline: 2px solid rgba(241, 91, 53, 0.3);
  border-color: var(--color-accent);
}

.modal-error {
  margin-top: 10px;
  font-size: 11px;
  color: var(--color-error);
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 9px;
  margin-top: 18px;
}

.modal-primary,
.modal-secondary {
  min-height: 38px;
  padding: 0 16px;
  border-radius: 99px;
  font: inherit;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}

.modal-primary {
  border: 0;
  background: #222320;
  color: #FFFFFF;
}

.modal-primary:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.modal-secondary {
  border: 1px solid #D8D4C9;
  background: transparent;
  color: var(--color-graphite);
}

@media (max-width: 520px) {
  .quick-modal {
    padding: 25px 20px 20px;
  }

  .modal-actions {
    flex-direction: column-reverse;
  }

  .modal-primary,
  .modal-secondary {
    width: 100%;
  }
}
</style>
