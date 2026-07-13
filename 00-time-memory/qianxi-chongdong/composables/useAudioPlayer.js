import { ref, computed, reactive } from 'vue'

/**
 * 全局音频播放器 - 单例模式，跨场景持续播放
 * 歌词支持：优先读取 /music/ 下的 .lrc 文件，无文件则复用内置歌词
 */

// ===== 歌单 =====
const playlist = [
  { name: '英语听力',     file: '/music/English.mp3',           emoji: '📻', year: '三年（1）班', lrc: '' },
  { name: '晴天',         file: '/music/qingtian.mp3',          emoji: '☀️', year: 'QQ空间',       lrc: '/music/qingtian.lrc' },
  { name: '不分手的恋爱', file: '/music/bufenshoudelianai.mp3', emoji: '🎵', year: 'MP3播放器',    lrc: '/music/bufenshoudelianai.lrc' },
  { name: '玫瑰花的葬礼', file: '/music/meiguihuadezengli.mp3', emoji: '🌹', year: 'MP3播放器',    lrc: '/music/meiguihuadezengli.lrc' },
  { name: '稻香',         file: '/music/daoxiang.mp3',          emoji: '🌾', year: '隐藏歌曲',     lrc: '/music/daoxiang.lrc' },
]

// ===== 歌词数据（响应式缓存） =====
const lyricsData = reactive([[], [], [], [], []])

// 标记哪些歌的歌词已加载
const lyricsLoaded = [false, false, false, false, false]
const lyricsLoading = [false, false, false, false, false]

// ===== 解析 LRC 歌词 =====
function parseLRC(text) {
  const lines = text.split('\n')
  const result = []
  for (const line of lines) {
    // 匹配 [mm:ss.xx] 或 [mm:ss] 格式
    const match = line.match(/\[(\d+):(\d+(?:\.\d+)?)\](.*)/)
    if (match) {
      const mins = parseInt(match[1])
      const secs = parseFloat(match[2])
      const time = mins * 60 + secs
      const content = match[3].trim()
      if (content) {
        result.push({ time, text: content })
      }
    }
  }
  // 按时间排序
  result.sort((a, b) => a.time - b.time)
  return result
}

// ===== 加载 LRC 歌词文件 =====
async function loadLRCFile(index) {
  if (lyricsLoaded[index] || lyricsLoading[index]) return
  lyricsLoading[index] = true
  const lrcPath = playlist[index].lrc
  if (!lrcPath) {
    lyricsLoaded[index] = true
    lyricsLoading[index] = false
    return
  }
  try {
    const resp = await fetch(lrcPath)
    if (resp.ok) {
      const text = await resp.text()
      const parsed = parseLRC(text)
      if (parsed.length > 0) {
        lyricsData[index] = parsed
      }
    }
  } catch (e) {
    console.warn(`⚠️ 歌词文件加载失败: ${lrcPath}`)
  }
  lyricsLoaded[index] = true
  lyricsLoading[index] = false
}

// ===== 过滤后的歌单（排除英语听力） =====
const filteredPlaylist = computed(() => playlist.filter(s => s.name !== '英语听力'))
const filteredIndices = computed(() => filteredPlaylist.value.map(s => playlist.indexOf(s)))

// ===== 模块级状态 =====
const currentSongIndex = ref(0)
const currentSong = computed(() => playlist[currentSongIndex.value])

const isPlaying = ref(false)
const volume = ref(0.5)
const currentTime = ref(0)
const duration = ref(0)
const progressPercent = ref(0)

const currentLyricIdx = ref(-1)
const currentLyrics = computed(() => {
  const lyrics = lyricsData[currentSongIndex.value]
  if (!lyrics || lyrics.length === 0) return { prev: '', curr: '', next: '' }
  const idx = currentLyricIdx.value
  if (idx < 0) return { prev: '', curr: '', next: lyrics[0]?.text || '' }
  return {
    prev: idx > 0 ? lyrics[idx - 1].text : '',
    curr: lyrics[idx].text,
    next: idx < lyrics.length - 1 ? lyrics[idx + 1].text : '',
  }
})

let audio = null
let duckTimer = null
let onEndedCallback = null  // 外部可覆盖 ended 行为

// ===== 可视化分析器（跨组件复用） =====
let audioCtx = null
let analyserNode = null
let sourceNode = null

// ===== 内部方法 =====
function initAudio() {
  if (audio) return
  audio = new Audio()
  audio.volume = volume.value
  audio.loop = false

  audio.addEventListener('timeupdate', () => {
    const t = audio.currentTime || 0
    currentTime.value = t
    if (duration.value > 0) {
      progressPercent.value = (t / duration.value) * 100
    }
    updateLyric(t)
  })
  audio.addEventListener('loadedmetadata', () => {
    duration.value = audio.duration || 0
  })
  audio.addEventListener('ended', () => {
    isPlaying.value = false
    if (onEndedCallback) {
      onEndedCallback()
    } else {
      nextSong()
    }
  })
  audio.addEventListener('error', () => {
    console.warn('⚠️ 音频加载失败')
  })
}

function updateLyric(t) {
  const lyrics = lyricsData[currentSongIndex.value]
  if (!lyrics || lyrics.length === 0) {
    currentLyricIdx.value = -1
    return
  }
  let idx = -1
  // 歌词提前 1 秒显示（+1 偏移）
  for (let i = lyrics.length - 1; i >= 0; i--) {
    if (t >= lyrics[i].time - 1) {
      idx = i
      break
    }
  }
  currentLyricIdx.value = idx
}

