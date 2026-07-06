<template>
  <!-- 提示面板 -->
  <Transition name="fade">
    <div v-if="visible && hintData" class="hint-overlay" @click.self="close">
      <div class="hint-card" :class="{ 'hint-last': hintData.step === hintData.total }">
        <div class="hint-badge">💡 提示 {{ hintData.step }}/{{ hintData.total }}</div>
        <p class="hint-text">{{ hintData.hint }}</p>
        <div class="hint-actions">
          <button class="hint-close-btn" @click="close">知道了</button>
          <button
            v-if="hintData.step < hintData.total"
            class="hint-next-btn"
            @click="nextHint"
          >下一步提示 ({{ tokens }}🔑)</button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useHintSystem } from '~/composables/useHintSystem'

const props = defineProps({
  sceneIndex: { type: Number, default: 0 },
  visible: { type: Boolean, default: false },
})

const emit = defineEmits(['close', 'use-hint'])

const { tokens, useHint, getCurrentHint, showHint, closeHint } = useHintSystem()

const hintData = ref(null)

// 监听 visible 变化
watch(() => props.visible, (val) => {
  if (val) {
    hintData.value = getCurrentHint(props.sceneIndex)
    if (!hintData.value) {
      // 没有已用的提示，获取第一条
      const result = useHint(props.sceneIndex)
      if (result.success) {
        hintData.value = { hint: result.hint, step: result.step, total: result.total }
      } else {
        hintData.value = null
        alert(result.message)
      }
    }
  } else {
    hintData.value = null
  }
})

function nextHint() {
  const result = useHint(props.sceneIndex)
  if (result.success) {
    hintData.value = { hint: result.hint, step: result.step, total: result.total }
    emit('use-hint')
  } else {
    alert(result.message)
  }
}

function close() {
  closeHint()
  hintData.value = null
  emit('close')
}
</script>

<style scoped>
.hint-overlay {
  position: fixed;
  inset: 0;
  z-index: 9998;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding: 20px;
}

.hint-card {
  width: 100%;
  max-width: 340px;
  background: linear-gradient(160deg, #2a2018 0%, #1a120e 100%);
  border: 1px solid rgba(255, 215, 0, 0.08);
  border-radius: 20px;
  padding: 24px 20px;
  animation: hintIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
  margin-bottom: 20px;
}
.hint-last {
  border-color: rgba(78, 205, 196, 0.15);
}

@keyframes hintIn {
  from { transform: translateY(40px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}

.hint-badge {
  font-size: 12px;
  color: rgba(255, 215, 0, 0.4);
  letter-spacing: 1px;
  margin-bottom: 12px;
}
.hint-last .hint-badge {
  color: #4ecdc4;
}

.hint-text {
  font-size: 16px;
  color: #e8ddd0;
  line-height: 1.7;
  margin: 0 0 20px;
  letter-spacing: 1px;
}

.hint-actions {
  display: flex;
  gap: 10px;
}
.hint-close-btn {
  flex: 1;
  padding: 10px 20px;
  border-radius: 30px;
  border: 1px solid rgba(255, 255, 255, 0.06);
  background: rgba(255, 255, 255, 0.02);
  color: rgba(255, 255, 255, 0.3);
  font-size: 13px;
  cursor: pointer;
  font-family: inherit;
  transition: all 0.3s;
  letter-spacing: 1px;
}
.hint-close-btn:hover {
  color: rgba(255, 255, 255, 0.5);
  border-color: rgba(255, 255, 255, 0.1);
}

.hint-next-btn {
  flex: 1;
  padding: 10px 20px;
  border-radius: 30px;
  border: 1px solid rgba(255, 215, 0, 0.1);
  background: rgba(255, 215, 0, 0.04);
  color: #ffd700;
  font-size: 13px;
  cursor: pointer;
  font-family: inherit;
  transition: all 0.3s;
  letter-spacing: 1px;
}
.hint-next-btn:hover {
  background: rgba(255, 215, 0, 0.08);
  border-color: rgba(255, 215, 0, 0.2);
}

.fade-enter-active, .fade-leave-active {
  transition: opacity 0.3s ease;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
}
</style>
