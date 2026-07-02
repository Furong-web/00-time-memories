<template>
  <div
    ref="canvasWrap"
    class="cassette-3d-container"
    @mousedown="onDragStart"
    @touchstart.prevent="onDragStart"
  >
    <div v-if="loading" class="cassette-loading">加载模型中...</div>

    <!-- 弹出 / 推回 按钮（仅在磁带已插入后可操作） -->
    <button
      v-if="!loading && canEject"
      class="eject-btn"
      :class="{ 'btn-ejected': ejected }"
      @click.stop="triggerEject"
      :disabled="animating"
    >
      {{ ejected ? '👆 推回' : '⏏ 弹出' }}
    </button>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue'

const props = defineProps({
  rotationAngle: { type: Number, default: 0 },
  isPlaying: { type: Boolean, default: false },
  autoLoop: { type: Boolean, default: false },
  interactable: { type: Boolean, default: true },
  canEject: { type: Boolean, default: false },      // 仅磁带插入后可弹出
})

const emit = defineEmits(['update:rotationAngle', 'dragStart', 'dragEnd', 'ejected', 'inserted', 'pauseAudio'])

// ===== refs =====
const canvasWrap = ref(null)
const loading = ref(true)
const ejected = ref(false)
const animating = ref(false)

// ===== 弹簧物理参数 =====
const SPRING_STIFFNESS = 180
const SPRING_DAMPING = 12
const INSERT_Y = -0.35      // 插入时磁带在下方（仓内深处）
const EJECT_Y = 0.95        // 弹出/初始时磁带在上方（仓口）

// ===== Three.js 变量 =====
let scene, camera, renderer
let cassetteGroup      // 整体组（旋转 + 弹出位移）
let leftReel, rightReel // 两个卷轴（独立旋转）
let animFrameId
let clock
let springY = EJECT_Y         // 初始在顶部（等待放入）
let springVel = 0              // 弹簧速度
let targetY = EJECT_Y          // 目标 Y
let reelBoostSpeed = 0         // 快进/快退爆发转速（衰减至0）

// ===== 拖拽 =====
let isDragging = false
let dragStartX = 0
let dragStartY = 0
let dragStartAngle = 0

// ===== 挂载 =====
onMounted(async () => {
  if (typeof window === 'undefined') return
  const THREE = await import('three')

  const wrap = canvasWrap.value
  const W = wrap.clientWidth || 280
  const H = wrap.clientHeight || 320

  // ---------- 场景 ----------
  scene = new THREE.Scene()

  // ---------- 相机 ----------
  camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 20)
  camera.position.set(0, 0.15, 4.2)
  camera.lookAt(0, 0, 0)

  // ---------- 灯光 ----------
  const ambient = new THREE.AmbientLight(0xffffff, 3.5)
  scene.add(ambient)
  const key = new THREE.DirectionalLight(0xffffff, 5)
  key.position.set(3, 4, 5)
  scene.add(key)
  const fill = new THREE.DirectionalLight(0xffd4a0, 2.5)
  fill.position.set(-2, 1, -1)
  scene.add(fill)
  const rim = new THREE.DirectionalLight(0xaaccff, 2)
  rim.position.set(0, -1, 3)
  scene.add(rim)

  // ---------- 渲染器 ----------
  renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
  renderer.setSize(W, H)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.1
  wrap.appendChild(renderer.domElement)

  // ---------- 构建 3D 磁带 ----------
  cassetteGroup = new THREE.Group()
  buildCassette(THREE)
  scene.add(cassetteGroup)

  loading.value = false
  clock = new THREE.Clock()

  // ---------- 渲染循环 ----------
  const animate = () => {
    animFrameId = requestAnimationFrame(animate)
    const dt = Math.min(clock.getDelta(), 0.05)

    // 弹簧物理：平滑弹出 / 推回
    const force = (targetY - springY) * SPRING_STIFFNESS - springVel * SPRING_DAMPING
    springVel += force * dt
    springY += springVel * dt
    cassetteGroup.position.y = springY

    // 卷轴转动：快进爆发 > 正常播放 > 静止
    if (leftReel && rightReel) {
      if (reelBoostSpeed !== 0) {
        // 快进/快退爆发旋转
        leftReel.rotation.z += reelBoostSpeed * dt
        rightReel.rotation.z += reelBoostSpeed * dt
        reelBoostSpeed *= 0.88 // 快速衰减
        if (Math.abs(reelBoostSpeed) < 0.3) reelBoostSpeed = 0
      } else if (props.isPlaying) {
        // 正常播放速度
        leftReel.rotation.z += 3.5 * dt
        rightReel.rotation.z += 3.5 * dt
      }
    }

    // 自动循环：弹出后停留 1.2s 再自动推回
    if (props.autoLoop && !animating.value && targetY === INSERT_Y && springY < INSERT_Y + 0.05) {
      autoLoopTrigger()
    }

    // 灰尘粒子漂浮
    const dust = cassetteGroup.getObjectByName('dust')
    if (dust) {
      const posArr = dust.geometry.attributes.position.array
      const t = performance.now() * 0.001
      for (let i = 0; i < posArr.length; i += 3) {
        posArr[i + 1] += Math.sin(t * 0.7 + i) * 0.0004
        posArr[i] += Math.cos(t * 0.5 + i) * 0.0003
        // 循环回落
        if (posArr[i + 1] > 1.2) posArr[i + 1] = -1.2
        if (posArr[i + 1] < -1.2) posArr[i + 1] = 1.2
      }
      dust.geometry.attributes.position.needsUpdate = true
    }

    renderer.render(scene, camera)
  }
  animate()

  // 窗口 resize
  const onResize = () => {
    const w = wrap.clientWidth || 280
    const h = wrap.clientHeight || 320
    renderer.setSize(w, h)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  window.addEventListener('resize', onResize)
  wrap._resizeHandler = onResize
})

