<template>
  <div class="basketball-container" tabindex="0" @keydown="onKeyDown" @keyup="onKeyUp">
    <div class="ambient-bg"></div>
    <div class="puzzle-wrapper">
      <div class="puzzle-header">
        <span class="puzzle-icon">🏀</span>
        <h2>操场 · 篮球</h2>
        <span class="puzzle-sub">{{ scoredOnce ? '🔥 已投中！继续挑战' : '🎯 瞄准亮点 · 蓄力投篮' }}</span>
      </div>

      <div class="court">
        <!-- 篮筐 -->
        <div class="hoop">
          <div class="backboard"></div>
          <div class="rim"></div>
          <div class="net" :class="{ 'net-sway': netSway }"></div>
        </div>

        <!-- 进球位点 -->
        <!-- 10个进球位点 ⚪（不透明度0.3，靠近时高亮） -->
      <div v-for="(spot, i) in spots" :key="i" class="spot-marker"
        :class="{ 'spot-near': nearestSpot === i && !isShooting }"
        :style="{ left: spot.x + 'px', bottom: spot.y + 'px' }">
        <span class="spot-circle">⚪</span>
      </div>

        <!-- 3D 人物（球员） -->
        <div class="character-3d">
          <ClientOnly>
            <ThreeCharacter />
            <template #fallback>
              <div class="char-placeholder">🏃</div>
            </template>
          </ClientOnly>
        </div>

        <!-- 篮球 -->
        <div class="ball" :class="{ 'ball-scored': scoredOnce }"
          :style="{ left: ballX + 'px', bottom: ballY + 'px' }">
          <span>🏀</span>
        </div>

        <!-- 飞行中的球 -->
        <div v-if="flyBall.show" class="fly-ball"
          :style="{ left: flyBall.x + 'px', bottom: flyBall.y + 'px', opacity: flyBall.opacity }">
          🏀
        </div>

        <!-- 投篮结果 -->
        <div v-if="showResult === 'score'" class="result-text score">🎉 好球！</div>
        <div v-if="showResult === 'miss'" class="result-text miss">💪 偏了一点</div>
      </div>

      <!-- 蓄力投篮 -->
      <div class="shoot-area">
        <div class="power-bar">
          <div class="power-fill" :style="{ width: power + '%' }"></div>
        </div>
        <div class="power-label">
          <span v-if="state==='idle'">🎯 对准⚪位点 · 长按蓄力</span>
          <span v-else-if="state==='charging'">🔥 {{ Math.round(power) }}%</span>
          <span v-else>⏳</span>
        </div>
        <div class="shoot-btn" :class="{ charging: state==='charging' }"
          @mousedown="startCharge" @mouseup="release" @mouseleave="cancel"
          @touchstart.prevent="startCharge" @touchend="release" @touchcancel="cancel">
          <div class="btn-pulse"></div>
          <span class="btn-icon">🏀</span>
        </div>
      </div>

      <div class="control-hint">← → 移动 &nbsp;|&nbsp; ↑ ↓ 高低 &nbsp;|&nbsp; 长按⚪蓄力投篮 &nbsp;|&nbsp; 对准⚪位点</div>

      <div v-if="scoredOnce" class="treasure-reveal">
        <div class="treasure-card">
          <span class="treasure-emoji">📮</span>
          <div class="treasure-info">
            <span class="treasure-name">📮 给未来10年的信</span>
            <span class="treasure-year">🏆 进球数：{{ totalScore }} 个</span>
          </div>
          <button class="treasure-btn gold-btn" @click="goToLetter">📖 展开信件 →</button>
        </div>
      </div>

      <div class="clue-area">
        <div class="clue-icon">💡</div>
        <div class="clue-text">
          <span v-if="!scoredOnce">对准 <strong>⚪位点</strong>，长按⚪蓄力到合适力度松开</span>
          <span v-else style="color:#ffd700;">🔥 进了 {{ totalScore }} 球！继续挑战或 <strong>📖 展开信件</strong></span>
        </div>
      </div>
      <button class="reset-btn" @click="resetPuzzle">⟳ 重置</button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'

const emit = defineEmits(['complete', 'unlock', 'goToLetter'])

// ===== 10个进球位点（散落分布在球场各处，best=最佳力度0-1） =====
const spots = [
  { x: 80,  y: 50,  best: 0.4 },  // 左后侧（远距离）
  { x: 120, y: 70,  best: 0.5 },  // 左侧中距
  { x: 160, y: 60,  best: 0.5 },  // 左中
  { x: 190, y: 90,  best: 0.6 },  // 中左
  { x: 210, y: 120, best: 0.65 }, // 中下
  { x: 220, y: 160, best: 0.7 },  // 中央
  { x: 240, y: 110, best: 0.75 }, // 中右
  { x: 250, y: 80,  best: 0.85 }, // 右中（近筐）
  { x: 270, y: 95,  best: 0.9 },  // 右侧
  { x: 160, y: 180, best: 0.55 }, // 左下
]

