(function () {
  if (window.__movyTvInstalled) {
    if (typeof window.__movyTvRefresh === 'function') window.__movyTvRefresh();
    return;
  }
  window.__movyTvInstalled = '1.4.0';

  const TV_LAYOUT_WIDTH = 1920;
  const FOCUS_STORAGE_PREFIX = 'movy-tv-focus:';
  const actionableSelector = [
    'a[href]', 'button', 'input:not([type="hidden"])', 'select', 'textarea',
    'summary', '[role="button"]', '[role="link"]', '[role="menuitem"]',
    '[role="option"]', '[role="tab"]', '[role="checkbox"]',
    '[tabindex]:not([tabindex="-1"])', '[onclick]'
  ].join(',');
  let playerControlMode = false;
  let playerSection = 'quality';

  function clamp(value, minimum, maximum) {
    return Math.max(minimum, Math.min(maximum, value));
  }

  function tvProfile() {
    const density = Number(window.devicePixelRatio) || 1;
    const cssWidth = Number(screen.width) || Number(innerWidth) || 1920;
    const cssHeight = Number(screen.height) || Number(innerHeight) || 1080;
    const physicalWidth = cssWidth * density;
    const physicalHeight = cssHeight * density;
    const shortSide = Math.min(physicalWidth, physicalHeight);
    const viewportScale = clamp(physicalWidth / (TV_LAYOUT_WIDTH * 2), 0.34, 1);
    const browseZoom = shortSide <= 760 ? 0.9 : (shortSide <= 1080 ? 0.84 : 0.82);
    return {
      viewportScale,
      browseZoom,
      safeX: shortSide <= 760 ? 0.08 : 0.06,
      safeY: shortSide <= 760 ? 0.14 : 0.12
    };
  }

  function installViewport() {
    const profile = tvProfile();
    let viewport = document.querySelector('meta[name="viewport"]');
    if (!viewport) {
      viewport = document.createElement('meta');
      viewport.name = 'viewport';
      (document.head || document.documentElement).prepend(viewport);
    }
    viewport.content = 'width=' + TV_LAYOUT_WIDTH
      + ', initial-scale=' + profile.viewportScale
      + ', minimum-scale=' + profile.viewportScale
      + ', maximum-scale=' + profile.viewportScale
      + ', user-scalable=no, viewport-fit=cover';
    document.documentElement.style.setProperty('--movy-tv-browse-zoom', String(profile.browseZoom));
    document.documentElement.style.setProperty('--movy-tv-browse-width', (100 / profile.browseZoom) + '%');
  }

  function installStyles() {
    if (document.getElementById('movy-firetv-style')) return;
    const style = document.createElement('style');
    style.id = 'movy-firetv-style';
    style.textContent = `
      html { scroll-behavior: auto !important; }
      html.movy-tv-browse-mode {
        zoom: var(--movy-tv-browse-zoom, 0.84) !important;
        width: var(--movy-tv-browse-width, 119.05%) !important;
      }
      html.movy-tv-player-mode {
        zoom: 1 !important;
        width: 100% !important;
      }
      body { overflow-x: hidden !important; }
      ::-webkit-scrollbar { width: 0 !important; height: 0 !important; }
      .movy-tv-focused {
        outline: clamp(3px, 0.2vw, 5px) solid #ffffff !important;
        outline-offset: clamp(3px, 0.2vw, 5px) !important;
        box-shadow: 0 0 0 clamp(7px, 0.45vw, 11px) rgba(229, 9, 20, 0.92), 0 12px 32px rgba(0, 0, 0, 0.9) !important;
        border-radius: 8px !important;
        position: relative !important;
        z-index: 2147483000 !important;
        filter: brightness(1.08) !important;
        scroll-margin: 12vh 8vw !important;
        transition: box-shadow 120ms ease, filter 120ms ease !important;
      }
      a:focus, button:focus, input:focus, select:focus, textarea:focus,
      summary:focus, [role="button"]:focus, [role="link"]:focus,
      [role="menuitem"]:focus, [role="option"]:focus, [role="tab"]:focus,
      [role="checkbox"]:focus, [tabindex]:focus {
        outline: clamp(3px, 0.2vw, 5px) solid #ffffff !important;
        outline-offset: clamp(3px, 0.2vw, 5px) !important;
        box-shadow: 0 0 0 clamp(7px, 0.45vw, 11px) rgba(229, 9, 20, 0.92), 0 12px 32px rgba(0, 0, 0, 0.9) !important;
        border-radius: 8px !important;
        position: relative !important;
        z-index: 2147483000 !important;
      }
      #movy-tv-remote-help {
        position: fixed !important;
        left: 50% !important;
        bottom: max(7vh, env(safe-area-inset-bottom, 0px)) !important;
        transform: translateX(-50%) !important;
        z-index: 2147483647 !important;
        max-width: 82vw !important;
        padding: clamp(16px, 1.2vw, 24px) clamp(24px, 2vw, 38px) !important;
        border: 1px solid rgba(255, 255, 255, 0.28) !important;
        border-radius: 12px !important;
        background: rgba(8, 8, 8, 0.94) !important;
        color: #ffffff !important;
        font: 600 clamp(20px, 1.35vw, 28px)/1.35 sans-serif !important;
        letter-spacing: 0.01em !important;
        text-align: center !important;
        box-shadow: 0 16px 48px rgba(0, 0, 0, 0.65) !important;
        pointer-events: none !important;
        opacity: 0 !important;
        transition: opacity 160ms ease !important;
      }
      #movy-tv-remote-help.movy-tv-help-visible { opacity: 1 !important; }
      #movy-tv-playback-status {
        position: fixed !important;
        left: 50% !important;
        top: 50% !important;
        transform: translate(-50%, -50%) !important;
        z-index: 2147483647 !important;
        padding: clamp(14px, 1vw, 22px) clamp(22px, 1.8vw, 34px) !important;
        border-radius: 10px !important;
        background: rgba(0, 0, 0, 0.82) !important;
        color: #ffffff !important;
        font: 600 clamp(20px, 1.35vw, 28px)/1.3 sans-serif !important;
        pointer-events: none !important;
        opacity: 0 !important;
        transition: opacity 140ms ease !important;
      }
      #movy-tv-playback-status.movy-tv-status-visible { opacity: 1 !important; }
      .movy-tv-force-fullscreen {
        position: fixed !important;
        inset: 0 !important;
        width: 100vw !important;
        height: 100vh !important;
        max-width: none !important;
        max-height: none !important;
        margin: 0 !important;
        z-index: 2147483647 !important;
        background: #000 !important;
      }
      .movy-tv-force-fullscreen video {
        width: 100% !important;
        height: 100% !important;
        object-fit: contain !important;
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  function isAdFrame(frame) {
    const srcdoc = frame.getAttribute('srcdoc') || '';
    const sandbox = frame.getAttribute('sandbox') || '';
    const src = frame.getAttribute('src') || '';
    return Boolean(srcdoc) && (
      /allow-popups/i.test(sandbox)
      || /sbxSE|auri-velle|activate vpn|watch now|online security policy/i.test(srcdoc)
      || /auri-velle/i.test(src)
    );
  }

  function removeAdFrames(root) {
    const scope = root && root.querySelectorAll ? root : document;
    scope.querySelectorAll('iframe').forEach((frame) => {
      if (isAdFrame(frame)) frame.remove();
    });
    if (scope.matches && scope.matches('iframe') && isAdFrame(scope)) {
      scope.remove();
    }
  }

  function video() {
    return document.querySelector('video');
  }

  let bufferingTimer = null;

  function playbackStatus() {
    let status = document.getElementById('movy-tv-playback-status');
    if (status) return status;
    status = document.createElement('div');
    status.id = 'movy-tv-playback-status';
    status.setAttribute('role', 'status');
    (document.body || document.documentElement).appendChild(status);
    return status;
  }

  function showPlaybackStatus(message, delay) {
    clearTimeout(bufferingTimer);
    bufferingTimer = setTimeout(() => {
      const status = playbackStatus();
      status.textContent = message;
      status.classList.add('movy-tv-status-visible');
    }, delay || 0);
  }

  function hidePlaybackStatus() {
    clearTimeout(bufferingTimer);
    playbackStatus().classList.remove('movy-tv-status-visible');
  }

  function bindPlaybackStatus() {
    const media = video();
    if (!media || media.dataset.movyTvStatusBound === '1') return;
    media.dataset.movyTvStatusBound = '1';
    ['waiting', 'stalled', 'seeking'].forEach((eventName) => {
      media.addEventListener(eventName, () => showPlaybackStatus('Buffering…', 700), { passive: true });
    });
    ['playing', 'canplay', 'seeked', 'loadeddata'].forEach((eventName) => {
      media.addEventListener(eventName, hidePlaybackStatus, { passive: true });
    });
    media.addEventListener('error', () => {
      showPlaybackStatus('Playback problem — press Back and try another source', 0);
    }, { passive: true });
  }

  function fullPlayer() {
    return /[?&]play=true(?:&|$)/.test(location.search)
      || Boolean(document.querySelector('#vp-shell, .vp-root'));
  }

  function updatePageMode() {
    const player = fullPlayer();
    document.documentElement.classList.toggle('movy-tv-player-mode', player);
    document.documentElement.classList.toggle('movy-tv-browse-mode', !player);
    if (!player) playerControlMode = false;
    if (player) {
      const shell = document.querySelector('#vp-shell, .vp-root');
      if (shell) shell.classList.add('movy-tv-force-fullscreen');
    }
  }

  function visible(element) {
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    if (element === document.body || element === document.documentElement
        || element.id === '__next'
        || element.closest('[aria-hidden="true"], [inert]')
        || element.getAttribute('aria-disabled') === 'true'
        || rect.height > innerHeight * 1.5 || rect.width > innerWidth * 1.5) {
      return false;
    }
    return rect.width > 4 && rect.height > 4
      && style.visibility !== 'hidden' && style.display !== 'none'
      && Number(style.opacity || 1) > 0.05 && !element.disabled;
  }

  function directlyActionable(element) {
    const tag = element.tagName;
    const role = element.getAttribute('role');
    return tag === 'A' || tag === 'BUTTON' || tag === 'INPUT'
      || tag === 'SELECT' || tag === 'TEXTAREA' || tag === 'VIDEO' || tag === 'SUMMARY'
      || ['button', 'link', 'menuitem', 'option', 'tab', 'checkbox'].includes(role)
      || element.hasAttribute('onclick');
  }

  function focusables() {
    const result = [];
    for (const element of document.querySelectorAll(actionableSelector)) {
      if (!visible(element)) continue;
      if (!directlyActionable(element)
          && element.querySelector(actionableSelector)) {
        continue;
      }
      const rect = element.getBoundingClientRect();
      const duplicate = result.some((other) => {
        const r = other.getBoundingClientRect();
        return Math.abs(r.left - rect.left) < 3 && Math.abs(r.top - rect.top) < 3
          && Math.abs(r.width - rect.width) < 3 && Math.abs(r.height - rect.height) < 3;
      });
      if (!duplicate) result.push(element);
    }
    return result;
  }

  function dispatchHover(element) {
    ['pointerover', 'mouseover', 'mouseenter'].forEach((type) => {
      element.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, view: window }));
    });
  }

  function pageFocusKey() {
    return FOCUS_STORAGE_PREFIX + location.pathname + location.search;
  }

  function itemIdentity(element) {
    const href = element.href || element.getAttribute('href') || '';
    const label = element.getAttribute('aria-label') || element.getAttribute('title') || '';
    const text = (element.innerText || element.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 140);
    const dataId = element.getAttribute('data-id') || element.getAttribute('data-testid') || '';
    return [element.tagName, href, label, dataId, text].join('|');
  }

  function rememberFocus(element) {
    try {
      sessionStorage.setItem(pageFocusKey(), itemIdentity(element));
    } catch (ignored) {
      // Focus memory is an enhancement; navigation must work without storage.
    }
  }

  function rememberedItem(items) {
    try {
      const identity = sessionStorage.getItem(pageFocusKey());
      return identity ? items.find((item) => itemIdentity(item) === identity) || null : null;
    } catch (ignored) {
      return null;
    }
  }

  function remoteHelp() {
    let help = document.getElementById('movy-tv-remote-help');
    if (help) return help;
    help = document.createElement('div');
    help.id = 'movy-tv-remote-help';
    help.setAttribute('role', 'status');
    help.textContent = 'Use ↑ ↓ ← → to move  •  Select to open or play  •  Back to return';
    (document.body || document.documentElement).appendChild(help);
    return help;
  }

  function setRemoteHelpVisible(show) {
    remoteHelp().classList.toggle('movy-tv-help-visible', Boolean(show));
  }

  function maybeShowRemoteHelp() {
    try {
      if (sessionStorage.getItem('movy-tv-help-shown')) return;
      sessionStorage.setItem('movy-tv-help-shown', '1');
    } catch (ignored) {
      // Showing the hint again is harmless when storage is unavailable.
    }
    setRemoteHelpVisible(true);
    setTimeout(() => setRemoteHelpVisible(false), 7000);
  }

  function keepFocusInComfortZone(element) {
    element.scrollIntoView({ behavior: 'auto', block: 'nearest', inline: 'nearest' });
    requestAnimationFrame(() => {
      const rect = element.getBoundingClientRect();
      const profile = tvProfile();
      const safeTop = innerHeight * profile.safeY;
      const safeBottom = innerHeight * (1 - profile.safeY);
      const safeLeft = innerWidth * profile.safeX;
      const safeRight = innerWidth * (1 - profile.safeX);
      let top = 0;
      let left = 0;
      if (rect.top < safeTop) top = rect.top - safeTop;
      else if (rect.bottom > safeBottom) top = rect.bottom - safeBottom;
      if (rect.left < safeLeft) left = rect.left - safeLeft;
      else if (rect.right > safeRight) left = rect.right - safeRight;
      if (top || left) window.scrollBy({ top, left, behavior: 'auto' });
    });
  }

  function focusElement(element) {
    document.querySelectorAll('.movy-tv-focused').forEach((old) => {
      if (old !== element) old.classList.remove('movy-tv-focused');
    });
    if (element.tabIndex < 0 && directlyActionable(element)) element.tabIndex = -1;
    element.classList.add('movy-tv-focused');
    element.focus({ preventScroll: true });
    dispatchHover(element);
    rememberFocus(element);
    keepFocusInComfortZone(element);
  }

  function ensureInitialFocus() {
    if (fullPlayer()) return;
    const current = document.activeElement;
    if (!current || current === document.body || current === document.documentElement
        || current.id === '__next' || !visible(current)) {
      const items = focusables();
      if (!items.length) return;
      const onScreen = items.filter((item) => {
        const rect = item.getBoundingClientRect();
        return rect.bottom > 0 && rect.top < innerHeight && rect.right > 0 && rect.left < innerWidth;
      });
      const choices = onScreen.length ? onScreen : items;
      let first = rememberedItem(items);
      if (!first) {
        first = choices.find((item) => directlyActionable(item)
          && /^(play|resume|continue watching)$/i.test(
            (item.innerText || item.getAttribute('aria-label') || '').trim()
          ));
      }
      first = first || choices.slice().sort((a, b) => {
        const ar = a.getBoundingClientRect();
        const br = b.getBoundingClientRect();
        return ar.top - br.top || ar.left - br.left;
      })[0];
      if (first) focusElement(first);
    }
  }

  function overlaps(aStart, aEnd, bStart, bEnd) {
    return Math.max(aStart, bStart) <= Math.min(aEnd, bEnd);
  }

  function playerRoot() {
    return document.querySelector('#vp-shell, .vp-root');
  }

  function playerButtonText(element) {
    return (element.innerText || element.getAttribute('aria-label')
      || element.getAttribute('title') || '').trim().replace(/\s+/g, ' ');
  }

  function playerButtons() {
    const root = playerRoot();
    if (!root) return [];
    return Array.from(root.querySelectorAll('button, [role="button"]')).filter((element) => {
      return visible(element) && directlyActionable(element)
        && !/^favorite server$/i.test(element.getAttribute('aria-label') || '');
    });
  }

  function playerTopControl(section) {
    const pattern = section === 'captions' ? /^audio\s*&\s*subtitles/i : /^quality\b/i;
    return playerButtons().find((button) => pattern.test(playerButtonText(button))) || null;
  }

  function qualityItems() {
    return playerButtons().filter((button) => /^\d{3,4}p(?:\b|\s)/i.test(playerButtonText(button)));
  }

  function captionItems() {
    const back = playerButtons().find((button) => /^back to subtitles$/i.test(playerButtonText(button)));
    if (back && back.parentElement) {
      return Array.from(back.parentElement.querySelectorAll('button')).filter(visible);
    }
    return playerButtons().filter((button) => {
      return /^(off|search on opensubtitles|customize appearance)$/i.test(playerButtonText(button));
    });
  }

  function playerSectionItems(section) {
    return section === 'captions' ? captionItems() : qualityItems();
  }

  function exitPlayerControlMode() {
    playerControlMode = false;
    const current = document.activeElement;
    if (current && current.classList) current.classList.remove('movy-tv-focused');
    if (current && typeof current.blur === 'function') current.blur();
    window.__movyTvShowPlayerControls();
    return true;
  }

  function focusPlayerTop(section) {
    window.__movyTvShowPlayerControls();
    const control = playerTopControl(section);
    if (!control) return false;
    playerControlMode = true;
    playerSection = section;
    focusElement(control);
    return true;
  }

  function focusFirstPlayerItem(section) {
    const items = playerSectionItems(section);
    if (!items.length) return focusPlayerTop(section);
    const first = items.find((item) => !/^back to subtitles$/i.test(playerButtonText(item))) || items[0];
    playerControlMode = true;
    playerSection = section;
    focusElement(first);
    return true;
  }

  function focusFirstCaptionResult(triesLeft) {
    const result = captionItems().find((item) => {
      return !/^back to subtitles$/i.test(playerButtonText(item));
    });
    if (result) {
      playerControlMode = true;
      playerSection = 'captions';
      focusElement(result);
      return true;
    }
    if (triesLeft > 0) {
      setTimeout(() => focusFirstCaptionResult(triesLeft - 1), 300);
    }
    return false;
  }

  function movePlayerSelection(direction) {
    window.__movyTvShowPlayerControls();
    if (!playerControlMode) return focusPlayerTop('quality');

    if (direction === 'left' || direction === 'right') {
      return focusPlayerTop(direction === 'left' ? 'quality' : 'captions');
    }

    const top = playerTopControl(playerSection);
    const current = document.activeElement;
    const items = playerSectionItems(playerSection);
    if (current === top) {
      if (direction === 'up') return exitPlayerControlMode();
      return items.length ? focusFirstPlayerItem(playerSection) : exitPlayerControlMode();
    }

    const index = items.indexOf(current);
    if (index < 0) return focusPlayerTop(playerSection);
    if (direction === 'up' && index === 0) return focusPlayerTop(playerSection);
    const next = Math.max(0, Math.min(items.length - 1, index + (direction === 'down' ? 1 : -1)));
    focusElement(items[next]);
    return true;
  }

  function clickPlayerControl(control) {
    ['pointerdown', 'mousedown', 'pointerup', 'mouseup'].forEach((type) => {
      control.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, view: window }));
    });
    control.click();
  }

  function activatePlayerSelection() {
    if (!playerControlMode) return window.__movyTvTogglePlayback();
    const current = document.activeElement;
    const root = playerRoot();
    if (!current || !root || !root.contains(current) || !directlyActionable(current)) {
      return focusPlayerTop(playerSection);
    }

    const label = playerButtonText(current);
    if (/^quality\b/i.test(label)) playerSection = 'quality';
    if (/^audio\s*&\s*subtitles/i.test(label)) playerSection = 'captions';
    clickPlayerControl(current);

    if (/^(quality\b|audio\s*&\s*subtitles)/i.test(label)) {
      setTimeout(() => focusFirstPlayerItem(playerSection), 300);
    } else if (/^search on opensubtitles$/i.test(label)) {
      setTimeout(() => focusFirstCaptionResult(12), 500);
    } else if (/^back to subtitles$/i.test(label)) {
      setTimeout(() => focusFirstPlayerItem('captions'), 250);
    } else if (/^\d{3,4}p(?:\b|\s)/i.test(label) || /^off$/i.test(label)) {
      setTimeout(() => focusPlayerTop(playerSection), 250);
    }
    return true;
  }

  window.__movyTvMove = function (direction) {
    setRemoteHelpVisible(false);
    if (fullPlayer()) {
      if (playerControlMode || direction === 'up' || direction === 'down') {
        return movePlayerSelection(direction);
      }
      if (direction === 'left') window.__movyTvSeek(-10);
      else if (direction === 'right') window.__movyTvSeek(10);
      return true;
    }
    const items = focusables();
    if (!items.length) return false;

    let current = document.activeElement;
    if (!items.includes(current)) {
      ensureInitialFocus();
      return Boolean(document.activeElement && items.includes(document.activeElement));
    }

    const from = current.getBoundingClientRect();
    const fx = from.left + from.width / 2;
    const fy = from.top + from.height / 2;
    let best = null;
    let bestScore = Infinity;

    for (const item of items) {
      if (item === current) continue;
      const rect = item.getBoundingClientRect();
      const tx = rect.left + rect.width / 2;
      const ty = rect.top + rect.height / 2;
      const dx = tx - fx;
      const dy = ty - fy;
      let primary;
      let secondary;
      let beam;
      if (direction === 'left' && dx < -4) {
        primary = Math.max(0, from.left - rect.right);
        secondary = Math.abs(dy);
        beam = overlaps(from.top, from.bottom, rect.top, rect.bottom);
      } else if (direction === 'right' && dx > 4) {
        primary = Math.max(0, rect.left - from.right);
        secondary = Math.abs(dy);
        beam = overlaps(from.top, from.bottom, rect.top, rect.bottom);
      } else if (direction === 'up' && dy < -4) {
        primary = Math.max(0, from.top - rect.bottom);
        secondary = Math.abs(dx);
        beam = overlaps(from.left, from.right, rect.left, rect.right);
      } else if (direction === 'down' && dy > 4) {
        primary = Math.max(0, rect.top - from.bottom);
        secondary = Math.abs(dx);
        beam = overlaps(from.left, from.right, rect.left, rect.right);
      } else {
        continue;
      }
      const score = primary + secondary * (beam ? 0.22 : 2.5) + (beam ? 0 : 180);
      if (score < bestScore) {
        bestScore = score;
        best = item;
      }
    }

    if (best) {
      focusElement(best);
      return true;
    }

    const vertical = direction === 'up' || direction === 'down';
    window.scrollBy({
      left: vertical ? 0 : (direction === 'left' ? -innerWidth * 0.75 : innerWidth * 0.75),
      top: vertical ? (direction === 'up' ? -innerHeight * 0.75 : innerHeight * 0.75) : 0,
      behavior: 'auto'
    });
    return false;
  };

  window.__movyTvActivate = function () {
    setRemoteHelpVisible(false);
    if (fullPlayer()) return activatePlayerSelection();
    let current = document.activeElement;
    if (!current || current === document.body || current === document.documentElement) {
      return window.__movyTvMove('right');
    }

    if (!directlyActionable(current)) {
      const nested = Array.from(current.querySelectorAll(
        'a[href], button, input, select, textarea, [role="button"], [onclick]'
      )).find(visible);
      if (!nested) return false;
      current = nested;
      focusElement(current);
    }

    ['pointerdown', 'mousedown', 'pointerup', 'mouseup'].forEach((type) => {
      current.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, view: window }));
    });

    if (current.tagName === 'A' && current.href) {
      const destination = new URL(current.href, location.href);
      if (destination.origin === location.origin) {
        location.assign(destination.href);
        return true;
      }
    }
    current.click();
    return true;
  };

  window.__movyTvBack = function () {
    const help = document.getElementById('movy-tv-remote-help');
    if (help && help.classList.contains('movy-tv-help-visible')) {
      setRemoteHelpVisible(false);
      return true;
    }
    if (fullPlayer() && playerControlMode) {
      const current = document.activeElement;
      if (current && /^back to subtitles$/i.test(playerButtonText(current))) {
        clickPlayerControl(current);
      }
      return exitPlayerControlMode();
    }
    const dialogs = Array.from(document.querySelectorAll('[role="dialog"], dialog, [aria-modal="true"]'))
      .filter(visible);
    for (const dialog of dialogs.reverse()) {
      const close = Array.from(dialog.querySelectorAll('button, [role="button"], [aria-label]'))
        .find((control) => visible(control)
          && /^(close|back|cancel|dismiss)\b/i.test(playerButtonText(control)));
      if (close) {
        clickPlayerControl(close);
        return true;
      }
    }
    return false;
  };

  window.__movyTvToggleHelp = function () {
    const help = remoteHelp();
    const show = !help.classList.contains('movy-tv-help-visible');
    setRemoteHelpVisible(show);
    return true;
  };

  window.__movyTvTogglePlayback = function () {
    const media = video();
    if (!media) return false;
    bindPlaybackStatus();
    if (media.paused) return window.__movyTvPlay();
    return window.__movyTvPause();
  };

  window.__movyTvPlay = function () {
    const media = video();
    if (!media) return false;
    bindPlaybackStatus();
    media.play().catch(function () {
      showPlaybackStatus('Could not start playback — choose another source', 0);
    });
    window.__movyTvShowPlayerControls();
    return true;
  };

  window.__movyTvPause = function () {
    const media = video();
    if (!media) return false;
    media.pause();
    window.__movyTvShowPlayerControls();
    return true;
  };

  window.__movyTvSeek = function (seconds) {
    const media = video();
    if (!media) return false;
    if (!Number.isFinite(media.currentTime)) return false;
    const duration = Number.isFinite(media.duration) ? media.duration : Infinity;
    media.currentTime = Math.max(0, Math.min(duration, media.currentTime + seconds));
    window.__movyTvShowPlayerControls();
    return true;
  };

  window.__movyTvShowPlayerControls = function () {
    const media = video();
    if (!media) return false;
    const rect = media.getBoundingClientRect();
    const target = media.closest('.vp-container, .vp-root') || media.parentElement || media;
    ['pointermove', 'mousemove'].forEach((type) => {
      target.dispatchEvent(new MouseEvent(type, {
        bubbles: true, cancelable: true, view: window,
        clientX: rect.left + rect.width / 2,
        clientY: rect.top + rect.height / 2
      }));
    });
    return true;
  };

  window.__movyTvToggleFullscreen = function () {
    const media = video();
    if (!media) return false;
    const shell = document.querySelector('#vp-shell, .vp-root')
      || media.closest('.vp-container') || media.parentElement;
    shell.classList.toggle('movy-tv-force-fullscreen');
    return true;
  };

  window.__movyTvRefresh = function () {
    installViewport();
    installStyles();
    removeAdFrames(document);
    updatePageMode();
    bindPlaybackStatus();
    ensureInitialFocus();
  };

  let maintenanceTimer = null;
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node.nodeType === Node.ELEMENT_NODE) removeAdFrames(node);
      }
    }
    clearTimeout(maintenanceTimer);
    maintenanceTimer = setTimeout(window.__movyTvRefresh, 80);
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('resize', function () {
    clearTimeout(maintenanceTimer);
    maintenanceTimer = setTimeout(window.__movyTvRefresh, 120);
  }, { passive: true });

  window.__movyTvRefresh();
  maybeShowRemoteHelp();
  [400, 1200, 2500].forEach(function (delay) {
    setTimeout(window.__movyTvRefresh, delay);
  });
})();
