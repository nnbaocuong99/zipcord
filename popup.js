let currentLang = 'vi';

const startBtn = document.getElementById('startBtn');
const restartBtn = document.getElementById('restartBtn');
const stopBtn = document.getElementById('stopBtn');
const statusText = document.getElementById('statusText');
const statScanned = document.getElementById('statScanned');
const statFound = document.getElementById('statFound');
const wantImages = document.getElementById('wantImages');
const wantVideos = document.getElementById('wantVideos');
const notOnDiscord = document.getElementById('notOnDiscord');
const mainPanel = document.getElementById('mainPanel');
const channelInfo = document.getElementById('channelInfo');
const manualToken = document.getElementById('manualToken');
const saveTokenBtn = document.getElementById('saveTokenBtn');

let activeTabId = null;

function applyI18n(lang) {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = dmdT(el.dataset.i18n, lang);
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    el.placeholder = dmdT(el.dataset.i18nPlaceholder, lang);
  });
  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lang === lang);
  });
}

async function getActiveDiscordTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !/^https:\/\/discord\.com\/channels\//.test(tab.url || '')) return null;
  return tab;
}

function sendToContent(message) {
  return new Promise((resolve) => {
    chrome.tabs.sendMessage(activeTabId, message, (res) => {
      if (chrome.runtime.lastError) {
        resolve(null);
      } else {
        resolve(res);
      }
    });
  });
}

function render(status) {
  if (!status) {
    statusText.textContent = dmdT('notConnected', currentLang);
    return;
  }
  statScanned.textContent = status.messagesScanned ?? 0;
  statFound.textContent = status.mediaFound ?? 0;
  statusText.textContent =
    status.statusText || dmdT(status.running ? 'statusScanning' : 'ready', currentLang);
  channelInfo.textContent = status.currentChannelName
    ? dmdT('channelLabel', currentLang, { name: status.currentChannelName })
    : '';

  const running = !!status.running;
  startBtn.classList.toggle('hidden', running);
  restartBtn.classList.toggle('hidden', running);
  stopBtn.classList.toggle('hidden', !running);
}

async function refreshStatus() {
  const res = await sendToContent({ action: 'DMD_STATUS' });
  render(res);
}

function currentOptions(extra) {
  return {
    wantImages: wantImages.checked,
    wantVideos: wantVideos.checked,
    delayMs: 350,
    ...extra,
  };
}

async function init() {
  currentLang = await dmdGetLang();
  applyI18n(currentLang);
  statusText.textContent = dmdT('statusStarting', currentLang);

  const tab = await getActiveDiscordTab();
  if (!tab) {
    notOnDiscord.classList.remove('hidden');
    mainPanel.classList.add('hidden');
    return;
  }
  activeTabId = tab.id;
  chrome.tabs.sendMessage(activeTabId, { action: 'DMD_SET_LANG', lang: currentLang });
  await refreshStatus();
  setInterval(refreshStatus, 1000);
}

startBtn.addEventListener('click', async () => {
  await sendToContent({ action: 'DMD_START', options: currentOptions() });
  refreshStatus();
});

restartBtn.addEventListener('click', async () => {
  await sendToContent({ action: 'DMD_START', options: currentOptions({ restart: true }) });
  refreshStatus();
});

stopBtn.addEventListener('click', async () => {
  await sendToContent({ action: 'DMD_STOP' });
  refreshStatus();
});

saveTokenBtn.addEventListener('click', () => {
  const val = manualToken.value.trim();
  if (!val) return;
  chrome.storage.local.set({ dmd_manual_token: val }, () => {
    statusText.textContent = dmdT('tokenSaved', currentLang);
    manualToken.value = '';
  });
});

document.querySelectorAll('.lang-btn').forEach((btn) => {
  btn.addEventListener('click', async () => {
    currentLang = btn.dataset.lang;
    await dmdSetLang(currentLang);
    applyI18n(currentLang);
    if (activeTabId) {
      chrome.tabs.sendMessage(activeTabId, { action: 'DMD_SET_LANG', lang: currentLang });
    }
    refreshStatus();
  });
});

init();
