# PowerDeck EX Desktop

App để chỉnh plugin PowerDeck trong Desktop Mode bằng chuột hoặc cảm ứng. App không tự ghi vào phần cứng: nó gửi lệnh tới plugin đang chạy, nên cả hai dùng chung một bộ profile.

**Đã test trên GPD Win 5.** Danh sách tính năng, máy tương thích và ảnh màn hình ở [README của plugin](https://github.com/harryng0312/PowerDeck/tree/develop#readme).

<img src="https://raw.githubusercontent.com/harryng0312/PowerDeck/develop/images/screenshots/tdp.png" width="260" alt="PowerDeck Desktop">

## Cài đặt

1. Cài [plugin PowerDeck](https://github.com/harryng0312/PowerDeck/releases/latest) trước.
2. Tải [PowerDeck_desktop.tar.gz](https://github.com/harryng0312/PowerDeckDesktop/releases/latest/download/PowerDeck_desktop.tar.gz) (Linux x86_64).
3. Trong Konsole:

   ```bash
   tar -xzf PowerDeck_desktop.tar.gz
   bash PowerDeckDesktop/install.sh
   ```

Gỡ: `bash PowerDeckDesktop/install.sh --uninstall`

## Khác với panel trong Gaming Mode

- Cài và cập nhật plugin chỉ làm trong Gaming Mode.
- Không có giả lập controller và các mục riêng của ROG Ally.
- Game hiện theo Steam ID thay vì tên.
- Chỉ dùng chuột và cảm ứng.

## Build

```bash
git clone -b develop https://github.com/harryng0312/PowerDeck.git
git clone -b develop https://github.com/harryng0312/PowerDeckDesktop.git
cd PowerDeckDesktop
./package.sh
```

Giao diện được build từ `../PowerDeck/src`, nên hai thư mục phải nằm cạnh nhau.
