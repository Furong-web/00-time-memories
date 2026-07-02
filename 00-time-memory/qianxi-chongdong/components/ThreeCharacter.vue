<template>
  <div ref="canvasWrap" class="three-character-wrap">
    <div v-if="loading" class="char-loading">加载模型中...</div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

const canvasWrap = ref(null)
const loading = ref(true)

let scene, camera, renderer, upperModel, lowerModel, animFrameId
let clock = null

onMounted(async () => {
  if (typeof window === 'undefined') return

  const THREE = await import('three')
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js')

  clock = new THREE.Clock()
  const wrap = canvasWrap.value
  const W = wrap.clientWidth || 200
  const H = wrap.clientHeight || 260

  // 场景
  scene = new THREE.Scene()

  // 相机
  camera = new THREE.PerspectiveCamera(45, W / H, 0.1, 100)
  camera.position.set(0, 1.2, 3.5)
  camera.lookAt(0, 0.6, 0)

  // 灯光
  const ambient = new THREE.AmbientLight(0xffffff, 2.5)
  scene.add(ambient)
  const key = new THREE.DirectionalLight(0xffffff, 3)
  key.position.set(2, 4, 3)
  scene.add(key)
  const rim = new THREE.DirectionalLight(0xffd4a0, 2)
  rim.position.set(-2, 1, -1)
  scene.add(rim)

  // 渲染器（开启裁剪平面）
  renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
  renderer.setSize(W, H)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.localClippingEnabled = true
  wrap.appendChild(renderer.domElement)

  // 加载模型
  try {
    const loader = new GLTFLoader()
    const gltf = await loader.loadAsync('/models/character.glb')
    const orig = gltf.scene

    // 缩放适配 & 居中
    const box = new THREE.Box3().setFromObject(orig)
    const size = box.getSize(new THREE.Vector3())
    const maxDim = Math.max(size.x, size.y, size.z)
    const s = 1.8 / maxDim
    orig.scale.setScalar(s)
    const center = box.getCenter(new THREE.Vector3())
    orig.position.set(-center.x * s, -box.min.y * s, -center.z * s)

    // 计算腰部高度（从脚底往上 45% 为腰）
    const b = new THREE.Box3().setFromObject(orig)
    const waistRatio = 0.48
    const waistY = b.min.y + (b.max.y - b.min.y) * waistRatio

    // --- 上半身：裁剪掉腰部以下 ---
    upperModel = orig.clone()
    upperModel.traverse((node) => {
      if (node.isMesh) {
        node.material = node.material.clone()
        node.material.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -waistY)]
        node.material.clipShadows = true
        node.material.side = THREE.DoubleSide
        node.material.needsUpdate = true
      }
    })

    // --- 下半身：裁剪掉腰部以上 ---
    lowerModel = orig.clone()
    lowerModel.traverse((node) => {
      if (node.isMesh) {
        node.material = node.material.clone()
        node.material.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, -1, 0), waistY)]
        node.material.clipShadows = true
        node.material.side = THREE.DoubleSide
        node.material.needsUpdate = true
      }
    })

    scene.add(upperModel)
    scene.add(lowerModel)

    loading.value = false
  } catch (err) {
    console.warn('3D模型加载失败', err)
    loading.value = false
  }

  // 渲染循环：只让下半身（腿）弹跳
  const runStart = performance.now()
  const baseY = lowerModel?.position?.y ?? 0
  const animate = () => {
    animFrameId = requestAnimationFrame(animate)
    clock.getDelta()

    if (lowerModel) {
      const t = (performance.now() - runStart) * 0.001
      const speed = 10 // 步频

      // 腿部上下弹跳
      lowerModel.position.y = baseY + Math.abs(Math.sin(t * speed)) * 0.09

      // 腿部前后微摆
      lowerModel.rotation.x = Math.sin(t * speed) * 0.05
    }

    renderer.render(scene, camera)
  }
  animate()
})

onUnmounted(() => {
  cancelAnimationFrame(animFrameId)
  if (renderer) renderer.dispose()
})
</script>

<style scoped>
.three-character-wrap {
  width: 100%;
  height: 100%;
  position: relative;
  overflow: hidden;
  border-radius: 12px;
}
.three-character-wrap canvas {
  display: block;
}
.char-loading {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255,255,255,0.25);
  font-size: 11px;
  letter-spacing: 1px;
}
</style>
