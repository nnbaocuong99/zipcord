// i18n.js — từ điển đa ngôn ngữ dùng chung cho popup.js và content.js.
// Được nạp TRƯỚC các file kia trong cùng "world" nên các hàm/biến ở đây
// (I18N, dmdT, dmdGetLang, dmdSetLang) có sẵn để dùng luôn, không cần import.
//
// i18n.js — shared multi-language dictionary used by popup.js and content.js.
// Loaded BEFORE the other files in the same "world", so the functions/variables
// here (I18N, dmdT, dmdGetLang, dmdSetLang) are ready to use right away, no import needed.

const I18N = {
  vi: {
    subtitle: 'Tải toàn bộ ảnh & video của kênh đang mở',
    notOnDiscord:
      'Hãy mở một kênh Discord (discord.com/channels/...) trong tab hiện tại, rồi mở lại extension này.',
    images: 'Ảnh',
    videos: 'Video',
    messagesScanned: 'Tin nhắn đã quét',
    mediaFound: 'Media tìm thấy',
    startBtn: 'Bắt đầu quét kênh này',
    stopBtn: 'Dừng quét',
    restartBtn: 'Quét lại từ đầu (bỏ tiến trình cũ)',
    advancedSummary: 'Nâng cao: dán token thủ công',
    tokenPlaceholder: 'Dán token Discord vào đây',
    saveTokenBtn: 'Lưu token',
    footer: 'File lưu tại: Downloads / Discord Downloads / (tên kênh)',
    channelLabel: 'Kênh: {name}',
    tokenSaved: 'Đã lưu token thủ công trên máy bạn.',
    notConnected:
      'Không kết nối được tới trang Discord. Hãy tải lại (F5) tab Discord rồi mở lại extension.',
    ready: 'Sẵn sàng.',
    statusStarting: 'Đang khởi động...',
    statusNoChannel: 'Không tìm thấy kênh Discord hợp lệ ở tab này.',
    statusNoToken:
      'Không lấy được token. Xem mục "Nâng cao" trong popup để dán token thủ công.',
    statusResuming: 'Tiếp tục quét từ lần trước...',
    statusScanning: 'Đang quét...',
    statusRateLimited: 'Đang bị giới hạn tốc độ, chờ {s}s...',
    errorTokenInvalid: 'Token không hợp lệ hoặc đã hết hạn.',
    errorApi: 'Discord trả về lỗi {code}',
    statusDone: 'Hoàn tất — đã quét đến tin nhắn đầu tiên của kênh.',
    statusError: 'Lỗi: {msg}',
    statusStopped: 'Đã dừng theo yêu cầu.',
  },
  en: {
    subtitle: 'Download every image & video from the open channel',
    notOnDiscord:
      'Open a Discord channel (discord.com/channels/...) in this tab, then reopen the extension.',
    images: 'Images',
    videos: 'Videos',
    messagesScanned: 'Messages scanned',
    mediaFound: 'Media found',
    startBtn: 'Start scanning this channel',
    stopBtn: 'Stop scanning',
    restartBtn: 'Restart from scratch (discard saved progress)',
    advancedSummary: 'Advanced: paste token manually',
    tokenPlaceholder: 'Paste your Discord token here',
    saveTokenBtn: 'Save token',
    footer: 'Files saved to: Downloads / Discord Downloads / (channel name)',
    channelLabel: 'Channel: {name}',
    tokenSaved: 'Manual token saved on this device.',
    notConnected: "Couldn't connect to the Discord tab. Reload (F5) the tab and reopen the extension.",
    ready: 'Ready.',
    statusStarting: 'Starting...',
    statusNoChannel: 'No valid Discord channel found in this tab.',
    statusNoToken: 'Could not get a token. Use "Advanced" in the popup to paste one manually.',
    statusResuming: 'Resuming from last time...',
    statusScanning: 'Scanning...',
    statusRateLimited: 'Rate limited, waiting {s}s...',
    errorTokenInvalid: 'Token is invalid or has expired.',
    errorApi: 'Discord returned error {code}',
    statusDone: 'Done — reached the first message in the channel.',
    statusError: 'Error: {msg}',
    statusStopped: 'Stopped as requested.',
  },
};

function dmdT(key, lang, vars) {
  const dict = I18N[lang] || I18N.vi;
  let str = dict[key] !== undefined ? dict[key] : I18N.vi[key] !== undefined ? I18N.vi[key] : key;
  if (vars) {
    for (const k in vars) {
      str = str.split(`{${k}}`).join(vars[k]);
    }
  }
  return str;
}

function dmdGetLang() {
  return chrome.storage.local.get('dmd_lang').then((r) => r.dmd_lang || 'vi');
}

function dmdSetLang(lang) {
  return chrome.storage.local.set({ dmd_lang: lang });
}
