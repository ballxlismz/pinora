# Pinora — Save it. Keep it. Find it.

Personal Visual Bookmark & Second Brain web app สำหรับเก็บลิงก์ รูปภาพ วิดีโอ ไฟล์ โน้ต และเช็กลิสต์สำคัญให้เป็นระเบียบ

## Tech Stack
- **React 19 + TypeScript + Vite**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **Lucide React**
- **LocalStorage** ผ่าน `PinoraRepository` interface ที่พร้อมสลับไปใช้ **Supabase** หรือ **Firebase**

## การรันโปรเจกต์
```bash
npm install
npm run dev
```

คำสั่งตรวจสอบและ Build:
```bash
npm run lint
npm run build
npm run preview
```

## การต่อยอดเชื่อม Supabase / Firebase
โค้ดส่วน UI ทั้งหมดเรียกใช้งานผ่าน [`src/services/storage/index.ts`](src/services/storage/index.ts) ซึ่งอ้างอิง interface `PinoraRepository` ใน [`src/services/storage/repository.ts`](src/services/storage/repository.ts):

1. สร้างไฟล์ `supabaseRepo.ts` หรือ `firebaseRepo.ts` ที่ implement `PinoraRepository` (`loadWorkspace`, `saveWorkspace`, `resetWorkspace`)
2. อัปโหลดไฟล์รูปภาพ/เอกสารขึ้น Cloud Storage แล้วเก็บเฉพาะ URL ลงในฟิลด์ `thumbnailUrl` / `coverImages`
3. เปลี่ยน instance ที่ export ใน `src/services/storage/index.ts` โดยไม่ต้องแก้คอมโพเนนต์ React
