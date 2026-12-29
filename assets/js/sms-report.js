/* ============================================================================
   천상천 상인회 문자·사진·영상 제보 모달 (sms-report.js)
   - 수신 번호: 010-5439-6532
   - 휴대폰에서 사진·영상 선택 + 미리보기
   - 지원 기기: Web Share API(파일+내용 함께 전달)
   - 공통/대체: 문자 앱(sms:)에 작성 내용 자동 채움
   ========================================================================== */
(function () {
  'use strict';

  var SMS_NUMBER = '010-5439-6532';
  var SMS_DIGITS = '01054396532';
  var modal = document.getElementById('smsModal');
  if (!modal) return;

  var openers = document.querySelectorAll('[data-open-sms]');
  var closers = modal.querySelectorAll('[data-sms-close]');
  var form = document.getElementById('smsForm');
  var catEl = document.getElementById('smsCategory');
  var titleEl = document.getElementById('smsTitle');
  var bodyEl = document.getElementById('smsContent');
  var senderEl = document.getElementById('smsSender');
  var fileEl = document.getElementById('smsFiles');
  var previewEl = document.getElementById('smsPreview');
  var fileInfoEl = document.getElementById('smsFileInfo');
  var statusEl = document.getElementById('smsStatus');
  var shareBtn = document.getElementById('smsShareBtn');
  var smsLinkBtn = document.getElementById('smsOpenAppBtn');
  var selectedFiles = [];

  function setStatus(msg, isError) {
    statusEl.textContent = msg || '';
    statusEl.classList.toggle('is-error', Boolean(isError));
    statusEl.hidden = !msg;
  }

  function buildMessage() {
    var cat = (catEl.value || '기타 의견').trim();
    var title = (titleEl.value || '').trim();
    var body = (bodyEl.value || '').trim();
    var sender = (senderEl.value || '').trim();
    var lines = ['[천상천 상인회 제보·의견]', '구분: ' + cat];
    if (title) lines.push('제목/위치: ' + title);
    if (body) lines.push('내용: ' + body);
    if (sender) lines.push('보낸분: ' + sender);
    if (selectedFiles.length > 0) {
      lines.push('첨부 파일: ' + selectedFiles.length + '개 (문자 앱에서 첨부)');
    }
    return lines.join('\n');
  }

  function buildSmsHref() {
    var text = encodeURIComponent(buildMessage());
    var isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    return isIOS
      ? 'sms:' + SMS_DIGITS + '&body=' + text
      : 'sms:' + SMS_DIGITS + '?body=' + text;
  }

  function refreshSmsHref() {
    smsLinkBtn.setAttribute('href', buildSmsHref());
  }

  function formatBytes(bytes) {
    if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + 'KB';
    return (bytes / (1024 * 1024)).toFixed(1) + 'MB';
  }

  function renderPreviews() {
    previewEl.innerHTML = '';
    if (selectedFiles.length === 0) {
      fileInfoEl.textContent = '선택된 파일 없음 (사진·동영상 여러 개 선택 가능)';
      previewEl.hidden = true;
      refreshSmsHref();
      return;
    }

    var totalBytes = selectedFiles.reduce(function (sum, f) { return sum + f.size; }, 0);
    fileInfoEl.textContent = '선택됨: ' + selectedFiles.length + '개 (' + formatBytes(totalBytes) + ')';
    previewEl.hidden = false;

    selectedFiles.forEach(function (file, idx) {
      var item = document.createElement('div');
      item.className = 'sms-preview__item';

      var url = URL.createObjectURL(file);
      if (file.type && file.type.indexOf('video/') === 0) {
        var vid = document.createElement('video');
        vid.src = url;
        vid.muted = true;
        vid.playsInline = true;
        vid.preload = 'metadata';
        item.appendChild(vid);
        var badge = document.createElement('span');
        badge.className = 'sms-preview__badge';
        badge.textContent = '영상';
        item.appendChild(badge);
      } else {
        var img = document.createElement('img');
        img.src = url;
        img.alt = file.name || '선택한 사진';
        item.appendChild(img);
      }

      var rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'sms-preview__remove';
      rm.setAttribute('aria-label', (file.name || '파일') + ' 삭제');
      rm.textContent = '×';
      rm.addEventListener('click', function () {
        URL.revokeObjectURL(url);
        selectedFiles.splice(idx, 1);
        renderPreviews();
      });
      item.appendChild(rm);

      previewEl.appendChild(item);
    });

    refreshSmsHref();
  }

  function openModal() {
    modal.setAttribute('aria-hidden', 'false');
    modal.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    setStatus('', false);
    refreshSmsHref();
    setTimeout(function () { titleEl.focus(); }, 60);
  }

  function closeModal() {
    modal.setAttribute('aria-hidden', 'true');
    modal.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  Array.prototype.forEach.call(openers, function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      openModal();
    });
  });

  Array.prototype.forEach.call(closers, function (btn) {
    btn.addEventListener('click', closeModal);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) {
      closeModal();
    }
  });

  [catEl, titleEl, bodyEl, senderEl].forEach(function (el) {
    el.addEventListener('input', function () {
      refreshSmsHref();
      if (!statusEl.hidden) setStatus('', false);
    });
    el.addEventListener('change', refreshSmsHref);
  });

  fileEl.addEventListener('change', function () {
    var files = Array.prototype.slice.call(fileEl.files || []);
    if (files.length > 0) {
      files.forEach(function (f) {
        if (selectedFiles.length < 10) selectedFiles.push(f);
      });
      if (files.length >= 10 || selectedFiles.length >= 10) {
        setStatus('한 번에 최대 10개까지 선택할 수 있어요.', false);
      } else {
        setStatus('', false);
      }
      renderPreviews();
    }
    fileEl.value = '';
  });

  shareBtn.addEventListener('click', function () {
    var title = (titleEl.value || '').trim();
    var body = (bodyEl.value || '').trim();
    if (!title && !body && selectedFiles.length === 0) {
      setStatus('제목·내용 또는 사진·영상을 하나 이상 입력해 주세요.', true);
      titleEl.focus();
      return;
    }

    var text = buildMessage();
    if (navigator.share) {
      var shareData = { text: text };
      var canAttach = selectedFiles.length > 0 && navigator.canShare && navigator.canShare({ files: selectedFiles });
      if (canAttach) {
        shareData.files = selectedFiles;
      }
      navigator.share(shareData)
        .then(function () {
          setStatus('공유 창이 열렸습니다. 받는 사람 ' + SMS_NUMBER + '로 보내 주세요!', false);
        })
        .catch(function (err) {
          if (err && err.name === 'AbortError') return;
          setStatus('이 기기에서는 사진 직접 공유가 지원되지 않아요. 아래 [문자 앱 열기]를 눌러 첨부해 주세요.', true);
        });
    } else {
      setStatus('이 브라우저는 바로 공유를 지원하지 않아요. 아래 [문자 앱 열기]를 눌러 전송해 주세요.', true);
    }
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    refreshSmsHref();
    window.location.href = buildSmsHref();
  });

  smsLinkBtn.addEventListener('click', function () {
    refreshSmsHref();
  });

  refreshSmsHref();
})();
