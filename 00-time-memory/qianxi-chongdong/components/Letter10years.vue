<template>
  <div class="letter-container" @click.self="stage === 'letter' && (stage = 'letter')">
    <!-- 弹幕背景 -->
    <DanmakuWall
      mode="background"
      :messages="danmakuMessages"
      @open-wall="wallOpen = true"
    />

    <!-- 弹幕留言墙弹窗 -->
    <div v-if="wallOpen" class="wall-overlay" @click.self="wallOpen = false">
      <div class="wall-panel">
        <div class="wall-header">
          <span>💬 回忆留言墙</span>
          <button class="wall-close" @click="wallOpen = false">✕</button>
        </div>
        <div class="wall-tabs">
          <button :class="{ active: wallTab === 'msg' }" @click="wallTab = 'msg'">📝 留言弹幕</button>
          <button :class="{ active: wallTab === 'letter' }" @click="wallTab = 'letter'">📮 未来信</button>
        </div>
        <div class="wall-body">
          <div v-if="wallTab === 'msg'" class="wall-list">
            <div v-if="wallMessages.length === 0" class="wall-empty">还没有留言，去 QQ 空间留言板留言吧~</div>
            <div v-for="(m, i) in wallMessages" :key="i" class="wall-item msg-item">
              <span class="wall-avatar">{{ (m.user_name || '👤').slice(0, 1) }}</span>
              <div class="wall-content">
                <span class="wall-name">{{ m.user_name }}</span>
                <span class="wall-text">{{ m.message }}</span>
                <span class="wall-time">{{ formatWallTime(m.created_at) }}</span>
              </div>
            </div>
          </div>
          <div v-if="wallTab === 'letter'" class="wall-list">
            <div v-if="wallLetters.length === 0" class="wall-empty">还没有人写过信，去给十年后的自己写一封吧~</div>
            <div v-for="(l, i) in wallLetters" :key="i" class="wall-item letter-item">
              <span class="wall-avatar">📮</span>
              <div class="wall-content">
                <span class="wall-name">{{ l.user_name }} · 写给 {{ l.target_year }} 年后</span>
                <span class="wall-text letter-text">{{ l.content }}</span>
                <span class="wall-time">{{ formatWallTime(l.created_at) }}</span>
              </div>
            </div>
          </div>
        </div>
        <!-- 留言输入框 -->
        <div v-if="wallTab === 'msg'" class="wall-input-row">
          <input
            v-model="msgInput"
            class="wall-input"
            placeholder="写下你的 00 后回忆..."
            maxlength="120"
            @keyup.enter="sendMessage"
          />
          <button
            class="wall-send-btn"
            :disabled="!msgInput.trim() || msgSending"
            @click="sendMessage"
          >{{ msgSending ? '...' : '发送' }}</button>
        </div>
        <div class="wall-footer">{{ wallMessages.length }} 条留言 · {{ wallLetters.length }} 封信</div>
      </div>
    </div>

    <div class="letter-box">
      <!-- 旧信封装饰 -->
      <div class="envelope-flap"></div>

      <!-- 信件内容 -->
      <div class="paper" :class="{ 'paper-replied': stage === 'replied' }">
        <div class="paper-stain s1"></div>
        <div class="paper-stain s2"></div>
        <div class="paper-stain s3"></div>

        <!-- 来自过去的信 -->
        <div class="letter-section">
          <div class="letter-stamp">📮</div>
          <div class="letter-date">2016.06.23</div>
          <p class="handwrite">
            十年后的我：<br><br>
            你还记得吗？那年夏天，我们坐在操场上，<br>
            听着MP3，看着夕阳，聊着"以后要做什么"。<br><br>
            十年过去了，你有没有成为你想成为的人？<br>
            有没有去想去的地方？<br>
            有没有好好吃饭、好好睡觉、好好爱自己？<br><br>
            不管答案是什么，我都为你骄傲。<br>
            因为那个在操场上做梦的小孩，<br>
            从来都没有放弃过。<br><br>
            —— 十年前的你
          </p>
        </div>

        <!-- 分隔线 -->
        <div class="divider" v-if="stage !== 'letter'">
          <span class="divider-line"></span>
          <span class="divider-icon">💌</span>
          <span class="divider-line"></span>
        </div>

        <!-- 对过去的回信 -->
        <div class="reply-section" v-if="stage === 'reply'">
          <div class="reply-date">{{ today }}</div>
          <textarea 
            class="reply-textarea" 
            v-model="replyText" 
            placeholder="写点什么给十年前的自己吧……"
            rows="6"
          ></textarea>
          <button class="send-btn" @click="sendReply">✉️ 寄给过去的自己</button>
        </div>

        <!-- 对未来的写信 -->
        <div class="reply-section" v-if="stage === 'write'">
          <div v-if="showFutureGuide" class="guide-banner">
            ✅ 回信已寄出！<br>再给十年后的自己写封信吧 📮
          </div>
          <div class="reply-date write-header">📮 给十年后的自己</div>
          <textarea 
            class="reply-textarea" 
            v-model="replyText" 
            placeholder="十年后的你，还记得今天吗？写下此刻的心情、梦想和想对自己说的话……"
            rows="6"
          ></textarea>
          <button class="send-btn" @click="sendReply">✉️ 封存这封信</button>

          <!-- 查看给过去的回信（打开新页面） -->
          <button v-if="hasPastReply" class="view-past-btn" @click="openReading('past')">📨 查看给过去的回信</button>

          <button v-if="showFutureGuide" class="skip-btn write-skip" @click="skipFuture">⏭️ 下次再说</button>
        </div>

        <!-- 已回复的对话：展示所有写过的信件（支持增删查改） -->
        <div class="replied-section" v-if="stage === 'replied'">
          <!-- 回信给过去 -->
          <div class="letter-card" v-if="hasPastReply">
            <div class="letter-card-label">📨 回给十年前自己的信</div>
            <p class="handwrite reply-handwrite preview-text">{{ previewText(pastReplyText) }}</p>
            <div class="card-actions">
              <button class="action-btn view-btn" @click="openReading('past')">📖 查看信件</button>
            </div>
          </div>

          <!-- 写给未来 -->
          <div class="letter-card" v-if="hasFutureLetter">
            <div class="letter-card-label">📮 写给未来十年后的自己</div>
            <p class="handwrite reply-handwrite preview-text">{{ previewText(futureLetterText) }}</p>
            <div class="card-actions">
              <button class="action-btn view-btn" @click="openReading('future')">📖 查看信件</button>
            </div>
          </div>

          <!-- 仅跳过/未写信时显示占位 -->
          <div v-if="!hasPastReply && !hasFutureLetter" class="letter-card">
            <p class="handwrite reply-handwrite">{{ replyText || '……' }}</p>
            <div class="letter-card-date">—— {{ today }}</div>
          </div>

          <!-- 新增信件按钮（只显示未写的类型） -->
          <div class="add-letter-actions" v-if="!hasPastReply || !hasFutureLetter">
            <button v-if="!hasPastReply" class="add-letter-btn" @click="addNewLetter('past')">✍️ 给过去的自己写回信</button>
            <button v-if="!hasFutureLetter" class="add-letter-btn" @click="addNewLetter('future')">✍️ 给未来的自己写信</button>
          </div>

          <div class="dialog-bubble">
            <span class="dialog-icon">🕯️</span>
            <span class="dialog-text">时光胶囊已封存，2036 年再开启 ✨</span>
          </div>
          <button class="finish-btn" @click="finishJourney">💫 完成旅程</button>
        </div>

        <!-- 底部操作（未回复时显示） -->
        <div class="letter-footer" v-if="stage === 'letter'">
          <div class="footer-seal">💌 2026 · 已开启</div>
          <div class="footer-actions">
            <button class="reply-btn" @click="stage = 'reply'">✍️ 给过去的自己回信</button>
            <button class="reply-btn" @click="stage = 'write'">✍️ 写一封给未来的信</button>
            <button class="skip-btn" @click="skipReply">⏭️ 跳过</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 完成庆祝弹窗 -->
    <div v-if="showCelebration" class="celebration-overlay">
      <div class="celebration-content">
        <div class="celebration-stars">
          <span v-for="i in 20" :key="i" class="star" :style="{
            left: Math.random() * 100 + '%',
            top: Math.random() * 100 + '%',
            animationDelay: Math.random() * 2 + 's',
            fontSize: (10 + Math.random() * 20) + 'px'
          }">✦</span>
        </div>
        <div class="celebration-badge">🎉</div>
        <h2 class="celebration-title">回忆旅程已完成</h2>
        <p class="celebration-desc">你已找回了所有属于 00 后的青春记忆</p>
        <div class="celebration-timer">⏳ 青春存档完毕，奔赴下一山海</div>
        <div class="celebration-actions">
          <button class="celebration-btn close-btn" @click="closeCelebration">关闭</button>
          <button class="celebration-btn review-btn" @click="reviewAgain">再次回顾</button>
        </div>
      </div>
    </div>

    <!-- 信件阅读页（独立新页面，翻书动画） -->
    <transition name="book-flip">
    <div v-if="readingType" class="reading-overlay" @click.self="closeReading">
      <div class="reading-page">
        <button class="reading-close" @click="closeReading">✕</button>

        <!-- 信封装饰 -->
        <div class="reading-envelope-flap"></div>

        <div class="reading-paper">
          <div class="paper-stain s1"></div>
          <div class="paper-stain s2"></div>
          <div class="paper-stain s3"></div>

          <div class="letter-section">
            <div class="letter-stamp">{{ readingType === 'past' ? '📨' : '📮' }}</div>
            <div class="letter-date">{{ today }}</div>

            <div class="letter-card-label">
              {{ readingType === 'past' ? '📨 回给十年前自己的信' : '📮 写给未来十年后的自己' }}
            </div>

            <!-- 编辑模式 -->
            <div v-if="editingType === readingType" class="edit-mode">
              <textarea
                class="edit-textarea"
                v-model="editText"
                rows="6"
                :placeholder="readingType === 'past' ? '修改给十年前自己的信...' : '修改给未来十年后的信...'"
              ></textarea>
              <div class="edit-actions">
                <button class="action-btn save-btn" @click="saveEdit">💾 保存</button>
                <button class="action-btn cancel-btn" @click="cancelEdit">↩ 取消</button>
              </div>
            </div>

            <!-- 展示模式 -->
            <div v-else>
              <p class="handwrite reply-handwrite">{{ readingType === 'past' ? pastReplyText : futureLetterText }}</p>
              <div class="letter-card-date">—— {{ today }}</div>
            </div>
          </div>
        </div>

        <!-- 操作按钮（仅在展示模式显示） -->
        <div class="reading-actions" v-if="editingType !== readingType">
          <button class="action-btn edit-btn" @click="startEdit(readingType)">✏️ 编辑</button>
          <button class="action-btn delete-btn" @click="deleteLetter(readingType)">🗑️ 删除</button>
        </div>
      </div>
    </div>
    </transition>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import DanmakuWall from './DanmakuWall.vue'

