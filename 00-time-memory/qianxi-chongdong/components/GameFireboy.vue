<template>
  <div class="gfb" ref="gfbRef" tabindex="0" @keydown.prevent="onKeyDown" @keyup.prevent="onKeyUp" @mouseenter="focused=true">
    <!-- 缩放游戏世界 -->
    <div class="gfb-world" :style="worldCSS">
      <!-- 背景 -->
      <div class="gfb-sky"></div>
      <div class="gfb-bg-mountains"></div>

      <!-- 地面 -->
      <div class="gfb-ground" :style="rc(level.ground)"></div>

      <!-- 平台 -->
      <div v-for="(p, i) in level.platforms" :key="'p'+i" class="gfb-plat" :style="rc(p)"></div>

      <!-- 岩浆池 -->
      <div v-for="(h, i) in level.hazards" :key="'h'+i" class="gfb-lava" :style="rc(h)">
        <div class="gfb-lava-wave"></div>
      </div>

      <!-- 钻石 -->
      <div v-for="(d, i) in diamonds" :key="'d'+i" v-show="d.active"
        class="gfb-diamond" :style="{ left:d.x+'px', top:d.y+'px' }">💎</div>

      <!-- 出口 -->
      <div class="gfb-exit" :style="rc(level.exit)">🚪</div>

      <!-- 玩家 -->
      <div class="gfb-player" :class="playerCSSClass" :style="playerPosStyle">🔥</div>
    </div>

    <!-- HUD -->
    <div class="gfb-hud">
      <span>💎 {{ diamonds.filter(d=>!d.active).length }}/{{ diamonds.length }}</span>
    </div>

    <!-- 通关/死亡 -->
    <div v-if="result==='win'" class="gfb-overlay">
      <div class="gfb-overlay-bg"></div>
      <div class="gfb-overlay-fg">
        <div class="gfb-big-icon">🎉</div>
        <div class="gfb-big-text">通关成功！</div>
        <div class="gfb-score">收集 💎 {{ diamonds.filter(d=>!d.active).length }}/{{ diamonds.length }}</div>
        <button class="gfb-btn" @click="resetGame">🔄 再来一次</button>
      </div>
    </div>
    <div v-if="result==='lose'" class="gfb-overlay">
      <div class="gfb-overlay-bg"></div>
      <div class="gfb-overlay-fg">
        <div class="gfb-big-icon lose-icon">💀</div>
        <div class="gfb-big-text lose-title">掉入岩浆...</div>
        <button class="gfb-btn" @click="resetGame">🔄 重新挑战</button>
      </div>
    </div>

    <!-- 触屏控制（仅移动端显示） -->
    <div v-if="isTouch" class="gfb-touch">
      <div class="gfb-touch-left">
        <button class="gfb-tb" @touchstart.prevent="touchL=true" @touchend.prevent="touchL=false" @touchcancel.prevent="touchL=false">◀</button>
        <button class="gfb-tb" @touchstart.prevent="touchR=true" @touchend.prevent="touchR=false" @touchcancel.prevent="touchR=false">▶</button>
      </div>
      <div class="gfb-touch-right">
        <button class="gfb-tb gfb-tb-jump" @touchstart.prevent="touchJ=true" @touchend.prevent="touchJ=false" @touchcancel.prevent="touchJ=false">▲</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, reactive } from 'vue'

const emit = defineEmits(['complete'])

// ===================== 常量 =====================
const GW = 800, GH = 480  // 虚拟游戏世界尺寸
const GRAVITY = 0.55
const JUMP_VEL = -10
const MOVE_SPEED = 4.5
const MAX_FALL = 14
const PLAYER_W = 28, PLAYER_H = 36
const COYOTE_FRAMES = 6  // 离开平台后还能跳的帧数

// ===================== 关卡数据 =====================
const levelData = {
  ground: { x: 0, y: 430, w: 800, h: 50 },
  platforms: [
    { x: 50,  y: 370, w: 120, h: 14 },
    { x: 240, y: 310, w: 140, h: 14 },
    { x: 460, y: 350, w: 120, h: 14 },
    { x: 150, y: 220, w: 130, h: 14 },
    { x: 400, y: 180, w: 130, h: 14 },
    { x: 600, y: 250, w: 120, h: 14 },
    { x: 280, y: 100, w: 140, h: 14 },
  ],
  hazards: [
    { x: 380, y: 420, w: 120, h: 16 },
    { x: 550, y: 420, w: 100, h: 16 },
  ],
  exit: { x: 290, y: 60, w: 30, h: 38 },
}

