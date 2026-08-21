// content-main.js
// Chạy trong "world: MAIN" — tức là chạy TRONG chính ngữ cảnh JS của trang
// Discord (không phải ngữ cảnh cô lập của extension). Nhờ vậy có thể đọc
// module nội bộ (webpack) mà Discord dùng để lưu token phiên đăng nhập.
//
// Token này CHÍNH LÀ token mà bản thân trình duyệt của bạn đang dùng để gọi
// API Discord mỗi khi bạn cuộn chat, thả react, v.v. Script chỉ đọc lại nó,
// không tạo ra hay đánh cắp gì cả. Token chỉ được trả về nội bộ trong tab
// của bạn qua postMessage, không được gửi đi bất cứ đâu từ file này.

window.addEventListener('message', (event) => {
  if (event.source !== window) return;
  if (!event.data || event.data.type !== 'DMD_REQUEST_TOKEN') return;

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
    console.error('[Discord Media Downloader] Không đọc được token tự động:', err);
  }

  window.postMessage({ type: 'DMD_TOKEN_RESULT', token }, '*');
});
