# Student CRM — full Cloudflare deploy (run after `npx wrangler login`)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
Set-Location $root

Write-Host "==> Uploading Worker secrets..."
npm run setup:cloudflare-secrets

Write-Host "==> Deploying Worker API..."
npm run deploy:worker
$workerUrl = Read-Host "Paste deployed Worker URL (e.g. https://student-crm-api.student-crm.workers.dev)"

Write-Host "==> Building & deploying frontend..."
$env:VITE_SUPABASE_URL = "https://wqkaqjkwxkgudvdgeigt.supabase.co"
$env:VITE_SUPABASE_ANON_KEY = "sb_publishable_gsWYK5lGxtXuKQFzQp8J7w_3Q2iUrrP"
$env:VITE_API_URL = $workerUrl.TrimEnd('/')
npm run deploy:frontend
$pagesUrl = Read-Host "Paste Cloudflare Pages URL (e.g. https://student-crm.pages.dev)"

Write-Host "==> Update worker/wrangler.jsonc FRONTEND_URL to: $pagesUrl"
Write-Host "Then run: npm run deploy:worker"
Write-Host "Update PROJECT_README.md deployed URLs and push to GitHub."