const emit = defineEmits(['complete', 'restart', 'unlock'])

const stage = ref('letter')  // 'letter' | 'reply' | 'write' | 'replied'
const replyText = ref('')
const pastReplyText = ref('')   // 写给过去自己的回信内容
const futureLetterText = ref('') // 写给未来自己的信内容
const hasPastReply = ref(false)     // 是否已提交回信给过去
const hasFutureLetter = ref(false)  // 是否已提交写信给未来
const showFutureGuide = ref(false)  // 是否展示"再写一封未来信"引导

// ===== 信件阅读页（独立新页面） =====
const readingType = ref(null)  // 'past' | 'future' | null
const openReading = (type) => { readingType.value = type }
const closeReading = () => { readingType.value = null }

// 卡片预览文本（截断）
const previewText = (t) => {
  const s = (t || '').trim()
  if (s.length <= 40) return s
  return s.slice(0, 40) + '…'
}

const showCelebration = ref(false)
const today = new Date().toISOString().slice(0, 10).replace(/-/g, '.')

// ===== 编辑状态 =====
const editingType = ref(null)  // 'past' | 'future' | null
const editText = ref('')

const startEdit = (type) => {
  editingType.value = type
  editText.value = type === 'past' ? pastReplyText.value : futureLetterText.value
}
const saveEdit = () => {
  const trimmed = editText.value.trim()
  if (!trimmed) return
  if (editingType.value === 'past') {
    pastReplyText.value = trimmed
  } else if (editingType.value === 'future') {
    futureLetterText.value = trimmed
    replyText.value = trimmed
  }
  editingType.value = null
  editText.value = ''
}
const cancelEdit = () => {
  editingType.value = null
  editText.value = ''
}
const deleteLetter = (type) => {
  if (type === 'past') {
    pastReplyText.value = ''
    hasPastReply.value = false
  } else if (type === 'future') {
    futureLetterText.value = ''
    hasFutureLetter.value = false
  }
  // 两封都删完则回到初始状态
  if (!hasPastReply.value && !hasFutureLetter.value) {
    stage.value = 'letter'
    replyText.value = ''
  }
}

