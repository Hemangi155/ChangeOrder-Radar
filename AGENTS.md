# AGENTS.md — ChangeOrder Radar
> Operational harness, architecture constraints, and execution directives for AI coding agents (Google Harness 2.0 / Harness² specification).

---

## 1. Operational Commands

Agents working in this repository must use these exact commands for validation and execution:

- **Install Dependencies:** `npm install --legacy-peer-deps`
- **Development Server:** `npm run dev -- --port 5174` (starts Vite on `http://localhost:5174`)
- **Typecheck & Production Build:** `npm run build` (`tsc -b && vite build`)
- **Code Lint / Typecheck only:** `npx tsc --noEmit`
- **Edge Function Local Serve:** `supabase functions serve compare-scope`

---

## 2. Google Harness 2.0 (Harness²) Agent Workflow

Agents modifying this repository must follow the **Propose–Probe–Compose** recursive harness loop:

```
+-------------------------------------------------------------------------+
|                         HARNESS 2.0 AGENT LOOP                          |
|                                                                         |
|  [PROPOSE] ---> Formulate atomic code change & hypothesize impact       |
|      |                                                                  |
|      v                                                                  |
|  [PROBE]   ---> Execute static typecheck (`npm run build`) & runtime    |
|      |          behavior checks without breaking working state          |
|      v                                                                  |
|  [COMPOSE] ---> Integrate validated diff, update state, and commit      |
+-------------------------------------------------------------------------+
```

1. **PROPOSE:** Analyze user requirements, existing scope models, and component boundaries. Design minimal, backward-compatible modifications.
2. **PROBE:** Validate assumptions against existing schema (`supabase/migrations/`), TypeScript interfaces (`src/types/index.ts`), and build pipelines (`npm run build`). Never consider a task done without passing the build probe.
3. **COMPOSE:** Commit changes cleanly, update documentation, and verify user experience across both Live Supabase and Demo modes.

---

## 3. Architecture & Repository Map

```
changeorder-radar/
├── src/
│   ├── components/       # Reusable UI primitives, AppLayout, and status badges
│   │   ├── AppLayout.tsx # Responsive sidebar navigation & mobile drawer
│   │   └── ui.tsx        # Card, Modal, StatusBadge, PriorityBadge
│   ├── context/          # Centralized data store and Supabase / Demo hybrid provider
│   │   └── AppContext.tsx# Reactive state, auth, CRUD, file uploads, approval portal RPC
│   ├── data/             # Realistic Indian construction seed data for Demo mode
│   │   └── demoSeed.ts   # Projects, BOQ scope items, change requests, activity logs
│   ├── lib/              # Core business logic and external integrations
│   │   ├── pdfReport.ts  # Client-ready PDF change-order generation (jsPDF + autoTable)
│   │   ├── scopeComparison.ts # Gemini Edge Function bridge + deterministic rule-based fallback
│   │   └── supabase.ts   # Supabase client instantiation & connectivity guard
│   ├── pages/            # View layer routes
│   │   ├── AiAssistantPage.tsx        # Construction AI Assistant (OpenRouter powered)
│   │   ├── AuthPages.tsx # Login, Signup, Forgot Password, Reset Password
│   │   ├── ChangeRequestDetailPage.tsx # AI comparison, cost estimation (INR), payment tracking
│   │   ├── ChangeRequestsPage.tsx     # Full table, filters, new request modal with upload
│   │   ├── ClientApprovalPortal.tsx   # Public token-gated client approval page
│   │   ├── DashboardPage.tsx          # 6 KPI cards, Recharts visualizations, activity feed
│   │   ├── LandingPage.tsx            # B2B SaaS landing page with real construction visuals
│   │   ├── ProjectDetailPage.tsx      # Scope items, version history, media gallery
│   │   └── ProjectsPage.tsx           # Projects grid, status filter, search
│   ├── types/            # Strict TypeScript domain interfaces
│   │   └── index.ts      # Project, ScopeItem, ChangeRequest, CostEstimate, Media
│   └── utils/
│       └── format.ts     # INR currency formatting (₹), date parsing, reference generators
├── supabase/
│   ├── functions/compare-scope/ # Secure server-side Gemini AI Edge Function (Deno)
│   ├── functions/openrouter-chat/ # Secure server-side OpenRouter AI Assistant (Deno)
│   └── migrations/              # PostgreSQL schema, RLS policies, Storage, RPC functions
└── public/images/        # High-resolution construction & interior execution photography
```

---

## 4. Hard Domain Invariants & Guardrails

### A. Currency & Financial Formatting
- **Invariant:** All amounts must be represented in Indian Rupees (**INR / ₹**).
- Always use `formatINR(amount)` from `src/utils/format.ts`.
- Never hardcode dollar symbols (`$`) or EUR (`€`) in contractor or client-facing views.

### B. AI Boundary & Zero-Fabrication Directive
- **Strict Rule:** Gemini API integration (`supabase/functions/compare-scope`) and the rule-based comparison engine must **never invent**:
  - Missing project details, dimensions, or site measurements.
  - Material unit prices, labour rates, or rupee sums.
- AI output is **estimation assistance only** and must be explicitly reviewed by the contractor (`reviewedByContractor: boolean`).
- AI must never automatically approve financial or contractual scope alterations.
- Never expose `GEMINI_API_KEY` in frontend client code or `.env.example`.

### C. Client Approval Security Boundary
- The approval portal route (`/approve/:token`) is **public and token-gated**.
- Clients must **never** be required to create an account or sign in to approve work.
- Simply visiting or opening the link **does not constitute approval**. An explicit action (entering full name + clicking Approve/Reject) is required.
- The PostgreSQL RPC (`get_change_request_by_token`) returns **only** the target change request and relevant project metadata; it never leaks credentials or other projects.

### D. Scope History & Non-Destructive Versioning
- Scope modifications must maintain historical integrity.
- Use `saveScopeVersion(projectId, notes)` to lock immutable numbered versions before significant contract changes. Never silently overwrite historical baseline BOQs.

### E. Change Request Lifecycle
Adhere to the 10-stage status state machine:
`Draft` → `Pending Review` → `Pending Approval` → `Approved` / `Rejected` → `In Progress` → `Completed` → `Payment Pending` → `Partially Paid` → `Paid`

---

## 5. Dual Runtime Contract (Live Supabase + Demo Mode)

Every data-layer change in `AppContext.tsx` must maintain complete functional parity across both modes:
1. **Live Mode (`isSupabaseConfigured === true`):** Persists to Supabase PostgreSQL, uploads to Supabase Storage bucket `project-files`, and calls Edge Functions.
2. **Demo Mode (`isSupabaseConfigured === false`):** Persists automatically to browser `localStorage` (`changeorder_radar_demo_v1`), generates data-URL attachments, and uses the deterministic rule-based scope comparator.

---

## 6. Task Completion Checklist for Agents

Before completing any task, agents must ensure:
- [ ] `npm run build` completes with exit code 0 and zero TypeScript errors.
- [ ] No regression in Demo Mode functionality (`localStorage` state persists correctly).
- [ ] Responsive UI verified on mobile, tablet, and desktop breakpoints.
- [ ] Status badges conform to color specifications (Navy primary, Blue accent, Amber pending, Emerald approved/paid, Red rejected).
- [ ] Any new backend queries are covered by PostgreSQL RLS policies in `20260101000000_init_schema.sql`.