// ===== 状态 =====
const ballX = ref(155); const ballY = ref(40)
const STEP = 10
const state = ref('idle')
const power = ref(0)
const showResult = ref('')
const scoredOnce = ref(false)
const totalScore = ref(0)
const netSway = ref(false)
const isShooting = ref(false)
const flyBall = ref({ show: false, x: 0, y: 0, opacity: 1 })

let chargeTimer = null, resultTimer = null, flyTimer = null

// ===== 最近位点 =====
const nearestSpot = computed(() => {
  if (isShooting.value) return -1
  let minDist = 60, idx = -1
  spots.forEach((s, i) => {
    const d = Math.hypot(ballX.value - s.x, ballY.value - s.y)
    if (d < minDist) { minDist = d; idx = i }
  })
  return idx
})

// ===== 蓄力 =====
const startCharge = () => {
  if (state.value !== 'idle') return
  state.value = 'charging'; power.value = 0
  chargeTimer = setInterval(() => { if (power.value < 100) power.value += 2.5 }, 30)
}
const release = () => {
  if (state.value === 'charging') { clearInterval(chargeTimer); shoot() }
}
const cancel = () => {
  if (state.value === 'charging') { clearInterval(chargeTimer); state.value = 'idle'; power.value = 0 }
}

// ===== 键盘 =====
const onKeyDown = (e) => {
  if (isShooting.value) return
  e.preventDefault()
  if (showResult.value) { showResult.value = ''; clearTimeout(resultTimer) }
  if (e.key === 'ArrowLeft')  ballX.value = Math.max(30, ballX.value - STEP)
  if (e.key === 'ArrowRight') ballX.value = Math.min(300, ballX.value + STEP)
  if (e.key === 'ArrowUp')    ballY.value = Math.min(260, ballY.value + STEP)
  if (e.key === 'ArrowDown')  ballY.value = Math.max(15, ballY.value - STEP)
  if (e.key === ' ' && state.value === 'idle') startCharge()
}
const onKeyUp = (e) => { if (e.key === ' ') release() }

// ===== 投篮 =====
const shoot = () => {
  isShooting.value = true; state.value = 'shooting'
  const pct = power.value / 100

  // 找最近位点 + 计算匹配度
  let bestDist = 999, bestIdx = -1
  spots.forEach((s, i) => {
    const d = Math.hypot(ballX.value - s.x, ballY.value - s.y)
    if (d < bestDist) { bestDist = d; bestIdx = i }
  })

  // 命中率：距离越近 + 力度接近最佳力度 → 越高
  const spot = spots[bestIdx]
  const posScore = Math.max(0, 1 - bestDist / 55)
  const powerScore = Math.max(0, 1 - Math.abs(pct - spot.best) * 2)
  const hitChance = posScore * 0.6 + powerScore * 0.4
  const isHit = hitChance > 0.45 || (bestDist < 15 && hitChance > 0.2)

  // 弧线轨迹动画
  const targetX = 265; const targetY = 85
  const arcHeight = 50 + pct * 80
  playFlyArc(ballX.value + 28, ballY.value + 28, targetX, targetY, arcHeight)

  setTimeout(() => {
    isShooting.value = false
    state.value = 'idle'
    if (isHit) {
      showResult.value = 'score'; netSway.value = true
      setTimeout(() => { netSway.value = false }, 600)
      totalScore.value++
      if (!scoredOnce.value) {
        scoredOnce.value = true
        emit('unlock')
        setTimeout(() => emit('complete'), 800)
      }
    } else {
      showResult.value = 'miss'
    }
    resultTimer = setTimeout(() => { showResult.value = '' }, 2000)
  }, 600)
}

// ===== 弧线动画 =====
const playFlyArc = (fromX, fromY, toX, toY, height) => {
  flyBall.value.show = true
  let t = 0
  flyTimer = setInterval(() => {
    t += 0.04
    if (t >= 1) { t = 1; clearInterval(flyTimer) }
    // 抛物线
    const x = fromX + (toX - fromX) * t
    const y = fromY + (toY - fromY) * t + height * Math.sin(t * Math.PI)
    flyBall.value.x = x; flyBall.value.y = y
    flyBall.value.opacity = t > 0.85 ? 1 - (t - 0.85) / 0.15 : 1
    if (t >= 1) setTimeout(() => { flyBall.value.show = false }, 100)
  }, 16)
}

