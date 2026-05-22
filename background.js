chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.sync.get(['keywords', 'textContent', 'exactMatch', 'bgWatermark', 'disabledSites'], (data) => {
    const defaults = {};
    if (!data.keywords) defaults.keywords = ['watermark', 'water-mark'];
    if (!data.textContent) defaults.textContent = '';
    if (data.exactMatch === undefined) defaults.exactMatch = false;
    if (data.bgWatermark === undefined) defaults.bgWatermark = false;
    if (!data.disabledSites) defaults.disabledSites = [];
    if (Object.keys(defaults).length > 0) {
      chrome.storage.sync.set(defaults);
    }
  });
});
