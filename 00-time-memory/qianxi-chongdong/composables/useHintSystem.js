/**
 * 提示系统 composable
 * 卡关时消耗提示道具查看分步提示
 */
import { ref, computed } from 'vue'

const STORAGE_HINTS = 'qianxi_hint_tokens'
const STORAGE_USED = 'qianxi_hint_used'

export function useHintSystem() {
  const hintTokens = ref(3) // 初始给 3 个提示币
  const showHint = ref(false)
  const currentHintStep = ref(0)
  const usedHints = ref({}) // { sceneId: step }

  // === 加载 ===
  function load() {
    try {
      const t = localStorage.getItem(STORAGE_HINTS)
      if (t !== null) hintTokens.value = parseInt(t)
      const u = localStorage.getItem(STORAGE_USED)
      if (u) usedHints.value = JSON.parse(u)
    } catch {}
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_HINTS, String(hintTokens.value))
      localStorage.setItem(STORAGE_USED, JSON.stringify(usedHints.value))
    } catch {}
  }

  load()

  // === 提示定义 ===
  const hints = {
    // 场景0: 教室/磁带
    classroom: [
      '💡 试试用双指旋转画面，找到藏在角落的磁带',
      '💡 点击磁带机，用两根手指转动磁带轮',
      '💡 把磁带轮的指针转到 180° 位置，锁就会打开',
    ],
    // 场景1: 翻盖手机/QQ空间
    qzone: [
      '💡 点击翻盖手机的中心，把屏幕翻开',
      '💡 查看手机里的每条短信，找到隐藏的密码',
      '💡 用密码登录 QQ 空间，回忆就藏在留言板里',
    ],
    // 场景2: 电脑小游戏
    pcgame: [
      '💡 点击电脑屏幕开机，找到桌面上的游戏图标',
      '💡 注意游戏菜单里的特殊符号，那是线索',
      '💡 完成火人与水人小游戏的第二关即可解锁',
    ],
    // 场景3: MP3
    mp3: [
      '💡 点击 MP3 的播放键，听一下里面的歌曲',
      '💡 歌词里藏着关键数字，记录下来',
      '💡 把数字输入到 MP3 背面的密码盘上',
    ],
    // 场景4: 篮球/操场
    basketball: [
      '💡 在操场上四处看看，找到发光的东西',
      '💡 点击篮球架下面的阴影区域',
      '💡 把找到的碎片拼在一起，组成完整的回忆',
    ],
    // 场景5: 未来信
    letter: [
      '💡 翻看桌上的每一封信，注意日期',
      '💡 找到 2010 年 6 月的那封信，里面有一把钥匙',
      '💡 用钥匙打开抽屉，里面是你当年写给未来的信',
    ],
  }

  const hintKeys = ['classroom', 'qzone', 'pcgame', 'mp3', 'basketball', 'letter']

  function getSceneHints(sceneIndex) {
    const key = hintKeys[sceneIndex] || 'classroom'
    return hints[key] || []
  }

  function getUsedStep(sceneIndex) {
    const key = hintKeys[sceneIndex] || 'classroom'
    return usedHints.value[key] || 0
  }

  // === 使用提示 ===
  function useHint(sceneIndex) {
    const sceneHints = getSceneHints(sceneIndex)
    const used = getUsedStep(sceneIndex)

    if (hintTokens.value <= 0) {
      return { success: false, message: '提示币不足！继续探索可以获得更多' }
    }

    if (used >= sceneHints.length) {
      return { success: false, message: '已经没有更多提示了' }
    }

    hintTokens.value--
    const key = hintKeys[sceneIndex] || 'classroom'
    usedHints.value[key] = used + 1
    save()

    currentHintStep.value = used
    showHint.value = true

    return { success: true, hint: sceneHints[used], step: used + 1, total: sceneHints.length }
  }

  // 关闭提示
  function closeHint() {
    showHint.value = false
    currentHintStep.value = 0
  }

  // 获取当前提示文本
  function getCurrentHint(sceneIndex) {
    const sceneHints = getSceneHints(sceneIndex)
    const used = getUsedStep(sceneIndex)
    if (used === 0) return null
    return {
      hint: sceneHints[used - 1],
      step: used,
      total: sceneHints.length,
    }
  }

  // 增加提示币（完成场景奖励）
  function addTokens(count = 1) {
    hintTokens.value += count
    save()
  }

  const hasTokens = computed(() => hintTokens.value > 0)
  const tokens = computed(() => hintTokens.value)

  return {
    tokens,
    hasTokens,
    showHint,
    currentHintStep,
    useHint,
    closeHint,
    getCurrentHint,
    getSceneHints,
    addTokens,
    getUsedStep,
  }
}