onUnmounted(() => {
  cancelAnimationFrame(animFrameId)
  if (renderer) {
    renderer.dispose()
    if (canvasWrap.value && canvasWrap.value._resizeHandler) {
      window.removeEventListener('resize', canvasWrap.value._resizeHandler)
    }
  }
})

// ===== 监听 rotationAngle（外部同步，拖拽时也实时更新） =====
watch(() => props.rotationAngle, (val) => {
  if (cassetteGroup && !isDragging) {
    cassetteGroup.rotation.z = THREE.MathUtils.degToRad(val)
  }
}, { immediate: false })

// ===== 构建磁带模型（旧化质感版） =====
function buildCassette(THREE) {

  // ==================== 工具：生成老化纹理 ====================

  // -- 噪点函数 --
  function noise(ctx, w, h, alpha, density) {
    const count = Math.floor(w * h * (density || 0.02))
    ctx.fillStyle = alpha
    for (let i = 0; i < count; i++) {
      const x = Math.random() * w, y = Math.random() * h
      ctx.globalAlpha = 0.03 + Math.random() * 0.05
      ctx.fillRect(x, y, 1 + Math.random() * 2, 1 + Math.random() * 2)
    }
    ctx.globalAlpha = 1
  }

  // -- 污渍斑点 --
  function stains(ctx, w, h) {
    for (let s = 0; s < 4; s++) {
      const cx = w * 0.15 + Math.random() * w * 0.7
      const cy = h * 0.1 + Math.random() * h * 0.8
      const r = 8 + Math.random() * 20
      const grad = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r)
      grad.addColorStop(0, 'rgba(139,115,85,0.12)')
      grad.addColorStop(0.5, 'rgba(139,115,85,0.05)')
      grad.addColorStop(1, 'rgba(139,115,85,0)')
      ctx.fillStyle = grad
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill()
    }
  }

  // -- 划痕 --
  function scratches(ctx, w, h) {
    ctx.strokeStyle = 'rgba(255,255,255,0.06)'
    for (let i = 0; i < 12; i++) {
      const x1 = Math.random() * w, y1 = Math.random() * h
      const len = 3 + Math.random() * 25
      const angle = Math.random() * Math.PI * 2
      ctx.lineWidth = 0.3 + Math.random() * 0.6
      ctx.beginPath()
      ctx.moveTo(x1, y1)
      ctx.lineTo(x1 + Math.cos(angle) * len, y1 + Math.sin(angle) * len)
      ctx.stroke()
    }
    // deeper scratches
    ctx.strokeStyle = 'rgba(180,160,140,0.1)'
    for (let i = 0; i < 3; i++) {
      const x1 = Math.random() * w, y1 = Math.random() * h
      const len = 10 + Math.random() * 35
      ctx.lineWidth = 0.6 + Math.random() * 1.2
      ctx.beginPath()
      ctx.moveTo(x1, y1)
      ctx.lineTo(x1 + Math.random() * len, y1 + (Math.random() - 0.5) * len * 0.5)
      ctx.stroke()
    }
  }

  // -- 手写文字 --
  function handwrittenText(ctx, text, x, y, size, color, rotation) {
    ctx.save()
    ctx.translate(x, y)
    if (rotation) ctx.rotate(rotation)
    ctx.fillStyle = color
    ctx.font = `${size}px "KaiTi","STKaiti","楷体","FangSong","仿宋",serif`
    ctx.textBaseline = 'middle'
    // 模拟墨迹渗透：每个字微偏移
    const chars = [...text]
    let cx = 0
    chars.forEach((ch, i) => {
      const ox = (Math.random() - 0.5) * 1.2
      const oy = (Math.random() - 0.5) * 1.2
      ctx.fillText(ch, cx + ox, oy)
      cx += ctx.measureText(ch).width
    })
    ctx.restore()
  }

  // ==================== 1. 正面面板纹理 ====================
  const frontCV = document.createElement('canvas')
  frontCV.width = 1024
  frontCV.height = 640
  const fctx = frontCV.getContext('2d')

  // 底色：深灰塑料，带微弱渐变
  const fBgGrad = fctx.createLinearGradient(0, 0, 0, 640)
  fBgGrad.addColorStop(0, '#3d3834')
  fBgGrad.addColorStop(0.5, '#35302c')
  fBgGrad.addColorStop(1, '#2e2a26')
  fctx.fillStyle = fBgGrad
  fctx.fillRect(0, 0, 1024, 640)

  // 塑料噪点 + 划痕
  noise(fctx, 1024, 640, 'rgba(255,255,255,0.04)', 0.015)
  scratches(fctx, 1024, 640)

  // 边缘磨损（四角发白）
  ;[[0,0],[1024,0],[0,640],[1024,640]].forEach(([cx,cy]) => {
    const g = fctx.createRadialGradient(cx, cy, 10, cx, cy, 80)
    g.addColorStop(0, 'rgba(200,190,180,0.12)')
    g.addColorStop(0.5, 'rgba(200,190,180,0.04)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    fctx.fillStyle = g; fctx.fillRect(cx-80, cy-80, 160, 160)
  })

  // 上下边框磨损线
  fctx.strokeStyle = 'rgba(180,170,155,0.08)'
  fctx.lineWidth = 1
  fctx.strokeRect(30, 25, 964, 590)

  // ==================== 2. 标签（旧化纸张） ====================
  const lx = 82, ly = 55, lw = 860, lh = 280

  // 纸张底色
  const paperGrad = fctx.createLinearGradient(lx, ly, lx, ly + lh)
  paperGrad.addColorStop(0, '#ede4d3')
  paperGrad.addColorStop(0.4, '#e8dcc8')
  paperGrad.addColorStop(0.7, '#ebe0cc')
  paperGrad.addColorStop(1, '#d9ccb4')
  fctx.fillStyle = paperGrad
  fctx.fillRect(lx, ly, lw, lh)
  noise(fctx, lw, lh, 'rgba(180,160,130,0.08)', 0.03)
  stains(fctx, lw, lh)

  // 纸张边框（手绘感，略微歪斜）
  fctx.strokeStyle = 'rgba(150,120,80,0.35)'
  fctx.lineWidth = 2.5
  fctx.setLineDash([])
  fctx.strokeRect(lx + 15, ly + 12, lw - 30, lh - 24)
  // 内框
  fctx.strokeStyle = 'rgba(150,120,80,0.18)'
  fctx.lineWidth = 1
  fctx.strokeRect(lx + 25, ly + 22, lw - 50, lh - 44)

  // 标签上的污渍
  fctx.fillStyle = 'rgba(180,140,90,0.06)'
  fctx.beginPath(); fctx.arc(lx + lw*0.78, ly + lh*0.15, 35, 0, Math.PI*2); fctx.fill()
  fctx.beginPath(); fctx.arc(lx + lw*0.2, ly + lh*0.75, 22, 0, Math.PI*2); fctx.fill()

  // 手写标题
  handwrittenText(fctx, '英语听力', lx + lw/2, ly + 72, 42, '#3a2810', -0.015)
  handwrittenText(fctx, 'SIDE A · 三年(1)班', lx + lw/2, ly + 130, 19, '#6b5a40', 0.008)

  // 手写副信息
  fctx.fillStyle = '#7a6a50'
  fctx.font = '15px "KaiTi","STKaiti","楷体",serif'
  fctx.textAlign = 'center'
  fctx.fillText('Lesson 1-6  期未復習', lx + lw/2, ly + 175)
  fctx.font = '12px "KaiTi","STKaiti","楷体",serif'
  fctx.fillText('林老師 録', lx + lw/2, ly + 205)

  // 钢笔圈画
  fctx.strokeStyle = 'rgba(200,60,40,0.18)'
  fctx.lineWidth = 1.5
  fctx.beginPath()
  fctx.ellipse(lx + lw*0.73, ly + 60, 52, 18, 0.1, 0, Math.PI*2)
  fctx.stroke()

  // 日期戳
  fctx.fillStyle = 'rgba(120,40,40,0.25)'
  fctx.font = 'bold 20px "KaiTi","楷体",serif'
  fctx.fillText('2003.6.12', lx + lw*0.22, ly + lh - 35)

  // ==================== 3. 卷轴窗口区（透明黑色圆） ====================
  const reelCY = ly + lh + 62  // 卷轴中心 Y
  const reel1X = 312, reel2X = 712
  const reelR = 115

  ;[reel1X, reel2X].forEach(rx => {
    // 窗口凹陷阴影
    const wGrad = fctx.createRadialGradient(rx, reelCY, reelR-15, rx, reelCY, reelR+8)
    wGrad.addColorStop(0, 'rgba(0,0,0,0.45)')
    wGrad.addColorStop(0.7, 'rgba(0,0,0,0.55)')
    wGrad.addColorStop(1, 'rgba(0,0,0,0.15)')
    fctx.fillStyle = wGrad
    fctx.beginPath(); fctx.arc(rx, reelCY, reelR+8, 0, Math.PI*2); fctx.fill()

    // 窗口内部（磁带可见区）
    fctx.fillStyle = 'rgba(20,16,10,0.9)'
    fctx.beginPath(); fctx.arc(rx, reelCY, reelR-5, 0, Math.PI*2); fctx.fill()
  })

  // ==================== 4. 底部区域 ====================
  const bottomY = reelCY + reelR + 40
  // "杜比降噪"标识
  fctx.fillStyle = 'rgba(180,160,140,0.22)'
  fctx.font = '11px sans-serif'
  fctx.textAlign = 'center'
  fctx.fillText('DOLBY NR · STEREO', 512, bottomY + 5)

  // 底部小字
  fctx.fillStyle = 'rgba(160,140,120,0.18)'
  fctx.font = '9px sans-serif'
  fctx.fillText('TYPE I · NORMAL BIAS · 60min', 512, bottomY + 25)

  // 品牌 logo 区
  fctx.fillStyle = 'rgba(200,180,160,0.25)'
  fctx.font = 'bold 13px sans-serif'
  fctx.textAlign = 'left'
  fctx.fillText('SONY', lx + 15, bottomY + 10)

  // ==================== 构建材质 ====================
  const frontTex = new THREE.CanvasTexture(frontCV)
  frontTex.colorSpace = THREE.SRGBColorSpace

  // ---- 材质 ----
  const matBody = new THREE.MeshStandardMaterial({
    color: 0x3a3530,
    roughness: 0.65,
    metalness: 0.1,
  })
  const matFace = new THREE.MeshStandardMaterial({
    map: frontTex,
    roughness: 0.55,
    metalness: 0.05,
  })
  const matTape = new THREE.MeshStandardMaterial({
    color: 0xb8956c,
    roughness: 0.65,
    metalness: 0.02,
  })
  const matRim = new THREE.MeshStandardMaterial({
    color: 0x999999,
    roughness: 0.25,
    metalness: 0.75,
  })
  const matHub = new THREE.MeshStandardMaterial({
    color: 0xe8e4dc,
    roughness: 0.35,
    metalness: 0.08,
  })
  const matBottom = new THREE.MeshStandardMaterial({
    color: 0x252220,
    roughness: 0.35,
    metalness: 0.25,
  })

  // ---- 主体 ----
  const bodyGeo = new THREE.BoxGeometry(2.25, 1.4, 0.32)
  const body = new THREE.Mesh(bodyGeo, matBody)
  cassetteGroup.add(body)

  // ---- 正面面板（带老化纹理） ----
  const panelGeo = new THREE.PlaneGeometry(2.05, 1.22)
  const panel = new THREE.Mesh(panelGeo, matFace)
  panel.position.z = 0.165
  cassetteGroup.add(panel)

  // ---- 底部凸条 ----
  const bottomGeo = new THREE.BoxGeometry(2.25, 0.18, 0.38)
  const bottomLip = new THREE.Mesh(bottomGeo, matBottom)
  bottomLip.position.y = -0.71
  cassetteGroup.add(bottomLip)

  // ---- 两颗螺丝（旧化金属） ----
  const screwGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.02, 16)
  const screwMat = new THREE.MeshStandardMaterial({ color: 0x777777, roughness: 0.15, metalness: 0.85 })
  ;[[-0.88, 0.55, 0.175],[0.88, 0.55, 0.175]].forEach(([sx, sy, sz]) => {
    const screw = new THREE.Mesh(screwGeo, screwMat)
    screw.rotation.x = Math.PI / 2
    screw.position.set(sx, sy, sz)
    cassetteGroup.add(screw)
  })

  // ---- 卷轴（3D 几何体，覆盖在贴图黑色窗口上） ----
  const reelOffsetX = 0.46
  const reelZ = 0.175

  function makeReel() {
    const g = new THREE.Group()
    // 磁带圈
    const tapeGeo = new THREE.RingGeometry(0.06, 0.24, 72)
    const tm = new THREE.Mesh(tapeGeo, matTape)
    g.add(tm)
    // 金属外圈
    const rimGeo = new THREE.TorusGeometry(0.24, 0.014, 16, 72)
    g.add(new THREE.Mesh(rimGeo, matRim))
    // 中心轴
    const hubGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.032, 36)
    const hub = new THREE.Mesh(hubGeo, matHub)
    hub.rotation.x = Math.PI / 2
    g.add(hub)
    // 十字纹
    const crossMat = new THREE.MeshStandardMaterial({ color: 0xb0b0b0, roughness: 0.25, metalness: 0.5 })
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.012, 0.008), crossMat)
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.09, 0.008), crossMat)
    c1.position.z = 0.016; c2.position.z = 0.016
    g.add(c1); g.add(c2)
    return g
  }

  const leftReelGrp = makeReel()
  leftReelGrp.position.set(-reelOffsetX, -0.02, reelZ)
  leftReel = leftReelGrp
  cassetteGroup.add(leftReelGrp)

  const rightReelGrp = makeReel()
  rightReelGrp.position.set(reelOffsetX, -0.02, reelZ)
  rightReel = rightReelGrp
  cassetteGroup.add(rightReelGrp)

  // ---- 灰尘粒子 ----
  const dustCount = 40
  const dustGeo = new THREE.BufferGeometry()
  const dustPositions = new Float32Array(dustCount * 3)
  for (let i = 0; i < dustCount; i++) {
    dustPositions[i * 3] = (Math.random() - 0.5) * 3.0
    dustPositions[i * 3 + 1] = (Math.random() - 0.5) * 2.5
    dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 0.8 + 0.2
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3))
  const dustMat = new THREE.PointsMaterial({
    color: 0xc8b8a0,
    size: 0.015,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
  })
  const dust = new THREE.Points(dustGeo, dustMat)
  dust.name = 'dust'
  cassetteGroup.add(dust)

  // 初始旋转
  cassetteGroup.rotation.z = THREE.MathUtils.degToRad(props.rotationAngle || 0)
}