// 钻石初始位置
const initDiamonds = [
  { x: 90,  y: 350, active: true },
  { x: 280, y: 290, active: true },
  { x: 500, y: 330, active: true },
  { x: 190, y: 200, active: true },
  { x: 440, y: 160, active: true },
  { x: 640, y: 230, active: true },
  { x: 320, y: 80,  active: true },
]

// ===================== 状态 =====================
const level = reactive(JSON.parse(JSON.stringify(levelData)))
const diamonds = reactive(initDiamonds.map(d => ({ ...d })))

// 玩家位置（左上角坐标）
let px = 80, py = 396
let pvx = 0, pvy = 0
let onGround = false
let coyote = 0
let jumpHeld = false
let jumpPressed = false
let facingRight = true

const result = ref('')  // '' | 'win' | 'lose'
const isTouch = ref(false)
const focused = ref(false)
const gfbRef = ref(null)

// 触屏状态
const touchL = ref(false)
const touchR = ref(false)
const touchJ = ref(false)

// 动画
let animId = null
let isRunning = false

// ===================== 计算缩放 =====================
const scale = ref(1)

const worldCSS = computed(() => {
  const s = scale.value
  return {
    width: GW + 'px',
    height: GH + 'px',
    transform: `scale(${s})`,
    transformOrigin: 'top left',
  }
})

const playerPosStyle = computed(() => ({
  left: px + 'px',
  top: py + 'px',
}))

const playerCSSClass = computed(() => ({
  'gfb-p-right': facingRight,
  'gfb-p-left': !facingRight,
  'gfb-p-jump': !onGround,
}))