function loadSong(index) {
  if (audio) {
    audio.pause()
    audio.src = ''
  }
  currentSongIndex.value = index
  currentLyricIdx.value = -1
  // 异步加载歌词
  loadLRCFile(index)
  initAudio()
  audio.src = playlist[index].file
  audio.load()
  currentTime.value = 0
  duration.value = 0
  progressPercent.value = 0
}

// ===== 公开方法 =====
export function useAudioPlayer() {
  const playMusic = () => {
    try {
      if (!audio || !audio.src) loadSong(currentSongIndex.value)
      // 如果音频已结束，重置到开头重新播放
      if (audio.ended || (audio.duration > 0 && audio.currentTime >= audio.duration - 0.1)) {
        audio.currentTime = 0
      }
      audio.play()
      isPlaying.value = true
    } catch (e) { console.warn('播放失败:', e) }
  }

  const pauseMusic = () => {
    if (audio) { audio.pause(); isPlaying.value = false }
    // 关键：清除 duckTimer，防止定时器在暂停后恢复播放
    clearTimeout(duckTimer)
    duckTimer = null
  }

  const togglePlay = () => {
    if (isPlaying.value) pauseMusic()
    else playMusic()
  }

  const nextSong = () => {
    const ni = (currentSongIndex.value + 1) % playlist.length
    loadSong(ni)
    if (isPlaying.value || audio?.src) {
      audio.play().then(() => { isPlaying.value = true }).catch(() => {})
    }
  }

  const prevSong = () => {
    const pi = (currentSongIndex.value - 1 + playlist.length) % playlist.length
    loadSong(pi)
    if (isPlaying.value || audio?.src) {
      audio.play().then(() => { isPlaying.value = true }).catch(() => {})
    }
  }

  const playSongByIndex = (index) => {
    loadSong(index)
    audio.play().then(() => { isPlaying.value = true }).catch(() => {})
  }

  const updateVolume = () => {
    if (audio) audio.volume = volume.value
  }

  const seekTo = () => {
    if (audio && duration.value > 0) {
      audio.currentTime = (progressPercent.value / 100) * duration.value
    }
  }

  const formatTime = (seconds) => {
    if (!seconds || isNaN(seconds)) return '0:00'
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const duckMusic = (durationMs) => {
    if (isPlaying.value && audio && !audio.paused) {
      audio.pause()
      clearTimeout(duckTimer)
      duckTimer = setTimeout(() => {
        if (audio) audio.play().catch(() => {})
      }, durationMs)
    }
  }

  const playClickSound = () => {
    duckMusic(150)
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)()
      const osc = ctx.createOscillator(); const gain = ctx.createGain()
      osc.connect(gain); gain.connect(ctx.destination)
      osc.frequency.value = 800; osc.type = 'sine'
      gain.gain.setValueAtTime(0.3, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1)
      osc.start(ctx.currentTime); osc.stop(ctx.currentTime + 0.1)
    } catch (e) {}
  }

  const playUnlockSound = () => {
    duckMusic(300)
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)()
      ;[0, 0.15].forEach((delay) => {
        const osc = ctx.createOscillator(); const gain = ctx.createGain()
        osc.connect(gain); gain.connect(ctx.destination)
        osc.frequency.value = 600 + delay * 400; osc.type = 'square'
        gain.gain.setValueAtTime(0.15, ctx.currentTime + delay)
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + delay + 0.08)
        osc.start(ctx.currentTime + delay); osc.stop(ctx.currentTime + delay + 0.08)
      })
    } catch (e) {}
  }

  const resetAudio = () => {
    if (audio) { audio.pause(); audio.src = '' }
    clearTimeout(duckTimer)
    isPlaying.value = false
    currentTime.value = 0
    duration.value = 0
    progressPercent.value = 0
    currentLyricIdx.value = -1
  }

  // ===== 可视化支持 =====
  const getAudioElement = () => audio

  const getAnalyser = () => {
    if (analyserNode) return analyserNode
    if (!audio) return null
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)()
      analyserNode = audioCtx.createAnalyser()
      analyserNode.fftSize = 256
      sourceNode = audioCtx.createMediaElementSource(audio)
      sourceNode.connect(analyserNode)
      analyserNode.connect(audioCtx.destination)
    } catch (e) {
      console.warn('Analyser init 失败:', e)
      return null
    }
    return analyserNode
  }

  // ===== 允许外部接管 ended 行为（如 MP3 场景的循环播放） =====
  const setOnEnded = (fn) => { onEndedCallback = fn }
  const clearOnEnded = () => {
    onEndedCallback = () => nextSongNoEnglish()
  }

  // 在不含英语听力的歌单内循环切歌
  const nextSongNoEnglish = () => {
    const indices = filteredIndices.value
    if (indices.length === 0) return
    const cur = currentSongIndex.value
    const pos = indices.indexOf(cur)
    const nextPos = (pos + 1) % indices.length
    const ni = indices[nextPos]
    loadSong(ni)
    if (isPlaying.value || audio?.src) {
      audio.play().then(() => { isPlaying.value = true }).catch(() => {})
    }
  }

  return {
    playlist, currentSongIndex, currentSong,
    filteredPlaylist,
    isPlaying, volume, currentTime, duration, progressPercent,
    currentLyrics,
    lyricsData,
    playMusic, pauseMusic, togglePlay,
    nextSong, prevSong, playSongByIndex, nextSongNoEnglish,
    updateVolume, seekTo, formatTime,
    playClickSound, playUnlockSound, duckMusic,
    resetAudio,
    getAudioElement, getAnalyser,
    setOnEnded, clearOnEnded,
  }
}