// ===== 新增信件：从 replied 直接开始写新信 =====
const addNewLetter = (type) => {
  if (type === 'past') {
    stage.value = 'reply'
  } else if (type === 'future') {
    showFutureGuide.value = false
    stage.value = 'write'
  }
}

// ===== 弹幕墙状态 =====
const wallOpen = ref(false)
const wallTab = ref('msg')
const wallMessages = ref([])
const wallLetters = ref([])
const danmakuMessages = ref([])
const msgInput = ref('')
const msgSending = ref(false)

const sendMessage = async () => {
  const text = msgInput.value.trim()
  if (!text || msgSending.value) return
  msgSending.value = true
  try {
    await $fetch('/api/messages', {
      method: 'POST',
      body: { userName: '00后回忆者', message: text }
    })
    msgInput.value = ''
    // 刷新留言并推入弹幕
    const msgRes = await $fetch('/api/messages')
    wallMessages.value = msgRes.data || []
    // 把最新留言也加入弹幕滚动
    danmakuMessages.value = msgRes.data || []
  } catch (e) {
    console.warn('发送留言失败:', e.message)
  } finally {
    msgSending.value = false
  }
}

// ===== 00 后怀旧弹幕短语池（API 无数据时轮播） =====
const FALLBACK_DANMAKU = [
  '还记得那年夏天吗 🌻',
  'MP3 里全是周杰伦 🎵',
  '五毛钱一包的辣条 🌶️',
  'QQ 空间踩一踩 ✨',
  '非主流发型杀马特 💇',
  '4399 小游戏玩一天 🎮',
  '同学录写满了祝福 📝',
  '校门口的小卖部 🏪',
  '英语听力永远听不懂 📻',
  '下课跑去操场疯跑 🏃',
  '黑板上的倒计时 ⏰',
  '偷偷传纸条被抓住 📄',
  '跳皮筋踢毽子  🦶',
  '超级女声投票 📺',
  '大头贴贴满铅笔盒 📸',
  '还珠格格看了八遍 📺',
  '吃干脆面集卡片 🃏',
  '翻花绳 东南西北 🙌',
  '玻璃弹珠 拍画片 🎯',
  '每天看动画城的日子 🐱',
  '抄歌词本 贴贴纸 📒',
  '好想再看一眼老照片 🖼️',
  '那些年 我们一起追过的女孩 💕',
  '考试前偷偷背书 📖',
  '放学路上 夕阳无限好 🌅',
]