const goToLetter = () => { emit('complete'); emit('goToLetter') }

const resetPuzzle = () => {
  ballX.value = 155; ballY.value = 40
  state.value = 'idle'; power.value = 0
  showResult.value = ''; scoredOnce.value = false
  totalScore.value = 0; netSway.value = false
  isShooting.value = false; flyBall.value.show = false
  clearInterval(chargeTimer); clearTimeout(resultTimer); clearInterval(flyTimer)
}
defineExpose({ resetPuzzle })

onMounted(() => { document.querySelector('.basketball-container')?.focus() })
</script>

<style scoped>
.basketball-container {
  width: 100vw; min-height: 100vh;
  background: radial-gradient(ellipse at center, #1a120e 0%, #0a0604 100%);
  display: flex; align-items: center; justify-content: center;
  padding: 20px; font-family: 'PingFang SC','Microsoft YaHei',sans-serif;
  outline: none;
}
.ambient-bg { position: absolute; top: -50%; left: -50%; width: 200%; height: 200%; background: radial-gradient(ellipse at 30% 40%, rgba(180,140,100,0.03) 0%, transparent 60%); pointer-events: none; }
.puzzle-wrapper { width: 100%; max-width: 400px; background: linear-gradient(145deg, #2a1f16, #1a100a); border-radius: 32px; padding: 24px 20px 28px; box-shadow: 0 30px 80px rgba(0,0,0,0.8); border: 1px solid rgba(255,255,255,0.03); position: relative; z-index: 1; }
.puzzle-header { text-align: center; margin-bottom: 10px; color: #c4b8a8; }
.puzzle-icon { font-size: 28px; display: block; }
.puzzle-header h2 { font-size: 20px; font-weight: 700; margin: 4px 0 0; letter-spacing: 4px; color: #e8ddd0; }
.puzzle-sub { font-size: 11px; color: rgba(255,255,255,0.2); letter-spacing: 1px; }

.court { background: linear-gradient(180deg, #2a4a2a, #1a3a1a); border-radius: 24px; padding: 30px 20px 40px; min-height: 300px; position: relative; margin-bottom: 6px; border: 2px solid rgba(255,255,255,0.02); overflow: hidden; }

.hoop { position: absolute; top: 15px; right: 30px; display: flex; flex-direction: column; align-items: center; }
.backboard { width: 80px; height: 50px; background: rgba(255,255,255,0.03); border: 2px solid rgba(255,255,255,0.05); border-radius: 4px; }
.rim { width: 50px; height: 6px; background: #ff6b6b; border-radius: 4px; margin-top: -2px; box-shadow: 0 2px 10px rgba(255,107,107,0.1); }
.net { width: 40px; height: 20px; border: 2px solid rgba(255,255,255,0.02); border-top: none; border-radius: 0 0 50% 50%; }
.net-sway { animation: netSway 0.6s ease; }
@keyframes netSway { 0%{transform:rotate(0deg)}25%{transform:rotate(8deg)}50%{transform:rotate(-6deg)}75%{transform:rotate(3deg)}100%{transform:rotate(0deg)} }

/* 进球位点 ⚪ */
.spot-marker { position: absolute; transform: translate(-50%, -50%); z-index: 3; pointer-events: none; }
.spot-circle { font-size: 20px; opacity: 0.3; color: white; transition: all 0.3s; text-shadow: 0 0 10px rgba(255,255,255,0.05); }
.spot-near .spot-circle { opacity: 0.9; color: #ffd700; text-shadow: 0 0 20px rgba(255,215,0,0.3); transform: scale(1.3); }

.ball { position: absolute; width: 56px; height: 56px; font-size: 56px; display: flex; align-items: center; justify-content: center; z-index: 5; transition: left 0.08s, bottom 0.08s; cursor: default; user-select: none; filter: drop-shadow(0 4px 8px rgba(0,0,0,0.4)); transform: translate(-50%, -50%); }
.ball-scored { opacity: 0.4; }

/* 3D 人物 */
.character-3d {
  position: absolute;
  left: -10px;
  bottom: -30px;
  width: 140px;
  height: 240px;
  z-index: 4;
  pointer-events: none;
  opacity: 0.85;
  transition: opacity 0.6s;
}
.char-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  font-size: 60px;
  opacity: 0.2;
}

/* 飞行中的球 */
.fly-ball { position: absolute; font-size: 40px; z-index: 6; pointer-events: none; transform: translate(-50%, -50%); transition: none; filter: drop-shadow(0 6px 12px rgba(0,0,0,0.5)); }

/* 结果 */
.result-text { position: absolute; left: 50%; transform: translateX(-50%); font-size: 28px; font-weight: bold; z-index: 10; white-space: nowrap; animation: popIn .5s cubic-bezier(.34,1.56,.64,1); }
.score { top: 25%; color: #ffd700; text-shadow: 0 0 40px rgba(255,215,0,0.3); font-size: 32px; }
.miss { top: 25%; color: #ff6b6b; text-shadow: 0 0 20px rgba(255,107,107,0.2); }
@keyframes popIn { 0%{transform:translateX(-50%) scale(0);opacity:0} 100%{transform:translateX(-50%) scale(1);opacity:1} }

/* 蓄力投篮 */
.shoot-area { display: flex; flex-direction: column; align-items: center; gap: 4px; margin-bottom: 6px; }
.power-bar { width: 160px; height: 3px; background: rgba(255,255,255,0.05); border-radius: 4px; overflow: hidden; }
.power-fill { height: 100%; background: linear-gradient(90deg, #4ecdc4, #ffd700, #ff6b6b); border-radius: 4px; transition: width .03s linear; }
.power-label { font-size: 11px; color: rgba(255,255,255,0.12); min-height: 16px; }
.shoot-btn { width: 60px; height: 60px; border-radius: 50%; background: rgba(255,255,255,0.03); border: 2px solid rgba(255,255,255,0.06); display: flex; align-items: center; justify-content: center; cursor: pointer; position: relative; transition: all .2s; user-select: none; }
.shoot-btn:hover { border-color: rgba(255,255,255,0.1); }
.shoot-btn.charging { border-color: rgba(255,215,0,0.2); box-shadow: 0 0 30px rgba(255,215,0,0.06); }
.btn-pulse { position: absolute; width: 68px; height: 68px; border-radius: 50%; border: 2px solid rgba(255,255,255,0.02); transition: all .05s linear; pointer-events: none; }
.shoot-btn.charging .btn-pulse { border-color: rgba(255,215,0,0.08); animation: pulse 1s ease-in-out infinite; }
@keyframes pulse { 0%,100%{opacity:.3;transform:scale(1)} 50%{opacity:1;transform:scale(1.08)} }
.btn-icon { font-size: 26px; position: relative; z-index: 1; }
.control-hint { text-align: center; font-size: 10px; color: rgba(255,255,255,0.06); margin-bottom: 4px; letter-spacing: 1px; }

.treasure-reveal { position: relative; z-index: 10; animation: slideUp .6s cubic-bezier(.34,1.56,.64,1); }
@keyframes slideUp { from{transform:translateY(16px);opacity:0} to{transform:translateY(0);opacity:1} }
.treasure-card { background: linear-gradient(145deg, rgba(255,215,0,0.04), rgba(255,215,0,0.01)); border: 1px solid rgba(255,215,0,0.08); border-radius: 16px; padding: 12px 16px; }
.treasure-emoji { font-size: 28px; display: block; margin-bottom: 2px; }
.treasure-info { display: flex; flex-direction: column; }
.treasure-name { font-size: 14px; font-weight: 600; color: #e8ddd0; }
.treasure-year { font-size: 11px; color: rgba(255,255,255,0.2); }
.treasure-btn { background: rgba(255,215,0,0.08); border: none; color: #ffd700; padding: 4px 14px; border-radius: 20px; font-size: 12px; cursor: pointer; margin-top: 6px; position: relative; z-index: 11; }
.gold-btn { background: rgba(255,215,0,0.04); border: 1px solid rgba(255,215,0,0.08); }
.gold-btn:hover { background: rgba(255,215,0,0.15); border-color: rgba(255,215,0,0.3); }

.clue-area { display: flex; align-items: center; gap: 12px; background: rgba(255,255,255,0.02); border-radius: 16px; padding: 8px 14px; border: 1px solid rgba(255,255,255,0.02); margin-bottom: 10px; }
.clue-icon { font-size: 14px; }
.clue-text { font-size: 12px; color: rgba(255,255,255,0.3); }
.clue-text strong { color: #ffd700; font-weight: 600; }

.reset-btn { display: block; margin: 4px auto 0; background: none; border: 1px solid rgba(255,255,255,0.03); color: rgba(255,255,255,0.08); padding: 6px 20px; border-radius: 30px; font-size: 12px; cursor: pointer; letter-spacing: 2px; }
.reset-btn:hover { color: rgba(255,255,255,0.2); border-color: rgba(255,255,255,0.06); }

@media (max-width: 480px) {
  .puzzle-wrapper { padding: 16px; }
  .puzzle-header h2 { font-size: 17px; }
  .ball { font-size: 44px; width: 44px; height: 44px; }
  .court { min-height: 260px; }
  .shoot-btn { width: 52px; height: 52px; }
  .btn-pulse { width: 60px; height: 60px; }
}
</style>
