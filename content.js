(function () {
  const STYLE_ID = 'watermark-hider-css';
  const CLASS_STYLE_ID = 'watermark-hider-class-css';
  const BG_STYLE_ID = 'watermark-hider-bg-css';
  const HIDDEN_CLASS = 'wh-hidden';
  const DEFAULT_KEYWORDS = ['watermark', 'water-mark'];

  let settings = {
    keywords: [...DEFAULT_KEYWORDS],
    textContent: '',
    exactMatch: false,
    bgWatermark: false,
    siteEnabled: true,
  };

  let styleEl = null;
  let observer = null;
  let observerTimeout = null;

  const hostname = window.location.hostname;

  function loadAndInit() {
    chrome.storage.sync.get(
      ['keywords', 'textContent', 'exactMatch', 'bgWatermark', 'disabledSites'],
      (data) => {
        settings.keywords = data.keywords || DEFAULT_KEYWORDS;
        settings.textContent = data.textContent || '';
        settings.exactMatch = !!data.exactMatch;
        settings.bgWatermark = !!data.bgWatermark;
        const disabledSites = data.disabledSites || [];
        settings.siteEnabled = !disabledSites.includes(hostname);

        if (settings.siteEnabled) {
          start();
        }
      }
    );
  }

  function start() {
    injectClassCSS();
    injectKeywordCSS();
    if (settings.textContent) {
      startTextObserver();
      hideTextMatches();
    }
    if (settings.bgWatermark) {
      injectBgCSS();
    }
  }

  function stop() {
    removeKeywordCSS();
    stopTextObserver();
    unhideAllHidden();
    removeBgCSS();
  }

  // CSS 注入 — class/id 关键词匹配
  function injectClassCSS() {
    if (document.getElementById(CLASS_STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = CLASS_STYLE_ID;
    style.textContent = `.${HIDDEN_CLASS}{display:none!important}`;
    document.head.appendChild(style);
  }

  function injectKeywordCSS() {
    const keywords = settings.keywords.map(k => k.trim()).filter(Boolean);
    if (keywords.length === 0) return;

    if (styleEl) styleEl.remove();

    const selectors = [];
    for (const kw of keywords) {
      const escaped = CSS.escape(kw);
      selectors.push(`[class*="${escaped}" i]`, `[id*="${escaped}" i]`);
    }
    const rule = selectors.join(',') + '{display:none!important}';

    styleEl = document.createElement('style');
    styleEl.id = STYLE_ID;
    styleEl.textContent = rule;
    document.head.appendChild(styleEl);
  }

  function removeKeywordCSS() {
    if (styleEl) {
      styleEl.remove();
      styleEl = null;
    }
  }

  // CSS 注入 — 背景图水印（stylesheet 注入绕开 JS 重绘监控）
  function injectBgCSS() {
    if (document.getElementById(BG_STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = BG_STYLE_ID;
    style.textContent = 'div[style*="data:image/" i][style*="position: fixed" i][style*="pointer-events: none" i]{filter:opacity(0)!important}';
    document.head.appendChild(style);
  }

  function removeBgCSS() {
    const el = document.getElementById(BG_STYLE_ID);
    if (el) el.remove();
  }

  // 文本内容匹配
  function startTextObserver() {
    if (observer) return;
    observer = new MutationObserver(() => {
      clearTimeout(observerTimeout);
      observerTimeout = setTimeout(hideTextMatches, 150);
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  function stopTextObserver() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    clearTimeout(observerTimeout);
  }

  function hideTextMatches() {
    if (!settings.textContent) return;
    const texts = settings.textContent
      .split(/[,，]/)
      .map(t => t.trim())
      .filter(Boolean);
    if (texts.length === 0) return;

    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_ELEMENT,
      {
        acceptNode: (node) => {
          if (node.nodeType !== Node.ELEMENT_NODE) return NodeFilter.FILTER_SKIP;
          const tag = node.tagName.toLowerCase();
          if (
            tag === 'script' ||
            tag === 'style' ||
            tag === 'noscript' ||
            tag === 'html' ||
            tag === 'body' ||
            node.classList.contains(HIDDEN_CLASS)
          ) {
            return NodeFilter.FILTER_REJECT;
          }
          for (const child of node.childNodes) {
            if (child.nodeType === Node.ELEMENT_NODE) {
              return NodeFilter.FILTER_SKIP;
            }
          }
          return NodeFilter.FILTER_ACCEPT;
        },
      }
    );

    let node;
    while ((node = walker.nextNode())) {
      const text = (node.textContent || '').toLowerCase();
      for (const t of texts) {
        const target = t.toLowerCase();
        const matched = settings.exactMatch ? text === target : text.includes(target);
        if (matched) {
          node.classList.add(HIDDEN_CLASS);
          break;
        }
      }
    }
  }

  function unhideAllHidden() {
    const hidden = document.querySelectorAll(`.${HIDDEN_CLASS}`);
    hidden.forEach(el => el.classList.remove(HIDDEN_CLASS));
  }

  // 消息处理
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    switch (message.action) {
      case 'enable':
        settings.siteEnabled = true;
        start();
        break;
      case 'disable':
        settings.siteEnabled = false;
        stop();
        break;
      case 'updateSettings': {
        settings.keywords = message.keywords;
        settings.textContent = message.textContent;
        settings.exactMatch = !!message.exactMatch;
        settings.bgWatermark = !!message.bgWatermark;

        removeKeywordCSS();
        unhideAllHidden();

        if (settings.siteEnabled) {
          injectKeywordCSS();

          if (settings.textContent) {
            startTextObserver();
            hideTextMatches();
          } else {
            stopTextObserver();
          }

          if (settings.bgWatermark) {
            injectBgCSS();
          } else {
            removeBgCSS();
          }
        }
        break;
      }
    }
    sendResponse({ ok: true });
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadAndInit);
  } else {
    loadAndInit();
  }
})();