// ===== 弹出 / 推回 =====
function triggerEject() {
  if (animating.value) return
  animating.value = true
  if (ejected.value) {
    // 推回
    targetY = INSERT_Y
    ejected.value = false
    emit('inserted')
    setTimeout(() => { animating.value = false }, 600)
  } else {
    // 弹出 → 暂停音频 + 停转卷轴
    emit('pauseAudio')
    targetY = EJECT_Y
    ejected.value = true
    emit('ejected')
    setTimeout(() => { animating.value = false }, 600)
  }
}

let autoLoopTimer = null
function autoLoopTrigger() {
  if (animating.value) return
  animating.value = true
  emit('pauseAudio')
  targetY = EJECT_Y
  ejected.value = true
  emit('ejected')
  setTimeout(() => {
    if (!animating.value) return
    animating.value = false
  }, 500)
  // 推回
  autoLoopTimer = setTimeout(() => {
    targetY = INSERT_Y
    ejected.value = false
    emit('inserted')
    setTimeout(() => {
      animating.value = false
    }, 600)
  }, 1600)
}

// ===== 拖拽旋转 =====
function onDragStart(e) {
  if (!props.interactable) return
  isDragging = true
  const pos = getPos(e)
  dragStartX = pos.x
  dragStartY = pos.y
  dragStartAngle = props.rotationAngle
  emit('dragStart')
  document.body.style.userSelect = 'none'
  document.body.style.cursor = 'grabbing'

  const onMove = (ev) => onDragMove(ev)
  const onEnd = (ev) => onDragEnd(ev, onMove, onEnd)
  document.addEventListener('mousemove', onMove)
  document.addEventListener('mouseup', onEnd)
  document.addEventListener('touchmove', onMove, { passive: false })
  document.addEventListener('touchend', onEnd)
}

