/**
 * Hakimi Studio Shared 120Hz Pure-GPU Supervisor Engine
 * Reusable across DeepSeek Harness (dsh), Antigravity, Claude Code Companion, and Codex adapters.
 * Zero external runtime dependencies; full HMR-safe dispose().
 */

function createHakimiSupervisorCore(opts) {
  const poses = (opts && opts.poses) || {};
  const cssText = (opts && opts.cssText) || '';
  const storagePrefix = (opts && opts.storagePrefix) || 'hakimi-core';
  const getComposerEl = (opts && opts.getComposerEl) || (() => null);
  const getIsBusy = (opts && opts.getIsBusy) || (() => false);
  const onReactionChange = (opts && opts.onReactionChange) || null;
  const hostLabel = (opts && opts.hostLabel) || 'AI 工作台';

  const POSE_KEYS = ['idle', 'laptop1', 'laptop2', 'write1', 'write2', 'done', 'sleepy'];
  const IDLE_LINES = ['在呢，随时巡逻监工！', '谁敢摸鱼我就跳上去敲打 👀', '今天准备调度哪几位模型干活？'];
  const WORK_LINES = ['紧盯全场模型干活中…', '键盘敲火星子啦！', '全速监工，谁卡壳我敲谁！'];
  const SLAP_LINES = [
    (n, r) => r ? ('「' + n + '：' + r + '！啪啪两巴掌清醒点！」') : ('「' + n + ' 干这啥呀！先吃两巴掌清醒清醒！」'),
    (n) => '「' + n + ' 又出错啦？啪！啪！重来！」',
    (n) => '「就这质量也敢交差？' + n + ' 挨两巴掌好好改！」'
  ];
  const BONK_LINES = [
    (n, r) => r ? ('「喂 ' + n + '，' + r + '」') : ('「喂 ' + n + ' 别摸鱼啦！咚咚敲醒快干活！」'),
    (n) => '「' + n + ' 卡壳发呆呢？吃我两记督工敲打！」',
    (n) => '「' + n + ' 别偷懒呀，快点吐代码啦！」'
  ];
  const PRAISE_LINES = [
    (n, r) => r ? ('「' + n + ' ' + r + ' ✨」') : ('「' + n + ' 这波太丝滑了，加鸡腿！✨」'),
    (n) => '「' + n + ' 干得漂亮！哈基米给你击掌夸夸 🌟」',
    (n) => '「' + n + ' 稳准狠，不愧是主力担当！✨」'
  ];

  const COLLAPSE_KEY = storagePrefix + ':collapsed:v1';
  const ENABLED_KEY = storagePrefix + ':enabled:v1';
  const STYLE_ID = 'hakimi-core-style';

  let disposed = false;
  let styleEl = null;
  let stageEl = null;
  let spriteEl = null;
  let bodyEl = null;
  let shadowEl = null;
  let pillEl = null;
  let pillTxtEl = null;
  let sayEl = null;
  let menuEl = null;
  let fxLayer = null;
  let poseLayers = {};
  let poseObjectUrls = [];
  let activePoseKey = 'idle';
  let currentMode = 'idle';
  let animToggle = false;
  let animTimer = 0;
  let heartbeatTimer = 0;
  let sayTimer = 0;
  let sayVisible = false;
  let saySize = { w: 140, h: 32 };
  let wasBusy = false;
  let busyStartedAt = 0;
  let resizeObs = null;
  let observedComposer = null;
  let layoutRafId = 0;
  let dummyTimer = 0;
  let pendingScrollTimer = 0;
  let currentConvKey = 'default';

  const reactions = Object.create(null);
  const moodTimers = new Map();
  const handledSignals = new Set();
  let seededConvKey = '';

  const geom = {
    visible: false,
    composerLeft: 0,
    composerRight: 0,
    composerWidth: 0,
    composerTop: 0,
    winW: 1200,
    winH: 800,
    stageW: 104,
    stageH: 86,
    baseY: -9999,
    minX: 0,
    maxX: 0,
    centerX: 0,
    collapsedX: 0
  };

  const motion = {
    rafId: 0,
    lastTs: 0,
    x: 0,
    y: 0,
    hasX: false,
    hasY: false,
    targetX: 0,
    facing: 1,
    pillLeft: false,
    action: 'stand', // 'stand' | 'walk' | 'spin' | 'victory' | 'supervise'
    actionStartMs: 0,
    actionDurationMs: 0,
    hopStartMs: 0,
    nextWalkAt: 0,
    nextWorkScootAt: 0,
    reducedMotion: false,
    lastTx: -99999,
    lastTy: -99999
  };

  const sup = {
    active: false,
    kind: 'slap',
    phase: 'idle',
    phaseStartMs: 0,
    crouchDurMs: 185,
    startX: 0,
    startY: 0,
    ctrlX: 0,
    ctrlY: 0,
    landX: 0,
    landY: 0,
    targetLandX: 0,
    targetLandY: 0,
    returnX: 0,
    returnCtrlX: 0,
    returnCtrlY: 0,
    leapOutMs: 480,
    leapBackMs: 440,
    faceToBadge: -1,
    targetEl: null,
    targetMeta: null,
    reason: '',
    overridePose: '',
    hit1Done: false,
    hit2Done: false,
    puffDone: false,
    lastTrailMs: 0,
    anchorRafId: 0,
    lastAutoAt: 0
  };

  function isEnabled() {
    try { return localStorage.getItem(ENABLED_KEY) !== '0'; } catch (_) { return true; }
  }
  function setEnabled(v) {
    const on = Boolean(v);
    try { localStorage.setItem(ENABLED_KEY, on ? '1' : '0'); } catch (_) {}
    if (!on) {
      abortSupervise(true);
      if (stageEl) stageEl.style.display = 'none';
    } else {
      scheduleLayout();
    }
    if (onReactionChange) onReactionChange('__enabled__', { enabled: on });
    return on;
  }

  function loadReactions(convKey) {
    const k = String(convKey || 'default');
    if (k === currentConvKey) return;
    currentConvKey = k;
    for (const key in reactions) delete reactions[key];
    try {
      const raw = sessionStorage.getItem(storagePrefix + ':react:' + k);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') Object.assign(reactions, parsed);
      }
    } catch (_) {}
  }

  function saveReactions() {
    try {
      sessionStorage.setItem(storagePrefix + ':react:' + currentConvKey, JSON.stringify(reactions));
    } catch (_) {}
  }

  function getReaction(entryKey) {
    if (!entryKey) return { slap: 0, bonk: 0, praise: 0, mood: '' };
    return reactions[entryKey] || { slap: 0, bonk: 0, praise: 0, mood: '' };
  }

  function applyReactionToEl(chipEl, rec) {
    if (!chipEl || !chipEl.isConnected || !rec) return;
    chipEl.classList.toggle('mood-dizzy', rec.mood === 'dizzy');
    chipEl.classList.toggle('mood-sweat', rec.mood === 'sweat');
    chipEl.classList.toggle('mood-happy', rec.mood === 'happy');
    const halo = chipEl.querySelector('.hk-mb-halo');
    if (halo) {
      halo.textContent = rec.mood === 'dizzy' ? '💫' : (rec.mood === 'sweat' ? '💦' : (rec.mood === 'happy' ? '✨' : ''));
    }
    const moodEl = chipEl.querySelector('.hk-mb-mood');
    if (moodEl) {
      const bits = [];
      if (rec.slap > 0) bits.push('<span class="hk-mb-cnt">👋×' + rec.slap + '</span>');
      if (rec.bonk > 0) bits.push('<span class="hk-mb-cnt bonk">🔨×' + rec.bonk + '</span>');
      if (rec.praise > 0) bits.push('<span class="hk-mb-cnt praise">✨×' + rec.praise + '</span>');
      moodEl.innerHTML = bits.join('');
    }
  }

  function resolveLiveChip(chipEl, entryKey) {
    if (chipEl && chipEl.isConnected) return chipEl;
    if (entryKey && typeof document !== 'undefined') {
      try {
        return document.querySelector('[data-sup-key="' + CSS.escape(String(entryKey)) + '"]');
      } catch (_) {}
    }
    return null;
  }

  function recordReaction(entryKey, kind, chipEl) {
    if (!entryKey) return;
    if (!reactions[entryKey]) reactions[entryKey] = { slap: 0, bonk: 0, praise: 0, mood: '' };
    const rec = reactions[entryKey];
    if (kind === 'slap') { rec.slap += 2; rec.mood = 'dizzy'; }
    else if (kind === 'bonk') { rec.bonk += 1; rec.mood = 'sweat'; }
    else if (kind === 'praise') { rec.praise += 1; rec.mood = 'happy'; }
    saveReactions();
    if (onReactionChange) {
      onReactionChange(entryKey, Object.assign({}, rec));
    } else {
      applyReactionToEl(resolveLiveChip(chipEl, entryKey), rec);
    }
    const prev = moodTimers.get(entryKey);
    if (prev) window.clearTimeout(prev);
    moodTimers.set(entryKey, window.setTimeout(() => {
      rec.mood = '';
      saveReactions();
      if (onReactionChange) {
        onReactionChange(entryKey, Object.assign({}, rec));
      } else {
        const live = resolveLiveChip(chipEl, entryKey);
        if (live) live.classList.remove('mood-dizzy', 'mood-sweat', 'mood-happy');
      }
      moodTimers.delete(entryKey);
    }, kind === 'slap' ? 14000 : 9500));
  }

  function triggerBadgePulse(chipEl, kind, hitDir, entryKey) {
    const cls = kind === 'slap' ? 'hk-mb-slap-hit' : (kind === 'bonk' ? 'hk-mb-bonk-hit' : 'hk-mb-praise-hit');
    const applyPulse = () => {
      const el = resolveLiveChip(chipEl, entryKey);
      if (!el) return;
      el.style.setProperty('--hit-dir', String(hitDir || 1));
      el.classList.remove('hk-mb-alert', 'hk-mb-slap-hit', 'hk-mb-bonk-hit', 'hk-mb-praise-hit');
      window.requestAnimationFrame(() => {
        const live = resolveLiveChip(el, entryKey);
        if (!live) return;
        live.classList.add(cls);
        window.setTimeout(() => {
          const cur = resolveLiveChip(live, entryKey);
          if (cur) cur.classList.remove(cls);
        }, 520);
      });
    };
    applyPulse();
  }

  function spawnFx(cls, vars, text, lifeMs) {
    if (motion.reducedMotion || !fxLayer) return;
    const el = document.createElement('div');
    el.className = cls;
    if (text) el.textContent = text;
    if (vars) { for (const k in vars) el.style.setProperty(k, vars[k]); }
    fxLayer.appendChild(el);
    window.setTimeout(() => { try { el.remove(); } catch (_) {} }, lifeMs || 700);
  }
  function spawnTrail(cx, cy, kind) { spawnFx('hk-fx-trail ' + (kind || ''), { '--tx': Math.round(cx) + 'px', '--ty': Math.round(cy) + 'px' }, '', 460); }
  function spawnRing(cx, cy, kind) { spawnFx('hk-fx-ring ' + (kind || ''), { '--tx': Math.round(cx) + 'px', '--ty': Math.round(cy) + 'px' }, '', 480); }
  function spawnStamp(cx, cy, kind, txt, rot) { spawnFx('hk-fx-stamp ' + (kind || ''), { '--tx': Math.round(cx - 26) + 'px', '--ty': Math.round(cy - 18) + 'px', '--rot': (rot || -10) + 'deg' }, txt, 860); }
  function spawnPaw(cx, cy, emoji, dir) { spawnFx('hk-fx-paw', { '--tx': Math.round(cx - 12) + 'px', '--ty': Math.round(cy - 14) + 'px', '--dir': String(dir || 1) }, emoji, 400); }

  function updateSayPos() {
    if (!sayEl || !sayVisible || !geom.visible) return;
    const cx = motion.x + geom.stageW * 0.5;
    const cy = motion.hasY ? motion.y : geom.baseY;
    const left = Math.max(8, Math.min(geom.winW - saySize.w - 8, cx - saySize.w * 0.5));
    let top = cy - saySize.h - 6;
    if (top < 42) top = cy + geom.stageH + 6;
    sayEl.style.transform = 'translate3d(' + Math.round(left) + 'px,' + Math.round(top) + 'px,0)';
  }

  function say(text, ms) {
    if (!sayEl || !stageEl || disposed) return;
    sayEl.textContent = text;
    sayEl.style.display = 'block';
    sayVisible = true;
    saySize.w = sayEl.offsetWidth || 140;
    saySize.h = sayEl.offsetHeight || 32;
    updateSayPos();
    window.clearTimeout(sayTimer);
    sayTimer = window.setTimeout(() => {
      sayVisible = false;
      if (sayEl) sayEl.style.display = 'none';
    }, ms || 2800);
  }

  function pickLine(kind, name, reason) {
    const pool = kind === 'slap' ? SLAP_LINES : (kind === 'bonk' ? BONK_LINES : PRAISE_LINES);
    const fn = reason ? pool[0] : pool[Math.floor(Math.random() * pool.length)];
    return fn(name || '模型', reason || '');
  }

  function applyPose() {
    if (!spriteEl) return;
    let key = 'idle';
    if (sup.active && sup.overridePose) key = sup.overridePose;
    else if (currentMode === 'laptop') key = animToggle ? 'laptop2' : 'laptop1';
    else if (currentMode === 'write') key = animToggle ? 'write2' : 'write1';
    else if (currentMode === 'done') key = 'done';
    else if (currentMode === 'sleepy') key = 'sleepy';
    if (!poseLayers[key]) key = 'idle';
    if (key !== activePoseKey) {
      if (poseLayers[activePoseKey]) poseLayers[activePoseKey].classList.remove('active');
      if (poseLayers[key]) poseLayers[key].classList.add('active');
      activePoseKey = key;
    }
  }

  function setMode(nextMode, label) {
    if (currentMode !== nextMode) {
      currentMode = nextMode;
      animToggle = false;
      window.clearInterval(animTimer);
      animTimer = 0;
      if (!document.hidden && (nextMode === 'laptop' || nextMode === 'write')) {
        animTimer = window.setInterval(() => {
          if (document.hidden || disposed) return;
          animToggle = !animToggle;
          applyPose();
        }, nextMode === 'laptop' ? 140 : 170);
      }
      applyPose();
    }
    const working = nextMode === 'laptop' || nextMode === 'write';
    if (pillEl && pillTxtEl) {
      if (working) {
        pillTxtEl.textContent = label || '监工冲刺中…';
        pillEl.classList.add('show');
      } else {
        pillEl.classList.remove('show');
      }
    }
    startLoop();
  }

  function applyStagePos(xPx, yPx) {
    const rx = Math.round(xPx * 2) / 2;
    const ry = Math.round(yPx * 2) / 2;
    if (motion.lastTx !== rx || motion.lastTy !== ry) {
      motion.lastTx = rx;
      motion.lastTy = ry;
      stageEl.style.transform = 'translate3d(' + rx + 'px,' + ry + 'px,0)';
    }
    if (pillEl && geom.composerWidth > 0) {
      const ratio = (rx + geom.stageW * 0.5 - geom.composerLeft) / geom.composerWidth;
      if (!motion.pillLeft && ratio > 0.60) { motion.pillLeft = true; pillEl.classList.add('pill-left'); }
      else if (motion.pillLeft && ratio < 0.54) { motion.pillLeft = false; pillEl.classList.remove('pill-left'); }
    }
    if (sayVisible) updateSayPos();
  }

  function computeLanding(badgeEl) {
    if (!badgeEl || !badgeEl.isConnected) return null;
    const r = badgeEl.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return null;
    const winW = window.innerWidth;
    const rightSpace = winW - r.right;
    let landX, faceToBadge;
    if (rightSpace >= geom.stageW + 14) {
      landX = r.right - 10;
      faceToBadge = -1;
    } else {
      landX = Math.max(10, r.left - geom.stageW + 10);
      faceToBadge = 1;
    }
    landX = Math.max(8, Math.min(winW - geom.stageW - 8, landX));
    const maxLandY = geom.visible ? Math.max(56, geom.baseY - 8) : (window.innerHeight - geom.stageH - 110);
    const landY = Math.max(46, Math.min(maxLandY, r.bottom - geom.stageH + 14));
    return { landX, landY, faceToBadge, rect: r };
  }

  function refreshSupAnchor() {
    sup.anchorRafId = 0;
    if (!sup.active) return;
    const live = resolveLiveChip(sup.targetEl, sup.targetMeta && sup.targetMeta.id);
    if (!live) return;
    sup.targetEl = live;
    const pos = computeLanding(live);
    if (!pos) return;
    sup.targetLandX = pos.landX;
    sup.targetLandY = pos.landY;
    sup.faceToBadge = pos.faceToBadge;
  }

  function startReturn(ts) {
    sup.phase = 'crouch_back';
    sup.phaseStartMs = ts;
    sup.overridePose = 'idle';
    applyPose();
    const rx = Math.max(geom.minX, Math.min(geom.maxX, sup.landX));
    sup.returnX = rx;
    const dist = Math.hypot(rx - sup.landX, geom.baseY - sup.landY);
    sup.leapBackMs = Math.round(Math.max(380, Math.min(580, 290 + dist * 0.38)));
    sup.returnCtrlX = (sup.landX + rx) * 0.5;
    sup.returnCtrlY = Math.min(sup.landY, geom.baseY) - Math.max(52, Math.min(150, dist * 0.25));
  }

  function abortSupervise(snapToComposer) {
    if (pendingScrollTimer) { window.clearTimeout(pendingScrollTimer); pendingScrollTimer = 0; }
    if (sup.anchorRafId) { window.cancelAnimationFrame(sup.anchorRafId); sup.anchorRafId = 0; }
    const wasActive = sup.active;
    sup.active = false;
    sup.phase = 'idle';
    sup.overridePose = '';
    sup.targetEl = null;
    if (stageEl) stageEl.classList.remove('supervising', 'sup-angry', 'sup-bonk', 'sup-praise');
    if (wasActive && motion.action === 'supervise') {
      motion.action = 'stand';
      if (snapToComposer && geom.visible) {
        motion.x = Math.max(geom.minX, Math.min(geom.maxX, motion.x));
        motion.y = geom.baseY;
        motion.hasY = true;
        applyStagePos(motion.x, geom.baseY);
      }
      applyPose();
      startLoop();
    }
  }

  function superviseElement(badgeEl, meta, kind, callOpts) {
    const manual = Boolean(callOpts && callOpts.manual);
    const reason = (callOpts && callOpts.reason) || '';
    if (disposed || !stageEl || !bodyEl) return false;
    if (!manual && !isEnabled()) return false;
    if (!geom.visible) layoutNow();
    if (!geom.visible) return false;
    if (!manual && stageEl.classList.contains('collapsed')) return false;

    if (manual && stageEl.classList.contains('collapsed')) {
      stageEl.classList.remove('collapsed');
      try { localStorage.setItem(COLLAPSE_KEY, '0'); } catch (_) {}
      layoutNow();
    }

    const entryKey = (badgeEl && badgeEl.dataset && badgeEl.dataset.supKey) || (meta && meta.id) || 'latest';
    badgeEl = resolveLiveChip(badgeEl, entryKey);
    if (!badgeEl) return false;
    const r = badgeEl.getBoundingClientRect();
    const minY = 54;
    const maxY = Math.max(140, geom.composerTop - 16);
    if (r.top < minY || r.bottom > maxY) {
      if (!manual) return false;
      try { badgeEl.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {}
      window.clearTimeout(pendingScrollTimer);
      pendingScrollTimer = window.setTimeout(() => {
        pendingScrollTimer = 0;
        superviseElement(resolveLiveChip(badgeEl, entryKey), meta, kind, { manual: true, reason, scrolledOnce: true });
      }, callOpts && callOpts.scrolledOnce ? 80 : 280);
      return true;
    }

    const modelName = (meta && (meta.shortName || meta.label || meta.model)) || 'AI 模型';
    if (motion.reducedMotion) {
      recordReaction(entryKey, kind, badgeEl);
      triggerBadgePulse(badgeEl, kind, 1, entryKey);
      say(pickLine(kind, modelName, reason), 3000);
      return true;
    }

    const landing = computeLanding(badgeEl);
    if (!landing) return false;

    const wasChain = sup.active;
    const startX = motion.x;
    const startY = wasChain ? motion.y : geom.baseY;
    const dist = Math.hypot(landing.landX - startX, landing.landY - startY);

    sup.active = true;
    sup.kind = kind || 'slap';
    sup.phase = 'crouch';
    sup.crouchDurMs = wasChain ? 95 : 185;
    sup.phaseStartMs = performance.now();
    sup.startX = startX;
    sup.startY = startY;
    sup.landX = landing.landX;
    sup.landY = landing.landY;
    sup.targetLandX = landing.landX;
    sup.targetLandY = landing.landY;
    sup.ctrlX = (startX + landing.landX) * 0.5 + (landing.landX - startX) * 0.06;
    sup.ctrlY = Math.min(startY, landing.landY) - Math.max(58, Math.min(185, dist * 0.28 + Math.abs(startY - landing.landY) * 0.24));
    sup.leapOutMs = Math.round(Math.max(380, Math.min(640, 300 + dist * 0.42)));
    sup.leapBackMs = Math.round(Math.max(390, Math.min(600, 300 + dist * 0.40)));
    sup.faceToBadge = landing.faceToBadge;
    sup.targetEl = badgeEl;
    sup.targetMeta = { id: entryKey, shortName: modelName };
    sup.reason = reason;
    sup.hit1Done = false;
    sup.hit2Done = false;
    sup.puffDone = false;
    sup.lastTrailMs = 0;
    sup.overridePose = 'idle';
    if (!manual) sup.lastAutoAt = Date.now();

    motion.action = 'supervise';
    motion.y = startY;
    motion.hasY = true;
    motion.facing = landing.landX >= startX ? 1 : -1;

    stageEl.classList.add('supervising');
    stageEl.classList.remove('sup-angry', 'sup-bonk', 'sup-praise');
    stageEl.classList.add(sup.kind === 'slap' ? 'sup-angry' : (sup.kind === 'bonk' ? 'sup-bonk' : 'sup-praise'));
    applyPose();
    startLoop();
    return true;
  }

  function stepSupervise(ts, dt) {
    if (!sup.active) return false;
    const easeInOutCubic = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    const easeOutQuad = (x) => 1 - (1 - x) * (1 - x);
    const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);
    const clampV = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

    const k = Math.min(1, dt * 14);
    sup.landX += (sup.targetLandX - sup.landX) * k;
    sup.landY += (sup.targetLandY - sup.landY) * k;

    const elapsed = ts - sup.phaseStartMs;
    let bodyY = 0, rotDeg = 0, sx = 1, sy = 1, displayFacing = motion.facing;
    let shadowScale = 1, shadowOpacity = 0.85, offsetX = 0;

    if (sup.phase === 'crouch') {
      const p = clampV(elapsed / (sup.crouchDurMs || 185), 0, 1);
      const sq = Math.sin(p * Math.PI * 0.85);
      displayFacing = sup.landX >= sup.startX ? 1 : -1;
      motion.facing = displayFacing;
      motion.x = sup.startX;
      motion.y = sup.startY;
      sx = 1 + sq * 0.16; sy = 1 - sq * 0.20; bodyY = sq * 7.5; rotDeg = -displayFacing * sq * 8.5; shadowScale = 1 + sq * 0.14;
      if (p >= 0.90 && !sup.puffDone) {
        sup.puffDone = true;
        spawnRing(motion.x + geom.stageW * 0.5, motion.y + geom.stageH - 12, 'puff');
      }
      if (p >= 1) { sup.phase = 'leap_out'; sup.phaseStartMs = ts; sup.overridePose = 'done'; applyPose(); }
    } else if (sup.phase === 'leap_out') {
      const p = clampV(elapsed / sup.leapOutMs, 0, 1);
      const u = easeInOutCubic(p) * 0.64 + easeOutQuad(p) * 0.36;
      const inv = 1 - u;
      motion.x = inv * inv * sup.startX + 2 * inv * u * sup.ctrlX + u * u * sup.landX;
      motion.y = inv * inv * sup.startY + 2 * inv * u * sup.ctrlY + u * u * sup.landY;
      const vx = 2 * inv * (sup.ctrlX - sup.startX) + 2 * u * (sup.landX - sup.ctrlX);
      const vy = 2 * inv * (sup.ctrlY - sup.startY) + 2 * u * (sup.landY - sup.ctrlY);
      displayFacing = p > 0.84 ? sup.faceToBadge : (vx >= 0 ? 1 : -1);
      motion.facing = displayFacing;
      rotDeg = clampV((vy / Math.max(120, Math.hypot(vx, vy))) * 18 * displayFacing, -17, 17);
      if (p < 0.25) { const tp = p / 0.25; sx = 1 - Math.sin(tp * Math.PI) * 0.12; sy = 1 + Math.sin(tp * Math.PI) * 0.15; }
      else if (p > 0.78) { const lp = (p - 0.78) / 0.22; sx = 1 - lp * 0.06; sy = 1 + lp * 0.08; }
      else { sx = 1.03; sy = 0.97; }
      const air = Math.sin(p * Math.PI);
      shadowScale = Math.max(0.32, 1 - air * 0.62); shadowOpacity = Math.max(0.10, 0.82 - air * 0.72);
      if (ts - sup.lastTrailMs >= 72 && p > 0.08 && p < 0.90) {
        sup.lastTrailMs = ts;
        spawnTrail(motion.x + geom.stageW * 0.5, motion.y + geom.stageH * 0.62, sup.kind);
      }
      if (p >= 1) {
        sup.phase = 'land_in'; sup.phaseStartMs = ts; sup.overridePose = 'idle'; applyPose();
        if (sup.targetEl && sup.targetEl.isConnected) sup.targetEl.classList.add('hk-mb-alert');
        spawnRing(motion.x + geom.stageW * 0.5, motion.y + geom.stageH - 12, 'puff');
      }
    } else if (sup.phase === 'land_in') {
      const p = clampV(elapsed / 155, 0, 1);
      const c = Math.sin(p * Math.PI);
      motion.x = sup.landX; motion.y = sup.landY; displayFacing = sup.faceToBadge; motion.facing = displayFacing;
      sx = 1 + c * 0.15; sy = 1 - c * 0.16; bodyY = c * 5.2; shadowScale = 1 + c * 0.12;
      if (p >= 1) {
        sup.phase = 'act'; sup.phaseStartMs = ts;
        if (sup.targetEl && sup.targetEl.isConnected) sup.targetEl.classList.remove('hk-mb-alert');
      }
    } else if (sup.phase === 'act') {
      const kind = sup.kind;
      const face = sup.faceToBadge;
      displayFacing = face; motion.facing = face;
      motion.x = sup.landX; motion.y = sup.landY;
      const tSec = elapsed / 1000;
      const hitX = motion.x + (face > 0 ? geom.stageW - 6 : 6);
      const hitY = motion.y + geom.stageH * 0.58;
      const meta = sup.targetMeta || {};

      if (kind === 'slap') {
        if (tSec < 0.22) { const p = easeOutQuad(tSec / 0.22); offsetX = -face * p * 10; rotDeg = -face * p * 20; sx = 1 - p * 0.06; sy = 1 + p * 0.07; }
        else if (tSec < 0.36) {
          const p = easeOutCubic((tSec - 0.22) / 0.14);
          offsetX = -face * 10 + face * p * 29; rotDeg = -face * 20 + face * p * 43; sx = 0.94 + p * 0.22; sy = 1.07 - p * 0.18;
          if (sup.overridePose !== 'done') { sup.overridePose = 'done'; applyPose(); }
          if (p >= 0.45 && !sup.hit1Done) {
            sup.hit1Done = true;
            spawnRing(hitX, hitY, 'slap'); spawnPaw(hitX, hitY, '🐾', face); spawnStamp(hitX, hitY - 12, 'slap', '啪！', face > 0 ? -12 : 12);
            triggerBadgePulse(sup.targetEl, 'slap', face, meta.id);
            say(pickLine('slap', meta.shortName, sup.reason), 3200);
          }
        } else if (tSec < 0.62) {
          const p = (tSec - 0.36) / 0.26;
          offsetX = face * 19 * (1 - easeOutCubic(p)); rotDeg = face * 23 * (1 - easeOutCubic(p)); bodyY = -Math.sin(p * Math.PI) * 7.5;
          if (p > 0.4 && sup.overridePose !== 'idle') { sup.overridePose = 'idle'; applyPose(); }
        } else if (tSec < 0.82) {
          const p = easeOutQuad((tSec - 0.62) / 0.20); offsetX = -face * p * 12; rotDeg = -face * p * 25; sx = 1 - p * 0.07; sy = 1 + p * 0.08;
        } else if (tSec < 0.96) {
          const p = easeOutCubic((tSec - 0.82) / 0.14);
          offsetX = -face * 12 + face * p * 34; rotDeg = -face * 25 + face * p * 51; sx = 0.93 + p * 0.26; sy = 1.08 - p * 0.21;
          if (sup.overridePose !== 'done') { sup.overridePose = 'done'; applyPose(); }
          if (p >= 0.45 && !sup.hit2Done) {
            sup.hit2Done = true;
            spawnRing(hitX, hitY, 'slap'); spawnRing(hitX + face * 4, hitY - 4, 'slap'); spawnPaw(hitX, hitY - 3, '🐾', face);
            spawnStamp(hitX, hitY - 22, 'slap', '啪！×2', face > 0 ? 11 : -11);
            triggerBadgePulse(sup.targetEl, 'slap', face, meta.id);
            recordReaction(meta.id, 'slap', sup.targetEl);
          }
        } else if (tSec < 1.62) {
          const p = (tSec - 0.96) / 0.66;
          offsetX = face * 22 * Math.max(0, 1 - p * 3.2);
          bodyY = -Math.abs(Math.sin(p * Math.PI * 3)) * 5.5;
          rotDeg = -face * 5 + Math.sin(p * Math.PI * 3) * 4;
          if (p > 0.25 && sup.overridePose !== 'idle') { sup.overridePose = 'idle'; applyPose(); }
        } else { startReturn(ts); }
      } else if (kind === 'bonk') {
        if (tSec < 0.26) { const p = tSec / 0.26; bodyY = -Math.sin(p * Math.PI * 0.5) * 20; rotDeg = -face * p * 12; sx = 0.94; sy = 1.08; if (sup.overridePose !== 'done') { sup.overridePose = 'done'; applyPose(); } }
        else if (tSec < 0.42) {
          const p = easeOutCubic((tSec - 0.26) / 0.16); bodyY = -20 + p * 25; offsetX = face * p * 11; rotDeg = -face * 12 + face * p * 31; sx = 0.94 + p * 0.18; sy = 1.08 - p * 0.20;
          if (p >= 0.55 && !sup.hit1Done) {
            sup.hit1Done = true;
            spawnRing(hitX, hitY - 4, 'bonk'); spawnPaw(hitX, hitY - 12, '🔨', face); spawnStamp(hitX, hitY - 18, 'bonk', '咚！', -8);
            triggerBadgePulse(sup.targetEl, 'bonk', face, meta.id);
            say(pickLine('bonk', meta.shortName, sup.reason), 3200);
          }
        } else if (tSec < 0.72) {
          const p = (tSec - 0.42) / 0.30; bodyY = 5 - Math.sin(p * Math.PI * 0.65) * 24; offsetX = face * 11 * (1 - p); rotDeg = face * 19 * (1 - p) - face * p * 10;
        } else if (tSec < 0.88) {
          const p = easeOutCubic((tSec - 0.72) / 0.16); bodyY = -19 + p * 24; offsetX = face * p * 13; rotDeg = -face * 10 + face * p * 30; sx = 0.93 + p * 0.20; sy = 1.09 - p * 0.22;
          if (p >= 0.55 && !sup.hit2Done) {
            sup.hit2Done = true;
            spawnRing(hitX, hitY - 4, 'bonk'); spawnPaw(hitX, hitY - 14, '🔨', face); spawnStamp(hitX, hitY - 24, 'bonk', '咚咚！快干活', 9);
            triggerBadgePulse(sup.targetEl, 'bonk', face, meta.id);
            recordReaction(meta.id, 'bonk', sup.targetEl);
          }
        } else if (tSec < 1.50) {
          const p = (tSec - 0.88) / 0.62; offsetX = face * 13 * Math.max(0, 1 - p * 2.8); bodyY = -Math.abs(Math.sin(p * Math.PI * 4)) * 4.5; rotDeg = Math.sin(p * Math.PI * 4) * 5;
          if (p > 0.2 && sup.overridePose !== 'idle') { sup.overridePose = 'idle'; applyPose(); }
        } else { startReturn(ts); }
      } else {
        if (sup.overridePose !== 'done') { sup.overridePose = 'done'; applyPose(); }
        if (tSec < 0.72) {
          const p = tSec / 0.72; bodyY = -Math.sin(p * Math.PI) * 22; rotDeg = easeOutCubic(p) * 360 * face; const pop = 1 + Math.sin(p * Math.PI) * 0.12; sx = pop; sy = pop;
          if (p >= 0.42 && !sup.hit1Done) {
            sup.hit1Done = true;
            spawnRing(hitX, hitY, 'praise'); spawnStamp(hitX, hitY - 16, 'praise', '✨ 干得漂亮！', -6);
            triggerBadgePulse(sup.targetEl, 'praise', face, meta.id);
            recordReaction(meta.id, 'praise', sup.targetEl);
            say(pickLine('praise', meta.shortName, sup.reason), 3000);
          }
        } else if (tSec < 1.40) {
          const p = (tSec - 0.72) / 0.68; const hop = Math.abs(Math.sin(p * Math.PI * 3)); bodyY = -hop * 9; rotDeg = Math.sin(p * Math.PI * 3) * 9; sx = 1 + (1 - hop) * 0.05; sy = 1 - (1 - hop) * 0.04;
        } else { startReturn(ts); }
      }
    } else if (sup.phase === 'crouch_back') {
      const p = clampV(elapsed / 135, 0, 1); const sq = Math.sin(p * Math.PI * 0.85);
      displayFacing = sup.returnX >= sup.landX ? 1 : -1; motion.facing = displayFacing; motion.x = sup.landX; motion.y = sup.landY;
      sx = 1 + sq * 0.14; sy = 1 - sq * 0.17; bodyY = sq * 6; rotDeg = -displayFacing * sq * 7;
      if (p >= 1) { sup.phase = 'leap_back'; sup.phaseStartMs = ts; sup.overridePose = 'done'; applyPose(); }
    } else if (sup.phase === 'leap_back') {
      const p = clampV(elapsed / sup.leapBackMs, 0, 1);
      const u = easeInOutCubic(p) * 0.66 + easeOutQuad(p) * 0.34; const inv = 1 - u;
      motion.x = inv * inv * sup.landX + 2 * inv * u * sup.returnCtrlX + u * u * sup.returnX;
      motion.y = inv * inv * sup.landY + 2 * inv * u * sup.returnCtrlY + u * u * geom.baseY;
      const vx = 2 * inv * (sup.returnCtrlX - sup.landX) + 2 * u * (sup.returnX - sup.returnCtrlX);
      const vy = 2 * inv * (sup.returnCtrlY - sup.landY) + 2 * u * (geom.baseY - sup.returnCtrlY);
      displayFacing = vx >= 0 ? 1 : -1; motion.facing = displayFacing;
      rotDeg = clampV((vy / Math.max(120, Math.hypot(vx, vy))) * 16 * displayFacing, -16, 16);
      const air = Math.sin(p * Math.PI); sx = 1 - air * 0.06; sy = 1 + air * 0.08; shadowScale = Math.max(0.32, 1 - air * 0.60); shadowOpacity = Math.max(0.10, 0.82 - air * 0.70);
      if (ts - sup.lastTrailMs >= 80 && p > 0.10 && p < 0.88) {
        sup.lastTrailMs = ts; spawnTrail(motion.x + geom.stageW * 0.5, motion.y + geom.stageH * 0.62, sup.kind);
      }
      if (p >= 1) {
        sup.phase = 'land_back'; sup.phaseStartMs = ts; sup.overridePose = ''; applyPose();
        spawnRing(sup.returnX + geom.stageW * 0.5, geom.baseY + geom.stageH - 12, 'puff');
      }
    } else if (sup.phase === 'land_back') {
      const p = clampV(elapsed / 180, 0, 1); const c = Math.sin(p * Math.PI) * (1 - p * 0.35);
      motion.x = sup.returnX; motion.y = geom.baseY; sx = 1 + c * 0.14; sy = 1 - c * 0.15; bodyY = c * 5.2; shadowScale = 1 + c * 0.10;
      if (p >= 1) {
        sup.active = false; sup.phase = 'idle'; sup.overridePose = ''; sup.targetEl = null;
        motion.action = 'stand'; motion.x = sup.returnX; motion.y = geom.baseY; motion.nextWalkAt = ts + 1400;
        stageEl.classList.remove('supervising', 'sup-angry', 'sup-bonk', 'sup-praise');
        applyPose(); applyStagePos(motion.x, geom.baseY);
        bodyEl.style.transform = 'translate3d(0,0,0) scaleX(' + displayFacing + ') scaleY(1) rotate(0deg)';
        if (shadowEl) { shadowEl.style.transform = 'translate3d(0,0,0) scaleX(1)'; shadowEl.style.opacity = '0.85'; }
        return false;
      }
    }

    applyStagePos(motion.x + offsetX, motion.y);
    bodyEl.style.transform = 'translate3d(0,' + bodyY.toFixed(2) + 'px,0) scaleX(' + (displayFacing * sx).toFixed(3) + ') scaleY(' + sy.toFixed(3) + ') rotate(' + rotDeg.toFixed(2) + 'deg)';
    if (shadowEl) {
      shadowEl.style.transform = 'translate3d(0,0,0) scaleX(' + shadowScale.toFixed(3) + ')';
      shadowEl.style.opacity = shadowOpacity.toFixed(2);
    }
    return true;
  }

  function stepMotion(ts) {
    motion.rafId = 0;
    if (disposed || !stageEl || !bodyEl || !geom.visible || document.hidden || stageEl.classList.contains('collapsed') || motion.reducedMotion) return;
    const dt = motion.lastTs ? Math.min(0.05, Math.max(0.001, (ts - motion.lastTs) / 1000)) : 0.016;
    motion.lastTs = ts;
    const t = ts * 0.001;

    if (motion.action === 'supervise' && stepSupervise(ts, dt)) {
      motion.rafId = window.requestAnimationFrame(stepMotion);
      return;
    }

    motion.y = geom.baseY;
    motion.hasY = true;
    let bodyY = 0, rotDeg = 0, sx = 1, sy = 1, shadowScale = 1, displayFacing = motion.facing;
    const working = currentMode === 'laptop' || currentMode === 'write';

    if (motion.action === 'victory') {
      const el = ts - motion.actionStartMs;
      if (el >= motion.actionDurationMs) { motion.action = 'stand'; }
      else if (el < 820) {
        const p = el / 820; const e = 1 - Math.pow(1 - p, 3);
        bodyY = -Math.sin(p * Math.PI) * 22; rotDeg = e * 720 * motion.facing; const pop = 1 + Math.sin(p * Math.PI) * 0.11; sx = pop; sy = pop; shadowScale = Math.max(0.5, 1 - Math.sin(p * Math.PI) * 0.4);
      } else {
        const d = (el - 820) / 1000; const hop = Math.abs(Math.sin(d * 8.6)); bodyY = -hop * 10; rotDeg = Math.sin(d * 8.6) * 11; sx = 1 + (1 - hop) * 0.05; sy = 1 - (1 - hop) * 0.04;
      }
    } else if (motion.action === 'walk') {
      const dx = motion.targetX - motion.x;
      const dist = Math.abs(dx);
      if (dist <= 2) {
        motion.x = motion.targetX; motion.action = 'stand';
        motion.nextWalkAt = ts + (working ? 900 : 1800) + Math.random() * 1400;
      } else {
        motion.facing = dx >= 0 ? 1 : -1; displayFacing = motion.facing;
        const spd = working ? Math.min(280, Math.max(165, dist * 2.4)) : Math.min(190, Math.max(110, dist * 2.0));
        motion.x += Math.sign(dx) * Math.min(dist, spd * dt);
        const hop = Math.abs(Math.sin(t * (working ? 20 : 15)));
        bodyY = -hop * (working ? 8.5 : 7.0);
        rotDeg = motion.facing * (working ? 9 : 6) + Math.sin(t * (working ? 20 : 15)) * 4;
        sx = 1 + (1 - hop) * 0.05; sy = 1 - (1 - hop) * 0.04; shadowScale = 1 - hop * 0.24;
      }
    } else {
      if (working) {
        const beat = Math.sin(t * 22);
        bodyY = -Math.abs(beat) * 4.5 - 1.2; rotDeg = Math.sin(t * 9) * 5.2; sx = 1 + beat * 0.036; sy = 1 - beat * 0.036;
      } else {
        bodyY = -1.2 + Math.sin(t * 2.6) * 2.0; rotDeg = Math.sin(t * 1.45) * 1.8;
      }
      if (!motion.nextWalkAt) motion.nextWalkAt = ts + 1400 + Math.random() * 1200;
      if (ts >= motion.nextWalkAt && (geom.maxX - geom.minX) >= 48) {
        const span = geom.maxX - geom.minX;
        let cand = geom.minX + Math.random() * span;
        if (Math.abs(cand - motion.x) < span * 0.28) cand = motion.x > (geom.minX + span * 0.5) ? (geom.minX + span * 0.14) : (geom.maxX - span * 0.14);
        motion.targetX = cand;
        motion.facing = cand >= motion.x ? 1 : -1;
        motion.action = 'walk';
      }
    }

    if (motion.hopStartMs > 0) {
      const he = ts - motion.hopStartMs;
      if (he >= 340) motion.hopStartMs = 0;
      else bodyY -= Math.sin((he / 340) * Math.PI) * 9;
    }

    motion.x = Math.max(geom.minX, Math.min(geom.maxX, motion.x));
    applyStagePos(motion.x, geom.baseY);
    bodyEl.style.transform = 'translate3d(0,' + bodyY.toFixed(2) + 'px,0) scaleX(' + (displayFacing * sx).toFixed(3) + ') scaleY(' + sy.toFixed(3) + ') rotate(' + rotDeg.toFixed(2) + 'deg)';
    if (shadowEl) {
      shadowEl.style.transform = 'translate3d(0,0,0) scaleX(' + shadowScale.toFixed(3) + ')';
      shadowEl.style.opacity = Math.max(0.42, shadowScale).toFixed(2);
    }
    motion.rafId = window.requestAnimationFrame(stepMotion);
  }

  function startLoop() {
    if (disposed || !stageEl || !geom.visible || document.hidden || stageEl.classList.contains('collapsed') || motion.reducedMotion) return;
    if (!motion.rafId) {
      motion.lastTs = 0;
      motion.rafId = window.requestAnimationFrame(stepMotion);
    }
  }

  function layoutNow() {
    if (disposed || !stageEl) return;
    if (!isEnabled()) {
      geom.visible = false;
      stageEl.style.display = 'none';
      return;
    }
    const composer = getComposerEl();
    if (composer && composer !== observedComposer && typeof ResizeObserver !== 'undefined') {
      observedComposer = composer;
      if (!resizeObs) resizeObs = new ResizeObserver(() => scheduleLayout());
      resizeObs.disconnect();
      resizeObs.observe(composer);
    }
    if (!composer || !composer.isConnected) {
      if (geom.visible) { geom.visible = false; stageEl.style.display = 'none'; }
      return;
    }
    const cr = composer.getBoundingClientRect();
    if (cr.width < 160 || cr.top < 70 || cr.height === 0) {
      if (geom.visible) { geom.visible = false; stageEl.style.display = 'none'; }
      return;
    }

    const collapsed = stageEl.classList.contains('collapsed');
    const stageH = collapsed ? 28 : 86;
    const stageW = collapsed ? 76 : 104;
    const overhang = collapsed ? 0 : 16;
    const baseY = Math.round(cr.top + overhang - stageH);
    const inset = Math.min(22, Math.max(10, Math.round(cr.width * 0.04)));
    const minX = Math.round(cr.left + inset);
    const maxX = Math.max(minX, Math.round(cr.right - inset - stageW));
    const centerX = Math.max(minX, Math.min(maxX, Math.round(cr.left + cr.width * 0.5 - stageW * 0.5)));

    geom.composerLeft = cr.left;
    geom.composerRight = cr.right;
    geom.composerWidth = cr.width;
    geom.composerTop = cr.top;
    geom.winW = window.innerWidth;
    geom.winH = window.innerHeight;
    geom.stageW = stageW;
    geom.stageH = stageH;
    geom.baseY = baseY;
    geom.minX = minX;
    geom.maxX = maxX;
    geom.centerX = centerX;
    geom.collapsedX = Math.round(cr.left + cr.width * 0.5 - 38);

    if (!geom.visible) { geom.visible = true; stageEl.style.display = 'flex'; }
    if (collapsed) {
      motion.lastTx = -99999;
      applyStagePos(geom.collapsedX, baseY);
      return;
    }
    if (!motion.hasX) { motion.x = centerX; motion.targetX = centerX; motion.hasX = true; }
    else if (!sup.active) { motion.x = Math.max(minX, Math.min(maxX, motion.x)); }
    if (!sup.active) {
      motion.y = baseY;
      motion.hasY = true;
      applyStagePos(motion.x, baseY);
    }
    startLoop();
  }

  function scheduleLayout() {
    if (disposed || layoutRafId) return;
    layoutRafId = window.requestAnimationFrame(() => { layoutRafId = 0; layoutNow(); });
  }

  function findVisibleBadge(preferId) {
    const minY = 54;
    const maxY = Math.max(140, (geom.composerTop || window.innerHeight - 100) - 14);
    if (preferId && preferId !== 'latest') {
      const row = document.querySelector('.hk-mb-row[data-entry-id="' + CSS.escape(String(preferId)) + '"]');
      if (row) {
        const chip = row.querySelector('.hk-mb-sub.is-error') || row.querySelector('.hk-mb-chip');
        if (chip) {
          const r = chip.getBoundingClientRect();
          if (r.width > 0 && r.top >= minY && r.bottom <= maxY) return chip;
        }
      }
    }
    const rows = Array.from(document.querySelectorAll('.hk-mb-row'));
    for (let i = rows.length - 1; i >= 0; i--) {
      const chip = rows[i].querySelector('.hk-mb-chip');
      if (!chip) continue;
      const r = chip.getBoundingClientRect();
      if (r.width > 0 && r.top >= minY && r.bottom <= maxY) return chip;
    }
    return rows.length ? rows[rows.length - 1].querySelector('.hk-mb-chip') : null;
  }

  function triggerDemo(kind) {
    const actKind = (kind === 'bonk' || kind === 'praise') ? kind : 'slap';
    if (!isEnabled()) setEnabled(true);
    let chip = findVisibleBadge('latest');
    let meta = chip && chip.__hkMeta;
    if (!chip) {
      let dummy = document.getElementById('hakimi-core-dummy');
      if (!dummy) {
        dummy = document.createElement('div');
        dummy.id = 'hakimi-core-dummy';
        document.body.appendChild(dummy);
      }
      const demoMeta = {
        id: 'demo_deepseek_v4',
        shortName: 'DeepSeek V4 Pro',
        tone: 'deepseek'
      };
      dummy.innerHTML =
        '<span class="hk-mb-chip' + (actKind === 'slap' ? ' is-error' : '') + '" data-tone="deepseek" data-sup-key="demo_deepseek_v4">' +
          '<span class="hk-mb-halo"></span>' +
          '<span class="hk-mb-name">DeepSeek V4 Pro</span>' +
          '<span class="hk-mb-eff">PRO</span>' +
          '<span class="hk-mb-sep">·</span>' +
          '<span class="hk-mb-task">试玩目标 · ' + hostLabel + '</span>' +
          '<span class="hk-mb-mood"></span>' +
        '</span>';
      chip = dummy.querySelector('.hk-mb-chip');
      chip.__hkMeta = demoMeta;
      meta = demoMeta;
      applyReactionToEl(chip, getReaction('demo_deepseek_v4'));
      window.clearTimeout(dummyTimer);
      dummyTimer = window.setTimeout(() => {
        const d = document.getElementById('hakimi-core-dummy');
        if (d && !sup.active) { try { d.remove(); } catch (_) {} }
      }, 6500);
    }
    superviseElement(chip, meta, actKind, {
      manual: true,
      reason: actKind === 'slap' ? '试玩双连巴掌' : (actKind === 'bonk' ? '试玩敲打催更' : '试玩击掌夸夸')
    });
  }

  function dispatchAutoSignal(convKey, sig) {
    if (disposed || !isEnabled()) return;
    if (convKey) loadReactions(convKey);
    if (convKey && convKey !== seededConvKey) {
      seededConvKey = convKey;
      if (sig && sig.id && !String(sig.id).startsWith('stall_')) {
        handledSignals.add(sig.id);
      }
      return;
    }
    if (!sig || !sig.id || handledSignals.has(sig.id)) return;
    if (sup.active || (Date.now() - sup.lastAutoAt) < 12000) return;
    handledSignals.add(sig.id);
    window.setTimeout(() => {
      const chip = findVisibleBadge(sig.targetId);
      if (!chip) return;
      const meta = chip.__hkMeta || { id: sig.targetId || 'latest', shortName: sig.shortName || 'AI 模型' };
      superviseElement(chip, meta, sig.kind || 'slap', { manual: false, reason: sig.reason || '' });
    }, 180);
  }

  function toggleQuickMenu(anchorRect) {
    if (!menuEl) return;
    const isOpen = menuEl.classList.contains('open');
    if (isOpen) { menuEl.classList.remove('open'); return; }
    const w = 224;
    const h = 136;
    const left = Math.max(10, Math.min(window.innerWidth - w - 10, (anchorRect ? anchorRect.left : motion.x) - 40));
    const top = Math.max(48, (anchorRect ? anchorRect.top : geom.baseY) - h - 8);
    menuEl.style.transform = 'translate3d(' + Math.round(left) + 'px,' + Math.round(top) + 'px,0)';
    menuEl.classList.add('open');
  }

  function syncBusyState() {
    if (disposed || !stageEl) return;
    const busy = Boolean(getIsBusy());
    if (busy) {
      if (!wasBusy) { wasBusy = true; busyStartedAt = Date.now(); }
      const phaseMode = (Math.floor((Date.now() - busyStartedAt) / 6000) % 2 === 0) ? 'laptop' : 'write';
      setMode(phaseMode, phaseMode === 'laptop' ? '监工盯代码中…' : '巡检思考中…');
    } else if (wasBusy) {
      wasBusy = false;
      busyStartedAt = 0;
      setMode('done', '完成');
      motion.action = 'victory';
      motion.actionStartMs = performance.now();
      motion.actionDurationMs = 2100;
      say('这轮活干完啦！点徽章随时叫我打巴掌或夸夸 ✨', 2600);
      window.setTimeout(() => { if (!disposed && !getIsBusy() && currentMode === 'done') setMode('idle'); }, 2300);
    }
  }

  // Event handlers kept as references for clean dispose()
  const onScroll = () => {
    if (sup.active && !sup.anchorRafId) sup.anchorRafId = window.requestAnimationFrame(refreshSupAnchor);
  };
  const onResize = () => scheduleLayout();
  const onVisibility = () => {
    if (document.hidden) {
      if (motion.rafId) { window.cancelAnimationFrame(motion.rafId); motion.rafId = 0; }
    } else {
      scheduleLayout();
      startLoop();
    }
  };
  const onDocClick = (e) => {
    const t = e.target instanceof Element ? e.target : null;
    if (menuEl && menuEl.classList.contains('open') && (!t || !t.closest('#hakimi-core-menu, #hakimi-core-stage'))) {
      menuEl.classList.remove('open');
    }
  };

  function mount() {
    if (disposed || stageEl) return;
    motion.reducedMotion = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    if (cssText && !document.getElementById(STYLE_ID)) {
      styleEl = document.createElement('style');
      styleEl.id = STYLE_ID;
      styleEl.textContent = cssText;
      document.head.appendChild(styleEl);
    }

    stageEl = document.createElement('div');
    stageEl.id = 'hakimi-core-stage';
    try { if (localStorage.getItem(COLLAPSE_KEY) === '1') stageEl.classList.add('collapsed'); } catch (_) {}

    const wrap = document.createElement('div');
    wrap.id = 'hakimi-core-wrap';

    spriteEl = document.createElement('div');
    spriteEl.id = 'hakimi-core-sprite';
    spriteEl.title = '左键打招呼 · 右键打开哈基米监工试玩菜单';

    const aura = document.createElement('div');
    aura.id = 'hakimi-core-aura';
    spriteEl.appendChild(aura);

    shadowEl = document.createElement('div');
    shadowEl.id = 'hakimi-core-shadow';
    spriteEl.appendChild(shadowEl);

    bodyEl = document.createElement('div');
    bodyEl.className = 'hakimi-core-body';
    for (let i = 0; i < POSE_KEYS.length; i++) {
      const key = POSE_KEYS[i];
      const uri = poses[key];
      if (!uri) continue;
      let src = uri;
      try {
        const comma = uri.indexOf(',');
        if (comma !== -1 && uri.startsWith('data:image/')) {
          const bin = atob(uri.slice(comma + 1));
          const bytes = new Uint8Array(bin.length);
          for (let j = 0; j < bin.length; j++) bytes[j] = bin.charCodeAt(j);
          src = URL.createObjectURL(new Blob([bytes], { type: 'image/png' }));
          poseObjectUrls.push(src);
        }
      } catch (_) {}
      const img = document.createElement('img');
      img.className = 'hakimi-core-pose' + (key === 'idle' ? ' active' : '');
      img.alt = key === 'idle' ? '哈基米' : '';
      img.draggable = false;
      img.decoding = 'async';
      img.src = src;
      if (typeof img.decode === 'function') img.decode().catch(() => {});
      poseLayers[key] = img;
      bodyEl.appendChild(img);
    }
    spriteEl.appendChild(bodyEl);

    pillEl = document.createElement('div');
    pillEl.id = 'hakimi-core-pill';
    pillEl.innerHTML = '<span class="hakimi-core-dot"></span><span class="hk-pill-txt">监工巡逻中…</span>';
    pillTxtEl = pillEl.querySelector('.hk-pill-txt');

    const mini = document.createElement('div');
    mini.id = 'hakimi-core-mini';
    mini.title = '点击展开哈基米监工';
    mini.innerHTML = '<span style="color:#3b82f6">✦</span><span>哈基米</span>';
    mini.addEventListener('click', (e) => {
      e.stopPropagation();
      stageEl.classList.remove('collapsed');
      try { localStorage.setItem(COLLAPSE_KEY, '0'); } catch (_) {}
      motion.lastTx = -99999;
      scheduleLayout();
    });

    spriteEl.addEventListener('click', (e) => {
      e.stopPropagation();
      motion.hopStartMs = performance.now();
      const pool = (currentMode === 'laptop' || currentMode === 'write') ? WORK_LINES : IDLE_LINES;
      say(pool[Math.floor(Math.random() * pool.length)], 2600);
    });
    spriteEl.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleQuickMenu(spriteEl.getBoundingClientRect());
    });

    wrap.appendChild(spriteEl);
    wrap.appendChild(pillEl);
    wrap.appendChild(mini);
    stageEl.appendChild(wrap);

    sayEl = document.createElement('div');
    sayEl.id = 'hakimi-core-say';

    fxLayer = document.createElement('div');
    fxLayer.id = 'hakimi-core-fx';

    menuEl = document.createElement('div');
    menuEl.id = 'hakimi-core-menu';
    menuEl.innerHTML =
      '<div class="hk-menu-title"><span>👀 哈基米监工 · ' + hostLabel + '</span></div>' +
      '<div class="hk-menu-grid">' +
        '<button type="button" class="hk-menu-btn" data-act="slap">👋 打巴掌</button>' +
        '<button type="button" class="hk-menu-btn" data-act="bonk">🔨 敲打</button>' +
        '<button type="button" class="hk-menu-btn" data-act="praise">✨ 夸夸</button>' +
      '</div>' +
      '<button type="button" class="hk-menu-row-btn" data-act="collapse"><span>收纳为胶囊</span><span>↘</span></button>';
    menuEl.addEventListener('click', (e) => {
      const btn = e.target instanceof Element ? e.target.closest('[data-act]') : null;
      if (!btn) return;
      e.stopPropagation();
      const act = btn.dataset.act;
      menuEl.classList.remove('open');
      if (act === 'collapse') {
        abortSupervise(true);
        stageEl.classList.add('collapsed');
        try { localStorage.setItem(COLLAPSE_KEY, '1'); } catch (_) {}
        scheduleLayout();
      } else {
        triggerDemo(act);
      }
    });

    document.body.appendChild(stageEl);
    document.body.appendChild(sayEl);
    document.body.appendChild(fxLayer);
    document.body.appendChild(menuEl);

    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    document.addEventListener('click', onDocClick, { passive: true });

    heartbeatTimer = window.setInterval(() => {
      if (disposed || document.hidden) return;
      if (!geom.visible) layoutNow();
      syncBusyState();
    }, 850);

    scheduleLayout();
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    abortSupervise(false);
    window.clearInterval(animTimer);
    window.clearInterval(heartbeatTimer);
    window.clearTimeout(sayTimer);
    window.clearTimeout(dummyTimer);
    window.clearTimeout(pendingScrollTimer);
    if (motion.rafId) window.cancelAnimationFrame(motion.rafId);
    if (layoutRafId) window.cancelAnimationFrame(layoutRafId);
    if (resizeObs) { try { resizeObs.disconnect(); } catch (_) {} resizeObs = null; }
    for (const tm of moodTimers.values()) window.clearTimeout(tm);
    moodTimers.clear();
    window.removeEventListener('scroll', onScroll, true);
    window.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onVisibility);
    document.removeEventListener('click', onDocClick);
    for (const url of poseObjectUrls) { try { URL.revokeObjectURL(url); } catch (_) {} }
    poseObjectUrls = [];
    for (const el of [stageEl, sayEl, fxLayer, menuEl, styleEl, document.getElementById('hakimi-core-dummy')]) {
      if (el && el.parentNode) { try { el.remove(); } catch (_) {} }
    }
    stageEl = sayEl = fxLayer = menuEl = styleEl = null;
  }

  return {
    mount,
    dispose,
    say,
    isEnabled,
    setEnabled,
    loadReactions,
    getReaction,
    applyReactionToEl,
    superviseElement,
    dispatchAutoSignal,
    triggerDemo,
    scheduleLayout,
    syncBusyState
  };
}
