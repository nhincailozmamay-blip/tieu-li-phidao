# Bot chửi (Node.js + discord.js v14)

Bot chửi đa ngôn ngữ, chạy trong VSCode. **Chỉ có phần chửi — không có phòng thủ server**
(bạn đã có bot bảo vệ riêng rồi).

## 1. Cài

```
cd chui-bot
npm install
```

Copy `.env.example` → `.env` rồi điền:

```
BOT_TOKEN=token_bot_cua_ban
PREFIX=!
COOLDOWN_MS=1200
```

Vào https://discord.com/developers/applications → Bot → bật **Message Content Intent**
(không bật là bot không đọc được tin nhắn, gõ lệnh nó im luôn).

## 2. Chạy

Mở folder `chui-bot` bằng VSCode → bấm **F5** (chọn cấu hình "Bot chửi").
Hoặc terminal: `npm start`

## 3. Lệnh

| Lệnh | Việc |
|---|---|
| `!chui @user` | 1 câu, level mặc định |
| `!chui @user 5` | 5 câu liền |
| `!chui @user 3 3` | 3 câu, level 3 (nặng nhất) |
| `!rap @user` | nguyên tràng 6–8 câu + câu kết |
| `!lang vi\|en\|zh\|mix` | đổi giọng chửi (`mix` = trộn cả 3) |
| `!stats` | tổng lệnh, tổng câu, top 5 người chửi nhiều nhất |
| `!help` | bảng lệnh |

**Reply để chửi**: reply vào tin nhắn của ai rồi gõ `!chui` (hoặc `!rap`) là chửi thẳng
người đó, không cần tag. Tiện khi người ta xoá tin nhắn hoặc bạn lười tag.

Ai trong server cũng dùng được, không cần quyền admin.

## 4. Kho câu

3 ngôn ngữ × 24 tính từ × 24 danh từ × 10 mẫu = **17.280 tổ hợp** (mỗi ngôn ngữ 5.760).
Có bộ chống lặp: chửi liên tục không ra câu trùng, gần cạn pool mới reset.

Muốn thêm từ: sửa mảng `ADJ` / `NOUN` / `TEMPLATES` trong `src/insults.js`.
Mẫu câu dùng `{u}` = người bị chửi, `{a}` = tính từ, `{n}` = danh từ.

## 5. Cấu trúc

```
chui-bot/
├─ .vscode/launch.json   F5 là chạy
├─ .env.example
├─ src/
│  ├─ index.js      xử lý lệnh
│  ├─ insults.js    kho câu + bộ sinh
│  ├─ store.js      lưu config.json + thống kê
│  └─ config.js     đọc .env
```

`config.json` tự tạo sau lần chạy đầu: giọng chửi hiện tại + thống kê.
Xoá file đó là reset về mặc định.

## 6. Quyền bot cần

- View Channels
- Send Messages
- Read Message History (để đọc reply)
- Embed Links (cho `!stats`)

Không cần Kick/Ban/Manage — bot này không đụng vào member.
