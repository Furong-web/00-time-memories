<template>
  <!-- 移动端设置面板 -->
  <div class="mobile-settings-trigger" :class="{ 'settings-open': visible }">
    <!-- 悬浮设置按钮（手机专用） -->
    <button class="settings-fab" @click="visible = !visible" aria-label="设置">
      <span class="fab-icon">{{ visible ? '✕' : '⚙️' }}</span>
    </button>

    <!-- 设置面板 -->
    <Transition name="slide-up">
      <div v-if="visible" class="settings-panel" @click.self="visible = false">
        <div class="settings-sheet" @click.stop>
          <!-- 面板头部 -->
          <div class="settings-header">
            <div class="settings-handle"></div>
            <span class="settings-title">📱 移动端设置</span>
            <button class="settings-close" @click="visible = false">✕</button>
          </div>

          <div class="settings-body">
            <!-- 画质档位 -->
            <div class="settings-section">
              <div class="section-title">🎮 画质</div>
              <div class="quality-buttons">
                <button
                  v-for="q in qualityOptions"
                  :key="q.value"
                  class="quality-btn"
                  :class="{ active: settings.quality === q.value }"
                  @click="setQuality(q.value)"
                >{{ q.label }}</button>
              </div>
            </div>

            <!-- 音量分轨 -->
            <div class="settings-section">
              <div class="section-title">🔊 音量</div>
              <div v-for="ch in volumeChannels" :key="ch.key" class="volume-row">
                <span class="vol-label">{{ ch.label }}</span>
                <input
                  type="range"
                  min="0" max="100" step="1"
                  :value="settings.volume[ch.key]"
                  @input="setVolumeChannel(ch.key, parseInt($event.target.value))"
                  class="vol-slider-panel"
                />
                <span class="vol-value">{{ settings.volume[ch.key] }}%</span>
              </div>
            </div>

            <!-- 夜间模式 -->
            <div class="settings-section row-section">
              <div class="section-title">🌙 夜间模式</div>
              <label class="toggle-switch">
                <input type="checkbox" :checked="settings.nightMode" @change="toggleNightMode" />
                <span class="toggle-track">
                  <span class="toggle-thumb"></span>
                </span>
              </label>
            </div>

            <!-- 触控反馈 -->
            <div class="settings-section row-section">
              <div class="section-title">🤳 震动反馈</div>
              <label class="toggle-switch">
                <input type="checkbox" :checked="settings.hapticFeedback" @change="toggleHaptic" />
                <span class="toggle-track">
                  <span class="toggle-thumb"></span>
                </span>
              </label>
            </div>

            <!-- 自动省电 -->
            <div class="settings-section row-section">
              <div class="section-title">🔋 自动省电</div>
              <label class="toggle-switch">
                <input type="checkbox" :checked="settings.idlePowerSave" @change="settings.idlePowerSave = !settings.idlePowerSave; saveSettings()" />
                <span class="toggle-track">
                  <span class="toggle-thumb"></span>
                </span>
              </label>
            </div>

            <!-- 屏幕方向 -->
            <div class="settings-section">
              <div class="section-title">🔄 屏幕方向</div>
              <div class="orientation-buttons">
                <button
                  v-for="o in orientationOptions"
                  :key="o.value"
                  class="orientation-btn"
                  :class="{ active: settings.screenOrientation === o.value }"
                  @click="setScreenOrientation(o.value)"
                >{{ o.label }}</button>
              </div>
            </div>

            <!-- 提示币 -->
            <div class="settings-section hint-section">
              <div class="section-title">💡 提示币 × {{ hintTokens }}</div>
              <p class="hint-desc">卡关时消耗提示币查看分步提示，完成场景可获得奖励</p>
            </div>

            <!-- 底部操作 -->
            <div class="settings-footer">
              <button class="footer-btn export-btn" @click="onExportSave">📤 导出存档</button>
              <button class="footer-btn import-btn" @click="onImportSave">📥 导入存档</button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useMobileSettings } from '~/composables/useMobileSettings'
import { useHintSystem } from '~/composables/useHintSystem'
import { useAutoSave } from '~/composables/useAutoSave'

const { settings, setQuality, setVolumeChannel, toggleNightMode, toggleHaptic, setScreenOrientation, saveSettings } = useMobileSettings()
const { tokens: hintTokens } = useHintSystem()
const { exportSave, importSave } = useAutoSave()

const visible = ref(false)

const qualityOptions = [
  { value: 'smooth', label: '流畅' },
  { value: 'standard', label: '标准' },
  { value: 'hd', label: '高清' },
]

const volumeChannels = [
  { key: 'bgm', label: '🎼 背景音乐' },
  { key: 'song', label: '🎤 金曲' },
  { key: 'sfx', label: '🔊 机关音效' },
  { key: 'voice', label: '🎙️ 旁白' },
]

const orientationOptions = [
  { value: 'auto', label: '自动' },
  { value: 'portrait', label: '竖屏' },
  { value: 'landscape', label: '横屏' },
]

function onExportSave() {
  const data = exportSave()
  if (data) {
    navigator.clipboard?.writeText(data)
    alert('存档已复制到剪贴板，可以发送到新设备导入')
  }
}

async function onImportSave() {
  const text = prompt('粘贴存档字符串：')
  if (text && importSave(text.trim())) {
    alert('存档导入成功！')
    // 刷新页面重新加载
    window.location.reload()
  } else {
    alert('存档导入失败')
  }
}
</script>

