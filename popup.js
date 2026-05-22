const DEFAULT_KEYWORDS = ['watermark', 'water-mark'];

const siteUrlEl = document.getElementById('siteUrl');
const siteToggleEl = document.getElementById('siteToggle');
const keywordsInput = document.getElementById('keywords');
const textContentInput = document.getElementById('textContent');
const exactMatchEl = document.getElementById('exactMatch');
const bgWatermarkEl = document.getElementById('bgWatermark');
const saveBtn = document.getElementById('saveBtn');
const saveToast = document.getElementById('saveToast');
const whitelistEl = document.getElementById('whitelist');
const emptyHintEl = document.getElementById('emptyHint');

let currentHostname = '';
let currentTabId = null;

// 初始化
(async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  currentTabId = tab.id;

  try {
    const url = new URL(tab.url);
    currentHostname = url.hostname;
  } catch {
    // 内部页面 (chrome://, edge:// 等)
    currentHostname = '';
    siteUrlEl.textContent = '（内部页面，无法使用）';
    siteToggleEl.disabled = true;
    saveBtn.disabled = true;
    return;
  }

  siteUrlEl.textContent = currentHostname;

  const data = await chrome.storage.sync.get(['keywords', 'textContent', 'exactMatch', 'bgWatermark', 'disabledSites']);
  const keywords = data.keywords || DEFAULT_KEYWORDS;
  const textContent = data.textContent || '';
  const disabledSites = data.disabledSites || [];

  keywordsInput.value = keywords.join(', ');
  textContentInput.value = textContent;
  exactMatchEl.checked = !!data.exactMatch;
  bgWatermarkEl.checked = !!data.bgWatermark;
  siteToggleEl.checked = !disabledSites.includes(currentHostname);
  renderWhitelist(disabledSites);
})();

// 开关切换
siteToggleEl.addEventListener('change', async () => {
  const data = await chrome.storage.sync.get(['disabledSites']);
  let disabledSites = data.disabledSites || [];

  if (siteToggleEl.checked) {
    disabledSites = disabledSites.filter(s => s !== currentHostname);
    sendToContent('enable');
  } else {
    if (!disabledSites.includes(currentHostname)) {
      disabledSites.push(currentHostname);
    }
    sendToContent('disable');
  }

  await chrome.storage.sync.set({ disabledSites });
  renderWhitelist(disabledSites);
});

// 保存设置
saveBtn.addEventListener('click', async () => {
  const keywords = keywordsInput.value
    .split(/[,，]/)
    .map(k => k.trim())
    .filter(Boolean);

  const textContent = textContentInput.value.trim();
  const exactMatch = exactMatchEl.checked;
  const bgWatermark = bgWatermarkEl.checked;

  await chrome.storage.sync.set({ keywords, textContent, exactMatch, bgWatermark });
  sendToContent('updateSettings', { keywords, textContent, exactMatch, bgWatermark });

  saveToast.classList.add('show');
  setTimeout(() => saveToast.classList.remove('show'), 1500);
});

// 白名单渲染
function renderWhitelist(disabledSites) {
  whitelistEl.innerHTML = '';
  if (disabledSites.length === 0) {
    emptyHintEl.style.display = 'block';
    return;
  }
  emptyHintEl.style.display = 'none';
  for (const site of disabledSites) {
    const row = document.createElement('div');
    row.className = 'whitelist-item';
    row.innerHTML = `
      <span class="domain" title="${escapeHtml(site)}">${escapeHtml(site)}</span>
      <button class="remove-btn" data-site="${escapeHtml(site)}">移除</button>
    `;
    row.querySelector('.remove-btn').addEventListener('click', async () => {
      const data = await chrome.storage.sync.get(['disabledSites']);
      const updated = (data.disabledSites || []).filter(s => s !== site);
      await chrome.storage.sync.set({ disabledSites: updated });
      renderWhitelist(updated);

      // 如果是当前网站，更新开关
      if (site === currentHostname) {
        siteToggleEl.checked = true;
        sendToContent('enable');
      }
    });
    whitelistEl.appendChild(row);
  }
}

function sendToContent(action, payload) {
  if (currentTabId == null) return;
  chrome.tabs.sendMessage(currentTabId, { action, ...payload }).catch(() => {
    // 内容脚本未注入时静默失败（如页面未加载完成）
  });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
