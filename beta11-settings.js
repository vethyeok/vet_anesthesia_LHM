/* 마취 시뮬레이터 베타 1.1 — 공통 설정 + 7단계 팝업(완료 도장) + 메인화면 확인 팝업 + 튜토리얼 블러 + SPA 전환 */
(function () {
  const KEY_FONT = 'vet_b11_font_size';   // '0' (소) | '1' (중) | '2' (대)
  const KEY_SOUND = 'vet_b11_sound';      // 'on' | 'off'
  const KEY_FS = 'vet_b11_fullscreen';    // 'on' | 'off'
  const KEY_PROG = 'vet_b11_progress';    // JSON: { ch1: { tutorial: true, ... }, ... }

  let audioCtx = null;
  function getAudioCtx() {
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function isSoundOn() {
    try { return localStorage.getItem(KEY_SOUND) !== 'off'; } catch { return true; }
  }

  function isFullscreenOn() {
    const nativeFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    try { return nativeFs || localStorage.getItem(KEY_FS) === 'on'; } catch { return nativeFs; }
  }

  function setFullscreenPref(on) {
    try { localStorage.setItem(KEY_FS, on ? 'on' : 'off'); } catch {}
    if (document.body) document.body.classList.toggle('b11-immersive', Boolean(on));
  }

  function applySavedFullscreen() {
    if (!isFullscreenOn()) return;
    if (document.body) {
      document.body.classList.add('b11-immersive');
    } else {
      document.addEventListener('DOMContentLoaded', () => {
        if (isFullscreenOn()) document.body.classList.add('b11-immersive');
      }, { once: true });
    }
  }

  const GRADE_RANK = { F: 1, D: 2, C: 3, B: 4, A: 5, S: 6 };
  const STAGE_PREREQ = {
    tutorial: null,
    asymp_dog: null,
    mild_dog: 'asymp_dog',
    geriatric_dog: 'mild_dog',
    severe_dog: 'geriatric_dog',
    emerg_dog: 'severe_dog',
    asymp_cat: null,
    mild_cat: 'asymp_cat',
    geriatric_cat: 'mild_cat',
    severe_cat: 'geriatric_cat',
    emerg_cat: 'severe_cat',
    practice_dog: 'tutorial',
    practice_cat: 'tutorial'
  };

  function getProgressMap() {
    try { return JSON.parse(localStorage.getItem(KEY_PROG) || '{}') || {}; } catch { return {}; }
  }

  function getStageResult(chNum, stageId) {
    const map = getProgressMap();
    const raw = map['ch' + chNum] && map['ch' + chNum][stageId];
    if (!raw) return null;
    if (raw === true) {
      return { done: true, stamp: stageId === 'tutorial' ? '완료' : 'A', score: 90 };
    }
    if (typeof raw === 'object') {
      return {
        done: Boolean(raw.done !== false),
        stamp: String(raw.stamp || (stageId === 'tutorial' ? '완료' : '')),
        score: Number(raw.score || 0)
      };
    }
    return null;
  }

  function isStageComplete(chNum, stageId) {
    const res = getStageResult(chNum, stageId);
    return Boolean(res && res.done);
  }

  function isStagePassed(chNum, stageId) {
    const res = getStageResult(chNum, stageId);
    if (!res || !res.done) return false;
    if (stageId === 'tutorial' || stageId === 'practice_dog' || stageId === 'practice_cat') {
      return res.stamp !== 'F';
    }
    return (GRADE_RANK[res.stamp] || 0) >= GRADE_RANK.D;
  }

  function isStageUnlocked(chNum, stageId) {
    if (!Object.prototype.hasOwnProperty.call(STAGE_PREREQ, stageId)) return true;
    const req = STAGE_PREREQ[stageId];
    if (!req) return true;
    return isStagePassed(chNum, req);
  }

  function saveStageResult(chNum, stageId, payload = {}) {
    const map = getProgressMap();
    const k = 'ch' + chNum;
    map[k] = map[k] || {};
    const prev = getStageResult(chNum, stageId);
    const score = Math.max(0, Math.min(100, Math.round(Number(payload.score ?? 100))));
    let next;

    if (stageId === 'tutorial') {
      next = { done: true, stamp: '완료', score: 100 };
    } else if (stageId === 'practice_dog' || stageId === 'practice_cat') {
      const bestScore = prev ? Math.max(prev.score || 0, score) : score;
      next = { done: true, stamp: String(bestScore), score: bestScore };
    } else {
      const grade = String(payload.grade || payload.stamp || 'F').toUpperCase();
      const prevRank = prev ? (GRADE_RANK[prev.stamp] || 0) : 0;
      const curRank = GRADE_RANK[grade] || 0;
      const bestGrade = curRank >= prevRank ? grade : prev.stamp;
      const bestScore = prev ? Math.max(prev.score || 0, score) : score;
      next = { done: true, stamp: bestGrade, score: bestScore };
    }

    map[k][stageId] = next;
    try { localStorage.setItem(KEY_PROG, JSON.stringify(map)); } catch {}
    return next;
  }

  function markStageComplete(chNum, stageId) {
    return saveStageResult(chNum, stageId, {
      stamp: stageId === 'tutorial' ? '완료' : 'A',
      grade: 'A',
      score: stageId === 'tutorial' ? 100 : 90
    });
  }

  function resetProgress() {
    try { localStorage.removeItem(KEY_PROG); } catch {}
  }

  function triggerStageGlow() {
    const btn = document.getElementById('ch-btn-stage');
    if (btn) btn.classList.add('stage-glow');
  }

  function clearStageGlow() {
    const btn = document.getElementById('ch-btn-stage');
    if (btn) btn.classList.remove('stage-glow');
  }

  function playTone(freq = 540, dur = 0.06, vol = 0.04) {
    if (!isSoundOn()) return;
    try {
      const ctx = getAudioCtx();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch {}
  }

  let stampAudio = null;
  function getStampAudio() {
    if (!stampAudio && typeof Audio !== 'undefined') {
      stampAudio = new Audio('assets/sound/stamp.mp3');
      stampAudio.preload = 'auto';
    }
    return stampAudio;
  }

  function playStampSound() {
    if (!isSoundOn()) return;
    try {
      const a = getStampAudio();
      if (a) {
        a.currentTime = 0;
        const p = a.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => playTone(760, 0.12, 0.05));
        }
        return;
      }
    } catch {}
    playTone(760, 0.12, 0.05);
  }

  function getFontLevel() {
    try {
      const v = localStorage.getItem(KEY_FONT);
      return v === '0' || v === '1' || v === '2' ? Number(v) : 1;
    } catch { return 1; }
  }

  function applyFontLevel(lv) {
    const n = Math.max(0, Math.min(2, Number(lv)));
    const cls = ['b11-font-sm', 'b11-font-md', 'b11-font-lg'];
    document.documentElement.classList.remove(...cls);
    document.documentElement.classList.add(cls[n]);
    try { localStorage.setItem(KEY_FONT, String(n)); } catch {}
    if (window.__beta11CustomScrollbarApi) window.__beta11CustomScrollbarApi.refresh();
    return n;
  }

  function setSound(on) {
    try { localStorage.setItem(KEY_SOUND, on ? 'on' : 'off'); } catch {}
    if (on) playTone(620, 0.07, 0.045);
    return on;
  }

  async function toggleFullscreen() {
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    const targetOn = !(isFullscreenOn() || Boolean(fsEl));
    setFullscreenPref(targetOn);
    try {
      if (!targetOn && fsEl) {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) await document.webkitExitFullscreen();
      } else if (targetOn && !fsEl) {
        const el = document.documentElement;
        if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' }).catch(() => el.requestFullscreen());
        else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
      }
    } catch {}
    return targetOn;
  }

  const onFsChange = () => {
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    if (!fsEl && document.body && document.body.classList.contains('b11-immersive')) {
      setFullscreenPref(false);
    }
  };
  document.addEventListener('fullscreenchange', onFsChange);
  document.addEventListener('webkitfullscreenchange', onFsChange);

  /* Always share canonical main simulator link (index.html) */
  async function shareSimulator() {
    let url = window.location.href.split('#')[0];
    try { url = new URL('index.html', window.location.href).href; } catch {}
    const title = '수의 마취 시뮬레이터 (Beta 1.1)';
    const text = '수의 마취 자기 주도적 학습 시뮬레이터';
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
        return { method: 'native', ok: true };
      } catch (e) {
        if (e && e.name === 'AbortError') return { method: 'cancel', ok: false };
      }
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
        return { method: 'clipboard', ok: true };
      }
    } catch {}
    try {
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      return { method: 'clipboard', ok: true };
    } catch {
      return { method: 'fail', ok: false };
    }
  }

  /* Seamless SPA navigation between index.html and chapter1~5.html so mobile native Fullscreen NEVER exits */
  const BETA11_PAGES = /^(index|chapter[1-5])\.html$/i;
  let navBusy = false;

  async function navigateTo(url, opts = {}) {
    const push = opts.push !== false;
    const rawClean = String(url || '').split('?')[0].split('#')[0].split('/').pop();
    const cleanFile = rawClean || 'index.html';
    if (!BETA11_PAGES.test(cleanFile) || window.location.protocol === 'file:') {
      window.location.href = url;
      return;
    }
    if (navBusy) return;
    navBusy = true;
    try {
      const res = await fetch(cleanFile, { cache: 'no-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const newShell = doc.querySelector('.app-shell');
      const curShell = document.querySelector('.app-shell');
      if (!newShell || !curShell) throw new Error('Missing app-shell');

      if (typeof window.__b11Cleanup === 'function') {
        try { window.__b11Cleanup(); } catch {}
        window.__b11Cleanup = null;
      }

      document.querySelectorAll('.modal-backdrop, #ch-modal-host, .tut-layer, .tut-backdrop, .tut-callout').forEach((el) => el.remove());

      document.title = doc.title || document.title;
      const newCss = doc.querySelector('link[rel="stylesheet"][href*="beta11.css"]');
      const curCss = document.querySelector('link[rel="stylesheet"][href*="beta11.css"]');
      if (newCss && curCss && newCss.getAttribute('href') !== curCss.getAttribute('href')) {
        curCss.setAttribute('href', newCss.getAttribute('href'));
      }
      curShell.replaceWith(document.importNode(newShell, true));

      doc.querySelectorAll('body > .modal-backdrop').forEach((m) => {
        document.body.appendChild(document.importNode(m, true));
      });

      const extScripts = Array.from(doc.querySelectorAll('script[src]'));
      for (const sc of extScripts) {
        const src = sc.getAttribute('src');
        if (!src || /beta11-settings\.js$/i.test(src)) continue;
        const already = Array.from(document.querySelectorAll('script[src]')).some((el) => el.getAttribute('src') === src);
        if (!already) {
          await new Promise((resolve) => {
            const s = document.createElement('script');
            s.src = src;
            s.onload = resolve;
            s.onerror = resolve;
            document.head.appendChild(s);
          });
        }
      }

      const scripts = Array.from(doc.querySelectorAll('body script:not([src])'));
      for (const sc of scripts) {
        const code = sc.textContent || '';
        if (code.trim()) new Function(code)();
      }

      if (push) history.pushState({ beta11: true, url: cleanFile }, '', cleanFile);
      window.scrollTo(0, 0);
      applyFontLevel(getFontLevel());
      if (isFullscreenOn()) document.body.classList.add('b11-immersive');
    } catch {
      window.location.href = url;
    } finally {
      navBusy = false;
    }
  }

  document.addEventListener('click', (e) => {
    const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || a.classList.contains('menu-btn')) return;
    const href = a.getAttribute('href') || '';
    const file = href.split('?')[0].split('#')[0].split('/').pop();
    if (BETA11_PAGES.test(file)) {
      e.preventDefault();
      navigateTo(href, { push: true });
    }
  });

  window.addEventListener('popstate', () => {
    const file = window.location.pathname.split('/').pop() || 'index.html';
    if (BETA11_PAGES.test(file)) navigateTo(file, { push: false });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-backdrop:not(.hidden):not(.no-dismiss)').forEach((m) => m.classList.add('hidden'));
      document.querySelectorAll('.menu-btn.fade-out-lr').forEach((b) => b.classList.remove('fade-out-lr'));
    }
  });

  /* Default Stage Rows: 튜토리얼 (단독) + 케이스 5종(개/고양이 좌우) + 실전(개/고양이 좌우) */
  const DEFAULT_STAGE_ROWS = [
    [{ id: 'tutorial', name: '튜토리얼' }],
    [{ id: 'asymp_dog', name: '무증상 (개)' },     { id: 'asymp_cat', name: '무증상 (고양이)' }],
    [{ id: 'mild_dog', name: '경증 (개)' },        { id: 'mild_cat', name: '경증 (고양이)' }],
    [{ id: 'geriatric_dog', name: '노령 (개)' },   { id: 'geriatric_cat', name: '노령 (고양이)' }],
    [{ id: 'severe_dog', name: '중증 (개)' },      { id: 'severe_cat', name: '중증 (고양이)' }],
    [{ id: 'emerg_dog', name: '응급 (개)' },       { id: 'emerg_cat', name: '응급 (고양이)' }],
    [{ id: 'practice_dog', name: '실전 (개)' },    { id: 'practice_cat', name: '실전 (고양이)' }]
  ];

  /* Mount Chapter 1~5 common top-right actions (?, 3-line stage icon, gear settings), blur popups & tutorial spotlight */
  function initChapterCommon(cfg) {
    const actionsEl = document.getElementById('chapter-top-actions');
    if (!actionsEl) return;
    syncViewportHeight();
    initCustomScrollbar();
    initMobileChatStabilizer();

    const sigEl = document.querySelector('.ch1-sig-pinned');
    if (sigEl && !sigEl.querySelector('.sig-toggle-btn')) {
      const sigBtn = document.createElement('button');
      sigBtn.type = 'button';
      sigBtn.className = 'b-btn mon-toggle-btn sig-toggle-btn';
      sigBtn.textContent = '▲';
      sigBtn.setAttribute('aria-label', '환자 정보 접기');
      sigBtn.title = '접기';
      sigBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const collapsed = sigEl.classList.toggle('is-collapsed');
        sigBtn.textContent = collapsed ? '▼' : '▲';
        sigBtn.setAttribute('aria-label', collapsed ? '환자 정보 열기' : '환자 정보 접기');
        sigBtn.title = collapsed ? '열기' : '접기';
        playTone(500, 0.04, 0.025);
      });
      sigEl.appendChild(sigBtn);
    }

    const chNum = cfg.chapterNum || 1;
    const chTitle = cfg.chapterTitle || '';
    const slides = Array.isArray(cfg.helpSlides) && cfg.helpSlides.length ? cfg.helpSlides : [
      { mark: '1', label: `Chapter ${chNum} 예시 사진 1 (추후 첨부)`, desc: '빨간 마킹과 함께 핵심 조작 방법을 안내하는 영역입니다.' },
      { mark: '2', label: `Chapter ${chNum} 예시 사진 2 (추후 첨부)`, desc: '좌우 드래그(스와이프)로 다음 도움말 사진으로 넘어갑니다.' }
    ];
    const stageRows = Array.isArray(cfg.stageRows) && cfg.stageRows.length ? cfg.stageRows : DEFAULT_STAGE_ROWS;
    const tutSteps = Array.isArray(cfg.tutorialSteps) && cfg.tutorialSteps.length ? cfg.tutorialSteps : [
      { sel: '.step-tabs', text: `Chapter ${chNum}의 상단 단계 탭에서 현재 진행할 과정을 순서대로 확인합니다.` },
      { sel: '.b-card:not(.pane-hidden)', text: '현재 강조된 영역에서 해당 과정의 조작을 진행합니다.' }
    ];

    actionsEl.innerHTML = `
      <button id="ch-btn-help" type="button" class="b-btn b-btn-icon" aria-label="도움말" title="도움말">?</button>
      <button id="ch-btn-stage" type="button" class="b-btn b-btn-icon" aria-label="단계" title="단계 선택">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <line x1="4" y1="7" x2="12" y2="7"></line>
          <line x1="4" y1="12" x2="17" y2="12"></line>
          <line x1="4" y1="17" x2="21" y2="17"></line>
        </svg>
      </button>
      <button id="ch-btn-settings" type="button" class="b-btn b-btn-icon" aria-label="설정" title="설정">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="3"></circle>
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
        </svg>
      </button>
    `;

    const oldHost = document.getElementById('ch-modal-host');
    if (oldHost) oldHost.remove();

    const modalHost = document.createElement('div');
    modalHost.id = 'ch-modal-host';
    modalHost.innerHTML = `
      <!-- 도움말 팝업 (드래그 슬라이드) -->
      <div id="ch-help-modal" class="modal-backdrop hidden" role="dialog" aria-modal="true" aria-labelledby="ch-help-title" style="backdrop-filter:blur(6px);">
        <div class="modal-card">
          <h2 id="ch-help-title" class="font-maru" style="font-size:19px; font-weight:600; color:var(--brown); margin-bottom:10px;">도움말 · Chapter ${chNum}</h2>
          <div id="ch-help-viewport" class="help-viewport">
            <div id="ch-help-track" class="help-track">
              ${slides.map((s) => `
                <div class="help-slide">
                  ${s.img ? `
                    <div class="help-img-slot has-img">
                      <img src="${s.img}" alt="${s.label}" class="help-slide-img" draggable="false" />
                    </div>
                  ` : `
                    <div class="help-img-slot">
                      <span class="help-red-mark">${s.mark}</span>
                      <strong style="color:var(--brown); font-family:var(--font-display);">${s.label}</strong>
                      <span style="font-size:11px;">(빨간 마킹 예시 이미지 영역 · 좌우 드래그)</span>
                    </div>
                  `}
                  <div style="font-family:var(--font-display); font-size:13.5px; font-weight:600; color:var(--brown);">${s.mark ? `${s.mark}. ` : ''}${s.label || ''}</div>
                  <p class="muted" style="line-height:1.55;">${s.desc}</p>
                </div>
              `).join('')}
            </div>
          </div>
          <div id="ch-help-dots" class="help-dots">
            ${slides.map((_, i) => `<button type="button" class="help-dot ${i === 0 ? 'active' : ''}" data-idx="${i}" aria-label="${i + 1}번 도움말"></button>`).join('')}
          </div>
          <div class="modal-close-wrap">
            <button id="ch-help-close" type="button" class="b-btn modal-close-btn">닫기</button>
          </div>
        </div>
      </div>

      <!-- 단계 팝업 (튜토리얼 · 케이스 5개 개/고양이 · 실전 개/고양이 / 하단 닫기만) -->
      <div id="ch-stage-modal" class="modal-backdrop hidden" role="dialog" aria-modal="true" aria-labelledby="ch-stage-title" style="backdrop-filter:blur(6px);">
        <div class="modal-card">
          <h2 id="ch-stage-title" class="font-maru" style="font-size:19px; font-weight:600; color:var(--brown);">단계 · ${chTitle}</h2>
          <div class="stage-list" id="ch-stage-list"></div>
          <div class="modal-close-wrap">
            <button id="ch-stage-close" type="button" class="b-btn modal-close-btn">닫기</button>
          </div>
        </div>
      </div>

      <!-- 공통 설정 팝업 (+ 메인화면 버튼 추가) -->
      <div id="ch-settings-modal" class="modal-backdrop hidden" role="dialog" aria-modal="true" aria-labelledby="ch-settings-title" style="backdrop-filter:blur(6px);">
        <div class="modal-card">
          <h2 id="ch-settings-title" class="font-maru" style="font-size:20px; font-weight:600; color:var(--brown);">설정</h2>
          <div class="settings-grid">
            <div class="setting-cell">
              <label for="ch-font-range" class="setting-lbl">글씨 크기</label>
              <input id="ch-font-range" class="b-range" type="range" min="0" max="2" step="1" value="1" aria-label="글씨 크기 선택" />
              <div class="range-marks" id="ch-font-marks">
                <button type="button" data-fval="0">소</button>
                <button type="button" data-fval="1" class="active">중</button>
                <button type="button" data-fval="2">대</button>
              </div>
            </div>
            <div class="setting-cell">
              <span class="setting-lbl">소리</span>
              <button id="ch-sound-toggle" type="button" class="sound-toggle is-on" role="switch" aria-checked="true">
                <span class="sound-track"><span class="sound-thumb"></span></span>
                <span id="ch-sound-lbl">On</span>
              </button>
            </div>
            <div class="setting-cell">
              <button id="ch-btn-fs" type="button" class="b-btn b-btn-sm" style="width:100%;">전체화면</button>
            </div>
            <div class="setting-cell">
              <button id="ch-btn-share" type="button" class="b-btn b-btn-sm" style="width:100%;">공유하기</button>
            </div>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:10px;">
            <button id="ch-btn-restart" type="button" class="b-btn b-btn-sm" style="width:100%;">다시하기</button>
            <button id="ch-btn-main-warn" type="button" class="b-btn b-btn-sm" style="width:100%;">메인화면</button>
          </div>
          <div id="ch-share-toast" class="share-toast" aria-live="polite"></div>
          <div class="modal-close-wrap">
            <button id="ch-settings-close" type="button" class="b-btn modal-close-btn">닫기</button>
          </div>
        </div>
      </div>

      <!-- 메인화면 이동 경고 팝업 (예 / 아니오) -->
      <div id="ch-confirm-main-modal" class="modal-backdrop hidden" role="dialog" aria-modal="true" style="backdrop-filter:blur(6px); z-index:110;">
        <div class="modal-card" style="text-align:center;">
          <p class="font-maru" style="font-size:15px; font-weight:600; color:var(--brown); line-height:1.55; margin:6px 0 18px;">
            현재 과정이 중단되며 다시 진행해야 합니다
          </p>
          <div style="display:flex; justify-content:center; gap:10px;">
            <button id="ch-confirm-yes" type="button" class="b-btn modal-close-btn" style="min-width:96px;">예</button>
            <button id="ch-confirm-no" type="button" class="b-btn modal-close-btn" style="min-width:96px;">아니오</button>
          </div>
        </div>
      </div>

      <!-- 튜토리얼 블러 스포트라이트 + 안내문 -->
      <div id="ch-tut-backdrop" class="tut-backdrop hidden"></div>
      <div id="ch-tut-callout" class="tut-callout hidden" role="dialog" aria-live="polite">
        <div class="b-label" style="margin:0;">
          <span id="ch-tut-step-lbl">튜토리얼</span>
          <span id="ch-tut-counter">1 / 2</span>
        </div>
        <p id="ch-tut-text" style="font-size:calc(13px * var(--text-scale, 1)); color:var(--brown); line-height:1.55;"></p>
        <div style="display:flex; justify-content:flex-end; gap:8px;">
          <button id="ch-tut-exit" type="button" class="b-btn b-btn-sm">건너뛰기</button>
          <button id="ch-tut-next" type="button" class="b-btn b-btn-sm">다음</button>
        </div>
      </div>
    `;
    document.body.appendChild(modalHost);

    // Help Drag Carousel
    const helpModal = document.getElementById('ch-help-modal');
    const helpViewport = document.getElementById('ch-help-viewport');
    const helpTrack = document.getElementById('ch-help-track');
    const helpDots = document.querySelectorAll('#ch-help-dots .help-dot');
    let slideIdx = 0, dragStartX = 0, dragging = false, dragDelta = 0;

    function goSlide(i) {
      slideIdx = Math.max(0, Math.min(slides.length - 1, i));
      helpTrack.style.transition = 'transform 0.28s cubic-bezier(0.25, 0.8, 0.25, 1)';
      helpTrack.style.transform = `translateX(-${slideIdx * 100}%)`;
      helpDots.forEach((d, idx) => d.classList.toggle('active', idx === slideIdx));
    }

    helpDots.forEach((d) => d.addEventListener('click', () => goSlide(Number(d.dataset.idx))));
    helpViewport.addEventListener('pointerdown', (e) => {
      dragging = true;
      dragStartX = e.clientX;
      dragDelta = 0;
      helpTrack.style.transition = 'none';
      if (helpViewport.setPointerCapture) helpViewport.setPointerCapture(e.pointerId);
    });
    helpViewport.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      dragDelta = e.clientX - dragStartX;
      const pct = (dragDelta / Math.max(1, helpViewport.clientWidth)) * 100;
      helpTrack.style.transform = `translateX(${-slideIdx * 100 + pct}%)`;
    });
    const finishDrag = () => {
      if (!dragging) return;
      dragging = false;
      if (dragDelta < -36 && slideIdx < slides.length - 1) goSlide(slideIdx + 1);
      else if (dragDelta > 36 && slideIdx > 0) goSlide(slideIdx - 1);
      else goSlide(slideIdx);
    };
    helpViewport.addEventListener('pointerup', finishDrag);
    helpViewport.addEventListener('pointercancel', finishDrag);

    // Tutorial Spotlight Controller (Original smooth full-screen blur + .tut-focus + open-space callout)
    const tutBackdrop = document.getElementById('ch-tut-backdrop');
    const tutCallout = document.getElementById('ch-tut-callout');
    const tutStepLbl = document.getElementById('ch-tut-step-lbl');
    const tutCounter = document.getElementById('ch-tut-counter');
    const tutText = document.getElementById('ch-tut-text');
    const tutNextBtn = document.getElementById('ch-tut-next');
    let tutIdx = 0;
    let tutActive = false;
    let tutFocusedEl = null;

    function clearTutFocus() {
      if (tutFocusedEl) {
        tutFocusedEl.classList.remove('tut-focus');
        tutFocusedEl = null;
      }
    }

    function positionCallout(target) {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const cw = Math.min(350, vw - 28);
      const ch = tutCallout.offsetHeight || 132;
      const r = target ? target.getBoundingClientRect() : null;

      let cLeft = Math.round((vw - cw) / 2);
      let cTop = Math.round(vh - ch - 24);

      if (r && (r.width > 0 || r.height > 0)) {
        const spaceTop = r.top;
        const spaceBottom = vh - r.bottom;
        const spaceLeft = r.left;
        const spaceRight = vw - r.right;

        if (vw >= 960 && Math.max(spaceLeft, spaceRight) >= cw + 24) {
          cLeft = spaceRight >= spaceLeft
            ? Math.round(r.right + (spaceRight - cw) / 2)
            : Math.round((spaceLeft - cw) / 2);
          cTop = Math.max(16, Math.min(vh - ch - 16, Math.round(r.top + (r.height - ch) / 2)));
        } else if (spaceBottom >= spaceTop) {
          cTop = Math.max(14, Math.min(vh - ch - 14, Math.round(r.bottom + Math.max(12, (spaceBottom - ch) / 2))));
        } else {
          cTop = Math.max(14, Math.min(r.top - ch - 12, Math.round((spaceTop - ch) / 2)));
        }
      }
      tutCallout.style.left = `${cLeft}px`;
      tutCallout.style.top = `${cTop}px`;
    }

    function stopTutorial(runFinishCb = false) {
      tutActive = false;
      clearTutFocus();
      tutBackdrop.classList.add('hidden');
      tutCallout.classList.add('hidden');
      if (runFinishCb && typeof cfg.onTutorialFinish === 'function') {
        cfg.onTutorialFinish();
      }
    }

    function showTutStep(i) {
      clearTutFocus();
      tutIdx = i;
      const step = tutSteps[tutIdx];
      if (!step) { stopTutorial(true); return; }
      tutActive = true;
      if (typeof step.onEnter === 'function') {
        try { step.onEnter(); } catch {}
      }
      const target = document.querySelector(step.sel);
      if (target) {
        tutFocusedEl = target;
        tutFocusedEl.classList.add('tut-focus');
      }
      tutStepLbl.textContent = step.title || '튜토리얼';
      tutCounter.textContent = `${tutIdx + 1} / ${tutSteps.length}`;
      tutText.textContent = step.text;
      tutNextBtn.textContent = tutIdx === tutSteps.length - 1 ? '시작하기' : '다음';
      tutBackdrop.classList.remove('hidden');
      tutCallout.classList.remove('hidden');
      requestAnimationFrame(() => positionCallout(target));
    }

    window.addEventListener('resize', () => {
      if (!tutActive) return;
      const step = tutSteps[tutIdx];
      if (step) positionCallout(document.querySelector(step.sel));
    });

    document.getElementById('ch-tut-exit').addEventListener('click', () => {
      playTone(480, 0.05, 0.03);
      stopTutorial(true);
    });
    tutNextBtn.addEventListener('click', () => {
      playTone(560, 0.05, 0.03);
      if (tutIdx >= tutSteps.length - 1) {
        stopTutorial(true);
      } else {
        showTutStep(tutIdx + 1);
      }
    });

    // Stage Modal (13 buttons: 튜토리얼 + 5종 개/고양이 + 실전 개/고양이)
    // Unlock rules: Cases unlock sequentially per species (무증상→경증→노령→중증→응급); 실전 unlocks after 튜토리얼.
    // Red stamps: 튜토리얼 '완료', 케이스 등급(S~F), 실전 최고 점수 숫자
    const stageModal = document.getElementById('ch-stage-modal');
    const stageListEl = document.getElementById('ch-stage-list');
    let activeStageId = cfg.initialStageId || stageRows[0][0].id;
    let pendingStageId = null;
    let initialStageSelectOpen = false;

    function applyStageSelection(stId) {
      activeStageId = stId;
      initialStageSelectOpen = false;
      renderStageList();
      playTone(540, 0.05, 0.03);
      stageModal.classList.add('hidden');
      clearStageGlow();
      if (typeof cfg.onSelectStage === 'function') {
        cfg.onSelectStage(stId);
      }
      if (stId === 'tutorial' && !cfg.customTutorial) {
        setTimeout(() => showTutStep(0), 60);
      }
    }

    function renderStageBtn(st) {
      const unlocked = isStageUnlocked(chNum, st.id);
      const res = getStageResult(chNum, st.id);
      const stampHtml = res && res.done && res.stamp ? `<span class="stamp-done">${res.stamp}</span>` : '';
      return `
        <button type="button" class="b-btn stage-btn ${st.id === activeStageId ? 'active' : ''} ${unlocked ? '' : 'is-locked'}" data-stage="${st.id}" ${unlocked ? '' : 'disabled aria-disabled="true"'}>
          <span>${st.name}</span>
          ${stampHtml}
        </button>
      `;
    }

    function renderStageList() {
      stageListEl.innerHTML = stageRows.map((row) => {
        if (row.length === 1) return renderStageBtn(row[0]);
        return `<div class="stage-row-2">${row.map(renderStageBtn).join('')}</div>`;
      }).join('');
      stageListEl.querySelectorAll('.stage-btn:not(.is-locked)').forEach((b) => {
        b.addEventListener('click', () => {
          const stId = b.dataset.stage;
          if (!isStageUnlocked(chNum, stId)) return;
          if (initialStageSelectOpen) {
            applyStageSelection(stId);
            return;
          }
          if (stId === activeStageId) {
            if (stId === 'tutorial' && !cfg.customTutorial) {
              applyStageSelection('tutorial');
              return;
            }
            playTone(520, 0.04, 0.025);
            stageModal.classList.add('hidden');
            return;
          }
          pendingStageId = stId;
          playTone(460, 0.06, 0.03);
          confirmModal.classList.remove('hidden');
        });
      });
    }
    renderStageList();

    // Shared Settings Modal + Main Screen Confirm Warning Modal
    const settingsModal = document.getElementById('ch-settings-modal');
    const confirmModal = document.getElementById('ch-confirm-main-modal');
    const fRange = document.getElementById('ch-font-range');
    const fMarks = document.querySelectorAll('#ch-font-marks button');
    const sToggle = document.getElementById('ch-sound-toggle');
    const sLbl = document.getElementById('ch-sound-lbl');
    const btnFs = document.getElementById('ch-btn-fs');
    const btnShare = document.getElementById('ch-btn-share');
    const toastEl = document.getElementById('ch-share-toast');

    function syncChSettings() {
      const lv = getFontLevel();
      fRange.value = String(lv);
      fMarks.forEach((b) => b.classList.toggle('active', Number(b.dataset.fval) === lv));
      const snd = isSoundOn();
      sToggle.classList.toggle('is-on', snd);
      sToggle.setAttribute('aria-checked', String(snd));
      sLbl.textContent = snd ? 'On' : 'Off';
      const fs = isFullscreenOn();
      btnFs.classList.toggle('active', fs);
      btnFs.textContent = fs ? '전체화면 종료' : '전체화면';
    }
    syncChSettings();

    fRange.addEventListener('input', () => { applyFontLevel(fRange.value); syncChSettings(); });
    fMarks.forEach((b) => b.addEventListener('click', () => { applyFontLevel(b.dataset.fval); syncChSettings(); playTone(520, 0.05, 0.03); }));
    sToggle.addEventListener('click', () => { setSound(!isSoundOn()); syncChSettings(); });
    btnFs.addEventListener('click', async () => {
      const on = await toggleFullscreen();
      btnFs.classList.toggle('active', on);
      btnFs.textContent = on ? '전체화면 종료' : '전체화면';
      playTone(560, 0.05, 0.03);
    });
    btnShare.addEventListener('click', async () => {
      playTone(580, 0.05, 0.03);
      const res = await shareSimulator();
      if (res.method === 'clipboard' && res.ok) {
        toastEl.textContent = '시뮬레이터 메인 링크가 클립보드에 복사되었습니다.';
        setTimeout(() => { toastEl.textContent = ''; }, 2400);
      } else if (res.method === 'native' && res.ok) {
        toastEl.textContent = '공유 창이 열렸습니다.';
        setTimeout(() => { toastEl.textContent = ''; }, 2000);
      }
    });

    document.getElementById('ch-btn-restart').addEventListener('click', () => {
      playTone(520, 0.05, 0.03);
      settingsModal.classList.add('hidden');
      clearStageGlow();
      if (typeof cfg.onRestartStage === 'function') {
        cfg.onRestartStage(activeStageId);
      } else if (typeof cfg.onSelectStage === 'function') {
        cfg.onSelectStage(activeStageId, { preserveCase: true });
      }
    });

    document.getElementById('ch-btn-main-warn').addEventListener('click', () => {
      pendingStageId = null;
      playTone(460, 0.06, 0.03);
      confirmModal.classList.remove('hidden');
    });
    document.getElementById('ch-confirm-no').addEventListener('click', () => {
      pendingStageId = null;
      confirmModal.classList.add('hidden');
    });
    confirmModal.addEventListener('click', (e) => {
      if (e.target === confirmModal) {
        pendingStageId = null;
        confirmModal.classList.add('hidden');
      }
    });
    document.getElementById('ch-confirm-yes').addEventListener('click', () => {
      confirmModal.classList.add('hidden');
      if (pendingStageId) {
        const targetStage = pendingStageId;
        pendingStageId = null;
        applyStageSelection(targetStage);
        return;
      }
      settingsModal.classList.add('hidden');
      navigateTo('index.html', { push: true });
    });

    // Open / Close Handlers
    document.getElementById('ch-btn-help').addEventListener('click', () => { goSlide(0); playTone(500, 0.05, 0.03); helpModal.classList.remove('hidden'); });
    document.getElementById('ch-help-close').addEventListener('click', () => helpModal.classList.add('hidden'));
    helpModal.addEventListener('click', (e) => { if (e.target === helpModal) helpModal.classList.add('hidden'); });

    document.getElementById('ch-btn-stage').addEventListener('click', () => {
      initialStageSelectOpen = false;
      clearStageGlow();
      renderStageList();
      playTone(500, 0.05, 0.03);
      stageModal.classList.remove('hidden');
    });
    function dismissStageModal() {
      const wasInitial = initialStageSelectOpen;
      initialStageSelectOpen = false;
      stageModal.classList.add('hidden');
      if (wasInitial && typeof cfg.onInitialStageClose === 'function') {
        cfg.onInitialStageClose();
      }
    }
    document.getElementById('ch-stage-close').addEventListener('click', dismissStageModal);
    stageModal.addEventListener('click', (e) => {
      if (e.target === stageModal) dismissStageModal();
    });

    document.getElementById('ch-btn-settings').addEventListener('click', () => { syncChSettings(); toastEl.textContent = ''; playTone(500, 0.05, 0.03); settingsModal.classList.remove('hidden'); });
    document.getElementById('ch-settings-close').addEventListener('click', () => settingsModal.classList.add('hidden'));
    settingsModal.addEventListener('click', (e) => { if (e.target === settingsModal) settingsModal.classList.add('hidden'); });

    if (!cfg.customTutorial) {
      if (!isStageComplete(chNum, 'tutorial')) {
        setTimeout(() => showTutStep(0), 120);
      } else {
        setTimeout(() => {
          initialStageSelectOpen = true;
          renderStageList();
          stageModal.classList.remove('hidden');
        }, 100);
      }
    }

    return {
      refreshStages: renderStageList,
      setActiveStage: (id) => { activeStageId = id; renderStageList(); },
      startTutorial: () => showTutStep(0),
      openStageModal: () => { clearStageGlow(); renderStageList(); stageModal.classList.remove('hidden'); }
    };
  }

  function bindCtrlHandle(handleEl, splitEl, onInteract) {
    if (!handleEl || !splitEl) return () => {};
    const ctrlEl = handleEl.closest('.ch1-control') || splitEl.querySelector('.ch1-control');
    const monEl = splitEl.querySelector('.ch1-monitor');
    const tabsEl = ctrlEl ? ctrlEl.querySelector('.ch1-ctrl-tabs') : null;

    function getHeaderHeight() {
      const hh = handleEl ? handleEl.getBoundingClientRect().height : 27;
      const th = tabsEl ? tabsEl.getBoundingClientRect().height : 47;
      return Math.max(66, Math.round(hh + th + 4));
    }

    function getBounds() {
      const splitRect = splitEl.getBoundingClientRect();
      const splitH = Math.max(300, splitRect.height || window.innerHeight - 80);
      const minH = getHeaderHeight();
      const pinnedEl = monEl ? monEl.querySelector('.ch1-sig-pinned') : null;
      const monMin = pinnedEl
        ? Math.min(96, Math.max(58, Math.round(pinnedEl.getBoundingClientRect().height + 6)))
        : 64;
      const maxH = Math.max(minH + 80, Math.round(splitH - monMin - 8));
      const defaultH = Math.round((splitH - 8) * (1.08 / 2.08));
      return { splitH, minH, maxH, defaultH };
    }

    let savedMode = 'default'; // 'default' | 'collapsed' | 'max' | 'ratio'
    let savedRatio = 0.52;

    function applySavedLayout() {
      if (!ctrlEl || dragging) return;
      if (window.innerWidth >= 960) {
        ctrlEl.style.flex = '';
        splitEl.classList.remove('ctrl-collapsed');
        return;
      }
      if (savedMode === 'collapsed') {
        ctrlEl.style.flex = '';
        splitEl.classList.add('ctrl-collapsed');
        return;
      }
      splitEl.classList.remove('ctrl-collapsed');
      if (savedMode === 'default') {
        ctrlEl.style.flex = '';
        return;
      }
      if (savedMode === 'max') {
        ctrlEl.style.flex = '0 0 calc(100% - 64px)';
      } else if (savedMode === 'ratio') {
        ctrlEl.style.flex = `0 0 ${(savedRatio * 100).toFixed(2)}%`;
      }
    }

    function setCollapsed(c) {
      if (window.innerWidth >= 960) {
        if (ctrlEl) ctrlEl.style.flex = '';
        splitEl.classList.remove('ctrl-collapsed');
        return;
      }
      if (c) {
        savedMode = 'collapsed';
        if (ctrlEl) ctrlEl.style.flex = '';
        splitEl.classList.add('ctrl-collapsed');
      } else {
        splitEl.classList.remove('ctrl-collapsed');
        if (savedMode === 'collapsed') {
          savedMode = 'default';
          if (ctrlEl) ctrlEl.style.flex = '';
        } else {
          applySavedLayout();
        }
      }
    }

    let dragging = false;
    let startY = 0;
    let startCtrlH = 0;
    let lastCtrlH = 0;
    let moved = false;
    let mode = null; // 'touch' | 'mouse'

    function getClientY(e) {
      if (e.touches && e.touches.length) return e.touches[0].clientY;
      if (e.changedTouches && e.changedTouches.length) return e.changedTouches[0].clientY;
      return e.clientY;
    }

    function applyHeight(nextH, bounds) {
      if (!ctrlEl) return;
      const clamped = Math.max(bounds.minH, Math.min(bounds.maxH, Math.round(nextH)));
      lastCtrlH = clamped;
      if (clamped <= bounds.minH + 6) {
        splitEl.classList.add('ctrl-collapsed');
        ctrlEl.style.flex = `0 0 ${bounds.minH}px`;
      } else {
        splitEl.classList.remove('ctrl-collapsed');
        ctrlEl.style.flex = `0 0 ${clamped}px`;
      }
    }

    function startDrag(e, nextMode) {
      if (window.innerWidth >= 960) return;
      if (dragging || !ctrlEl) return;
      if (e.cancelable) e.preventDefault();
      e.stopPropagation();
      if (typeof onInteract === 'function') onInteract();
      mode = nextMode;
      dragging = true;
      startY = getClientY(e);
      startCtrlH = ctrlEl.getBoundingClientRect().height;
      lastCtrlH = startCtrlH;
      moved = false;
      splitEl.classList.add('is-dragging');
      if (mode === 'touch') {
        window.addEventListener('touchmove', onMove, { passive: false });
        window.addEventListener('touchend', onEnd, { passive: false });
        window.addEventListener('touchcancel', onEnd, { passive: false });
      } else {
        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onEnd);
      }
    }

    function onMove(e) {
      if (!dragging) return;
      if (e.cancelable) e.preventDefault();
      const dy = getClientY(e) - startY;
      if (Math.abs(dy) > 6) moved = true;
      const bounds = getBounds();
      // 위로 드래그(dy < 0) -> 조작창 확장 & 모니터링창 축소 / 아래로 드래그(dy > 0) -> 조작창 축소 & 모니터링창 확장
      applyHeight(startCtrlH - dy, bounds);
    }

    function onEnd(e) {
      if (!dragging) return;
      if (e && e.cancelable) e.preventDefault();
      dragging = false;
      splitEl.classList.remove('is-dragging');
      if (mode === 'touch') {
        window.removeEventListener('touchmove', onMove);
        window.removeEventListener('touchend', onEnd);
        window.removeEventListener('touchcancel', onEnd);
      } else {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onEnd);
      }
      mode = null;
      if (typeof onInteract === 'function') onInteract();
      const bounds = getBounds();
      if (!moved) {
        // 단순 탭: 접힘 <-> 기본 펼침 토글
        if (splitEl.classList.contains('ctrl-collapsed')) {
          savedMode = 'default';
          ctrlEl.style.flex = '';
          splitEl.classList.remove('ctrl-collapsed');
        } else {
          savedMode = 'collapsed';
          ctrlEl.style.flex = '';
          splitEl.classList.add('ctrl-collapsed');
        }
      } else if (lastCtrlH <= bounds.minH + 40) {
        // 하단 끝 근처 -> 완전 최소화 스냅
        savedMode = 'collapsed';
        ctrlEl.style.flex = '';
        splitEl.classList.add('ctrl-collapsed');
      } else if (lastCtrlH >= bounds.maxH - 40) {
        // 상단 끝 근처 -> 완전 최대화 스냅 (CSS 상대값으로 키보드 전환 시 출렁임 0)
        savedMode = 'max';
        splitEl.classList.remove('ctrl-collapsed');
        ctrlEl.style.flex = '0 0 calc(100% - 64px)';
      } else if (Math.abs(lastCtrlH - bounds.defaultH) <= 60) {
        // 맨 처음 회색줄(중앙) 주변 위·아래 범위 -> 기본 위치로 자석 스냅
        savedMode = 'default';
        splitEl.classList.remove('ctrl-collapsed');
        ctrlEl.style.flex = '';
      } else {
        // 중간 임의 높이 유지 (CSS 비율 %로 키보드 열림/닫힘 시에도 출렁임 없이 고정)
        savedMode = 'ratio';
        savedRatio = Math.max(0.18, Math.min(0.92, lastCtrlH / Math.max(1, bounds.splitH)));
        splitEl.classList.remove('ctrl-collapsed');
        ctrlEl.style.flex = `0 0 ${(savedRatio * 100).toFixed(2)}%`;
      }
      playTone(480, 0.03, 0.02);
    }

    handleEl.addEventListener('touchstart', (e) => startDrag(e, 'touch'), { passive: false });
    handleEl.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      startDrag(e, 'mouse');
    });

    handleEl.addEventListener('click', (e) => {
      e.stopPropagation();
    });

    handleEl.addEventListener('keydown', (e) => {
      if (window.innerWidth >= 960) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setCollapsed(!splitEl.classList.contains('ctrl-collapsed'));
      }
    });

    const onViewportSync = () => {
      if (!splitEl.isConnected) return;
      requestAnimationFrame(() => applySavedLayout());
    };
    window.addEventListener('resize', onViewportSync);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', onViewportSync);
    }
    if (ctrlEl) {
      ctrlEl.addEventListener('focusout', (e) => {
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) {
          setTimeout(onViewportSync, 80);
          setTimeout(onViewportSync, 260);
        }
      });
    }

    return setCollapsed;
  }

  applyFontLevel(getFontLevel());
  applySavedFullscreen();

  if (!window.__beta11BtnBlurBound) {
    window.__beta11BtnBlurBound = true;
    document.addEventListener('click', (e) => {
      if (e.detail === 0) return; // keep keyboard focus
      const btn = e.target && e.target.closest ? e.target.closest('.b-btn') : null;
      if (btn && typeof btn.blur === 'function') {
        btn.blur();
      }
    });
  }

  if (!window.__beta11PwaBound) {
    window.__beta11PwaBound = true;
    window.__beta11DeferredInstallPrompt = null;
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      window.__beta11DeferredInstallPrompt = e;
    });
    window.addEventListener('appinstalled', () => {
      window.__beta11DeferredInstallPrompt = null;
    });
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  function pinVisibleChatLogsToBottom() {
    document.querySelectorAll('.ch1-chat-log').forEach((log) => {
      if (!log.offsetParent && log.clientHeight === 0) return;
      requestAnimationFrame(() => {
        log.scrollTop = log.scrollHeight;
      });
    });
  }

  function initMobileChatStabilizer() {
    document.querySelectorAll('.ch1-chat-log').forEach((log) => {
      if (log.__b11ChatObs) return;
      const obs = new MutationObserver(() => {
        requestAnimationFrame(() => {
          log.scrollTop = log.scrollHeight;
        });
      });
      obs.observe(log, { childList: true });
      log.__b11ChatObs = obs;
    });

    document.querySelectorAll('.ch1-chat-form').forEach((form) => {
      if (form.__b11ChatBound) return;
      form.__b11ChatBound = true;
      const input = form.querySelector('input, textarea');
      if (input) {
        input.addEventListener('focus', () => {
          syncViewportHeight();
          pinVisibleChatLogsToBottom();
          setTimeout(() => {
            syncViewportHeight();
            pinVisibleChatLogsToBottom();
          }, 120);
          setTimeout(() => {
            syncViewportHeight();
            pinVisibleChatLogsToBottom();
          }, 280);
        });
      }
      form.addEventListener('submit', () => {
        if (window.scrollY !== 0 || window.scrollX !== 0) window.scrollTo(0, 0);
        pinVisibleChatLogsToBottom();
      });
    });
  }

  function syncViewportHeight() {
    try {
      const vv = window.visualViewport;
      const h = Math.round(vv ? vv.height : window.innerHeight);
      if (h > 100) {
        document.documentElement.style.setProperty('--app-h', `${h}px`);
        document.documentElement.style.setProperty('--app-height', `${h}px`);
      }
      const isKbd = Boolean(vv && (window.innerHeight - vv.height > 110));
      document.documentElement.classList.toggle('b11-kbd-open', isKbd);
      if (document.body) {
        document.body.classList.toggle('b11-standalone', isStandaloneApp());
      }
      if (window.scrollY !== 0 || window.scrollX !== 0) {
        window.scrollTo(0, 0);
      }
    } catch (_) {}
  }

  if (!window.__beta11ViewportBound) {
    window.__beta11ViewportBound = true;
    const syncDelayed = () => {
      syncViewportHeight();
      setTimeout(syncViewportHeight, 120);
      setTimeout(syncViewportHeight, 320);
    };
    syncViewportHeight();
    document.addEventListener('DOMContentLoaded', () => {
      syncViewportHeight();
      initMobileChatStabilizer();
    });
    window.addEventListener('load', syncDelayed);
    window.addEventListener('pageshow', syncDelayed);
    window.addEventListener('resize', syncViewportHeight);
    window.addEventListener('orientationchange', syncDelayed);
    document.addEventListener('fullscreenchange', syncDelayed);
    document.addEventListener('webkitfullscreenchange', syncDelayed);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', () => {
        syncViewportHeight();
        const active = document.activeElement;
        if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) {
          pinVisibleChatLogsToBottom();
        }
      });
      window.visualViewport.addEventListener('scroll', () => {
        if (window.scrollY !== 0 || window.scrollX !== 0) window.scrollTo(0, 0);
      });
    }
  }

  function isStandaloneApp() {
    try {
      return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
        || window.navigator.standalone === true;
    } catch (_) {
      return false;
    }
  }

  function isIOSDevice() {
    const ua = navigator.userAgent || '';
    return /iPad|iPhone|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  function isAndroidDevice() {
    return /Android/i.test(navigator.userAgent || '');
  }

  async function triggerAppInstall() {
    const platform = isIOSDevice() ? 'ios' : (isAndroidDevice() ? 'android' : 'other');
    if (isStandaloneApp()) {
      return { outcome: 'installed', platform };
    }
    if (platform === 'ios') {
      return { outcome: 'guide', platform: 'ios' };
    }
    const promptEvt = window.__beta11DeferredInstallPrompt;
    if (promptEvt && typeof promptEvt.prompt === 'function') {
      try {
        window.__beta11DeferredInstallPrompt = null;
        await promptEvt.prompt();
        const choice = await promptEvt.userChoice;
        if (choice && choice.outcome === 'accepted') {
          return { outcome: 'accepted', platform };
        }
        return { outcome: 'dismissed', platform };
      } catch (_) {
        return { outcome: 'guide', platform };
      }
    }
    return { outcome: 'guide', platform };
  }

  /* ================= Custom Translucent Overlay Scrollbar ================= */
  function initCustomScrollbar() {
    if (window.__beta11CustomScrollbarApi) {
      window.__beta11CustomScrollbarApi.refresh();
      return window.__beta11CustomScrollbarApi;
    }

    let track = document.getElementById('custom-scrollbar-track');
    let thumb = document.getElementById('custom-scrollbar-thumb');
    if (!track) {
      track = document.createElement('div');
      track.id = 'custom-scrollbar-track';
      track.setAttribute('aria-hidden', 'true');
      thumb = document.createElement('div');
      thumb.id = 'custom-scrollbar-thumb';
      track.appendChild(thumb);
    }

    function ensureMounted() {
      if (!track.isConnected && document.body) {
        document.body.appendChild(track);
      }
    }

    let activeEl = null;
    let hideTimer = null;
    let rafId = null;
    let dragging = false;
    let dragStartY = 0;
    let dragStartScrollTop = 0;
    let currentTrackH = 0;
    let currentThumbH = 28;
    let ro = null;
    let mo = null;

    function isScrollableEl(el) {
      if (!el || el.nodeType !== 1 || el === document.documentElement || el === document.body) return false;
      if (!el.isConnected) return false;
      const st = window.getComputedStyle(el);
      const oy = st.overflowY;
      if (oy !== 'auto' && oy !== 'scroll' && oy !== 'overlay') return false;
      return el.scrollHeight > el.clientHeight + 2;
    }

    function findScrollableAncestor(node) {
      let cur = node && node.nodeType === 1 ? node : (node ? node.parentElement : null);
      while (cur && cur !== document.body && cur !== document.documentElement) {
        if (isScrollableEl(cur)) return cur;
        cur = cur.parentElement;
      }
      return null;
    }

    function findDefaultScrollable() {
      const candidates = [
        document.querySelector('.modal-backdrop:not(.hidden) [style*="overflow-y:auto"]'),
        document.querySelector('.ch1-monitor-scroll'),
        document.querySelector('.ch1-pane:not(.pane-hidden)'),
        document.querySelector('.page-body')
      ];
      for (const el of candidates) {
        if (isScrollableEl(el)) return el;
      }
      return null;
    }

    function hideTrack() {
      track.classList.remove('is-idle', 'is-visible', 'is-hover', 'is-dragging', 'in-modal');
      track.style.height = '0px';
    }

    function wakeTrack() {
      if (!activeEl || !isScrollableEl(activeEl)) {
        hideTrack();
        return;
      }
      track.classList.remove('is-idle');
      track.classList.add('is-visible');
      if (hideTimer) clearTimeout(hideTimer);
      hideTimer = setTimeout(() => {
        if (dragging || track.classList.contains('is-hover')) return;
        track.classList.remove('is-visible');
        if (activeEl && isScrollableEl(activeEl)) {
          track.classList.add('is-idle');
        }
      }, 1200);
    }

    function observeActive(el) {
      if (ro) {
        ro.disconnect();
      } else if (typeof ResizeObserver === 'function') {
        ro = new ResizeObserver(() => scheduleUpdate(false));
      }
      if (mo) {
        mo.disconnect();
      } else if (typeof MutationObserver === 'function') {
        mo = new MutationObserver(() => scheduleUpdate(false));
      }
      if (!el) return;
      if (ro) {
        ro.observe(el);
        if (el.firstElementChild) ro.observe(el.firstElementChild);
      }
      if (mo) {
        mo.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
      }
    }

    function setActive(el, shouldWake) {
      if (el && el !== activeEl) {
        activeEl = el;
        observeActive(activeEl);
      }
      scheduleUpdate(Boolean(shouldWake));
    }

    function updateNow(shouldWake) {
      rafId = null;
      ensureMounted();
      const openOverlay = document.querySelector('.modal-backdrop:not(.hidden), .ch4-qa-backdrop:not(.hidden), .ch4-cd-backdrop:not(.hidden)');
      if (!activeEl || !activeEl.isConnected || !isScrollableEl(activeEl)) {
        const fallback = findDefaultScrollable();
        if (fallback !== activeEl) {
          activeEl = fallback;
          observeActive(activeEl);
        }
      }
      if (!activeEl || !isScrollableEl(activeEl)) {
        hideTrack();
        return;
      }
      const inModal = Boolean(activeEl.closest && activeEl.closest('.modal-backdrop:not(.hidden)'));
      if (openOverlay && !inModal) {
        hideTrack();
        return;
      }
      track.classList.toggle('in-modal', inModal);
      const rect = activeEl.getBoundingClientRect();
      if (rect.width < 20 || rect.height < 40) {
        hideTrack();
        return;
      }

      const insetY = 4;
      const trackTop = Math.round(rect.top + insetY);
      const trackH = Math.max(28, Math.round(rect.height - insetY * 2));
      const trackLeft = Math.round(rect.right - 14);

      const viewH = activeEl.clientHeight;
      const scrollH = activeEl.scrollHeight;
      const maxScroll = Math.max(1, scrollH - viewH);
      const thumbH = Math.max(28, Math.min(trackH, Math.round((viewH / scrollH) * trackH)));
      const maxThumbTop = Math.max(0, trackH - thumbH);
      const ratio = Math.max(0, Math.min(1, activeEl.scrollTop / maxScroll));
      const thumbTop = Math.round(ratio * maxThumbTop);

      currentTrackH = trackH;
      currentThumbH = thumbH;

      track.style.top = `${trackTop}px`;
      track.style.left = `${trackLeft}px`;
      track.style.height = `${trackH}px`;
      thumb.style.height = `${thumbH}px`;
      thumb.style.transform = `translateY(${thumbTop}px)`;

      if (shouldWake) {
        wakeTrack();
      } else if (!track.classList.contains('is-visible') && !track.classList.contains('is-hover') && !dragging) {
        track.classList.add('is-idle');
      }
    }

    function scheduleUpdate(shouldWake) {
      if (shouldWake) wakeTrack();
      if (rafId) return;
      rafId = requestAnimationFrame(() => updateNow(shouldWake));
    }

    // Scroll capture on any scrollable container
    document.addEventListener('scroll', (e) => {
      const target = e.target;
      if (isScrollableEl(target)) {
        setActive(target, true);
      }
    }, true);

    // Mouse proximity / hover detection
    document.addEventListener('pointermove', (e) => {
      if (dragging || e.pointerType === 'touch') return;
      const scroller = findScrollableAncestor(e.target);
      if (!scroller) return;
      const rect = scroller.getBoundingClientRect();
      const nearRight = (rect.right - e.clientX) <= 44 && e.clientX <= rect.right + 8;
      if (scroller !== activeEl || nearRight) {
        setActive(scroller, nearRight);
      }
    }, { passive: true });

    // Touch start attaches active scrollable container
    document.addEventListener('touchstart', (e) => {
      const scroller = findScrollableAncestor(e.target);
      if (scroller) setActive(scroller, true);
    }, { passive: true });

    // Hover state on track
    track.addEventListener('pointerenter', () => {
      track.classList.add('is-hover');
      if (hideTimer) clearTimeout(hideTimer);
    });
    track.addEventListener('pointerleave', () => {
      track.classList.remove('is-hover');
      if (!dragging) wakeTrack();
    });

    // Drag scrolling & track click-to-jump
    track.addEventListener('pointerdown', (e) => {
      if (!activeEl || !isScrollableEl(activeEl)) return;
      e.preventDefault();
      e.stopPropagation();

      const maxScroll = Math.max(1, activeEl.scrollHeight - activeEl.clientHeight);
      const maxThumbTop = Math.max(1, currentTrackH - currentThumbH);

      if (e.target === thumb) {
        dragging = true;
        dragStartY = e.clientY;
        dragStartScrollTop = activeEl.scrollTop;
        track.classList.add('is-dragging');
        if (hideTimer) clearTimeout(hideTimer);
        if (track.setPointerCapture) {
          try { track.setPointerCapture(e.pointerId); } catch (_) {}
        }
      } else {
        // Click on track outside thumb -> jump smoothly to clicked position
        const rect = track.getBoundingClientRect();
        const clickY = e.clientY - rect.top - currentThumbH / 2;
        const ratio = Math.max(0, Math.min(1, clickY / maxThumbTop));
        activeEl.scrollTo({ top: ratio * maxScroll, behavior: 'smooth' });
        wakeTrack();
      }
    });

    const onDragMove = (e) => {
      if (!dragging || !activeEl) return;
      e.preventDefault();
      const maxScroll = Math.max(1, activeEl.scrollHeight - activeEl.clientHeight);
      const maxThumbTop = Math.max(1, currentTrackH - currentThumbH);
      const deltaY = e.clientY - dragStartY;
      activeEl.scrollTop = Math.max(0, Math.min(maxScroll, dragStartScrollTop + (deltaY / maxThumbTop) * maxScroll));
      updateNow(false);
    };

    const onDragEnd = () => {
      if (!dragging) return;
      dragging = false;
      track.classList.remove('is-dragging');
      wakeTrack();
    };

    window.addEventListener('pointermove', onDragMove, { passive: false });
    window.addEventListener('pointerup', onDragEnd);
    window.addEventListener('pointercancel', onDragEnd);
    window.addEventListener('resize', () => scheduleUpdate(false));
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', () => scheduleUpdate(false));
    }

    const api = {
      refresh() {
        ensureMounted();
        activeEl = findDefaultScrollable();
        observeActive(activeEl);
        scheduleUpdate(false);
      }
    };
    window.__beta11CustomScrollbarApi = api;

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => api.refresh(), { once: true });
    } else {
      api.refresh();
    }
    return api;
  }

  initCustomScrollbar();

  window.Beta11Settings = {
    getFontLevel,
    applyFontLevel,
    isSoundOn,
    setSound,
    isFullscreenOn,
    getStageResult,
    isStageComplete,
    isStagePassed,
    isStageUnlocked,
    saveStageResult,
    markStageComplete,
    resetProgress,
    triggerStageGlow,
    clearStageGlow,
    playTone,
    playStampSound,
    toggleFullscreen,
    shareSimulator,
    isStandaloneApp,
    isIOSDevice,
    isAndroidDevice,
    triggerAppInstall,
    initCustomScrollbar,
    navigateTo,
    initChapterCommon,
    bindCtrlHandle
  };
})();
