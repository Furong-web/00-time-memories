<template>
  <div class="basketball-pc-container">
    <div class="ambient-bg"></div>
    <div class="puzzle-wrapper">
      <!-- 标题 -->
      <div class="puzzle-header">
        <span class="puzzle-icon">💻</span>
        <h2>台式电脑 · 开机</h2>
        <span class="puzzle-sub">{{ scoredOnce ? '🎮 游戏已启动' : '打开电脑 找到当年的篮球小游戏' }}</span>
      </div>
      <!-- 电脑主体 -->
      <div class="pc-box">
        <!-- 显示器 -->
        <div class="monitor" :class="{ 'monitor-on': isPoweredOn, 'game-open': gameLaunched }">
          <div class="monitor-screen">
            <div v-if="!isPoweredOn" class="screen-off"><span>🖥️</span><span class="off-text">按下主机电源</span></div>
            <div v-else-if="!isBootComplete" class="screen-booting">
              <div class="boot-logo">🪟 Windows XP</div>
              <div class="boot-loading-bar"><div class="boot-loading-fill" :style="{ width: bootProgress + '%' }"></div></div>
              <div class="boot-text">正在启动...</div>
            </div>
            <div v-else class="screen-on">
              <div class="xp-wallpaper"></div>
              <div class="desktop-icons">
                <div class="desktop-icon"><span class="icon-box">📁</span><span class="icon-label">我的电脑</span></div>
                <div class="desktop-icon game-icon" :class="{ 'icon-clicked': gameLaunched }" @click="launchGame"><span class="icon-box">🎮</span><span class="icon-label">小游戏.exe</span></div>
              </div>
              <div v-if="gameLaunched && !winMinimized" class="game-screen-overlay">
                <div class="game-window">
                  <div class="game-titlebar"><span>🏀 操场篮球 {{ scoredOnce ? '· 投中了 ✓' : '· 游戏中' }}</span>
                    <span class="win-btns"><button class="win-btn" @click="minimizeWin">—</button><button class="win-btn" @click="toggleMaximize">{{ winMaximized ? '❐' : '□' }}</button><button class="win-btn win-close" @click="closeWin">✕</button></span></div>
                  <div class="game-content-basketball" tabindex="0" @keydown="onKeyDown" @keyup="onKeyUp">
                    <div class="court">
                      <div class="hoop"><div class="backboard"></div><div class="rim"></div><div class="net" :class="{ 'net-sway': netSway }"></div></div>
                      <div v-for="(spot, i) in spots" :key="i" class="spot-marker" :class="{ 'spot-near': nearestSpot === i && !isShooting }" :style="{ left: spot.x + 'px', bottom: spot.y + 'px' }"><span class="spot-circle">⚪</span></div>
                      <div class="ball" :class="{ 'ball-scored': scoredOnce }" :style="{ left: ballX + 'px', bottom: ballY + 'px' }"><span>🏀</span></div>
                      <div v-if="flyBall.show" class="fly-ball" :style="{ left: flyBall.x + 'px', bottom: flyBall.y + 'px', opacity: flyBall.opacity }">🏀</div>
                      <div v-if="showResult === 'score'" class="result-text score">🎉 好球！</div>
                      <div v-if="showResult === 'miss'" class="result-text miss">💪 偏了一点</div>
                    </div>
                    <div class="shoot-area">
                      <div class="power-bar"><div class="power-fill" :style="{ width: power + '%' }"></div></div>
                      <div class="power-label"><span v-if="state==='idle'">🎯 对准⚪ · 长按蓄力</span><span v-else-if="state==='charging'">🔥 {{ Math.round(power) }}%</span><span v-else>⏳</span></div>
                      <div class="shoot-btn" :class="{ charging: state==='charging' }" @mousedown="startCharge" @mouseup="release" @mouseleave="cancel" @touchstart.prevent="startCharge" @touchend="release" @touchcancel="cancel"><div class="btn-pulse"></div><span class="btn-icon">🏀</span></div>
                    </div>
                    <div class="control-hint">← → 移动 &nbsp;|&nbsp; ↑ ↓ 高低 &nbsp;|&nbsp; 长按⚪蓄力投篮</div>
                  </div>
                </div>
              </div>
              <div class="xp-taskbar">
                <div class="start-btn-wrapper">
                  <span class="start-btn" @click.stop="startMenuOpen = !startMenuOpen">🪟 开始</span>
                  <div v-if="startMenuOpen" class="start-menu" @click.stop>
                    <div class="start-menu-header"><span class="user-avatar">👤</span><span class="user-name">千禧回忆</span></div>
                    <div class="start-menu-body">
                      <div class="menu-item" @click="startMenuOpen=false"><span>🖥️</span><span>我的电脑</span></div>
                      <div class="menu-item" @click="!gameLaunched?launchGame():null"><span>🎮</span><span>操场篮球</span></div>
                      <div class="menu-divider"></div>
                      <div class="menu-item shutdown-btn" @click="shutdown"><span>🔌</span><span>关机</span></div>
                    </div>
                    <div class="start-menu-footer">🪟 Windows XP</div>
                  </div>
                </div>
                <span v-if="gameLaunched" class="task-item" :class="{ 'task-active': !winMinimized }" @click="winMinimized=false">🏀 操场篮球</span>
                <span class="task-time">{{ xpTime }}</span>
              </div>
            </div>
          </div>
          <div class="monitor-stand"></div><div class="monitor-base"></div>
        </div>
        <div class="pc-tower" @click="powerOn">
          <div class="tower-body"><div class="power-button" :class="{ 'power-on': isPoweredOn }"><span>{{ isPoweredOn ? '🟢' : '⏻' }}</span></div><div class="drive-slot">💿</div><div class="usb-ports">🔌🔌</div></div>
          <div class="tower-label">点击主机开机</div>
        </div>
      </div>
      <div v-if="scoredOnce" class="treasure-reveal-pc">
        <div class="treasure-card"><span class="treasure-emoji">📮</span><div class="treasure-info"><span class="treasure-name">📮 给未来10年的信</span><span class="treasure-year">🏆 进球数：{{ totalScore }} 个</span></div><button class="treasure-btn gold-btn" @click="goToLetter">📖 展开信件 →</button></div>
      </div>
      <div class="clue-area"><div class="clue-icon">💡</div><div class="clue-text"><span v-if="!isPoweredOn">点击 <strong>主机</strong> 开机</span><span v-else-if="!isBootComplete">⏳ 等待 Windows XP 启动……</span><span v-else-if="!gameLaunched">双击桌面 <strong>"小游戏.exe"</strong> 打开篮球游戏 🎮</span><span v-else-if="!scoredOnce">🎯 对准 <strong>⚪位点</strong>，长按蓄力到合适力度松开</span><span v-else style="color:#ffd700;">🔥 进了 {{ totalScore }} 球！继续挑战或 <strong>📖 展开信件</strong></span></div></div>
      <button class="reset-btn" @click="resetPuzzle">⟳ 重置</button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
