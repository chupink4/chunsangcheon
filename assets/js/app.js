/* ============================================================================
   천상천 상인회 홈페이지 동작 스크립트 (app.js)
   - data.js(window.CSC_DATA)의 데이터를 화면에 렌더링
   - 월간지 뷰어 모달 / 기사 상세 모달 / 필터·검색 / 영상 / 계획 / 모바일 메뉴
   ========================================================================== */
(function () {
  'use strict';

  var DATA = window.CSC_DATA;
  if (!DATA) { console.error('CSC_DATA가 없습니다. assets/js/data.js를 확인하세요.'); return; }

  /* ── 작은 도우미 ─────────────────────────────────────────── */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  }
  function telHref(phone) { return 'tel:' + String(phone || '').replace(/[^0-9+]/g, ''); }

  var CAT = {};
  DATA.categories.forEach(function (c) { CAT[c.id] = c; });
  var ISSUE = {};
  DATA.issues.forEach(function (i) { ISSUE[i.month] = i; });
  var ART = {};
  DATA.articles.forEach(function (a) { ART[a.id] = a; });

  // 최신호부터(월 내림차순, 같은 달은 1→6번 순)
  var issuesDesc = DATA.issues.slice().sort(function (a, b) { return b.vol - a.vol; });
  var issuesAsc = DATA.issues.slice().sort(function (a, b) { return a.vol - b.vol; });
  function isRecord(a) { return !!a && a.month === 'record'; }
  function cmpRecordAsc(a, b) { return String(a.date || '').localeCompare(String(b.date || '')) || (a.no - b.no); }
  var recordsAsc = DATA.articles.filter(isRecord).sort(cmpRecordAsc);
  var articlesDesc = DATA.articles.slice().sort(function (a, b) {
    if (a.month !== b.month) {
      if (a.month === 'record') return -1;
      if (b.month === 'record') return 1;
      return a.month < b.month ? 1 : -1;
    }
    if (a.month === 'record') return cmpRecordAsc(b, a);
    return a.no - b.no;
  });
  function artsOfMonth(month) {
    if (month === 'record') return recordsAsc.slice();
    return articlesDesc.filter(function (a) { return a.month === month; }).sort(function (a, b) { return a.no - b.no; });
  }

  var state = { month: 'all', cat: 'all', status: 'all', q: '', limit: 12 };
  var PAGE = 12;

  /* ── 카테고리 아이콘 (선 아이콘) ─────────────────────────── */
  var ICONS = {
    pedestrian: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="13" cy="4.4" r="2.1"/><path d="M13 7.2v4.9l3 2.6V19M13 12.1l-3.1 2.6-1 4.3M13 8.4l-3.2 2-1 3"/></svg>',
    environment: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19c0-8.3 5.2-13.2 14.2-13.2 0 9-5 14.2-13.2 14.2"/><path d="M5 19c3.2-4.2 6.4-6.6 10.6-8.4"/></svg>',
    commerce: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10 5.6 5h12.8L20 10"/><path d="M4 10h16v9.5H4z"/><path d="M9.5 19.5V14h5v5.5"/><path d="M4 10c0 1.5 1.2 2.6 2.7 2.6S9.3 11.5 9.3 10c0 1.5 1.2 2.6 2.7 2.6s2.7-1.1 2.7-2.6c0 1.5 1.2 2.6 2.7 2.6S20 11.5 20 10"/></svg>',
    admin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="M10 12h5M10 15.5h5"/></svg>'
  };

  /* ── 통계 · 히어로 최신호 ────────────────────────────────── */
  function renderStats() {
    var done = DATA.articles.filter(function (a) { return a.statusType === 'done'; }).length;
    var partners = DATA.articles.filter(function (a) { return a.contacts && a.contacts.length; }).length;
    var map = { issues: DATA.issues.length, articles: DATA.articles.length, done: done, partners: partners };
    $$('[data-stat]').forEach(function (el) {
      var k = el.getAttribute('data-stat');
      if (map[k] != null) el.textContent = map[k];
    });
    var latest = ISSUE[DATA.meta.latestMonth] || issuesDesc[0];
    var badge = $('#heroLatestBadge'), date = $('#heroLatestDate');
    if (badge) badge.textContent = latest.monthLabel + ' · Vol.' + latest.vol;
    if (date) date.textContent = latest.publishedLabel + ' 발행';
  }

  /* ── 핵심 활동 카테고리 카드 ─────────────────────────────── */
  function renderCategories() {
    var grid = $('#catGrid');
    if (!grid) return;
    grid.innerHTML = DATA.categories.map(function (c) {
      var count = DATA.articles.filter(function (a) { return a.category === c.id; }).length;
      return '<button type="button" class="cat-card" style="--cat:' + c.color + ';--cat-bg:' + c.bg + '" data-cat-jump="' + c.id + '">' +
        '<span class="cat-card__icon">' + (ICONS[c.id] || '') + '</span>' +
        '<span class="cat-card__label">' + esc(c.label) + '</span>' +
        '<span class="cat-card__desc">' + esc(c.desc) + '</span>' +
        '<span class="cat-card__foot">' +
          '<span class="cat-card__count"><strong>' + count + '</strong>건</span>' +
          '<span class="cat-card__arrow" aria-hidden="true">→</span>' +
        '</span>' +
      '</button>';
    }).join('');
  }

  /* ── 월간지 아카이브 ─────────────────────────────────────── */
  function renderIssues() {
    var grid = $('#issueGrid');
    if (!grid) return;
    grid.innerHTML = issuesDesc.map(function (iss, idx) {
      var arts = artsOfMonth(iss.month);
      var shown = arts.slice(0, 3).map(function (a) {
        return '<button type="button" class="issue-card__title-btn" data-open-article="' + a.id + '">' + esc(a.title) + '</button>';
      }).join('');
      var rest = arts.length - 3;
      return '<article class="issue-card">' +
        '<button type="button" class="issue-card__thumb" data-open-issue="' + iss.month + '" aria-label="' + esc(iss.monthLabel) + ' 크게 보기">' +
          '<img src="' + iss.thumb + '" alt="천상천 상인회 월간지 ' + esc(iss.monthLabel) + ' 표지" width="520" height="735" loading="' + (idx === 0 ? 'eager' : 'lazy') + '">' +
          '<span class="issue-card__ribbon">Vol. ' + iss.vol + '</span>' +
          (idx === 0 ? '<span class="issue-card__latest">최신호</span>' : '') +
          '<span class="issue-card__zoom" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M10 3a7 7 0 1 0 4.3 12.54l4.58 4.58 1.42-1.42-4.58-4.58A7 7 0 0 0 10 3Zm0 2a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm-1 2v2H7v2h2v2h2v-2h2V9h-2V7H9Z"/></svg></span>' +
        '</button>' +
        '<div class="issue-card__body">' +
          '<div class="issue-card__meta"><span class="issue-card__label">' + esc(iss.monthLabel) + '</span><span class="issue-card__date">' + esc(iss.publishedLabel) + ' 발행</span></div>' +
          '<div class="issue-card__titles">' + shown + (rest > 0 ? '<span class="issue-card__more">외 ' + rest + '건의 소식</span>' : '') + '</div>' +
          '<div class="issue-card__actions">' +
            '<button type="button" class="btn btn--soft" data-open-issue="' + iss.month + '">크게 보기</button>' +
            '<a class="btn btn--outline" href="' + iss.pdf + '" target="_blank" rel="noopener">PDF 열기</a>' +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('');
  }

  /* ── 월별 타임라인 · 카테고리 칩 ─────────────────────────── */
  function renderMonthRail() {
    var rail = $('#monthRail');
    if (!rail) return;
    var total = DATA.articles.length;
    var html = '<button type="button" class="month-btn month-btn--all' + (state.month === 'all' ? ' is-active' : '') + '" data-month="all" aria-pressed="' + (state.month === 'all') + '">' +
      '<span class="month-btn__vol">ALL</span><span class="month-btn__label">전체</span><span class="month-btn__count">' + total + '건</span></button>';
    html += issuesAsc.map(function (iss) {
      var count = DATA.articles.filter(function (a) { return a.month === iss.month; }).length;
      var active = state.month === iss.month;
      return '<button type="button" class="month-btn' + (active ? ' is-active' : '') + '" data-month="' + iss.month + '" aria-pressed="' + active + '" title="' + esc(iss.monthLabel) + '">' +
        '<span class="month-btn__vol">Vol.' + (iss.vol < 10 ? '0' + iss.vol : iss.vol) + '</span>' +
        '<span class="month-btn__label">' + Number(iss.month.slice(5, 7)) + '월</span>' +
        '<span class="month-btn__count">' + count + '건</span>' +
      '</button>';
    }).join('');
    if (recordsAsc.length) {
      var recActive = state.month === 'record';
      html += '<button type="button" class="month-btn month-btn--record' + (recActive ? ' is-active' : '') + '" data-month="record" aria-pressed="' + recActive + '" title="상인회 활동 기록">' +
        '<span class="month-btn__vol">RECORD</span><span class="month-btn__label">기록</span><span class="month-btn__count">' + recordsAsc.length + '건</span>' +
      '</button>';
    }
    rail.innerHTML = html;
  }

  function renderCatChips() {
    var box = $('#catChips');
    if (!box) return;
    var total = DATA.articles.length;
    var html = '<button type="button" class="cat-chip cat-chip--all' + (state.cat === 'all' ? ' is-active' : '') + '" data-cat="all" aria-pressed="' + (state.cat === 'all') + '"><span class="dot"></span>전체<span class="cnt">' + total + '</span></button>';
    html += DATA.categories.map(function (c) {
      var count = DATA.articles.filter(function (a) { return a.category === c.id; }).length;
      var active = state.cat === c.id;
      return '<button type="button" class="cat-chip' + (active ? ' is-active' : '') + '" style="--cat:' + c.color + ';--cat-bg:' + c.bg + '" data-cat="' + c.id + '" aria-pressed="' + active + '"><span class="dot"></span>' + esc(c.label) + '<span class="cnt">' + count + '</span></button>';
    }).join('');
    box.innerHTML = html;
  }

  function syncFilterUI() {
    $$('#monthRail .month-btn').forEach(function (b) {
      var on = b.getAttribute('data-month') === state.month;
      b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on);
    });
    $$('#catChips .cat-chip').forEach(function (b) {
      var on = b.getAttribute('data-cat') === state.cat;
      b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on);
    });
    var ss = $('#statusSelect'); if (ss) ss.value = state.status;
    var si = $('#searchInput'); if (si && si.value !== state.q) si.value = state.q;
    var sc = $('#searchClear'); if (sc) sc.hidden = !state.q;
    var dirty = state.month !== 'all' || state.cat !== 'all' || state.status !== 'all' || !!state.q;
    var rf = $('#resetFilters'); if (rf) rf.hidden = !dirty;
  }

  /* ── 기사 필터·검색 ──────────────────────────────────────── */
  function getFiltered() {
    var tokens = state.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return articlesDesc.filter(function (a) {
      if (state.month !== 'all' && a.month !== state.month) return false;
      if (state.cat !== 'all' && a.category !== state.cat) return false;
      if (state.status !== 'all' && a.statusType !== state.status) return false;
      if (!tokens.length) return true;
      var iss = ISSUE[a.month];
      var hay = [
        a.title, a.summary, a.body, (a.points || []).join(' '), a.statusText,
        a.dateLabel || '', isRecord(a) ? '상인회 기록 자료실' : '',
        CAT[a.category] ? CAT[a.category].label : '', iss ? iss.monthLabel : '',
        (a.contacts || []).map(function (c) { return [c.org, c.person, c.phone, c.label].filter(Boolean).join(' '); }).join(' ')
      ].join(' ').toLowerCase();
      return tokens.every(function (t) { return hay.indexOf(t) !== -1; });
    });
  }

  function contactPreview(a) {
    if (!a.contacts || !a.contacts.length) return '';
    var c = a.contacts[0];
    var extra = a.contacts.length > 1 ? ' 외 ' + (a.contacts.length - 1) + '곳' : '';
    return '<div class="news-card__contact">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.24 11.4 11.4 0 0 0 3.6.58 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.58 3.6a1 1 0 0 1-.25 1l-2.23 2.2Z"/></svg>' +
      '<span class="org">' + esc(c.org) + extra + '</span>' +
      '<a href="' + telHref(c.phone) + '" aria-label="' + esc(c.org) + ' 전화 ' + esc(c.phone) + '">' + esc(c.phone) + '</a>' +
    '</div>';
  }

  function articleCard(a) {
    var c = CAT[a.category] || { color: '#1d4ed8', bg: '#e7efff', label: '' };
    var iss = ISSUE[a.month];
    var st = a.statusType;
    return '<article class="news-card" tabindex="0" role="button" aria-label="' + esc(a.title) + ' 자세히 보기" data-open-article="' + a.id + '" style="--cat:' + c.color + ';--cat-bg:' + c.bg + '">' +
      '<div class="news-card__media">' +
        '<img src="' + a.image + '" alt="' + esc(a.title) + ' 관련 사진" loading="lazy" width="640" height="400">' +
        '<span class="news-card__issue">' + (isRecord(a) ? '상인회 기록 · ' + esc(a.dateLabel || '') : 'Vol.' + a.vol + ' · ' + Number(a.month.slice(5, 7)) + '월호') + '</span>' +
      '</div>' +
      '<div class="news-card__body">' +
        '<div class="news-card__tags">' +
          '<span class="badge badge--cat">' + esc(c.label) + '</span>' +
          '<span class="status status--' + st + '">' + esc(a.statusText || (DATA.statusTypes[st] && DATA.statusTypes[st].label) || '') + '</span>' +
        '</div>' +
        '<h3 class="news-card__title">' + esc(a.title) + '</h3>' +
        '<p class="news-card__summary">' + esc(a.summary) + '</p>' +
        '<div class="news-card__foot">' + contactPreview(a) +
          '<span class="news-card__more">자세히 보기 <span aria-hidden="true">→</span></span>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function renderNews() {
    var grid = $('#newsGrid');
    if (!grid) return;
    var filtered = getFiltered();
    var shown = filtered.slice(0, state.limit);
    var total = DATA.articles.length;
    var dirty = state.month !== 'all' || state.cat !== 'all' || state.status !== 'all' || !!state.q;

    grid.innerHTML = shown.map(articleCard).join('');
    var empty = $('#newsEmpty');
    if (empty) empty.hidden = filtered.length !== 0;
    grid.hidden = filtered.length === 0;

    var count = $('#newsCount');
    if (count) {
      count.innerHTML = dirty
        ? '전체 ' + total + '건 중 조건에 맞는 <strong>' + filtered.length + '</strong>건' + (filtered.length > shown.length ? ' · 지금 ' + shown.length + '건 표시' : '')
        : '전체 <strong>' + total + '</strong>건' + (filtered.length > shown.length ? ' · 지금 ' + shown.length + '건 표시' : '');
    }
    var more = $('#loadMore');
    if (more) {
      var remain = filtered.length - shown.length;
      more.hidden = remain <= 0;
      var mc = $('#loadMoreCount');
      if (mc) mc.textContent = remain > 0 ? '(' + remain + '건)' : '';
    }
    syncFilterUI();
  }

  /* ── 현장 영상 ───────────────────────────────────────────── */
  function ytId(v) {
    if (v.youtubeId) return v.youtubeId;
    var m = String(v.url || '').match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{6,})/);
    return m ? m[1] : null;
  }
  function renderVideos() {
    var grid = $('#videoGrid');
    if (!grid) return;
    var vids = DATA.videos || [];
    if (!vids.length) {
      var labels = [
        ['보행·교통 안전 현장', '횡단보도·안전펜스·통학로'],
        ['환경·정비 현장', '쓰레기·하천·시설 정비'],
        ['상권 행사·소식', '축제·지원사업·캐릭터']
      ];
      grid.innerHTML = labels.map(function (l) {
        return '<div class="video-placeholder">' +
          '<span class="video-placeholder__play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></span>' +
          '<strong>현장 영상 준비 중</strong>' +
          '<span>' + l[0] + ' · ' + l[1] + '<br>유튜브 영상이 등록되면 이곳에서 바로 재생됩니다.</span>' +
        '</div>';
      }).join('');
      return;
    }
    grid.innerHTML = vids.map(function (v) {
      var id = ytId(v);
      var media = id
        ? '<div class="video-frame"><iframe src="https://www.youtube.com/embed/' + esc(id) + '" title="' + esc(v.title || '천상천 상인회 영상') + '" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div>'
        : '<div class="video-placeholder"><strong>' + esc(v.title || '영상') + '</strong><span>재생할 수 없는 영상 주소입니다.</span></div>';
      return '<article class="video-card">' + media +
        '<div class="video-card__body">' +
          '<p class="video-card__title">' + esc(v.title || '') + '</p>' +
          (v.desc ? '<p class="video-card__desc">' + esc(v.desc) + '</p>' : '') +
          (v.date ? '<p class="video-card__date">' + esc(v.date) + '</p>' : '') +
        '</div></article>';
    }).join('');
  }

  /* ── 앞으로의 계획 ───────────────────────────────────────── */
  function renderPlans() {
    var grid = $('#planGrid');
    if (!grid) return;
    grid.innerHTML = (DATA.plans || []).map(function (p, i) {
      return '<article class="plan-card" tabindex="0" role="button" data-open-article="' + p.articleId + '" aria-label="' + esc(p.title) + ' 관련 기사 보기">' +
        '<div class="plan-card__top">' +
          '<span class="plan-card__num">' + (i + 1 < 10 ? '0' : '') + (i + 1) + '</span>' +
          '<span class="plan-card__timeline">' + esc(p.timeline) + '</span>' +
        '</div>' +
        '<h3 class="plan-card__title">' + esc(p.title) + '</h3>' +
        '<p class="plan-card__desc">' + esc(p.desc) + '</p>' +
        '<span class="plan-card__link">관련 기사 보기 <span aria-hidden="true">→</span></span>' +
      '</article>';
    }).join('');
  }

  /* ── 모달 공통 ───────────────────────────────────────────── */
  var modal = $('#modal');
  var modalDialog = modal ? $('.modal__dialog', modal) : null;
  var modalBody = $('#modalBody');
  var modalBack = $('#modalBack');
  var modalTopTitle = $('#modalTopTitle');
  var stack = [];        // [{type:'issue', month} | {type:'article', id}]
  var lastFocus = null;
  var zoom = 1;

  function showModal() {
    if (!modal.classList.contains('is-open')) {
      lastFocus = document.activeElement;
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.classList.add('modal-open');
    }
    modalBack.hidden = stack.length <= 1;
    // 대화상자로 포커스 이동
    window.setTimeout(function () { try { modalDialog.focus({ preventScroll: true }); } catch (e) { modalDialog.focus(); } }, 20);
  }
  function closeModal() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    modalBody.innerHTML = '';
    stack = [];
    if (lastFocus && typeof lastFocus.focus === 'function') { try { lastFocus.focus({ preventScroll: true }); } catch (e) { lastFocus.focus(); } }
  }
  function navigate(entry) {
    var top = stack[stack.length - 1];
    if (top && top.type === entry.type && (top.month === entry.month || top.id === entry.id)) { renderTop(); showModal(); return; }
    stack.push(entry);
    renderTop();
    showModal();
  }
  function replaceTop(entry) {
    if (!stack.length) stack.push(entry); else stack[stack.length - 1] = entry;
    renderTop();
  }
  function goBack() {
    if (stack.length <= 1) return;
    stack.pop();
    renderTop();
    modalBack.hidden = stack.length <= 1;
  }
  function renderTop() {
    var top = stack[stack.length - 1];
    if (!top) return;
    if (top.type === 'issue') renderIssueView(top.month);
    else if (top.type === 'resource') renderResourceView(top.id);
    else renderArticleView(top.id);
  }

  /* ── 월간지 뷰어 ─────────────────────────────────────────── */
  function applyZoom() {
    var img = $('#viewerImg'), lbl = $('#zoomLabel'), out = $('#zoomOut');
    if (!img) return;
    img.style.width = (zoom * 100) + '%';
    if (lbl) lbl.textContent = Math.round(zoom * 100) + '%';
    if (out) out.disabled = zoom <= 1.0001;
  }

  function renderIssueView(month) {
    var iss = ISSUE[month];
    if (!iss) return;
    var arts = artsOfMonth(month);
    var ascIdx = issuesAsc.indexOf(iss);
    var prevIss = ascIdx > 0 ? issuesAsc[ascIdx - 1] : null;
    var nextIss = ascIdx < issuesAsc.length - 1 ? issuesAsc[ascIdx + 1] : null;

    modalDialog.classList.remove('modal__dialog--article', 'modal__dialog--resource');
    modalTopTitle.textContent = '월간지 크게 보기';
    zoom = 1;

    modalBody.innerHTML =
      '<div class="viewer-head">' +
        '<span class="viewer-head__vol">Vol. ' + iss.vol + '</span>' +
        '<h2 class="viewer-head__title" id="modalTitle">' + esc(iss.monthLabel) + '</h2>' +
        '<span class="viewer-head__date">' + esc(iss.publishedLabel) + ' 발행 · ' + esc(DATA.meta.newsletter) + '</span>' +
      '</div>' +
      '<div class="viewer-toolbar">' +
        '<span class="viewer-toolbar__group">' +
          '<button type="button" data-issue-nav="' + (prevIss ? prevIss.month : '') + '"' + (prevIss ? '' : ' disabled') + ' aria-label="이전 호">← ' + (prevIss ? prevIss.vol + '호' : '이전') + '</button>' +
          '<button type="button" data-issue-nav="' + (nextIss ? nextIss.month : '') + '"' + (nextIss ? '' : ' disabled') + ' aria-label="다음 호">' + (nextIss ? nextIss.vol + '호' : '다음') + ' →</button>' +
        '</span>' +
        '<span class="viewer-toolbar__group">' +
          '<button type="button" id="zoomOut" aria-label="축소">−</button>' +
          '<span class="zoom-label" id="zoomLabel">100%</span>' +
          '<button type="button" id="zoomIn" aria-label="확대">＋</button>' +
          '<button type="button" id="zoomFit">맞춤</button>' +
        '</span>' +
        '<span class="spacer"></span>' +
        '<a class="btn btn--pdf-ghost" href="' + iss.pdf + '#page=1&zoom=page-fit" target="_blank" rel="noopener">PDF 열기</a>' +
        '<a class="btn btn--pdf" href="' + iss.pdf + '" download="천상천 상인회 월간지 ' + esc(iss.monthLabel) + '.pdf">PDF 다운로드</a>' +
      '</div>' +
      '<div class="viewer-stage" id="viewerStage">' +
        '<img id="viewerImg" src="' + iss.preview + '" alt="천상천 상인회 월간지 ' + esc(iss.monthLabel) + ' 전체 면" width="1200" height="1697">' +
      '</div>' +
      '<p class="viewer-hint">＋ / − 버튼으로 확대할 수 있습니다. 원본 PDF는 위의 버튼으로 열거나 내려받을 수 있습니다.</p>' +
      '<div class="viewer-articles">' +
        '<h3>이 호의 주요 소식 (' + arts.length + '건)</h3>' +
        '<ol>' + arts.map(function (a) {
          var c = CAT[a.category];
          return '<li><button type="button" data-open-article="' + a.id + '"><span>' + esc(a.title) + '</span></button></li>';
        }).join('') + '</ol>' +
      '</div>';

    applyZoom();
    var stage = $('#viewerStage');
    if (stage) stage.scrollTop = 0;
  }

  function setZoom(next) {
    zoom = Math.max(1, Math.min(2.5, Math.round(next * 100) / 100));
    applyZoom();
    if (zoom <= 1) { var st = $('#viewerStage'); if (st) { st.scrollLeft = 0; st.scrollTop = 0; } }
  }

  /* ── 기사 상세 ───────────────────────────────────────────── */
  function renderArticleView(id) {
    var a = ART[id];
    if (!a) return;
    var rec = isRecord(a);
    var iss = ISSUE[a.month];
    var c = CAT[a.category] || { label: '', color: '#1d4ed8', bg: '#e7efff' };
    var st = a.statusType;
    var monthArts = artsOfMonth(a.month);
    var idx = monthArts.indexOf(a);
    var prevA = idx > 0 ? monthArts[idx - 1] : null;
    var nextA = idx < monthArts.length - 1 ? monthArts[idx + 1] : null;
    var volLabel = rec
      ? '상인회 기록 · ' + esc(a.dateLabel || '')
      : 'Vol.' + a.vol + ' · ' + esc(iss.monthLabel) + ' · ' + a.no + '번 소식';

    modalDialog.classList.remove('modal__dialog--resource');
    modalDialog.classList.add('modal__dialog--article');
    modalTopTitle.textContent = rec ? ('상인회 기록 · ' + (a.dateLabel || '')) : ('Vol.' + a.vol + ' · ' + iss.monthLabel);

    var contactsHtml = '';
    if (a.contacts && a.contacts.length) {
      contactsHtml =
        '<div class="article-contact-box">' +
          '<h3>관련 기관 연락처</h3>' +
          '<ul>' + a.contacts.map(function (ct) {
            return '<li>' +
              '<span class="org">' + esc(ct.org) + (ct.person ? '<small>' + esc(ct.person) + '</small>' : '') + (ct.label ? '<small>' + esc(ct.label) + '</small>' : '') + '</span>' +
              '<a class="tel" href="' + telHref(ct.phone) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.24 11.4 11.4 0 0 0 3.6.58 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.58 3.6a1 1 0 0 1-.25 1l-2.23 2.2Z"/></svg>' + esc(ct.phone) + '</a>' +
            '</li>';
          }).join('') + '</ul>' +
        '</div>';
    }

    var sourceHtml = rec
      ? '<div class="article-source">' +
          '<div class="article-source__text">출처 · <strong>천상천 상인회 자료실</strong><br>' + esc(a.dateLabel || '') + ' · 상인회 보관 자료를 바탕으로 정리</div>' +
        '</div>'
      : '<div class="article-source">' +
          '<div class="article-source__text">출처 · <strong>' + esc(DATA.meta.newsletter) + ' ' + esc(iss.monthLabel) + ' (Vol. ' + iss.vol + ')</strong><br>' + esc(iss.publishedLabel) + ' 발행</div>' +
          '<div class="article-source__actions">' +
            '<button type="button" class="btn btn--soft btn--sm" data-open-issue="' + a.month + '">이 호 월간지 보기</button>' +
            '<a class="btn btn--outline btn--sm" href="' + iss.pdf + '" target="_blank" rel="noopener">원본 PDF</a>' +
          '</div>' +
        '</div>';

    modalBody.innerHTML =
      '<div class="article-media"><img src="' + a.image + '" alt="' + esc(a.title) + ' 관련 사진"></div>' +
      '<div class="article-content">' +
        '<div class="article-tags">' +
          '<span class="badge badge--cat" style="--cat:' + c.color + ';--cat-bg:' + c.bg + '">' + esc(c.label) + '</span>' +
          '<span class="status status--' + st + '">' + esc(a.statusText) + '</span>' +
          '<span class="badge" style="background:#eef2f7;color:#475569">' + volLabel + '</span>' +
        '</div>' +
        '<h2 id="modalTitle">' + esc(a.title) + '</h2>' +
        (a.points && a.points.length ? '<ul class="article-points">' + a.points.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>' : '') +
        '<p class="article-body">' + esc(a.body) + '</p>' +
        contactsHtml +
        sourceHtml +
        '<div class="article-pager">' +
          '<button type="button" data-open-article="' + (prevA ? prevA.id : '') + '"' + (prevA ? '' : ' disabled') + '>◀ ' + (prevA ? esc(prevA.title) : '이전 소식 없음') + '</button>' +
          '<button type="button" data-open-article="' + (nextA ? nextA.id : '') + '"' + (nextA ? '' : ' disabled') + '>' + (nextA ? esc(nextA.title) : '다음 소식 없음') + ' ▶</button>' +
        '</div>' +
      '</div>';

    var body = modalBody;
    if (body) body.scrollTop = 0;
  }

  /* ── 상인회 발자취 · 자료실 · 가맹점 ─────────────────────── */
  var RECMAP = {};
  (DATA.resources || []).forEach(function (r) { RECMAP[r.id] = r; });
  var REC_STATE = { group: 'all', limit: 12 };

  function renderMilestones() {
    var box = $('#milestoneList');
    if (!box) return;
    box.innerHTML = (DATA.milestones || []).map(function (m) {
      return '<button type="button" class="milestone" data-open-article="' + m.articleId + '" aria-label="' + esc(m.title) + ' 기록 보기">' +
        '<span class="milestone__top"><span class="milestone__date">' + esc(m.dateLabel) + '</span><span class="milestone__tag">' + esc(m.tag) + '</span></span>' +
        '<span class="milestone__title">' + esc(m.title) + '</span>' +
        '<span class="milestone__desc">' + esc(m.desc) + '</span>' +
        '<span class="milestone__more">기록 보기 <span aria-hidden="true">→</span></span>' +
      '</button>';
    }).join('');
  }

  function renderRecordChips() {
    var box = $('#recordChips');
    if (!box) return;
    var groups = DATA.resourceGroups || [];
    var all = DATA.resources || [];
    box.innerHTML = groups.map(function (g) {
      var count = g.id === 'all' ? all.length : all.filter(function (r) { return r.group === g.id; }).length;
      var active = REC_STATE.group === g.id;
      return '<button type="button" class="cat-chip' + (active ? ' is-active' : '') + '" style="--cat:' + g.color + ';--cat-bg:#eef4fd" data-rec="' + g.id + '" aria-pressed="' + active + '"><span class="dot"></span>' + esc(g.label) + '<span class="cnt">' + count + '</span></button>';
    }).join('');
  }

  function recordCard(r) {
    var inner =
      '<div class="record-card__media">' +
        '<img src="' + r.thumb + '" alt="' + esc(r.title) + '" loading="lazy" width="640" height="420">' +
        '<span class="record-card__kind">' + (r.kind === 'pdf' ? 'PDF' : '이미지') + '</span>' +
      '</div>' +
      '<div class="record-card__body">' +
        '<div class="record-card__meta"><span>' + esc(r.dateLabel) + '</span><span>' + esc(r.meta) + '</span></div>' +
        '<h3 class="record-card__title">' + esc(r.title) + '</h3>' +
        '<p class="record-card__desc">' + esc(r.desc) + '</p>' +
        '<span class="record-card__more">' + (r.kind === 'pdf' ? 'PDF 보기' : '크게 보기') + ' <span aria-hidden="true">→</span></span>' +
      '</div>';
    if (r.kind === 'pdf') {
      return '<a class="record-card" href="' + r.file + '" target="_blank" rel="noopener" aria-label="' + esc(r.title) + ' PDF 열기">' + inner + '</a>';
    }
    return '<button type="button" class="record-card" data-open-resource="' + r.id + '" aria-label="' + esc(r.title) + ' 크게 보기">' + inner + '</button>';
  }

  function renderRecords() {
    var grid = $('#recordGrid');
    if (!grid) return;
    var all = DATA.resources || [];
    var list = all.filter(function (r) { return REC_STATE.group === 'all' || r.group === REC_STATE.group; });
    var shown = list.slice(0, REC_STATE.limit);
    grid.innerHTML = shown.map(recordCard).join('');
    var count = $('#recordCount');
    if (count) {
      count.innerHTML = (REC_STATE.group === 'all' ? '전체 자료 <strong>' + all.length + '</strong>건' : '자료 <strong>' + list.length + '</strong>건') +
        (list.length > shown.length ? ' · 지금 ' + shown.length + '건 표시' : '');
    }
    var more = $('#recordMore');
    if (more) {
      var remain = list.length - shown.length;
      more.hidden = remain <= 0;
      var mc = $('#recordMoreCount');
      if (mc) mc.textContent = remain > 0 ? '(' + remain + '건)' : '';
    }
    var empty = $('#recordEmpty');
    if (empty) empty.hidden = list.length !== 0;
    $$('#recordChips .cat-chip').forEach(function (b) {
      var on = b.getAttribute('data-rec') === REC_STATE.group;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on);
    });
  }

  function renderMerchants() {
    var box = $('#merchantList');
    if (!box) return;
    var m = DATA.merchants || {};
    var items = m.items || [];
    var adj = m.adjacent || {};
    var adjNames = adj.names || [];
    var adjLabel = adj.label || '인접 상점가';
    box.innerHTML = items.map(function (name, i) {
      var isAdj = adjNames.indexOf(name) >= 0;
      if (!isAdj) {
        return '<li class="merchant"><span class="merchant__no">' + (i + 1) + '</span>' + esc(name) + '</li>';
      }
      return '<li class="merchant merchant--adjacent"><span class="merchant__no">' + (i + 1) + '</span>' +
        '<span class="merchant__name">' + esc(name) + ' <span class="merchant__tag">' + esc(adjLabel) + '</span></span></li>';
    }).join('');
    var note = $('#merchantNote');
    if (note) note.textContent = m.note || '';
    var cnt = $('#merchantCount');
    if (cnt) cnt.textContent = m.countLabel || (items.length + '개소');
    var pdf = $('#merchantPdf');
    if (pdf && m.listPdf) pdf.setAttribute('href', m.listPdf);
  }

  function renderResourceView(id) {
    var r = RECMAP[id];
    if (!r) return;
    modalDialog.classList.remove('modal__dialog--article');
    modalDialog.classList.add('modal__dialog--resource');
    modalTopTitle.textContent = '자료실 · ' + r.title;
    var extra = (r.downloads || []).map(function (d) {
      return '<a class="btn btn--outline" href="' + d.href + '" download>' + esc(d.label) + '</a>';
    }).join('');
    modalBody.innerHTML =
      '<div class="resource-view">' +
        '<div class="resource-view__stage"><img src="' + r.file + '" alt="' + esc(r.title) + '"></div>' +
        '<div class="resource-view__info">' +
          '<div class="article-tags">' +
            '<span class="badge" style="background:#eef2f7;color:#475569">' + esc(r.dateLabel) + '</span>' +
            '<span class="badge" style="background:#eef2f7;color:#475569">' + esc(r.meta) + '</span>' +
          '</div>' +
          '<h2 id="modalTitle">' + esc(r.title) + '</h2>' +
          '<p class="resource-view__desc">' + esc(r.desc) + '</p>' +
          '<div class="resource-view__actions">' +
            '<a class="btn btn--outline" href="' + r.file + '" target="_blank" rel="noopener">새 창에서 크게 보기</a>' +
            '<a class="btn btn--pdf" href="' + r.file + '" download>원본 이미지 저장</a>' + extra +
          '</div>' +
        '</div>' +
      '</div>';
    if (modalBody) modalBody.scrollTop = 0;
  }

  /* ── 모달에서 데이터 열기 ────────────────────────────────── */
  function openIssue(month, push) {
    if (!ISSUE[month]) return;
    if (push) navigate({ type: 'issue', month: month });
    else { stack = [{ type: 'issue', month: month }]; renderTop(); showModal(); }
  }
  function openArticle(id, push) {
    if (!ART[id]) return;
    if (push) navigate({ type: 'article', id: id });
    else { stack = [{ type: 'article', id: id }]; renderTop(); showModal(); }
  }
  function openResource(id, push) {
    if (!RECMAP[id]) return;
    if (push) navigate({ type: 'resource', id: id });
    else { stack = [{ type: 'resource', id: id }]; renderTop(); showModal(); }
  }

  /* ── 이벤트 연결 ─────────────────────────────────────────── */
  function bindEvents() {
    // 페이지 전체 클릭 위임
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (!(t instanceof Element)) return;
      // 카드 안의 전화 링크는 모달을 열지 않고 통화 연결
      if (t.closest('a')) {
        var a = t.closest('a');
        if (a.getAttribute('href') && a.getAttribute('href').indexOf('tel:') === 0) return;
        if (modal && modal.contains(a)) return; // 모달 내부 링크는 아래 모달 처리로
        return;
      }
      var issueBtn = t.closest('[data-open-issue]');
      if (issueBtn) {
        var m = issueBtn.getAttribute('data-open-issue');
        if (modal && modal.contains(issueBtn)) openIssue(m, true);
        else openIssue(m, false);
        return;
      }
      var artBtn = t.closest('[data-open-article]');
      if (artBtn) {
        var id = artBtn.getAttribute('data-open-article');
        if (!id) return;
        if (modal && modal.contains(artBtn)) openArticle(id, true);
        else openArticle(id, false);
        return;
      }
      var resBtn = t.closest('[data-open-resource]');
      if (resBtn) {
        var rid = resBtn.getAttribute('data-open-resource');
        if (!rid) return;
        if (modal && modal.contains(resBtn)) openResource(rid, true);
        else openResource(rid, false);
        return;
      }
      var recChip = t.closest('#recordChips [data-rec]');
      if (recChip) {
        REC_STATE.group = recChip.getAttribute('data-rec'); REC_STATE.limit = 12; renderRecords(); return;
      }
      if (t.closest('#recordMore')) { REC_STATE.limit += 12; renderRecords(); return; }
      var catJump = t.closest('[data-cat-jump]');
      if (catJump) {
        state.cat = catJump.getAttribute('data-cat-jump');
        state.month = 'all'; state.status = 'all'; state.q = ''; state.limit = PAGE;
        renderNews();
        var news = document.getElementById('news');
        if (news) news.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      var monthBtn = t.closest('#monthRail [data-month]');
      if (monthBtn) {
        state.month = monthBtn.getAttribute('data-month'); state.limit = PAGE; renderNews(); return;
      }
      var catChip = t.closest('#catChips [data-cat]');
      if (catChip) {
        state.cat = catChip.getAttribute('data-cat'); state.limit = PAGE; renderNews(); return;
      }
      if (t.closest('#resetFilters') || t.closest('#emptyReset')) {
        state.month = 'all'; state.cat = 'all'; state.status = 'all'; state.q = ''; state.limit = PAGE;
        renderNews(); return;
      }
      if (t.closest('#loadMore')) {
        state.limit += PAGE; renderNews(); return;
      }
      if (t.closest('#searchClear')) {
        state.q = ''; state.limit = PAGE; renderNews();
        var si = $('#searchInput'); if (si) si.focus();
        return;
      }
      var zIn = t.closest('#zoomIn'), zOut = t.closest('#zoomOut'), zFit = t.closest('#zoomFit');
      if (zIn) { setZoom(zoom + 0.25); return; }
      if (zOut) { setZoom(zoom - 0.25); return; }
      if (zFit) { setZoom(1); return; }
      var issueNav = t.closest('[data-issue-nav]');
      if (issueNav) {
        var tm = issueNav.getAttribute('data-issue-nav');
        if (tm) replaceTop({ type: 'issue', month: tm });
        return;
      }
      if (t.closest('[data-open-latest]')) {
        var latest = ISSUE[DATA.meta.latestMonth] || issuesDesc[0];
        openIssue(latest.month, false);
        return;
      }
      if (t.closest('#modalBack')) { goBack(); return; }
      if (t.closest('[data-close]')) { closeModal(); return; }
    });

    // 키보드: 카드 열기 / ESC 닫기
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (modal && modal.classList.contains('is-open')) { closeModal(); return; }
        closeNav();
      }
      if ((e.key === 'Enter' || e.key === ' ') && e.target instanceof Element) {
        var card = e.target.closest('.news-card[data-open-article], .plan-card[data-open-article]');
        if (card && e.target === card) {
          e.preventDefault();
          openArticle(card.getAttribute('data-open-article'), false);
        }
        var rcard = e.target.closest('.record-card[data-open-resource]');
        if (rcard && e.target === rcard) {
          e.preventDefault();
          openResource(rcard.getAttribute('data-open-resource'), false);
        }
      }
    });

    // 검색 입력 (짧은 디바운스)
    var searchTimer = null;
    var si = $('#searchInput');
    if (si) {
      si.addEventListener('input', function () {
        var sc = $('#searchClear');
        if (sc) sc.hidden = !si.value;
        window.clearTimeout(searchTimer);
        searchTimer = window.setTimeout(function () {
          state.q = si.value; state.limit = PAGE; renderNews();
        }, 140);
      });
    }
    var ss = $('#statusSelect');
    if (ss) {
      ss.addEventListener('change', function () {
        state.status = ss.value; state.limit = PAGE; renderNews();
      });
    }

    // 모바일 메뉴
    var navToggle = $('.nav-toggle');
    var nav = $('#primaryNav');
    if (navToggle && nav) {
      navToggle.addEventListener('click', function () {
        var open = nav.classList.toggle('is-open');
        navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        navToggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
      });
      nav.addEventListener('click', function (e) {
        if (e.target instanceof Element && e.target.closest('a')) closeNav();
      });
    }
    function closeNav() {
      if (!nav || !navToggle) return;
      nav.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
      navToggle.setAttribute('aria-label', '메뉴 열기');
    }
    window.closeNav = closeNav;

    // 헤더 그림자
    var header = $('.site-header');
    if (header) {
      var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }

    // 현재 섹션 메뉴 표시
    if ('IntersectionObserver' in window) {
      var links = $$('#primaryNav a');
      var byId = {};
      links.forEach(function (l) { byId[l.getAttribute('href').slice(1)] = l; });
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          var id = en.target.id;
          links.forEach(function (l) { l.classList.remove('is-active'); });
          if (byId[id]) byId[id].classList.add('is-active');
        });
      }, { rootMargin: '-40% 0px -55% 0px', threshold: 0 });
      ['about', 'archive', 'news', 'records', 'videos', 'plans', 'report'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) io.observe(el);
      });
    }
  }

  /* ── 시작 ────────────────────────────────────────────────── */
  function init() {
    renderStats();
    renderCategories();
    renderIssues();
    renderMonthRail();
    renderCatChips();
    renderNews();
    renderVideos();
    renderPlans();
    renderMilestones();
    renderRecordChips();
    renderRecords();
    renderMerchants();
    bindEvents();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  // 디버깅·확장용 공개 API
  window.CSC_APP = { openIssue: openIssue, openArticle: openArticle, openResource: openResource, closeModal: closeModal, data: DATA };
})();