function onDragMove(e) {
  if (!isDragging) return
  e.preventDefault?.()
  const pos = getPos(e)
  const dx = pos.x - dragStartX
  const dy = pos.y - dragStartY
  const delta = (dx * 0.8 + dy * 0.6)
  let newAngle = dragStartAngle + delta
  newAngle = ((newAngle % 360) + 360) % 360
  // 直接更新 3D 模型旋转（无需等待 Vue 响应式更新）
  if (cassetteGroup) {
    cassetteGroup.rotation.z = (Math.PI / 180) * newAngle
  }
  emit('update:rotationAngle', newAngle)
}

function onDragEnd(_e, onMove, onEnd) {
  if (!isDragging) return
  isDragging = false
  document.body.style.userSelect = ''
  document.body.style.cursor = ''
  emit('dragEnd')
  document.removeEventListener('mousemove', onMove)
  document.removeEventListener('mouseup', onEnd)
  document.removeEventListener('touchmove', onMove)
  document.removeEventListener('touchend', onEnd)
}

function getPos(e) {
  if (e.touches?.length > 0) return { x: e.touches[0].clientX, y: e.touches[0].clientY }
  if (e.changedTouches?.length > 0) return { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY }
  return { x: e.clientX, y: e.clientY }
}

// ===== 快进/快退卷轴爆发 =====
function spinBurst(direction) {
  // direction: 1=快进(正向转), -1=快退(反向转)
  reelBoostSpeed = direction * 22
}

