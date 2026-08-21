# Zipcord <img width="26" height="26" alt="icon48" src="https://github.com/user-attachments/assets/bc7b1604-38f7-4d2c-bc3a-030b353f648e" />

> [!IMPORTANT]
> - *This extension is currently still under development, so it may contain various bugs and issues. I would greatly appreciate your feedback and suggestions at `nnbaocuong99@gmail.com`.*
> - *Store link for the extension: updating*
> - *Re-uploading, stealing, copying, or rebranding this extension under any form is strictly prohibited*

## About the extention
### How it works?
***About*** 
- Zipcord is a browser extension for Edge/Chrome/Brave - (Manifest V3) that scans and downloads **all images and videos** within a specific Discord channel from the newest messages backwards to the oldest while preserving the original file quality. 
- Instead of scrolling through messages rendered on screen (which is slow and prone to missing items because Discord only renders messages currently in the viewport), the extension directly calls the Discord REST API (`GET /channels/{id}/messages`) the same API used by the Discord web client itself to fetch messages in pages of 100, moving backward using the `before` parameter. For each message, the extension reads the `attachments` array and `embeds`, filters for images/videos based on `content_type`, and extracts the exact `url` field the **original** CDN link, not the thumbnail shown in the chat view to download files at the highest quality Discord stores.

***Installation***
1. Extract the zip file into a folder.
2. Open `chrome://extensions` (or `edge://extensions`).
3. Enable **Developer mode** (top-right corner).
4. Click **Load unpacked** and select the extracted folder.

<br>

### 2. Usage & Current Limitations
***Usage***
1. Open the Discord channel you want to download from in a browser tab (`discord.com/channels/...`).
2. Click the extension icon on the toolbar.
3. Select **Images** and/or **Videos** to download.
4. Click **Start scanning this channel**.
5. Monitor the progress via the popup or the small panel at the bottom-right of the Discord page (closing the popup is fine - the scanning process continues as long as the Discord tab remains open, because the scanning logic runs in the content script attached to the tab, not inside the popup).
6. Files are saved to `Downloads/Discord Downloads/{channel name}/`.
*You can click **Stop scanning** at any time; the next time you click **Start scanning this channel**, it will automatically resume from where it stopped instead of scanning from the beginning. To reset and scan everything from the start, click **Rescan from the beginning**.*

***Current Limitations***
- Only supports Chromium-based browsers (Chrome, Edge, Brave, etc.) due to the use of the `"world": "MAIN"` content script feature in Manifest V3.
- Each image/video is saved as an individual file in the channel folder (ZIP archiving is not yet supported).
- Images/videos from deleted messages cannot be recovered.
- The more messages/media a channel has, the longer the scan will take (each page of 100 messages is spaced by approximately 350ms, plus additional waiting time if rate-limited).

<br>

> [!NOTE]
> 1. If the token is not automatically retrieved. The extension automatically reads your current login session token (the exact token the Discord client uses to call the API) from the page's internal code. If Discord changes its code structure and this step fails, you can manually retrieve the token:
>    - Open Discord Web, press `F12` to open DevTools → go to the **Network** tab.
>    - Filter by `messages` and click on any request to `discord.com/api`.
>    - In the **Request Headers**, find the `authorization` line - copy that value.
>    - Open the extension popup → go to the **Advanced** section → paste it into the token field → click **Save token**.
>    > The token is stored only locally in `chrome.storage.local` on your machine and is never sent anywhere other than in requests to `discord.com/api`.
> 
> 2. **Terms of Service**: Calling the API with your personal account token in an automated manner (often referred to as a "self-bot") is outside the scope of Discord's officially permitted usage under their Terms of Service. This extension only *reads* data (it does not send messages or > > > react on your behalf) and includes delays plus rate-limit respect to minimize risks. However, the possibility of your account receiving a warning or temporary limitation is not zero - especially if you continuously scan multiple large channels simultaneously. Use with caution; do not run it at high frequency or 24/7.
> 3. **Copyright & Privacy**: Only use this for channels you have valid access to, and respect the copyright and privacy of those who posted the content. Downloaded content is not automatically permitted to be redistributed or used outside of personal, non-commercial purposes.
> 4. **Stability**: The automatic token retrieval relies on Discord's internal code structure and may stop working after Discord updates its UI - in that case, use the manual token retrieval method described above.

---

## Vietnamese version

> [!IMPORTANT]
> - *Extension này hiện vẫn đang trong quá trình phát triển, nên có thể còn tồn tại nhiều lỗi và sự cố. Mình rất mong nhận được phản hồi và góp ý từ các bạn tại `nnbaocuong99@gmail.com`.*
> - *Đường dẫn extension trên cửa hàng: đang cập nhật*
> - *Nghiêm cấm việc đăng tải lại, sao chép, ăn cắp, thay đổi kết cấu của extension dưới mọi hình thức.*

### Cách hoạt động?
***Tổng quan***
- Zipcord là một extension trình duyệt dành cho Edge/Chrome/Brave (Manifest V3) có chức năng quét và tải **toàn bộ ảnh và video** trong một kênh Discord cụ thể, từ tin nhắn mới nhất lùi dần về tin nhắn cũ nhất, đồng thời giữ nguyên chất lượng gốc của tệp.
- Thay vì phải cuộn chuột qua các tin nhắn hiển thị trên màn hình (vừa chậm, vừa dễ bỏ sót vì Discord chỉ render những tin nhắn nằm trong khung nhìn), extension gọi trực tiếp Discord REST API (`GET /channels/{id}/messages`) - chính API mà trình duyệt Discord sử dụng - để lấy tin nhắn theo từng trang 100 tin, di chuyển ngược lên trên bằng tham số `before`. Với mỗi tin nhắn, extension đọc mảng `attachments` và `embeds`, lọc ra ảnh/video dựa trên `content_type`, sau đó trích xuất chính xác trường `url` - đường dẫn CDN **gốc**, không phải ảnh thu nhỏ hiển thị trong khung chat - để tải tệp ở chất lượng cao nhất mà Discord lưu trữ.

