# Banoffee Business — Vercel + Supabase

เว็บไซต์นี้ปรับจาก HTML เดิมให้เก็บข้อมูลบน Supabase ผ่าน Vercel API แทน localStorage

## สิ่งที่ต้องมี
- บัญชี GitHub
- บัญชี Vercel
- บัญชี Supabase

## 1) สร้างฐานข้อมูล Supabase
1. สร้าง Project ใหม่ใน Supabase
2. เปิดเมนู SQL Editor
3. วางโค้ดจาก `database.sql` แล้วกด Run
4. ไปที่ Project Settings > API
5. คัดลอก Project URL และ `service_role` key เก็บไว้เป็นความลับ

## 2) อัปโหลดโปรเจกต์ขึ้น GitHub
อัปโหลดไฟล์และโฟลเดอร์ทั้งหมดในโปรเจกต์นี้เข้า GitHub repository ใหม่

## 3) Deploy บน Vercel
1. เข้า Vercel แล้วเลือก Add New > Project
2. Import GitHub repository
3. ก่อน Deploy ให้เพิ่ม Environment Variables ต่อไปนี้:

| Name | Value |
|---|---|
| `SUPABASE_URL` | Project URL จาก Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role key จาก Supabase |
| `JWT_SECRET` | สุ่มข้อความยาวอย่างน้อย 32 ตัวอักษร |
| `ADMIN_NAME` | Admin |
| `ADMIN_PIN` | PIN ตัวเลข 4–6 หลักที่คุณตั้งเอง |

4. กด Deploy
5. เมื่อ Deploy สำเร็จ เปิดโดเมน Vercel ของคุณ

## 4) เข้าสู่ระบบครั้งแรก
- ชื่อผู้ใช้: ค่าของ `ADMIN_NAME` (ปกติคือ Admin)
- PIN: ค่าที่คุณตั้งไว้ใน `ADMIN_PIN`
- ระบบจะสร้าง Admin ครั้งแรกให้อัตโนมัติเมื่อเข้าสู่ระบบสำเร็จ
- จากนั้นเข้าเมนูตั้งค่าเพื่อเพิ่มสมาชิกและกำหนดสิทธิ์

## การเก็บข้อมูลและความปลอดภัย
- ยอดขาย การตั้งค่าร้าน และรายการเงินถูกเก็บในตาราง `banoffee_state`
- สมาชิกเก็บใน `banoffee_users` โดย PIN ถูกแฮชด้วย bcrypt
- Browser ได้รับ session cookie แบบ HttpOnly; ไม่เก็บ service-role key ในหน้าเว็บ
- API ตรวจสอบสิทธิ์ฝั่งเซิร์ฟเวอร์ก่อนแก้ไขข้อมูล
- Admin เท่านั้นที่เพิ่ม/ลบสมาชิก เปลี่ยนการตั้งค่าร้าน และลบรายการการเงินได้
- ผู้ใช้ทั่วไปที่มีสิทธิ์แก้ไขสามารถคิดเงินและบันทึกรายรับ/รายจ่าย
- สมาชิกแบบดูอย่างเดียวเปิดดูข้อมูลได้ แต่บันทึกไม่ได้

## หมายเหตุสำคัญ
- โค้ดนี้เป็นระบบร้านเดียว (หนึ่งชุดข้อมูลร่วมกัน) เหมาะกับร้าน Banoffee ของคุณ
- ควรเก็บ `SUPABASE_SERVICE_ROLE_KEY` และ `JWT_SECRET` เป็นความลับ ห้ามใส่ใน `index.html` หรือส่งให้สมาชิก
- ตั้งค่า Supabase backups ตามความเหมาะสม และกดส่งออก JSON เป็นระยะ
- อย่าใช้ PIN ที่เดาง่ายหรือส่ง PIN Admin ในกลุ่ม
- หากเปลี่ยน `ADMIN_PIN` หลังจากสร้าง Admin แล้ว จะไม่เปลี่ยน PIN ที่บันทึกไว้เดิมโดยอัตโนมัติ ให้เปลี่ยนผ่านระบบจัดการผู้ใช้/ฐานข้อมูลอย่างปลอดภัยก่อนใช้งานจริง
- ระบบนี้เป็นจุดเริ่มต้นใช้งานจริง ควรทดสอบด้วยข้อมูลตัวอย่างก่อนนำข้อมูลบัญชีจริงเข้าระบบ