// ===== 从上方放入（由 SceneClassroom 的"放入"按钮调用） =====
const setInserted = () => {
  targetY = INSERT_Y
  ejected.value = false
}

// ===== 完全重置 3D 状态到初始值（由 SceneClassroom 重置按钮调用） =====
const reset3D = () => {
  targetY = EJECT_Y
  springY = EJECT_Y
  springVel = 0
  reelBoostSpeed = 0
  ejected.value = false
  animating.value = false
}

// ===== 方法暴露（供父组件调用） =====
defineExpose({
  triggerEject,
  setInserted,
  spinBurst,
  reset3D,
  get ejected() { return ejected.value },
})
</script>

<style scoped>
.cassette-3d-container {
  width: 100%;
  height: 340px;
  position: relative;
  overflow: visible;
  cursor: grab;
}
.cassette-3d-container:active {
  cursor: grabbing;
}
.cassette-3d-container canvas {
  display: block;
  border-radius: 16px;
}

.cassette-loading {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.2);
  font-size: 13px;
  letter-spacing: 1px;
  pointer-events: none;
}

/* ===== 弹出按钮 ===== */
.eject-btn {
  position: absolute;
  bottom: 8px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 10;
  background: rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.5);
  padding: 6px 22px;
  border-radius: 20px;
  font-size: 13px;
  cursor: pointer;
  letter-spacing: 1px;
  transition: all 0.3s;
  font-family: inherit;
}
.eject-btn:hover:not(:disabled) {
  background: rgba(0, 0, 0, 0.7);
  border-color: rgba(255, 215, 0, 0.15);
  color: #ffd700;
}
.eject-btn:disabled {
  opacity: 0.4;
  cursor: default;
}
.eject-btn.btn-ejected {
  border-color: rgba(78, 205, 196, 0.2);
  color: #4ecdc4;
}

@media (max-width: 480px) {
  .cassette-3d-container {
    height: 260px;
  }
  .eject-btn {
    font-size: 12px;
    padding: 5px 16px;
    bottom: 4px;
  }
}
</style>
