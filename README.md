# Wedding mild — โค้ดล่าสุด v24

เว็บไซต์ HTML / CSS / JavaScript แบบ static ไม่ต้อง build หรือติดตั้ง npm
รวมการ์ดล่าสุด card-user-v24.png, ไฟล์ตรวจจับ AR ที่สร้างจากการ์ดใบนี้ และวิดีโอเดิม

## อัปเดต GitHub เดิม
1. แตก ZIP แล้วคัดลอกไฟล์ทั้งหมดภายใน wedding-ar-v24 ไปยังโฟลเดอร์ที่ GitHub Pages ใช้เผยแพร่ใน repository wedding-ar-smile (วาง index.html ไว้ระดับเดียวกับ index.html เดิม ไม่ซ้อนโฟลเดอร์ wedding-ar-v24)
2. คัดลอก assets ทั้งโฟลเดอร์ พร้อมไฟล์ .nojekyll และ JavaScript/CSS ทุกไฟล์ในชุดนี้
3. จากโฟลเดอร์ repository ของคุณ รัน:

```bash
git add .
git commit -m "Update wedding card and AR target v24"
git push
```

ใช้ branch และโฟลเดอร์ Pages เดิมของคุณ ไม่จำเป็นต้องเปลี่ยนการตั้งค่าหากเว็บเดิมเปิดได้อยู่แล้ว
QR บนการ์ดชี้ไปที่ https://natthawat59.github.io/wedding-ar-smile/ จึงควรอัปเดต repository เดิมเพื่อให้ QR ยังตรงกัน

## ทดสอบ
เปิด URL HTTPS บนมือถือ อนุญาตกล้อง และส่องการ์ด card-user-v24.png ให้เห็นทั้งใบ
แสดงการ์ดบนอีกจอหรือพิมพ์ออกมาก่อน ไม่สามารถใช้มือถือเครื่องเดียวทั้งแสดงการ์ดและส่องการ์ดพร้อมกัน
เมื่อพบการ์ด วิดีโอจะเล่นบนการ์ด เมื่อหลุดจากภาพ วิดีโอจะหยุด
ยังไม่ได้ทดสอบการตรวจจับด้วยกล้องมือถือจริง

ทดสอบหน้าเว็บบนคอมพิวเตอร์ด้วย `python3 -m http.server 8080` แล้วเปิด http://localhost:8080
อย่าเปิด index.html ด้วย file:// เพราะ ES modules และกล้องอาจใช้งานไม่ได้

## ไฟล์หลัก
- index.html: เนื้อหางาน กำหนดการ และแผนที่
- style.css: ธีมชมพูและปุ่ม
- app-video-v24.js: เล่นวิดีโอและเปิดกล้อง AR
- assets/card-user-v24.png: การ์ดล่าสุด
- assets/card-user-v24.mind: target สำหรับตรวจจับการ์ดล่าสุด
- assets/wedding-couple-video-v21.mp4: วิดีโอที่ใช้ทั้งในหน้าเว็บและ AR
- share.js: สร้าง QR ของ URL ที่เปิดเว็บ

โค้ดชุดนี้มาจาก commit 131e2c3d93731f82ecd53b77679c784381859aad
ไม่มีการแก้ไขหรือ push เข้า GitHub ของคุณโดยอัตโนมัติ
