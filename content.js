// content.js — chạy trong "isolated world" trên mọi trang discord.com/channels/*
// (i18n.js được nạp trước file này nên dùng thẳng dmdT/dmdGetLang được luôn)
//
// Nhiệm vụ: nhận lệnh Start/Stop từ popup, lấy token qua content-main.js,
// quét lịch sử tin nhắn của kênh hiện tại bằng Discord API (đi lùi từ tin
// nhắn mới nhất về đến tin nhắn cũ nhất), tìm ảnh/video, rồi nhờ background.js
// tải xuống đúng file gốc (không qua resize/nén).
//
// content.js — runs in the "isolated world" on every discord.com/channels/* page
// (i18n.js is loaded before this file, so dmdT/dmdGetLang can be used directly)
//
// Job: receive Start/Stop commands from the popup, get the token through
// content-main.js, scan the current channel's message history via the
// Discord API (walking backward from the newest message to the oldest),
// find images/videos, then ask background.js to download the original
// file (no resizing/compression).

const DMD_API_BASE = 'https://discord.com/api/v10';

const state = {
  running: false,
  stopRequested: false,
  channelId: null,
  messagesScanned: 0,
  mediaFound: 0,
  downloadsQueued: 0,
  lastMessageId: null,
};

let currentLang = 'vi';
let lastStatusText = dmdT('ready', currentLang);

dmdGetLang().then((l) => {
  currentLang = l;
  if (!state.running) lastStatusText = dmdT('ready', currentLang);
});

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseLocation() {
  const m = location.pathname.match(/\/channels\/(@me|\d+)\/(\d+)/);
  return m ? { guildId: m[1], channelId: m[2] } : null;
}

