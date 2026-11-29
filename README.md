# ChangeOrder Radar

**Never Lose Track of Extra Work.**

ChangeOrder Radar is a B2B SaaS application built for Indian construction contractors, interior designers, renovation businesses, and civil engineering firms to document original project scope, capture new client instructions, compare changes with AI assistance, estimate additional costs in INR (₹), collect explicit client approvals, and track payments.

## Tech Stack

- **Frontend:** React, Vite, TypeScript, Tailwind CSS, Lucide React, Recharts, jsPDF
- **Backend & Database:** Supabase (PostgreSQL, Auth, Storage, Edge Functions)
- **AI:** Google Gemini API via Supabase Edge Function (`supabase/functions/compare-scope/index.ts`)
- **Deployment:** Vercel (frontend) + Supabase Cloud (backend)

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the dev server:
   ```bash
   npm run dev
   ```
   Without `.env` configured, the app runs in **Demo Mode** with local browser persistence (`localStorage`) and deterministic rule-based scope comparison.

## Connecting Live Supabase & Gemini

1. Create a Supabase project and run [`supabase/migrations/20260101000000_init_schema.sql`](supabase/migrations/20260101000000_init_schema.sql) in the Supabase SQL Editor.
2. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. Set your server-side secrets (never expose API keys in frontend code):
   ```bash
   # Supabase Edge Functions:
   supabase secrets set OPENROUTER_API_KEY=your-openrouter-key
   supabase secrets set GEMINI_API_KEY=your-gemini-key
   supabase functions deploy openrouter-chat
   supabase functions deploy compare-scope
   ```
4. For local development with OpenRouter, add `OPENROUTER_API_KEY=your_key` to `.env` (it is handled strictly by the backend server middleware).
5. Deploy the frontend to Vercel (`vercel.json` is pre-configured for SPA routing).