// ===== 加载留言和信件 =====
const loadWallData = async () => {
  let apiMessages = []
  try {
    const [msgRes, letterRes] = await Promise.all([
      $fetch('/api/messages'),
      $fetch('/api/future-letters'),
    ])
    apiMessages = msgRes.data || []
    wallMessages.value = apiMessages
    wallLetters.value = letterRes.data || []
  } catch (e) {
    console.warn('加载留言/信件失败:', e.message)
  }

  // 混合 API 留言 + 随机怀旧短语（确保弹幕不重复且丰富）
  const fallback = FALLBACK_DANMAKU
    .sort(() => Math.random() - 0.5)   // 随机打乱
    .slice(0, 12)                      // 取 12 条
    .map(text => ({ message: text }))  // 转成 { message } 格式

  // API 消息不够时用怀旧短语补，够就混入一些
  const mixed = apiMessages.length >= 8
    ? [...apiMessages.sort(() => Math.random() - 0.5), ...fallback.slice(0, 6)]
    : [...apiMessages, ...fallback]

  danmakuMessages.value = mixed.sort(() => Math.random() - 0.5)
}

const formatWallTime = (t) => {
  if (!t) return ''
  const d = new Date(t)
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`
}

const sendReply = async () => {
  if (!replyText.value.trim()) return

  if (stage.value === 'reply') {
    // 给过去的回信 → 保存后引导写信给未来
    pastReplyText.value = replyText.value
    hasPastReply.value = true
    await saveFutureLetter(replyText.value)
    replyText.value = ''
    showFutureGuide.value = true
    stage.value = 'write'
  } else if (stage.value === 'write') {
    // 写给未来的信 → 保存后完成
    futureLetterText.value = replyText.value
    hasFutureLetter.value = true
    await saveFutureLetter(replyText.value)
    replyText.value = futureLetterText.value  // replied 阶段显示用
    stage.value = 'replied'
    emit('unlock')
  }
}

const saveFutureLetter = async (content) => {
  try {
    await $fetch('/api/future-letters', {
      method: 'POST',
      body: {
        userName: '00后回忆者',
        targetYear: 10,
        content: content.trim()
      }
    })
    // 刷新弹幕数据
    loadWallData()
  } catch (e) {
    console.warn('⚠️ 信件保存失败:', e.message)
  }
}

const finishJourney = () => {
  showCelebration.value = true
  setTimeout(() => emit('complete'), 2500)
}

const closeCelebration = () => {
  showCelebration.value = false
}

const skipReply = () => {
  replyText.value = '……'
  stage.value = 'replied'
  emit('unlock')
}

// 跳过写信给未来（从 write 模式退出）
const skipFuture = () => {
  replyText.value = pastReplyText.value || '……'
  stage.value = 'replied'
  emit('unlock')
}

const reviewAgain = () => {
  showCelebration.value = false
  emit('restart')
}

// ===== 重置（恢复到初始读信状态） =====
const resetPuzzle = () => {
  stage.value = 'letter'
  replyText.value = ''
  pastReplyText.value = ''
  futureLetterText.value = ''
  hasPastReply.value = false
  hasFutureLetter.value = false
  showFutureGuide.value = false
  showCelebration.value = false
  wallOpen.value = false
}
defineExpose({ resetPuzzle })

onMounted(() => {
  loadWallData()
})
</script>

<style scoped>
.letter-container {
  width: 100vw; min-height: 100vh;
  display: flex; align-items: center; justify-content: center;
  background: radial-gradient(ellipse at center, #1a120e 0%, #0a0604 100%);
  padding: 20px 20px 100px; font-family: 'PingFang SC','Microsoft YaHei',sans-serif;
  overflow-y: auto;
}

.letter-box {
  width: 100%; max-width: 520px;
  position: relative;
}

/* ===== 旧纸张 ===== */
.paper {
  background: #f5edd6;
  background-image:
    /* 纹理 */
    repeating-linear-gradient(0deg, transparent, transparent 24px, rgba(180,150,100,0.06) 24px, rgba(180,150,100,0.06) 25px),
    radial-gradient(ellipse at 20% 30%, rgba(180,140,80,0.04) 0%, transparent 50%),
    radial-gradient(ellipse at 80% 70%, rgba(160,120,60,0.03) 0%, transparent 40%);
  border-radius: 4px;
  padding: 40px 36px 32px;
  position: relative;
  box-shadow:
    0 2px 4px rgba(0,0,0,0.02),
    0 8px 24px rgba(0,0,0,0.04),
    inset 0 0 60px rgba(160,120,60,0.02);
  border: 1px solid rgba(180,150,100,0.08);
  overflow: hidden;
}

/* 纸张污渍 */
.paper-stain {
  position: absolute; border-radius: 50%; pointer-events: none;
}
.s1 {
  top: 15%; right: 10%;
  width: 80px; height: 60px;
  background: radial-gradient(ellipse, rgba(160,120,60,0.04) 0%, transparent 70%);
}
.s2 {
  bottom: 30%; left: 5%;
  width: 50px; height: 40px;
  background: radial-gradient(ellipse, rgba(140,100,50,0.03) 0%, transparent 60%);
}
.s3 {
  top: 60%; right: 20%;
  width: 30px; height: 20px;
  background: radial-gradient(ellipse, rgba(160,120,60,0.02) 0%, transparent 50%);
}

/* ===== 信件内容 ===== */
.letter-section { position: relative; z-index: 1; }
.letter-stamp {
  position: absolute; top: -20px; right: -8px;
  font-size: 32px; transform: rotate(15deg);
  opacity: 0.7;
}
.letter-date {
  font-size: 11px; color: rgba(100,80,50,0.3);
  margin-bottom: 16px; font-style: italic;
}

/* 手写字体 */
.handwrite {
  font-family: 'KaiTi', 'STKaiti', '华文楷体', '楷体', cursive;
  font-size: 16px;
  line-height: 2.2;
  color: #3a2a1a;
  letter-spacing: 0.5px;
  margin: 0;
}

/* ===== 分隔线 ===== */
.divider {
  display: flex; align-items: center; gap: 12px;
  margin: 28px 0 24px; position: relative; z-index: 1;
}
.divider-line {
  flex: 1; height: 1px;
  background: linear-gradient(90deg, transparent, rgba(160,120,60,0.15), transparent);
}
.divider-icon { font-size: 16px; animation: float 2s ease-in-out infinite; }
@keyframes float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-4px)} }

/* ===== 回复区 ===== */
.reply-section {
  position: relative; z-index: 1;
  animation: fadeUp 0.5s ease;
}
.reply-date {
  font-size: 11px; color: rgba(100,80,50,0.3);
  margin-bottom: 12px; text-align: right;
}
.write-header {
  font-size: 14px; color: #5a3a1a;
  text-align: center; margin-bottom: 16px;
  letter-spacing: 2px; font-weight: 600;
}
.reply-textarea {
  width: 100%; box-sizing: border-box;
  background: rgba(255,248,240,0.3);
  border: 1px solid rgba(160,120,60,0.08);
  border-radius: 8px;
  padding: 14px 16px;
  font-family: 'KaiTi', 'STKaiti', '华文楷体', '楷体', cursive;
  font-size: 15px; line-height: 1.8;
  color: #3a2a1a;
  outline: none; resize: none;
  transition: border-color 0.3s;
}
.reply-textarea:focus {
  border-color: rgba(160,120,60,0.15);
  background: rgba(255,248,240,0.5);
}
.reply-textarea::placeholder {
  color: rgba(100,80,50,0.2);
  font-style: italic;
}
.send-btn {
  display: block; margin: 16px auto 0;
  background: rgba(160,120,60,0.08);
  border: 1px solid rgba(160,120,60,0.12);
  color: #5a3a1a;
  padding: 10px 28px;
  border-radius: 30px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s;
  font-family: inherit;
}
.send-btn:hover {
  background: rgba(160,120,60,0.12);
  border-color: rgba(160,120,60,0.2);
}

/* ===== 已回复 ===== */
.replied-section {
  position: relative; z-index: 1;
  animation: fadeUp 0.5s ease;
}
.reply-handwrite {
  position: relative;
  padding-left: 16px;
  border-left: 2px solid rgba(160,120,60,0.08);
  color: #5a4a3a;
  font-size: 15px;
}
.dialog-bubble {
  display: flex; align-items: center; gap: 8px;
  background: rgba(160,120,60,0.04);
  border: 1px solid rgba(160,120,60,0.06);
  border-radius: 20px;
  padding: 10px 20px;
  margin: 20px 0;
  justify-content: center;
}
.dialog-icon { font-size: 20px; }
.dialog-text { font-size: 13px; color: #8a7a5a; }
.finish-btn {
  display: block; margin: 0 auto;
  background: rgba(160,120,60,0.06);
  border: 1px solid rgba(160,120,60,0.1);
  color: #5a3a1a;
  padding: 10px 32px;
  border-radius: 30px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s;
  font-family: inherit;
}
.finish-btn:hover {
  background: rgba(160,120,60,0.1);
  border-color: rgba(160,120,60,0.15);
}

/* ===== 信件卡片（已回复页展示多条信件） ===== */
.letter-card {
  background: rgba(255, 248, 240, 0.25);
  border: 1px solid rgba(160, 120, 60, 0.08);
  border-radius: 12px;
  padding: 16px 20px;
  margin-bottom: 16px;
  animation: fadeUp 0.5s ease;
}
.letter-card-label {
  font-size: 12px;
  color: rgba(120, 100, 60, 0.45);
  letter-spacing: 2px;
  margin-bottom: 10px;
  text-align: center;
  font-weight: 600;
}
.letter-card-date {
  font-size: 11px;
  color: rgba(100, 80, 50, 0.3);
  text-align: right;
  margin-top: 8px;
  font-style: italic;
}

/* ===== 卡片操作按钮（增删改） ===== */
.card-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px dashed rgba(160, 120, 60, 0.08);
}
.action-btn {
  background: none;
  border: 1px solid rgba(160, 120, 60, 0.1);
  border-radius: 20px;
  padding: 4px 14px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.25s;
  font-family: inherit;
  letter-spacing: 1px;
}
.action-btn:hover { transform: translateY(-1px); }
.edit-btn {
  color: rgba(100, 160, 200, 0.55);
  border-color: rgba(100, 160, 200, 0.12);
}
.edit-btn:hover {
  background: rgba(100, 160, 200, 0.08);
  border-color: rgba(100, 160, 200, 0.25);
  color: rgba(100, 160, 200, 0.8);
}
.delete-btn {
  color: rgba(200, 80, 80, 0.4);
  border-color: rgba(200, 80, 80, 0.08);
}
.delete-btn:hover {
  background: rgba(200, 80, 80, 0.06);
  border-color: rgba(200, 80, 80, 0.2);
  color: rgba(200, 80, 80, 0.7);
}

/* 编辑模式 */
.edit-mode {
  animation: fadeUp 0.3s ease;
}
.edit-textarea {
  width: 100%;
  box-sizing: border-box;
  background: rgba(255, 248, 240, 0.5);
  border: 1px solid rgba(160, 120, 60, 0.15);
  border-radius: 8px;
  padding: 12px 14px;
  font-family: 'KaiTi', 'STKaiti', '华文楷体', '楷体', cursive;
  font-size: 15px;
  line-height: 1.8;
  color: #3a2a1a;
  outline: none;
  resize: none;
  transition: border-color 0.3s;
}
.edit-textarea:focus {
  border-color: rgba(160, 120, 60, 0.25);
  background: rgba(255, 248, 240, 0.7);
}
.edit-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 10px;
}
.save-btn {
  color: rgba(100, 160, 100, 0.55);
  border-color: rgba(100, 160, 100, 0.12);
}
.save-btn:hover {
  background: rgba(100, 160, 100, 0.08);
  border-color: rgba(100, 160, 100, 0.25);
  color: rgba(100, 160, 100, 0.8);
}
.cancel-btn {
  color: rgba(100, 80, 50, 0.3);
  border-color: rgba(100, 80, 50, 0.08);
}
.cancel-btn:hover {
  background: rgba(100, 80, 50, 0.06);
  border-color: rgba(100, 80, 50, 0.2);
  color: rgba(100, 80, 50, 0.55);
}

/* 新增信件按钮 */
.add-letter-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 8px 0 12px;
}
.add-letter-btn {
  display: block;
  width: 100%;
  background: rgba(160, 120, 60, 0.06);
  border: 1px dashed rgba(160, 120, 60, 0.15);
  border-radius: 12px;
  padding: 10px 20px;
  font-size: 13px;
  color: #5a3a1a;
  cursor: pointer;
  transition: all 0.3s;
  font-family: inherit;
  letter-spacing: 1px;
}
.add-letter-btn:hover {
  background: rgba(160, 120, 60, 0.12);
  border-style: solid;
  border-color: rgba(160, 120, 60, 0.25);
  transform: translateY(-1px);
}

/* ===== 底部 ===== */
.letter-footer {
  text-align: center; margin-top: 24px;
  position: relative; z-index: 1;
}
.footer-actions {
  display: flex; flex-direction: column; align-items: center; gap: 10px;
}
.footer-seal {
  font-size: 12px; color: rgba(100,80,50,0.25);
  letter-spacing: 6px; margin-bottom: 16px;
}
.reply-btn {
  background: linear-gradient(135deg, rgba(200,160,100,0.12), rgba(160,120,60,0.06));
  border: 1px solid rgba(200,160,100,0.15);
  color: #5a3a1a;
  padding: 12px 28px;
  border-radius: 30px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s;
  font-family: inherit;
  letter-spacing: 1px;
}
.reply-btn:hover {
  background: linear-gradient(135deg, rgba(200,160,100,0.2), rgba(160,120,60,0.12));
  border-color: rgba(200,160,100,0.25);
  box-shadow: 0 4px 20px rgba(160,120,60,0.1);
  transform: translateY(-1px);
}
.skip-btn {
  background: transparent;
  border: none;
  color: rgba(100,80,50,0.2);
  font-size: 12px;
  cursor: pointer;
  transition: all .3s;
  font-family: inherit;
  letter-spacing: 1px;
  padding: 4px 12px;
}
.skip-btn:hover {
  color: rgba(100,80,50,0.4);
}
.write-skip {
  display: block; margin: 12px auto 0;
}

/* ===== 引导横幅 ===== */
.guide-banner {
  background: linear-gradient(135deg, rgba(200,160,100,0.1), rgba(160,120,60,0.04));
  border: 1px solid rgba(200,160,100,0.12);
  border-radius: 12px;
  padding: 12px 16px;
  margin-bottom: 20px;
  text-align: center;
  font-size: 14px;
  color: #5a3a1a;
  line-height: 1.6;
  animation: fadeUp 0.5s ease;
}

@keyframes fadeUp {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}

@media (max-width: 480px) {
  .paper { padding: 28px 20px 24px; }
  .handwrite { font-size: 14px; }
}

/* ===== 庆祝弹窗 ===== */
.celebration-overlay {
  position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
  background: rgba(10,6,4,0.85);
  backdrop-filter: blur(20px);
  display: flex; align-items: center; justify-content: center;
  z-index: 1000; animation: fadeIn .5s ease;
}
@keyframes fadeIn { from{opacity:0} to{opacity:1} }
.celebration-content {
  text-align: center; position: relative;
  animation: scaleIn .6s cubic-bezier(.34,1.56,.64,1);
}
@keyframes scaleIn { from{transform:scale(0.8);opacity:0} to{transform:scale(1);opacity:1} }
.celebration-stars {
  position: absolute; top: 0; left: 0; width: 100%; height: 100%;
  pointer-events: none;
}
.star {
  position: absolute; color: #ffd700;
  animation: twinkle 2s ease-in-out infinite;
}
@keyframes twinkle {
  0%,100% { opacity: 0.1; transform: scale(0.5); }
  50% { opacity: 1; transform: scale(1.2); }
}
.celebration-badge { font-size: 80px; margin-bottom: 16px; animation: bounce 1s cubic-bezier(.34,1.56,.64,1) infinite; }
@keyframes bounce { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-16px)} }
.celebration-title {
  font-size: 26px; font-weight: 900; color: #ffd700;
  text-shadow: 0 0 40px rgba(255,215,0,0.15);
  margin: 0 0 10px; letter-spacing: 3px;
}
.celebration-desc { font-size: 16px; color: rgba(255,255,255,0.3); margin: 0 0 20px; }
.celebration-timer { font-size: 14px; color: rgba(255,215,0,0.85); letter-spacing: 2px; }
.celebration-actions {
  display: flex; gap: 16px; justify-content: center;
  margin-top: 24px; animation: fadeUp .6s ease .3s both;
}
.celebration-btn {
  padding: 10px 32px; border-radius: 30px;
  font-size: 14px; cursor: pointer; transition: all .3s;
  font-family: inherit; letter-spacing: 1px;
  border: 1px solid;
}
.close-btn {
  background: rgba(255,255,255,0.03);
  border-color: rgba(255,255,255,0.06);
  color: rgba(255,255,255,0.4);
}
.close-btn:hover {
  background: rgba(255,255,255,0.06);
  border-color: rgba(255,255,255,0.1);
  color: rgba(255,255,255,0.6);
}
.review-btn {
  background: linear-gradient(135deg, rgba(255,215,0,0.08), rgba(255,215,0,0.02));
  border-color: rgba(255,215,0,0.12);
  color: #ffd700;
}
.review-btn:hover {
  background: rgba(255,215,0,0.12);
  border-color: rgba(255,215,0,0.2);
  box-shadow: 0 4px 30px rgba(255,215,0,0.06);
}

/* 在写未来信时查看过去回信的按钮 */
.view-past-btn {
  display: block; margin: 12px auto 0;
  background: transparent;
  border: 1px dashed rgba(160,120,60,0.18);
  color: rgba(90,58,26,0.55);
  padding: 8px 24px;
  border-radius: 30px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.3s;
  font-family: inherit;
  letter-spacing: 1px;
}
.view-past-btn:hover {
  background: rgba(160,120,60,0.06);
  border-style: solid;
  border-color: rgba(160,120,60,0.25);
  color: #5a3a1a;
}

/* 在写未来信时展示过去回信的内容 */
.past-reply-in-write {
  animation: fadeUp 0.5s ease;
  margin-top: 8px;
}
.past-reply-in-write .letter-card-label {
  text-align: center;
  font-size: 12px;
  color: rgba(120, 100, 60, 0.45);
  letter-spacing: 2px;
  margin-bottom: 10px;
  font-weight: 600;
}
.past-reply-in-write .letter-card-date {
  font-size: 11px;
  color: rgba(100, 80, 50, 0.3);
  text-align: right;
  margin-top: 8px;
  font-style: italic;
}

/* ===== 留言墙弹窗 ===== */
.wall-overlay {
  position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
  background: rgba(0,0,0,0.75); backdrop-filter: blur(12px);
  z-index: 2000; display: flex; align-items: center; justify-content: center;
  animation: fadeIn .3s ease;
}
.wall-panel {
  width: 90%; max-width: 420px; max-height: 72vh;
  background: linear-gradient(145deg, #2a1f16, #1a100a);
  border-radius: 24px; border: 1px solid rgba(255,255,255,0.06);
  display: flex; flex-direction: column; overflow: hidden;
}
.wall-header {
  display: flex; justify-content: space-between; align-items: center;
  padding: 16px 20px; border-bottom: 1px solid rgba(255,255,255,0.04);
  color: #ffd700; font-size: 16px; font-weight: 700; letter-spacing: 2px;
}
.wall-close {
  background: none; border: none; color: rgba(255,255,255,0.3);
  font-size: 20px; cursor: pointer; padding: 4px 8px;
}
.wall-tabs {
  display: flex; gap: 4px; padding: 8px 16px;
  border-bottom: 1px solid rgba(255,255,255,0.03);
}
.wall-tabs button {
  flex: 1; background: none; border: 1px solid rgba(255,255,255,0.04);
  color: rgba(255,255,255,0.2); padding: 8px; border-radius: 12px;
  font-size: 13px; cursor: pointer; transition: all .3s; font-family: inherit;
}
.wall-tabs button.active {
  color: #ffd700; border-color: rgba(255,215,0,0.15);
  background: rgba(255,215,0,0.04);
}
.wall-body {
  flex: 1; overflow-y: auto; padding: 8px 16px 16px;
}
.wall-body::-webkit-scrollbar { width: 3px; }
.wall-body::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.05); border-radius: 4px; }
.wall-list { display: flex; flex-direction: column; gap: 8px; }
.wall-empty {
  text-align: center; color: rgba(255,255,255,0.1);
  font-size: 13px; padding: 30px 0;
}
.wall-item {
  display: flex; gap: 10px; background: rgba(255,255,255,0.02);
  border-radius: 12px; padding: 10px 12px;
  border: 1px solid rgba(255,255,255,0.02);
}
.wall-avatar {
  width: 28px; height: 28px; border-radius: 50%;
  background: rgba(255,255,255,0.04); display: flex;
  align-items: center; justify-content: center; font-size: 13px; flex-shrink: 0;
}
.wall-content { display: flex; flex-direction: column; gap: 2px; flex: 1; min-width: 0; }
.wall-name { font-size: 11px; color: rgba(255,255,255,0.15); }
.wall-text {
  font-size: 13px; color: rgba(255,255,255,0.35);
  line-height: 1.5; word-break: break-all;
}
.wall-text.letter-text { font-style: italic; color: rgba(255,215,0,0.25); }
.wall-time { font-size: 10px; color: rgba(255,255,255,0.06); }
.wall-footer {
  text-align: center; font-size: 10px; color: rgba(255,255,255,0.05);
  padding: 8px; border-top: 1px solid rgba(255,255,255,0.02);
}

/* 留言输入行 */
.wall-input-row { display: flex; gap: 8px; padding: 8px 16px 12px; border-top: 1px solid rgba(255,255,255,0.03); }
.wall-input { flex: 1; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.06); border-radius: 20px; padding: 8px 14px; color: rgba(255,255,255,0.6); font-size: 13px; outline: none; transition: all .3s; font-family: inherit; }
.wall-input:focus { border-color: rgba(255,215,0,0.2); background: rgba(255,255,255,0.06); }
.wall-input::placeholder { color: rgba(255,255,255,0.1); }
.wall-send-btn { background: rgba(255,215,0,0.08); border: 1px solid rgba(255,215,0,0.15); color: #ffd700; padding: 8px 16px; border-radius: 20px; font-size: 13px; cursor: pointer; transition: all .3s; font-family: inherit; white-space: nowrap; }
.wall-send-btn:hover:not(:disabled) { background: rgba(255,215,0,0.15); border-color: rgba(255,215,0,0.3); }
.wall-send-btn:disabled { opacity: .3; cursor: not-allowed; }

/* ===== 信件阅读页（翻书动画） ===== */
.reading-overlay {
  position: fixed;
  top: 0; left: 0;
  width: 100vw; height: 100vh;
  background: rgba(10,6,4,0.9);
  backdrop-filter: blur(16px);
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  perspective: 1200px;
  overflow: hidden;
}

.reading-page {
  width: 100%;
  max-width: 520px;
  position: relative;
  margin: 0 20px;
}

.reading-close {
  position: absolute;
  top: -36px;
  right: 0;
  background: rgba(255,255,255,0.04);
  border: 1px solid rgba(255,255,255,0.08);
  color: rgba(255,255,255,0.3);
  font-size: 18px;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s;
  z-index: 2;
}
.reading-close:hover {
  background: rgba(255,255,255,0.1);
  color: rgba(255,255,255,0.6);
}

/* 信封装饰 */
.reading-envelope-flap {
  position: absolute;
  top: -8px;
  left: 50%;
  transform: translateX(-50%);
  width: 55%;
  height: 26px;
  background: linear-gradient(135deg, #e8dcc8 0%, #d4c8b0 50%, #e8dcc8 100%);
  border-radius: 4px 4px 0 0;
  z-index: 3;
  box-shadow: 0 -2px 12px rgba(0,0,0,0.15);
  clip-path: polygon(0 100%, 50% 0, 100% 100%);
}

/* 阅读页信纸（和原来 .paper 样式一致） */
.reading-paper {
  background: #f5edd6;
  background-image:
    repeating-linear-gradient(0deg, transparent, transparent 24px, rgba(180,150,100,0.06) 24px, rgba(180,150,100,0.06) 25px),
    radial-gradient(ellipse at 20% 30%, rgba(180,140,80,0.04) 0%, transparent 50%),
    radial-gradient(ellipse at 80% 70%, rgba(160,120,60,0.03) 0%, transparent 40%);
  border-radius: 4px;
  padding: 40px 36px 32px;
  position: relative;
  box-shadow:
    0 2px 4px rgba(0,0,0,0.06),
    0 12px 36px rgba(0,0,0,0.12),
    inset 0 0 60px rgba(160,120,60,0.02);
  border: 1px solid rgba(180,150,100,0.12);
  overflow: hidden;
}

/* 操作按钮 */
.reading-actions {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-top: 16px;
}

/* ===== 翻书动画 ===== */
.book-flip-enter-active {
  animation: bookFlipIn 0.55s cubic-bezier(0.4, 0, 0.2, 1);
  transform-origin: left center;
}
.book-flip-leave-active {
  animation: bookFlipOut 0.4s cubic-bezier(0.4, 0, 0.2, 1) forwards;
  transform-origin: left center;
}

@keyframes bookFlipIn {
  0% {
    transform: perspective(1200px) rotateY(-85deg);
    opacity: 0.3;
  }
  60% {
    transform: perspective(1200px) rotateY(-8deg);
    opacity: 0.85;
  }
  100% {
    transform: perspective(1200px) rotateY(0);
    opacity: 1;
  }
}

@keyframes bookFlipOut {
  0% {
    transform: perspective(1200px) rotateY(0);
    opacity: 1;
  }
  100% {
    transform: perspective(1200px) rotateY(85deg);
    opacity: 0;
  }
}
</style>