const emit = defineEmits(['complete','unlock','goToLetter'])
const isPoweredOn=ref(false), isBootComplete=ref(false), bootProgress=ref(0), gameLaunched=ref(false), winMinimized=ref(false), winMaximized=ref(false)
const xpTime=ref('9:41'), startMenuOpen=ref(false), scoredOnce=ref(false), totalScore=ref(0), state=ref('idle'), power=ref(0), showResult=ref('')
const netSway=ref(false), isShooting=ref(false)
const flyBall=ref({show:false,x:0,y:0,opacity:1}), ballX=ref(155), ballY=ref(40)
let bootTimer=null, chargeTimer=null, resultTimer=null, flyTimer=null
const spots=[{x:80,y:50,best:.4},{x:120,y:70,best:.5},{x:160,y:60,best:.5},{x:190,y:90,best:.6},{x:210,y:120,best:.65},{x:220,y:160,best:.7},{x:240,y:110,best:.75},{x:250,y:80,best:.85},{x:270,y:95,best:.9},{x:160,y:180,best:.55}]
const nearestSpot=computed(()=>{ if(isShooting.value)return -1; let md=60,idx=-1; spots.forEach((s,i)=>{ const d=Math.hypot(ballX.value-s.x,ballY.value-s.y); if(d<md){md=d;idx=i} }); return idx })
const powerOn=()=>{ if(isPoweredOn.value||isBootComplete.value)return; isPoweredOn.value=true;if(navigator.vibrate)navigator.vibrate(20);bootProgress.value=0;let p=0;bootTimer=setInterval(()=>{ p+=Math.random()*6+2; if(p>=100){p=100;clearInterval(bootTimer);isBootComplete.value=true;if(navigator.vibrate)navigator.vibrate([30,20])}bootProgress.value=p },120) }
const launchGame=()=>{ if(!isBootComplete.value||gameLaunched.value)return; gameLaunched.value=true;if(navigator.vibrate)navigator.vibrate([20,20,20]);setTimeout(()=>document.querySelector('.game-content-basketball')?.focus(),300) }
const startCharge=()=>{ if(state.value!=='idle')return;state.value='charging';power.value=0;chargeTimer=setInterval(()=>{if(power.value<100)power.value+=2.5},30) }
const release=()=>{ if(state.value==='charging'){clearInterval(chargeTimer);shoot()} }
const cancel=()=>{ if(state.value==='charging'){clearInterval(chargeTimer);state.value='idle';power.value=0} }
const onKeyDown=(e)=>{ if(isShooting.value){e.preventDefault();return};e.preventDefault();if(showResult.value){showResult.value='';clearTimeout(resultTimer)};if(e.key==='ArrowLeft')ballX.value=Math.max(30,ballX.value-10);if(e.key==='ArrowRight')ballX.value=Math.min(300,ballX.value+10);if(e.key==='ArrowUp')ballY.value=Math.min(260,ballY.value+10);if(e.key==='ArrowDown')ballY.value=Math.max(15,ballY.value-10);if(e.key===' '&&state.value==='idle')startCharge() }
const onKeyUp=(e)=>{ if(e.key===' ')release() }
const shoot=()=>{ isShooting.value=true;state.value='shooting';const pct=power.value/100;let bd=999,bi=-1;spots.forEach((s,i)=>{ const d=Math.hypot(ballX.value-s.x,ballY.value-s.y);if(d<bd){bd=d;bi=i} });const sp=spots[bi];const hit=Math.max(1-bd/55,0)*.6+Math.max(1-Math.abs(pct-sp.best)*2,0)*.4>.45||(bd<15&&Math.max(1-bd/55,0)*.6+Math.max(1-Math.abs(pct-sp.best)*2,0)*.4>.2);playFlyArc(ballX.value+28,ballY.value+28,265,85,50+pct*80);setTimeout(()=>{ isShooting.value=false;state.value='idle';if(hit){showResult.value='score';netSway.value=true;setTimeout(()=>netSway.value=false,600);totalScore.value++;if(!scoredOnce.value){scoredOnce.value=true;emit('unlock');setTimeout(()=>emit('complete'),800)}}else showResult.value='miss';resultTimer=setTimeout(()=>showResult.value='',2000) },600) }
const playFlyArc=(fx,fy,tx,ty,h)=>{ flyBall.value.show=true;let t=0;flyTimer=setInterval(()=>{ t+=.04;if(t>=1){t=1;clearInterval(flyTimer)}flyBall.value.x=fx+(tx-fx)*t;flyBall.value.y=fy+(ty-fy)*t+h*Math.sin(t*Math.PI);flyBall.value.opacity=t>.85?1-(t-.85)/.15:1;if(t>=1)setTimeout(()=>flyBall.value.show=false,100) },16) }
const minimizeWin=()=>winMinimized.value=true;const toggleMaximize=()=>winMaximized.value=!winMaximized.value
const closeWin=()=>{ gameLaunched.value=false;winMinimized.value=false;winMaximized.value=false }
const shutdown=()=>{ startMenuOpen.value=false;isPoweredOn.value=false;isBootComplete.value=false;bootProgress.value=0;gameLaunched.value=false;scoredOnce.value=false;totalScore.value=0;resetPuzzle();if(navigator.vibrate)navigator.vibrate([50,20]) }
onMounted(()=>{ document.addEventListener('click',()=>startMenuOpen.value=false);const upd=()=>{const n=new Date();xpTime.value=n.getHours().toString().padStart(2,'0')+':'+n.getMinutes().toString().padStart(2,'0')};upd();const iv=setInterval(upd,30000);onUnmounted(()=>{document.removeEventListener('click',()=>{});clearInterval(iv)}) })
const goToLetter=()=>{emit('complete');emit('goToLetter')}
const resetPuzzle=()=>{ ballX.value=155;ballY.value=40;state.value='idle';power.value=0;showResult.value='';scoredOnce.value=false;totalScore.value=0;netSway.value=false;isShooting.value=false;flyBall.value.show=false;clearInterval(chargeTimer);clearTimeout(resultTimer);clearInterval(flyTimer) }
onUnmounted(()=>clearInterval(bootTimer))
</script>