<style scoped>
.mobile-settings-trigger {
  position: fixed;
  z-index: 9999;
  top: 50%;
  right: 0;
  transform: translateY(-50%);
}

.settings-fab {
  width: 44px;
  height: 44px;
  border-radius: 22px 0 0 22px;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-right: none;
  color: rgba(255, 215, 0, 0.5);
  font-size: 20px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
}
.settings-fab:hover {
  background: rgba(0, 0, 0, 0.8);
}
.settings-open .settings-fab {
  background: rgba(255, 215, 0, 0.08);
  color: #ffd700;
}
.fab-icon {
  line-height: 1;
}

/* 设置面板遮罩 */
.settings-panel {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 10000;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

/* 底部分页 */
.settings-sheet {
  width: 100%;
  max-width: 420px;
  max-height: 80vh;
  background: linear-gradient(180deg, #1e1610 0%, #0a0604 100%);
  border-radius: 24px 24px 0 0;
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-bottom: none;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  animation: sheetIn 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes sheetIn {
  from { transform: translateY(100%); }
  to { transform: translateY(0); }
}

.settings-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 20px 8px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.04);
}
.settings-handle {
  width: 36px;
  height: 4px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 4px;
  position: absolute;
  top: 8px;
  left: 50%;
  transform: translateX(-50%);
}
.settings-title {
  font-size: 15px;
  font-weight: 600;
  color: #ffd700;
  letter-spacing: 2px;
}
.settings-close {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.2);
  font-size: 18px;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 8px;
}
.settings-close:hover {
  color: rgba(255, 255, 255, 0.4);
  background: rgba(255, 255, 255, 0.04);
}

.settings-body {
  flex: 1;
  overflow-y: auto;
  padding: 8px 20px 24px;
  -webkit-overflow-scrolling: touch;
}
.settings-body::-webkit-scrollbar { width: 3px; }
.settings-body::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.05); border-radius: 4px; }

.settings-section {
  margin-bottom: 20px;
}
.section-title {
  font-size: 13px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.4);
  letter-spacing: 1px;
  margin-bottom: 10px;
}

/* 画质按钮 */
.quality-buttons, .orientation-buttons {
  display: flex;
  gap: 8px;
}
.quality-btn, .orientation-btn {
  flex: 1;
  padding: 10px 16px;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.06);
  background: rgba(255, 255, 255, 0.02);
  color: rgba(255, 255, 255, 0.3);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.3s;
  font-family: inherit;
}
.quality-btn.active, .orientation-btn.active {
  background: rgba(255, 215, 0, 0.06);
  border-color: rgba(255, 215, 0, 0.2);
  color: #ffd700;
}
.quality-btn:active, .orientation-btn:active {
  transform: scale(0.97);
}

/* 音量 */
.volume-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}
.vol-label {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.25);
  min-width: 80px;
}
.vol-slider-panel {
  flex: 1;
  height: 4px;
  accent-color: #ffd700;
  background: rgba(255, 255, 255, 0.06);
  border-radius: 4px;
  cursor: pointer;
  appearance: none;
}
.vol-slider-panel::-webkit-slider-thumb {
  appearance: none;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #ffd700;
  cursor: pointer;
  box-shadow: 0 0 10px rgba(255, 215, 0, 0.3);
}
.vol-value {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.2);
  min-width: 32px;
  text-align: right;
}

/* 行式开关 */
.row-section {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.row-section .section-title {
  margin-bottom: 0;
}

/* 开关 */
.toggle-switch {
  position: relative;
  display: inline-block;
  width: 44px;
  height: 24px;
  cursor: pointer;
}
.toggle-switch input {
  opacity: 0;
  width: 0;
  height: 0;
}
.toggle-track {
  position: absolute;
  inset: 0;
  background: rgba(255, 255, 255, 0.06);
  border-radius: 24px;
  transition: all 0.3s;
}
.toggle-thumb {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
  transition: all 0.3s;
}
.toggle-switch input:checked + .toggle-track {
  background: rgba(255, 215, 0, 0.2);
}
.toggle-switch input:checked + .toggle-track .toggle-thumb {
  left: 22px;
  background: #ffd700;
  box-shadow: 0 0 8px rgba(255, 215, 0, 0.3);
}

/* 提示 */
.hint-section .hint-desc {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.12);
  line-height: 1.6;
  margin: 0;
}

/* 底部操作 */
.settings-footer {
  display: flex;
  gap: 10px;
  margin-top: 8px;
  padding-top: 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.03);
}
.footer-btn {
  flex: 1;
  padding: 10px;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.04);
  background: rgba(255, 255, 255, 0.01);
  color: rgba(255, 255, 255, 0.2);
  font-size: 12px;
  cursor: pointer;
  font-family: inherit;
  transition: all 0.3s;
  letter-spacing: 1px;
}
.footer-btn:hover {
  color: rgba(255, 215, 0, 0.4);
  border-color: rgba(255, 215, 0, 0.08);
}

/* 滑动动画 */
.slide-up-enter-active, .slide-up-leave-active {
  transition: all 0.3s ease;
}
.slide-up-enter-from, .slide-up-leave-to {
  opacity: 0;
}
.slide-up-enter-from .settings-sheet,
.slide-up-leave-to .settings-sheet {
  transform: translateY(100%);
}
</style>
