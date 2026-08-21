// background.js — service worker.
// Content script không được phép gọi chrome.downloads trực tiếp, nên mọi
// yêu cầu tải file được gửi qua đây bằng message "DMD_DOWNLOAD".
//
// background.js — service worker.
// Content scripts aren't allowed to call chrome.downloads directly, so every
// download request is sent here via a "DMD_DOWNLOAD" message.

const queue = [];
let processing = false;

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.action === 'DMD_DOWNLOAD') {
    for (const item of msg.items) {
      queue.push({ ...item, channelName: msg.channelName });
    }
    processQueue();
  }
});

function sanitize(name) {
  return String(name || 'file')
    .replace(/[\\/:*?"<>|]/g, '_')
    .slice(0, 120);
}

function downloadItem(item) {
  return new Promise((resolve) => {
    const folder = sanitize(item.channelName);
    const name = sanitize(item.filename);
    const path = `Discord Downloads/${folder}/${item.timestamp}_${item.messageId}_${name}`;

    chrome.downloads.download(
      {
        url: item.url,
        filename: path,
        saveAs: false,
        conflictAction: 'uniquify',
      },
      () => resolve()
    );
  });
}

async function processQueue() {
  if (processing) return;
  processing = true;

  while (queue.length) {
    // Tải song song theo lô nhỏ, tránh dồn hàng trăm request tải cùng lúc.
    // Download in parallel with small batches to avoid flooding hundreds of download requests at once.
    const batch = queue.splice(0, 4);
    await Promise.all(batch.map(downloadItem));
    await new Promise((r) => setTimeout(r, 150));
  }

  processing = false;
}
