// content-main.js
// Chạy trong "world: MAIN" — ngữ cảnh JS thật của trang Discord.
//
// CÁCH LẤY TOKEN CHÍNH: theo dõi chính các request mà client Discord tự gửi
// đi (fetch/XHR tới discord.com/api) và đọc lại header Authorization của nó.
// Cách này đáng tin cậy hơn nhiều so với việc dò cấu trúc code nội bộ (webpack),
// vì nó không phụ thuộc Discord đặt tên biến/module ra sao — chỉ cần client
// vẫn gọi API bình thường là luôn bắt được (nếu không thì Discord Web cũng
// không chạy được cho chính bạn).
//
// CÁCH DỰ PHÒNG: dò module nội bộ (webpack) — chỉ dùng khi vì lý do gì đó
// chưa có request nào được ghi nhận tại thời điểm bấm "Bắt đầu quét".
//
// Token không được gửi đi đâu ngoài tab của bạn — chỉ trả về qua postMessage
// nội bộ khi content.js chủ động hỏi.

let capturedToken = null;

function looksLikeUserToken(value) {
  return !!value && !/^Bearer\s/i.test(value) && !/^Bot\s/i.test(value);
}

const originalFetch = window.fetch;
window.fetch = function (input, init) {
  try {
    const url = typeof input === 'string' ? input : input && input.url;
    if (url && url.indexOf('discord.com/api') !== -1) {
      const headers = init && init.headers;
      let authHeader = null;
      if (headers instanceof Headers) {
        authHeader = headers.get('authorization');
      } else if (headers) {
        authHeader = headers['Authorization'] || headers['authorization'];
      }
      if (looksLikeUserToken(authHeader)) capturedToken = authHeader;
    }
  } catch (e) {
    /* im lặng bỏ qua, không ảnh hưởng request thật */
  }
  return originalFetch.apply(this, arguments);
};

const originalOpen = XMLHttpRequest.prototype.open;
XMLHttpRequest.prototype.open = function (method, url) {
  this.__dmdUrl = url;
  return originalOpen.apply(this, arguments);
};

const originalSetRequestHeader = XMLHttpRequest.prototype.setRequestHeader;
XMLHttpRequest.prototype.setRequestHeader = function (name, value) {
  try {
    if (
      name &&
      name.toLowerCase() === 'authorization' &&
      looksLikeUserToken(value) &&
      this.__dmdUrl &&
      String(this.__dmdUrl).indexOf('discord.com/api') !== -1
    ) {
      capturedToken = value;
    }
  } catch (e) {
    /* im lặng bỏ qua */
  }
  return originalSetRequestHeader.apply(this, arguments);
};

function tryWebpackFallback() {
  let token = null;
  try {
    const chunkKey = Object.keys(window).find((k) => k.startsWith('webpackChunk'));
    if (chunkKey && Array.isArray(window[chunkKey])) {
      window[chunkKey].push([
        [Symbol('dmd')],
        {},
        (req) => {
          for (const id in req.c) {
            const mod = req.c[id] && req.c[id].exports;
            if (!mod) continue;
            const candidate =
              mod.default && typeof mod.default.getToken === 'function'
                ? mod.default
                : typeof mod.getToken === 'function'
                ? mod
                : null;
            if (candidate) {
              token = candidate.getToken();
              break;
            }
          }
        },
      ]);
    }
  } catch (err) {
    console.error('[Discord Media Downloader] webpack fallback failed:', err);
  }
  return token;
}

window.addEventListener('message', (event) => {
  if (event.source !== window) return;
  if (!event.data || event.data.type !== 'DMD_REQUEST_TOKEN') return;

  const token = capturedToken || tryWebpackFallback();
  window.postMessage({ type: 'DMD_TOKEN_RESULT', token }, '*');
});