<style scoped>
.basketball-pc-container{width:100vw;min-height:100vh;background:radial-gradient(ellipse at center,#1a120e 0%,#0a0604);display:flex;align-items:center;justify-content:center;padding:20px;font-family:'PingFang SC','Microsoft YaHei',sans-serif}
.ambient-bg{position:absolute;top:-50%;left:-50%;width:200%;height:200%;background:radial-gradient(ellipse at 30% 40%,rgba(180,140,100,.03),transparent 60%);pointer-events:none}
.puzzle-wrapper{width:100%;max-width:420px;background:linear-gradient(145deg,#2a1f16,#1a100a);border-radius:32px;padding:24px 20px 28px;box-shadow:0 30px 80px rgba(0,0,0,.8);border:1px solid rgba(255,255,255,.03);position:relative;z-index:1}
.puzzle-header{text-align:center;margin-bottom:20px;color:#c4b8a8}
.puzzle-icon{font-size:28px;display:block}
.puzzle-header h2{font-size:20px;font-weight:700;margin:4px 0;letter-spacing:4px;color:#e8ddd0}
.puzzle-sub{font-size:12px;color:rgba(255,255,255,.2);letter-spacing:2px}
.pc-box{display:flex;gap:12px;margin-bottom:16px;align-items:flex-end}
.monitor{flex:2;background:#222;border-radius:12px 12px 0 0;padding:10px 10px 0;border:2px solid #444;border-bottom:none;transition:all .5s}
.monitor.monitor-on{border-color:#555}
.monitor-screen{background:#0a0a0a;border-radius:6px;min-height:180px;display:flex;align-items:center;justify-content:center;padding:12px;position:relative;overflow:hidden}
.game-open .monitor-screen{min-height:400px}
.screen-off{display:flex;flex-direction:column;align-items:center;gap:6px;font-size:40px;color:rgba(255,255,255,.05)}
.off-text{font-size:12px;color:rgba(255,255,255,.05)}
.screen-booting{display:flex;flex-direction:column;align-items:center;gap:8px;width:100%}
.boot-logo{font-size:18px;font-weight:bold;color:rgba(255,255,255,.2);letter-spacing:2px}
.boot-loading-bar{width:80%;height:6px;background:rgba(255,255,255,.05);border-radius:4px;overflow:hidden}
.boot-loading-fill{height:100%;background:linear-gradient(90deg,#4ecdc4,#44b39f);border-radius:4px;transition:width .1s linear}
.boot-text{font-size:12px;color:rgba(255,255,255,.1)}

/* 桌面 */
.screen-on{display:flex;flex-direction:column;width:100%;min-height:170px;position:relative}
.xp-wallpaper{position:absolute;top:0;left:0;right:0;bottom:0;border-radius:4px;z-index:0;background:linear-gradient(180deg,#3b82c8 0%,#5fa3e8 25%,#87ceeb 45%,#a8d8ea 48%,#c9e4f0 50%,transparent 52%),linear-gradient(175deg,transparent 42%,#4a7c3f 44%,#5d9640 46%,transparent 54%),linear-gradient(178deg,transparent 50%,#5da34a 53%,#72b84e 56%,#88cc58 62%,#7bc94e 75%,#6ab83e 100%)}
.desktop-icons{position:relative;z-index:1;display:flex;flex-direction:column;gap:4px;padding:8px;align-items:flex-start}
.desktop-icon{display:flex;align-items:center;gap:8px;cursor:pointer;padding:4px 12px 4px 6px;border-radius:4px;transition:all .15s;width:fit-content;border:1px solid transparent}
.desktop-icon:hover{background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.15)}
.icon-box{width:32px;height:32px;display:flex;align-items:center;justify-content:center;font-size:22px;background:rgba(255,255,255,.04);border-radius:4px;flex-shrink:0}
.icon-label{font-size:11px;color:#fff;text-shadow:0 0 4px rgba(0,0,0,.8),0 0 4px rgba(0,0,0,.8),0 1px 2px rgba(0,0,0,.9),1px 0 2px rgba(0,0,0,.9);white-space:nowrap}
.game-icon:hover .icon-box{background:rgba(128,80,200,.15)}
.icon-clicked{opacity:.25;pointer-events:none}

/* 游戏窗口 */
.game-screen-overlay{position:absolute;top:0;left:0;right:0;bottom:28px;display:flex;align-items:center;justify-content:center;z-index:2;animation:fadeInW .3s ease}
@keyframes fadeInW{from{transform:scale(.9);opacity:0}to{transform:scale(1);opacity:1}}
.game-window{width:92%;max-width:340px;background:#ece9d8;border:2px solid #0055e5;border-radius:8px 8px 0 0;box-shadow:0 8px 40px rgba(0,0,0,.6);overflow:hidden}
.game-titlebar{background:linear-gradient(90deg,#0055e5,#4a8aff);color:white;font-size:11px;font-weight:600;padding:5px 8px;display:flex;justify-content:space-between;align-items:center;user-select:none}
.win-btns{font-size:11px;opacity:.7}

/* 篮球游戏区 */
.game-content-basketball{padding:0;display:flex;flex-direction:column;align-items:stretch;background:linear-gradient(180deg,#2a4a2a,#1a3a1a);position:relative;outline:none;min-height:360px;max-height:420px}
.court{flex:1;padding:18px 14px 10px;position:relative;overflow:hidden;min-height:200px}
.hoop{position:absolute;top:10px;right:18px;display:flex;flex-direction:column;align-items:center;z-index:2}
.backboard{width:64px;height:40px;background:rgba(255,255,255,.06);border:2px solid rgba(255,255,255,.08);border-radius:3px}
.rim{width:42px;height:5px;background:#ff6b6b;border-radius:3px;margin-top:-1px;box-shadow:0 2px 8px rgba(255,107,107,.15)}
.net{width:34px;height:16px;border:1.5px solid rgba(255,255,255,.03);border-top:none;border-radius:0 0 50% 50%}
.net-sway{animation:nSway .6s ease}
@keyframes nSway{0%{transform:rotate(0)}25%{transform:rotate(8deg)}50%{transform:rotate(-6deg)}75%{transform:rotate(3deg)}100%{transform:rotate(0)}}

.spot-marker{position:absolute;transform:translate(-50%,-50%);z-index:3;pointer-events:none}
.spot-circle{font-size:17px;opacity:.35;color:white;transition:all .3s;text-shadow:0 0 8px rgba(255,255,255,.08)}
.spot-near .spot-circle{opacity:.95;color:#ffd700;text-shadow:0 0 16px rgba(255,215,0,.4);transform:scale(1.3)}
.ball{position:absolute;width:48px;height:48px;font-size:48px;display:flex;align-items:center;justify-content:center;z-index:5;transition:left .08s,bottom .08s;cursor:default;user-select:none;filter:drop-shadow(0 4px 8px rgba(0,0,0,.4));transform:translate(-50%,-50%)}
.ball-scored{opacity:.4}
.fly-ball{position:absolute;font-size:36px;z-index:6;pointer-events:none;transform:translate(-50%,-50%);filter:drop-shadow(0 6px 12px rgba(0,0,0,.5))}
.result-text{position:absolute;left:50%;transform:translateX(-50%);font-size:24px;font-weight:bold;z-index:10;white-space:nowrap;animation:pIn .5s cubic-bezier(.34,1.56,.64,1);pointer-events:none}
.score{top:20%;color:#ffd700;text-shadow:0 0 30px rgba(255,215,0,.4);font-size:28px}
.miss{top:20%;color:#ff6b6b;text-shadow:0 0 16px rgba(255,107,107,.2)}
@keyframes pIn{0%{transform:translateX(-50%) scale(0);opacity:0}100%{transform:translateX(-50%) scale(1);opacity:1}}

.shoot-area{display:flex;flex-direction:column;align-items:center;gap:3px;padding:6px 0 8px;background:rgba(0,0,0,.15);border-top:1px solid rgba(255,255,255,.02)}
.power-bar{width:140px;height:3px;background:rgba(255,255,255,.08);border-radius:4px;overflow:hidden}
.power-fill{height:100%;background:linear-gradient(90deg,#4ecdc4,#ffd700,#ff6b6b);border-radius:4px;transition:width .03s linear}
.power-label{font-size:10px;color:rgba(255,255,255,.25);min-height:14px}
.shoot-btn{width:52px;height:52px;border-radius:50%;background:rgba(255,255,255,.05);border:2px solid rgba(255,255,255,.08);display:flex;align-items:center;justify-content:center;cursor:pointer;position:relative;transition:all .2s;user-select:none}
.shoot-btn:hover{border-color:rgba(255,255,255,.12)}
.shoot-btn.charging{border-color:rgba(255,215,0,.25);box-shadow:0 0 20px rgba(255,215,0,.08)}
.btn-pulse{position:absolute;width:60px;height:60px;border-radius:50%;border:2px solid rgba(255,255,255,.02);transition:all .05s linear;pointer-events:none}
.charging .btn-pulse{border-color:rgba(255,215,0,.08);animation:pulse 1s ease-in-out infinite}
@keyframes pulse{0%,100%{opacity:.3;transform:scale(1)}50%{opacity:1;transform:scale(1.08)}}
.btn-icon{font-size:22px;position:relative;z-index:1}
.control-hint{text-align:center;font-size:9px;color:rgba(255,255,255,.12);padding:3px 0 4px;letter-spacing:1px;background:rgba(0,0,0,.1)}

.win-btn{background:none;border:none;color:white;font-size:12px;cursor:pointer;padding:0 4px;opacity:.7;font-family:inherit;line-height:1;min-width:16px;text-align:center}
.win-btn:hover{opacity:1;background:rgba(255,255,255,.1)}
.win-close:hover{background:#c04040}
.task-item{cursor:pointer;font-size:10px;color:rgba(255,255,255,.65);background:rgba(255,255,255,.08);padding:2px 8px;border-radius:2px;border:1px solid rgba(255,255,255,.04)}
.task-active{background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.08)}

/* 任务栏 */
.xp-taskbar{position:absolute;bottom:0;left:0;right:0;height:28px;background:linear-gradient(180deg,#3c6db5,#2450a0 50%,#1a3d7a);display:flex;align-items:center;gap:4px;padding:0 6px;z-index:3;border-radius:0 0 4px 4px}
.start-btn-wrapper{position:relative}
.start-btn{background:linear-gradient(180deg,#4a8a30,#3a7a20);color:white;font-size:11px;font-weight:600;padding:2px 10px;border-radius:0 6px 6px 0;cursor:pointer;height:22px;display:flex;align-items:center;text-shadow:0 1px 1px rgba(0,0,0,.3);user-select:none}
.start-btn:active{opacity:.8}

/* 开始菜单 */
.start-menu{position:absolute;bottom:100%;left:0;width:200px;background:#d4d0c8;border:2px solid #0055e5;border-radius:8px 8px 0 0;box-shadow:4px -4px 20px rgba(0,0,0,.5);z-index:10;font-size:12px;overflow:hidden;animation:mSlide .15s ease-out}
@keyframes mSlide{from{transform:translateY(8px);opacity:0}to{transform:translateY(0);opacity:1}}
.start-menu-header{background:linear-gradient(180deg,#0055e5,#3a7ae0);color:white;padding:10px 12px;display:flex;align-items:center;gap:10px}
.user-avatar{font-size:28px}
.user-name{font-weight:600;font-size:14px}
.start-menu-body{padding:4px 0}
.menu-item{display:flex;align-items:center;gap:10px;padding:6px 12px;cursor:pointer;transition:all .1s;color:#1a1a1a}
.menu-item:hover{background:#3a7ae0;color:white}
.menu-item span:first-child{font-size:18px;width:24px;text-align:center}
.menu-divider{height:1px;background:#b8b4a8;margin:2px 8px}
.shutdown-btn:hover{background:#c04040;color:white}
.start-menu-footer{background:#c0bbb0;padding:4px 12px;font-size:10px;color:#666;border-top:1px solid #b0aca0}
.task-time{margin-left:auto;font-size:10px;color:rgba(255,255,255,.45);padding-right:4px}

/* 显示器支架 */
.monitor-stand{width:30%;height:6px;background:#333;margin:0 auto;border-radius:0 0 2px 2px}
.monitor-base{width:50%;height:4px;background:#2a2a2a;margin:0 auto;border-radius:0 0 4px 4px}

/* 主机 */
.pc-tower{flex:1;background:#222;border-radius:6px;padding:10px 8px 12px;border:2px solid #3a3a3a;cursor:pointer;transition:all .3s;display:flex;flex-direction:column;align-items:center;gap:4px;min-height:150px;justify-content:center}
.pc-tower:hover{border-color:rgba(255,215,0,.08)}
.tower-body{display:flex;flex-direction:column;gap:6px;align-items:center}
.power-button{width:36px;height:36px;border-radius:50%;background:rgba(255,255,255,.02);border:2px solid rgba(255,255,255,.04);display:flex;align-items:center;justify-content:center;font-size:18px;transition:all .3s}
.power-button.power-on{border-color:#4ecdc4;background:rgba(78,205,196,.04)}
.drive-slot{font-size:14px;color:rgba(255,255,255,.03)}
.usb-ports{font-size:10px;color:rgba(255,255,255,.02);letter-spacing:4px}
.tower-label{font-size:10px;color:rgba(255,255,255,.05);margin-top:4px}

/* 宝藏 */
.treasure-reveal-pc{animation:sUp .6s cubic-bezier(.34,1.56,.64,1)}
@keyframes sUp{from{transform:translateY(16px);opacity:0}to{transform:translateY(0);opacity:1}}
.treasure-card{background:linear-gradient(145deg,rgba(255,215,0,.04),rgba(255,215,0,.01));border:1px solid rgba(255,215,0,.08);border-radius:16px;padding:14px 16px;display:flex;flex-wrap:wrap;align-items:center;gap:10px}
.treasure-emoji{font-size:28px}
.treasure-info{flex:1;display:flex;flex-direction:column}
.treasure-name{font-size:15px;font-weight:600;color:#e8ddd0}
.treasure-year{font-size:11px;color:rgba(255,255,255,.2)}
.treasure-btn{background:rgba(255,215,0,.08);border:none;color:#ffd700;padding:4px 14px;border-radius:20px;font-size:12px;cursor:pointer;transition:all .3s}
.gold-btn{background:rgba(255,215,0,.04);border:1px solid rgba(255,215,0,.08)}
.gold-btn:hover{background:rgba(255,215,0,.15);border-color:rgba(255,215,0,.3)}

/* 提示 & 重置 */
.clue-area{display:flex;align-items:center;gap:12px;background:rgba(255,255,255,.02);border-radius:16px;padding:10px 16px;border:1px solid rgba(255,255,255,.02);margin-bottom:12px}
.clue-icon{font-size:16px}
.clue-text{font-size:13px;color:rgba(255,255,255,.3)}
.clue-text strong{color:#ffd700;font-weight:600}
.reset-btn{display:block;margin:4px auto 0;background:none;border:1px solid rgba(255,255,255,.03);color:rgba(255,255,255,.08);padding:6px 20px;border-radius:30px;font-size:12px;cursor:pointer;letter-spacing:2px}
.reset-btn:hover{color:rgba(255,255,255,.2);border-color:rgba(255,255,255,.06)}

@media(max-width:480px){.puzzle-wrapper{padding:16px}.puzzle-header h2{font-size:17px}.pc-box{flex-direction:column;align-items:center}.monitor{width:100%}.pc-tower{width:60%;min-height:60px;flex-direction:row}.tower-body{flex-direction:row;gap:10px}.tower-label{display:none}}
</style>
