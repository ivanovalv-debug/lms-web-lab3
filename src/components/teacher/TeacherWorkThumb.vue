<template>
  <div class="work-thumb" :class="`variant-${variant}`" aria-hidden="true">
    <span class="thumb-mark">{{ mark }}</span>
    <span class="thumb-title">{{ title }}</span>
    <span class="thumb-rule"></span>
    <span class="thumb-caption">{{ caption }}</span>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  id: { type: [Number, String], default: 1 },
  fileName: { type: String, default: '' }
})

const variant = computed(() => (Number(props.id) || 1) % 4)

const mark = computed(() => ['01', 'АА', '↗', '02'][variant.value])
const title = computed(() => ['РИТМ', 'ФОРМА', 'ТИП', 'ПЛАКАТ'][variant.value])
const caption = computed(() => ['иерархия', 'акцент', 'воздух', 'сетка'][variant.value])
</script>

<style scoped>
.work-thumb {
  width: 58px;
  height: 66px;
  border-radius: 3px;
  padding: 7px 7px 6px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  box-sizing: border-box;
  overflow: hidden;
  flex-shrink: 0;
  background: #EEE7F7;
  color: #312D3A;
}

.thumb-mark {
  font-size: 8px;
  font-weight: 700;
  letter-spacing: 0.04em;
}

.thumb-title {
  margin-top: auto;
  font-family: var(--font-display);
  font-size: 9px;
  line-height: 0.95;
  font-weight: 700;
  letter-spacing: -0.08em;
}

.thumb-rule {
  width: 100%;
  height: 1px;
  margin: 5px 0 4px;
  background: currentColor;
  opacity: 0.35;
}

.thumb-caption {
  font-size: 5.5px;
  line-height: 1;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  opacity: 0.7;
}

.variant-0 {
  background: #E8E4F4;
  color: #37313F;
}

.variant-1 {
  background: #222320;
  color: #F1EEE5;
}

.variant-2 {
  background: #F4DCCF;
  color: #5D3421;
}

.variant-3 {
  background: #E3E8D6;
  color: #30372A;
}
</style>