function guessChannelName() {
  const title = document.title.replace(/\s*-\s*Discord\s*$/i, '');
  const clean = title.replace(/[\\/:*?"<>|]/g, '_').trim();
  return clean || 'discord-channel';
}

// --- Lấy token qua content-main.js (world: MAIN), có fallback token thủ công ---
// --- Get the token via content-main.js (world: MAIN), with a manual-token fallback ---
function requestAutoToken() {
  return new Promise((resolve) => {
    const timeout = setTimeout(() => resolve(null), 3000);
    const handler = (event) => {
      if (event.source !== window) return;
      if (!event.data || event.data.type !== 'DMD_TOKEN_RESULT') return;
      clearTimeout(timeout);
      window.removeEventListener('message', handler);
      resolve(event.data.token || null);
    };
    window.addEventListener('message', handler);
    window.postMessage({ type: 'DMD_REQUEST_TOKEN' }, '*');
  });
}

async function getToken() {
  const auto = await requestAutoToken();
  if (auto) return auto;
  const saved = await chrome.storage.local.get('dmd_manual_token');
  return saved.dmd_manual_token || null;
}

// --- Phân loại & trích xuất media ---
// --- Classify & extract media ---
const IMAGE_EXT = /\.(jpe?g|png|gif|webp|bmp|svg|avif)$/i;
const VIDEO_EXT = /\.(mp4|webm|mov|mkv|avi|m4v)$/i;

function classify(contentType, filename) {
  if (contentType && contentType.startsWith('image/')) return 'image';
  if (contentType && contentType.startsWith('video/')) return 'video';
  if (IMAGE_EXT.test(filename || '')) return 'image';
  if (VIDEO_EXT.test(filename || '')) return 'video';
  return null;
}

function extractMedia(message) {
  const items = [];
  const ts = (message.timestamp || '').replace(/[:.]/g, '-');

  for (const att of message.attachments || []) {
    const type = classify(att.content_type, att.filename);
    if (!type) continue;
    // att.url là link CDN GỐC do Discord trả về trong API — không phải bản
    // thu nhỏ hiển thị trong DOM — nên tải từ đây luôn giữ đúng chất lượng gốc.
    // att.url is the ORIGINAL CDN link returned by Discord's API — not the
    // downscaled version shown in the DOM — so downloading from here always
    // keeps the original quality.
    items.push({ url: att.url, filename: att.filename, type, messageId: message.id, timestamp: ts });
  }

  for (const embed of message.embeds || []) {
    const media = embed.image || embed.video;
    if (!media || !media.url) continue;
    const type = embed.image ? 'image' : 'video';
    const name = media.url.split('/').pop().split('?')[0] || `${message.id}-embed`;
    items.push({ url: media.url, filename: name, type, messageId: message.id, timestamp: ts });
  }

  return items;
}

// --- Gọi API có tôn trọng rate limit ---
// --- Call the API while respecting rate limits ---
async function fetchWithRateLimit(url, token) {
  for (;;) {
    const res = await fetch(url, { headers: { Authorization: token } });

    if (res.status === 429) {
      const data = await res.json().catch(() => ({}));
      const waitMs = (data.retry_after || 1) * 1000 + 300;
      setStatus(dmdT('statusRateLimited', currentLang, { s: Math.ceil(waitMs / 1000) }));
      await sleep(waitMs);
      continue;
    }
    if (res.status === 401 || res.status === 403) {
      throw new Error(dmdT('errorTokenInvalid', currentLang));
    }
    if (!res.ok) {
      throw new Error(dmdT('errorApi', currentLang, { code: res.status }));
    }

    const remaining = res.headers.get('x-ratelimit-remaining');
    const resetAfter = res.headers.get('x-ratelimit-reset-after');
    if (remaining === '0' && resetAfter) {
      await sleep(parseFloat(resetAfter) * 1000 + 100);
    }
    return res.json();
  }
}

function queueDownloads(items, channelName) {
  state.downloadsQueued += items.length;
  chrome.runtime.sendMessage({ action: 'DMD_DOWNLOAD', channelName, items });
}

async function persistProgress() {
  await chrome.storage.local.set({
    [`dmd_progress_${state.channelId}`]: {
      messagesScanned: state.messagesScanned,
      mediaFound: state.mediaFound,
      lastMessageId: state.lastMessageId,
      updatedAt: Date.now(),
    },
  });
}

// --- Vòng lặp quét chính ---
// --- Main scan loop ---
async function runScan(options) {
  if (state.running) return;

  const loc = parseLocation();
  if (!loc) {
    setStatus(dmdT('statusNoChannel', currentLang));
    return;
  }

  const token = await getToken();
  if (!token) {
    setStatus(dmdT('statusNoToken', currentLang));
    return;
  }

  state.running = true;
  state.stopRequested = false;
  state.channelId = loc.channelId;

  const channelName = guessChannelName();
  const progressKey = `dmd_progress_${state.channelId}`;

  let before = null;
  if (!options.restart) {
    const saved = await chrome.storage.local.get(progressKey);
    const prev = saved[progressKey];
    if (prev && prev.lastMessageId) {
      before = prev.lastMessageId;
      state.messagesScanned = prev.messagesScanned || 0;
      state.mediaFound = prev.mediaFound || 0;
    }
  } else {
    state.messagesScanned = 0;
    state.mediaFound = 0;
  }

  showPanel();
  setStatus(before ? dmdT('statusResuming', currentLang) : dmdT('statusScanning', currentLang));

  const delayMs = options.delayMs || 350;

  while (state.running && !state.stopRequested) {
    const url =
      `${DMD_API_BASE}/channels/${state.channelId}/messages?limit=100` +
      (before ? `&before=${before}` : '');

    let messages;
    try {
      messages = await fetchWithRateLimit(url, token);
    } catch (err) {
      setStatus(dmdT('statusError', currentLang, { msg: err.message }));
      break;
    }

    if (!Array.isArray(messages) || messages.length === 0) {
      setStatus(dmdT('statusDone', currentLang));
      break;
    }

    for (const msg of messages) {
      state.messagesScanned++;
      const media = extractMedia(msg).filter(
        (m) =>
          (m.type === 'image' && options.wantImages) ||
          (m.type === 'video' && options.wantVideos)
      );
      if (media.length) {
        state.mediaFound += media.length;
        queueDownloads(media, channelName);
      }
    }

    before = messages[messages.length - 1].id;
    state.lastMessageId = before;
    await persistProgress();
    updatePanel();

    if (messages.length < 100) {
      setStatus(dmdT('statusDone', currentLang));
      break;
    }
    await sleep(delayMs);
  }

  state.running = false;
  if (state.stopRequested) setStatus(dmdT('statusStopped', currentLang));
  updatePanel();
}

// --- Panel nổi hiển thị tiến trình ngay trên trang Discord ---
// --- Floating panel showing progress right on the Discord page ---
let panelEl = null;

function panelLabels() {
  return {
    scanned: dmdT('messagesScanned', currentLang),
    found: dmdT('mediaFound', currentLang),
    starting: dmdT('statusStarting', currentLang),
    stop: dmdT('stopBtn', currentLang),
  };
}

function showPanel() {
  if (panelEl) return;
  const t = panelLabels();
  panelEl = document.createElement('div');
  panelEl.id = 'dmd-panel';
  panelEl.innerHTML = `
    <style>
      #dmd-panel{position:fixed;bottom:20px;right:20px;z-index:2147483647;background:#1e1f22;color:#dbdee1;font-family:"gg sans",Segoe UI,sans-serif;border-radius:10px;padding:14px 16px;box-shadow:0 8px 24px rgba(0,0,0,.45);min-width:230px;font-size:13px;border:1px solid #2b2d31}
      #dmd-panel .dmd-t{font-weight:700;margin-bottom:8px;color:#fff}
      #dmd-panel .dmd-r{display:flex;justify-content:space-between;margin:3px 0;color:#b5bac1}
      #dmd-panel .dmd-r b{color:#fff}
      #dmd-panel .dmd-s{margin-top:6px;color:#949ba4;font-size:12px;line-height:1.4}
      #dmd-panel button{margin-top:10px;background:#da373c;color:#fff;border:none;padding:7px 10px;border-radius:6px;cursor:pointer;font-size:12px;width:100%}
      #dmd-panel button:hover{background:#a12828}
    </style>
    <div class="dmd-t">📥 Discord Media Downloader</div>
    <div class="dmd-r"><span class="dmd-l-scanned">${t.scanned}</span><b id="dmd-scanned">0</b></div>
    <div class="dmd-r"><span class="dmd-l-found">${t.found}</span><b id="dmd-found">0</b></div>
    <div class="dmd-s" id="dmd-status">${t.starting}</div>
    <button id="dmd-stop">${t.stop}</button>
  `;
  document.body.appendChild(panelEl);
  panelEl.querySelector('#dmd-stop').addEventListener('click', () => {
    state.stopRequested = true;
  });
}

function updatePanel() {
  if (!panelEl) return;
  panelEl.querySelector('#dmd-scanned').textContent = state.messagesScanned;
  panelEl.querySelector('#dmd-found').textContent = state.mediaFound;
}

function refreshPanelLabels() {
  if (!panelEl) return;
  const t = panelLabels();
  panelEl.querySelector('.dmd-l-scanned').textContent = t.scanned;
  panelEl.querySelector('.dmd-l-found').textContent = t.found;
  panelEl.querySelector('#dmd-stop').textContent = t.stop;
}

function setStatus(text) {
  lastStatusText = text;
  if (panelEl) panelEl.querySelector('#dmd-status').textContent = text;
}

// --- Giao tiếp với popup ---
// --- Communication with the popup ---
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === 'DMD_START') {
    runScan(msg.options || { wantImages: true, wantVideos: true }).catch((err) =>
      console.error('[Discord Media Downloader]', err)
    );
    sendResponse({ ok: true });
  } else if (msg.action === 'DMD_STOP') {
    state.stopRequested = true;
    sendResponse({ ok: true });
  } else if (msg.action === 'DMD_SET_LANG') {
    currentLang = msg.lang;
    if (!state.running) lastStatusText = dmdT('ready', currentLang);
    refreshPanelLabels();
    sendResponse({ ok: true });
  } else if (msg.action === 'DMD_STATUS') {
    const loc = parseLocation();
    sendResponse({
      ...state,
      statusText: lastStatusText,
      currentChannelName: guessChannelName(),
      currentChannelId: loc ? loc.channelId : null,
    });
  }
});