***Cài đặt***
1. Giải nén tệp zip vào một thư mục.
2. Mở `chrome://extensions` (hoặc `edge://extensions`).
3. Bật chế độ **Nhà phát triển (Developer mode)** (góc trên bên phải).
4. Nhấn **Tải tiện ích đã giải nén (Load unpacked)** và chọn thư mục vừa giải nén.

<br>

### 2. Cách sử dụng & Giới hạn hiện tại
***Cách sử dụng***
1. Mở kênh Discord bạn muốn tải xuống trong tab trình duyệt (`discord.com/channels/...`).
2. Nhấp vào biểu tượng extension trên thanh công cụ.
3. Chọn **Ảnh** và/hoặc **Video** muốn tải.
4. Nhấp vào **Bắt đầu quét kênh này**.
5. Theo dõi tiến trình qua popup hoặc bảng nhỏ ở góc dưới-bên phải trang Discord (việc đóng popup vẫn không ảnh hưởng - quá trình quét vẫn tiếp tục miễn là tab Discord còn mở, vì logic quét chạy trong content script gắn với tab, không phải bên trong popup).
6. Các tệp được lưu vào thư mục `Downloads/Discord Downloads/{tên_kênh}/`.
*Bạn có thể nhấp vào **Dừng quét** bất kỳ lúc nào; lần sau khi nhấp vào **Bắt đầu quét kênh này**, extension sẽ tự động tiếp tục từ vị trí đã dừng thay vì quét lại từ đầu. Để đặt lại và quét toàn bộ từ đầu, hãy nhấp vào **Quét lại từ đầu**.*

***Giới hạn tính năng của phiên bản hiện tại***
- Chỉ hỗ trợ các trình duyệt dựa trên Chromium (Chrome, Edge, Brave, v.v.) do sử dụng tính năng content script `"world": "MAIN"` trong Manifest V3.
- Mỗi ảnh/video được lưu dưới dạng một tệp riêng trong thư mục kênh (chưa hỗ trợ gộp thành ZIP).
- Không thể khôi phục ảnh/video từ tin nhắn đã bị xóa.
- Kênh càng có nhiều tin nhắn/media thì thời gian quét càng lâu (mỗi trang 100 tin nhắn cách nhau khoảng 350ms, cộng thêm thời gian chờ nếu bị giới hạn tốc độ rate-limit).

> [!NOTE]
> 1. **Nếu không tự động lấy được token**. Extension tự động đọc token phiên đăng nhập hiện tại của bạn (đúng token mà trình Discord sử dụng để gọi API) từ mã nội bộ của trang. Nếu Discord thay đổi cấu trúc mã nguồn và bước này thất bại, bạn có thể tự lấy token theo cách thủ công:
>    - Mở Discord Web, nhấn `F12` để mở DevTools → vào tab **Network**.
>    - Lọc theo `messages` và nhấp vào bất kỳ yêu cầu nào gửi đến `discord.com/api`.
>    - Trong phần **Request Headers**, tìm dòng `authorization` - sao chép giá trị đó.
>    - Mở popup extension → vào phần **Nâng cao** → dán vào ô token → nhấp **Lưu token**.
>    > Token chỉ được lưu trữ cục bộ trong `chrome.storage.local` trên máy bạn và không bao giờ được gửi đi đâu ngoài các yêu cầu tới `discord.com/api`.
>
> 2. **Điều khoản dịch vụ**: Việc gọi API bằng token tài khoản cá nhân theo cách tự động hóa (thường được gọi là "self-bot") nằm ngoài phạm vi sử dụng được Discord cho phép chính thức trong Điều khoản dịch vụ của họ. Extension này chỉ *đọc* dữ liệu (không gửi tin nhắn hoặc thả cảm xúc thay bạn) và có cơ chế trì hoãn cũng như tôn trọng giới hạn tốc độ để giảm thiểu rủi ro. Tuy nhiên, khả năng tài khoản của bạn bị cảnh báo hoặc giới hạn tạm thời vẫn không phải là bằng không - đặc biệt nếu bạn liên tục quét nhiều kênh lớn cùng một lúc. Hãy cân nhắc kỹ, không chạy với tần suất cao hoặc để chạy 24/7.
> 3. **Bản quyền & Quyền riêng tư**: Chỉ sử dụng extension này cho các kênh bạn có quyền truy cập hợp lệ và tôn trọng bản quyền cũng như quyền riêng tư của người đã đăng tải nội dung. Nội dung tải về không tự động được phép chia sẻ lại hoặc sử dụng ngoài mục đích cá nhân, phi thương mại.
> 4. **Tính ổn định**: Cách lấy token tự động phụ thuộc vào cấu trúc mã nội bộ của Discord và có thể ngừng hoạt động sau khi Discord cập nhật giao diện - trong trường hợp đó, hãy sử dụng phương pháp lấy token thủ công được mô tả ở trên.
