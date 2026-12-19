# poe2-price-feed

ราคา Currency Exchange ของ Path of Exile 2 รายชั่วโมง ดึงจาก [API สาธารณะของ GGG](https://www.pathofexile.com/developer/docs/reference) ด้วย GitHub Actions เก็บย้อนหลัง 72 ชั่วโมงใน `prices.json`

แต่ละแถวคือ `[เวลาเริ่มชั่วโมง (unix), ปริมาณฝั่งแรก, ปริมาณฝั่งสอง, ...]` เรียงตาม `pairs` ราคาเฉลี่ยของคู่คือปริมาณฝั่งสองหารด้วยฝั่งแรก

- ดึงเอง: `node feed.mjs`
- ทดสอบ: `node test.mjs`
- เปลี่ยนลีก: แก้ `LEAGUE` ใน `feed.mjs`

ทำโดยผู้เล่น ไม่เกี่ยวข้องกับ Grinding Gear Games
