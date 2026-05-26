# Deploy Guide — Student CRM

Submission için kalan adımlar. Kod tarafı hazır; deploy ve GitHub senin hesabınla yapılacak.

## 1. GitHub repo (public)

```powershell
cd "C:\Users\Eren\Desktop\Student CRIM"
git init
git add .
git commit -m "feat: Student CRM MVP with auth, chat, pipeline, and Cloudflare API"
```

GitHub'da yeni **public** repo oluştur (ör. `student-crm`), sonra:

```powershell
git remote add origin https://github.com/KULLANICI_ADIN/student-crm.git
git branch -M main
git push -u origin main
```

> Brief: orijinal repoya write access isteme, kendi public repo'nu kullan.

---

## 2. Cloudflare login

```powershell
cd worker
npx wrangler login
```

Tarayıcıda Cloudflare hesabınla giriş yap.

---

## 3. Worker secrets + deploy

```powershell
cd "C:\Users\Eren\Desktop\Student CRIM"
npm run setup:cloudflare-secrets
npm run deploy:worker
```

Deploy sonrası terminalde Worker URL görünür, örn:
`https://student-crm-api.<subdomain>.workers.dev`

`worker/wrangler.jsonc` içinde `FRONTEND_URL` değerini Pages URL'in ile güncelle (4. adımdan sonra).

---

## 4. Frontend (Cloudflare Pages) deploy

Build env değişkenlerini **PowerShell oturumunda** set et (gerçek değerlerinle):

```powershell
$env:VITE_SUPABASE_URL="https://wqkaqjkwxkgudvdgeigt.supabase.co"
$env:VITE_SUPABASE_ANON_KEY="sb_publishable_..."
$env:VITE_API_URL="https://student-crm-api.<subdomain>.workers.dev"
npm run deploy:frontend
```

Pages URL örn: `https://student-crm.pages.dev`

Sonra `worker/wrangler.jsonc` → `FRONTEND_URL` = Pages URL, tekrar:

```powershell
npm run deploy:worker
```

---

## 5. README güncelle

`PROJECT_README.md` içindeki `TBD` satırlarını gerçek URL'lerle değiştir ve commit at.

---

## 6. Video demo + form

- [Google Form](https://forms.gle/DngbHjuZyfX4b3kr9) — repo linki, deployed URL'ler, video (max 100 MB)
- [Takvim](https://calendar.app.google/gaVmDsdiUvNngbcK8) — review meeting

**Deadline: 1 Haziran 2026**

---

## Demo kullanıcılar

| Rol | Email | Şifre |
| --- | --- | --- |
| Client | `client@demo.local` | `Demo1234!` |
| Sales | `sales@demo.local` | `Demo1234!` |
| Manager | `manager@demo.local` | `Demo1234!` |

Seed: `npm run seed` (SUPABASE env'leri set edilmiş olmalı)