// ===================== 辅助 =====================
const rc = (r) => ({ left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' })

const collectedCount = computed(() => diamonds.filter(d => !d.active).length)

// ===================== 碰撞检测 =====================
function aabb(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x &&
         a.y < b.y + b.h && a.y + a.h > b.y
}

function resolveCollision(player, rect) {
  // player = {x, y, w, h}, rect = {x, y, w, h}
  const overlapL = (player.x + player.w) - rect.x
  const overlapR = (rect.x + rect.w) - player.x
  const overlapT = (player.y + player.h) - rect.y
  const overlapB = (rect.y + rect.h) - player.y

  // 优先处理垂直碰撞
  const minOverlap = Math.min(overlapL, overlapR, overlapT, overlapB)

  if (minOverlap === overlapT && pvy >= 0) {
    // 脚踩在平台上
    py = rect.y - PLAYER_H
    pvy = 0
    onGround = true
    coyote = COYOTE_FRAMES
    return
  }
  if (minOverlap === overlapB && pvy < 0) {
    // 头顶撞到
    py = rect.y + rect.h
    pvy = 0
    return
  }
  if (minOverlap === overlapL) {
    px = rect.x - PLAYER_W
    pvx = 0
  } else {
    px = rect.x + rect.w
    pvx = 0
  }
}

// ===================== 游戏更新 =====================
function update() {
  if (!isRunning) return

  // ---- 水平移动 ----
  const moveDirs = []
  if (keys.left || touchL.value) moveDirs.push(-1)
  if (keys.right || touchR.value) moveDirs.push(1)

  let moveDir = 0
  if (moveDirs.length > 0) {
    moveDir = moveDirs[moveDirs.length - 1]
  }

  if (moveDir !== 0) {
    pvx = moveDir * MOVE_SPEED
    facingRight = moveDir > 0
  } else {
    pvx *= 0.7
    if (Math.abs(pvx) < 0.3) pvx = 0
  }

  // ---- 跳跃 ----
  if ((jumpPressed || touchJ.value) && (onGround || coyote > 0)) {
    pvy = JUMP_VEL
    onGround = false
    coyote = 0
    jumpHeld = true
    jumpPressed = false
  }
  // 可变跳跃高度
  if (!jumpPressed && !touchJ.value && jumpHeld && pvy < -3) {
    pvy *= 0.65
    jumpHeld = false
  }

  // ---- 重力 ----
  onGround = false
  pvy += GRAVITY
  if (pvy > MAX_FALL) pvy = MAX_FALL

  // ---- 水平移动 + X轴碰撞 ----
  px += pvx

  // 水平边界
  if (px < 0) { px = 0; pvx = 0 }
  if (px + PLAYER_W > GW) { px = GW - PLAYER_W; pvx = 0 }

  // X轴碰撞检测
  const playerH = { x: px, y: py, w: PLAYER_W, h: PLAYER_H }

  // 地面碰撞（X轴）
  if (aabb(playerH, level.ground)) {
    resolveCollision({ x: px, y: py, w: PLAYER_W, h: PLAYER_H }, level.ground)
  }
  // 平台碰撞（X轴）
  for (const p of level.platforms) {
    if (aabb({ x: px, y: py, w: PLAYER_W, h: PLAYER_H }, p)) {
      resolveCollision({ x: px, y: py, w: PLAYER_W, h: PLAYER_H }, p)
    }
  }

  // ---- 垂直移动 + Y轴碰撞 ----
  py += pvy

  // Y轴边界
  if (py < 0) { py = 0; pvy = 0 }

  // 地面碰撞（Y轴）
  if (aabb({ x: px, y: py, w: PLAYER_W, h: PLAYER_H }, level.ground)) {
    resolveCollision({ x: px, y: py, w: PLAYER_W, h: PLAYER_H }, level.ground)
  }
  // 平台碰撞（Y轴）
  for (const p of level.platforms) {
    if (aabb({ x: px, y: py, w: PLAYER_W, h: PLAYER_H }, p)) {
      resolveCollision({ x: px, y: py, w: PLAYER_W, h: PLAYER_H }, p)
    }
  }

  // 落地后重置跳跃状态
  if (onGround) {
    jumpHeld = false
  }

  // ---- Coyote 时间 ----
  if (!onGround && pvy >= 0) {
    // 仅在玩家往下掉时消耗 coyote
  }
  if (!onGround && coyote > 0) {
    coyote--
    if (coyote <= 0) coyote = -1
  }
  if (onGround) {
    coyote = COYOTE_FRAMES
  }

  // ---- 掉出世界 ----
  if (py > GH + 50) {
    result.value = 'lose'
    isRunning = false
    return
  }

  // ---- 岩浆碰撞 ----
  const playerR = { x: px, y: py, w: PLAYER_W, h: PLAYER_H }
  for (const h of level.hazards) {
    if (aabb(playerR, h)) {
      result.value = 'lose'
      isRunning = false
      return
    }
  }

  // ---- 钻石收集 ----
  const diamondSize = 20
  const pd = { x: px, y: py, w: PLAYER_W, h: PLAYER_H }
  for (const d of diamonds) {
    if (d.active) {
      const dr = { x: d.x, y: d.y, w: diamondSize, h: diamondSize }
      if (aabb(pd, dr)) {
        d.active = false
      }
    }
  }

  // ---- 到达出口 ----
  if (aabb(playerR, level.exit)) {
    result.value = 'win'
    isRunning = false
    emit('complete')
    return
  }

  // ---- 继续循环 ----
  animId = requestAnimationFrame(update)
}

// ===================== 键盘输入 =====================
const keys = { left: false, right: false, up: false, space: false }

function onKeyDown(e) {
  focused.value = true
  switch (e.key) {
    case 'ArrowLeft': case 'a': case 'A': keys.left = true; break
    case 'ArrowRight': case 'd': case 'D': keys.right = true; break
    case 'ArrowUp': case 'w': case 'W': if (!keys.up) { keys.up = true; jumpPressed = true }; break
    case ' ': if (!keys.space) { keys.space = true; jumpPressed = true }; break
  }
}

function onKeyUp(e) {
  switch (e.key) {
    case 'ArrowLeft': case 'a': case 'A': keys.left = false; break
    case 'ArrowRight': case 'd': case 'D': keys.right = false; break
    case 'ArrowUp': case 'w': case 'W': keys.up = false; break
    case ' ': keys.space = false; break
  }
}

// ===================== 启动/重置 =====================
function startGame() {
  if (animId) cancelAnimationFrame(animId)
  result.value = ''
  px = 80; py = 396
  pvx = 0; pvy = 0
  onGround = false
  coyote = 0
  jumpHeld = false
  jumpPressed = false
  facingRight = true
  diamonds.forEach(d => { d.active = true })
  isRunning = true
  // 等待一帧让 DOM 准备好，再开始循环
  requestAnimationFrame(() => {
    animId = requestAnimationFrame(update)
  })
}

function resetGame() {
  startGame()
}

// ===================== 缩放适应 =====================
function updateScale() {
  const el = gfbRef.value
  if (!el) return
  const cw = el.clientWidth
  const ch = el.clientHeight
  const sx = cw / GW
  const sy = ch / GH
  scale.value = Math.min(sx, sy)
}

// ===================== 生命周期 =====================
onMounted(() => {
  // 检测触屏
  isTouch.value = 'ontouchstart' in window || navigator.maxTouchPoints > 0

  updateScale()
  window.addEventListener('resize', updateScale)

  // 自动聚焦以接收键盘事件
  setTimeout(() => gfbRef.value?.focus(), 100)

  startGame()
})

onUnmounted(() => {
  isRunning = false
  if (animId) cancelAnimationFrame(animId)
  window.removeEventListener('resize', updateScale)
})
</script>

<style scoped>
/* ==================== 容器 ==================== */
.gfb {
  width: 100%;
  height: 100%;
  flex: 1 1 auto;
  position: relative;
  overflow: hidden;
  background: #1a1a2e;
  cursor: default;
  outline: none;
  user-select: none;
}

/* ==================== 游戏世界 ==================== */
.gfb-world {
  position: absolute;
  top: 50%;
  left: 50%;
  transform-origin: center center;
  image-rendering: pixelated;
}

/* 天空背景 */
.gfb-sky {
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  background: linear-gradient(180deg, #0f0c29 0%, #302b63 40%, #24243e 100%);
}

/* 远山装饰 */
.gfb-bg-mountains {
  position: absolute;
  bottom: 70px;
  left: 0; right: 0;
  height: 90px;
  background:
    radial-gradient(ellipse 180px 60px at 10% 100%, rgba(78, 65, 130, 0.6) 0%, transparent 100%),
    radial-gradient(ellipse 220px 70px at 40% 100%, rgba(60, 50, 120, 0.5) 0%, transparent 100%),
    radial-gradient(ellipse 150px 50px at 70% 100%, rgba(90, 70, 140, 0.4) 0%, transparent 100%),
    radial-gradient(ellipse 200px 60px at 90% 100%, rgba(50, 40, 100, 0.5) 0%, transparent 100%);
  pointer-events: none;
  z-index: 0;
}

/* ==================== 地面 ==================== */
.gfb-ground {
  position: absolute;
  background: linear-gradient(0deg, #2d1b0e 0%, #4a3224 40%, #6b4a32 100%);
  border-top: 3px solid #8a6a4a;
  z-index: 1;
  box-shadow: inset 0 4px 20px rgba(0,0,0,0.3);
}

/* ==================== 平台 ==================== */
.gfb-plat {
  position: absolute;
  background: linear-gradient(180deg, #6b4a32 0%, #4a3224 60%, #2d1b0e 100%);
  border: 2px solid #8a6a4a;
  border-radius: 2px;
  z-index: 2;
  box-shadow: 0 2px 8px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.05);
}

/* ==================== 岩浆 ==================== */
.gfb-lava {
  position: absolute;
  z-index: 2;
  background: linear-gradient(180deg, #ff4500 0%, #ff6600 30%, #ff3300 70%, #cc2200 100%);
  border-radius: 4px;
  box-shadow: 0 0 20px rgba(255, 69, 0, 0.3), inset 0 2px 10px rgba(255, 200, 0, 0.2);
  overflow: hidden;
}

.gfb-lava-wave {
  position: absolute;
  top: -4px;
  left: 0; right: 0;
  height: 8px;
  background: radial-gradient(ellipse 40px 6px at 20% 50%, rgba(255,200,50,0.6) 0%, transparent 100%),
              radial-gradient(ellipse 30px 5px at 50% 50%, rgba(255,150,0,0.5) 0%, transparent 100%),
              radial-gradient(ellipse 35px 6px at 80% 50%, rgba(255,200,50,0.4) 0%, transparent 100%);
  animation: lavaWave 1.5s ease-in-out infinite;
}

@keyframes lavaWave {
  0%, 100% { transform: translateX(0) scaleY(1); }
  25% { transform: translateX(8px) scaleY(1.2); }
  50% { transform: translateX(-4px) scaleY(0.8); }
  75% { transform: translateX(6px) scaleY(1.1); }
}

/* ==================== 钻石 ==================== */
.gfb-diamond {
  position: absolute;
  font-size: 18px;
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 3;
  animation: diamondFloat 1.2s ease-in-out infinite;
  filter: drop-shadow(0 0 6px rgba(255, 215, 0, 0.4));
  pointer-events: none;
}

@keyframes diamondFloat {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-4px); }
}

/* ==================== 出口 ==================== */
.gfb-exit {
  position: absolute;
  font-size: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2;
  filter: drop-shadow(0 0 10px rgba(0, 255, 100, 0.3));
  animation: exitGlow 2s ease-in-out infinite;
}

@keyframes exitGlow {
  0%, 100% { filter: drop-shadow(0 0 10px rgba(0, 255, 100, 0.3)); }
  50% { filter: drop-shadow(0 0 20px rgba(0, 255, 100, 0.6)); }
}

/* ==================== 玩家 ==================== */
.gfb-player {
  position: absolute;
  width: 28px;
  height: 36px;
  font-size: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 5;
  transition: none;
  filter: drop-shadow(0 2px 8px rgba(255, 100, 0, 0.3));
  pointer-events: none;
}

.gfb-p-jump {
  animation: playerJump 0.3s ease;
}

@keyframes playerJump {
  0% { transform: scaleY(1); }
  30% { transform: scaleY(0.85) scaleX(1.1); }
  60% { transform: scaleY(1.05) scaleX(0.95); }
  100% { transform: scaleY(1); }
}

/* ==================== HUD ==================== */
.gfb-hud {
  position: absolute;
  top: 6px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 10;
  font-size: 13px;
  color: rgba(255, 215, 0, 0.7);
  background: rgba(0, 0, 0, 0.5);
  padding: 3px 14px;
  border-radius: 12px;
  backdrop-filter: blur(4px);
  border: 1px solid rgba(255, 215, 0, 0.08);
  letter-spacing: 1px;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
  pointer-events: none;
}

/* ==================== 蒙层 ==================== */
.gfb-overlay {
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: center;
}

.gfb-overlay-bg {
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0,0,0,0.6);
  backdrop-filter: blur(4px);
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.gfb-overlay-fg {
  position: relative;
  text-align: center;
  animation: popIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes popIn {
  from { transform: scale(0.5); opacity: 0; }
  to { transform: scale(1); opacity: 1; }
}

.gfb-big-icon {
  font-size: 56px;
  margin-bottom: 8px;
  animation: bounce 1s ease infinite;
}

.lose-icon {
  font-size: 48px;
  animation: none;
}

@keyframes bounce {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-10px); }
}

.gfb-big-text {
  font-size: 24px;
  font-weight: bold;
  color: #ffd700;
  text-shadow: 0 0 20px rgba(255,215,0,0.3);
  margin-bottom: 6px;
  letter-spacing: 2px;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.lose-title {
  color: #ff6b6b;
  text-shadow: 0 0 20px rgba(255,107,107,0.3);
}

.gfb-score {
  font-size: 13px;
  color: rgba(255,215,0,0.5);
  margin-bottom: 12px;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.gfb-btn {
  background: linear-gradient(135deg, rgba(255,215,0,0.12), rgba(255,215,0,0.04));
  border: 1px solid rgba(255,215,0,0.15);
  color: #ffd700;
  padding: 8px 24px;
  border-radius: 20px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
  letter-spacing: 1px;
}

.gfb-btn:hover {
  background: rgba(255,215,0,0.15);
  border-color: rgba(255,215,0,0.25);
  box-shadow: 0 4px 20px rgba(255,215,0,0.08);
}

/* ==================== 触屏控制 ==================== */
.gfb-touch {
  position: absolute;
  bottom: 8px;
  left: 0;
  right: 0;
  z-index: 15;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 12px;
  pointer-events: none;
}

.gfb-touch-left {
  display: flex;
  gap: 8px;
  pointer-events: auto;
}

.gfb-touch-right {
  pointer-events: auto;
}

.gfb-tb {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  background: rgba(255,255,255,0.08);
  border: 2px solid rgba(255,255,255,0.12);
  color: rgba(255,255,255,0.4);
  font-size: 22px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: all 0.1s;
  user-select: none;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.gfb-tb:active {
  background: rgba(255,255,255,0.15);
  border-color: rgba(255,215,0,0.2);
  transform: scale(0.92);
}

.gfb-tb-jump {
  width: 64px;
  height: 64px;
  font-size: 24px;
  border-color: rgba(255, 215, 0, 0.15);
  color: rgba(255, 215, 0, 0.5);
}

.gfb-tb-jump:active {
  background: rgba(255,215,0,0.1);
  border-color: rgba(255,215,0,0.3);
}
</style>
