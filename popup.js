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
    statusText.textContent =
      'Không kết nối được tới trang Discord. Hãy tải lại (F5) tab Discord rồi mở lại extension.';
    return;
  }
  statScanned.textContent = status.messagesScanned ?? 0;
  statFound.textContent = status.mediaFound ?? 0;
  statusText.textContent = status.statusText || (status.running ? 'Đang quét...' : 'Sẵn sàng.');
  channelInfo.textContent = status.currentChannelName ? `Kênh: ${status.currentChannelName}` : '';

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
  const tab = await getActiveDiscordTab();
  if (!tab) {
    notOnDiscord.classList.remove('hidden');
    mainPanel.classList.add('hidden');
    return;
  }
  activeTabId = tab.id;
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
    statusText.textContent = 'Đã lưu token thủ công trên máy bạn.';
    manualToken.value = '';
  });
});

init();
