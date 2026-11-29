import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  FileDown,
  FolderKanban,
  GitCompare,
  History,
  IndianRupee,
  Radar,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Record Original Scope',
    desc: 'Log your signed BOQ items, quantities, units, and rates with version history.',
  },
  {
    step: '02',
    title: 'Document Client Instructions',
    desc: 'Capture WhatsApp, email, or site-visit requests with photos and drawings.',
  },
  {
    step: '03',
    title: 'Compare Changes',
    desc: 'AI highlights added, modified, or removed work alongside missing specifications.',
  },
  {
    step: '04',
    title: 'Estimate Additional Costs',
    desc: 'Break down materials, labour, equipment, transport, taxes, and discounts in INR.',
  },
  {
    step: '05',
    title: 'Obtain Client Approval',
    desc: 'Share a secure approval link where clients review and sign off without logging in.',
  },
  {
    step: '06',
    title: 'Track Payments',
    desc: 'Monitor approved amounts, partial payments, and pending balances in real time.',
  },
];

const FEATURES = [
  {
    icon: FolderKanban,
    title: 'Project Management',
    desc: 'Organize active sites, client contacts, contract values, and progress photos in one place.',
  },
  {
    icon: GitCompare,
    title: 'Scope Comparison',
    desc: 'Side-by-side comparison of original contract scope against new client instructions.',
  },
  {
    icon: Sparkles,
    title: 'AI-Assisted Change Detection',
    desc: 'Powered by Gemini to flag extra quantities, missing specs, and clarification questions.',
  },
  {
    icon: Calculator,
    title: 'Cost Estimation (INR)',
    desc: 'Structured material, labour, transport, GST, and discount calculator for every change order.',
  },
  {
    icon: ClipboardCheck,
    title: 'Client Approval Portal',
    desc: 'Unique, tamper-evident approval links capturing explicit client decision and timestamp.',
  },
  {
    icon: IndianRupee,
    title: 'Payment Tracking',
    desc: 'Track approved extra work, partial receipts, and overdue balances across all sites.',
  },
  {
    icon: FileDown,
    title: 'PDF Change-Order Reports',
    desc: 'Download clean, client-ready PDF change order statements with one click.',
  },
  {
    icon: History,
    title: 'Complete Activity History',
    desc: 'Every scope edit, status change, approval, and payment is logged with timestamps.',
  },
];

const PLANS = [
  {
    name: 'Starter',
    price: '₹999',
    period: '/month',
    desc: 'For independent contractors & interior designers managing a few active sites.',
    features: [
      'Up to 3 active projects',
      'Unlimited original scope items & versions',
      'Up to 15 change requests / month',
      'Client approval links & PDF export',
    ],
    cta: 'Start with Starter',
    featured: false,
  },
  {
    name: 'Professional',
    price: '₹2,499',
    period: '/month',
    desc: 'For growing civil & interior execution firms handling multiple concurrent projects.',
    features: [
      'Up to 15 active projects',
      'Unlimited change requests & payment tracking',
      'AI-assisted scope comparison',
      'Project photo gallery & document storage',
    ],
    cta: 'Choose Professional',
    featured: true,
  },
  {
    name: 'Business',
    price: '₹5,999',
    period: '/month',
    desc: 'For established construction companies needing multi-site oversight and audit logs.',
    features: [
      'Unlimited active projects',
      'Full team & site-engineer workflows',
      'Priority AI scope analysis',
      'Dedicated onboarding & custom PDF branding',
    ],
    cta: 'Contact for Business',
    featured: false,
  },
];

const FAQS = [
  {
    q: 'Do my clients need to create an account to approve a change order?',
    a: 'No. You generate a unique, hard-to-guess approval link for any change request. Your client opens it directly, reviews the original vs updated scope and INR cost breakdown, and submits an explicit Approve or Reject decision with their name and comments.',
  },
  {
    q: 'Does the AI automatically invent prices or approve changes?',
    a: 'Never. ChangeOrder Radar’s AI comparison strictly compares your recorded original scope against the new client instruction to highlight quantity deltas, missing details, and clarification questions. It never fabricates material rates or auto-approves contractual changes.',
  },
  {
    q: 'Can I edit my original scope later without losing the signed baseline?',
    a: 'Yes. Every time you update your scope, you can save a numbered Scope Version snapshot so the historical baseline is always preserved for audits and dispute resolution.',
  },
  {
    q: 'Is it built for Indian GST and INR formatting?',
    a: 'Yes. All contract values, scope items, cost estimations, and PDF reports use Indian Rupee (₹) formatting and configurable GST percentages.',
  },
];

export const LandingPage: React.FC = () => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Navbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#0B192C] flex items-center justify-center text-white">
              <Radar className="w-5 h-5" />
            </div>
            <span className="font-bold text-lg text-[#0B192C]">ChangeOrder Radar</span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-slate-900 transition">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-slate-900 transition">
              How It Works
            </a>
            <a href="#pricing" className="hover:text-slate-900 transition">
              Pricing
            </a>
            <a href="#faq" className="hover:text-slate-900 transition">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="px-3.5 py-2 text-sm font-medium text-slate-700 hover:text-slate-900"
            >
              Login
            </Link>
            <Link
              to="/signup"
              className="px-4 py-2 rounded-lg bg-[#0B192C] hover:bg-[#13294B] text-white text-sm font-semibold transition"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="pt-12 pb-16 lg:pt-20 lg:pb-24 bg-gradient-to-b from-slate-50 to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              Built for Indian Contractors &amp; Interior Firms
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#0B192C] tracking-tight leading-[1.15]">
              Every Change Documented. Every Extra Rupee Tracked.
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
              Manage construction scope changes, estimate additional costs, collect client approvals, and reduce payment disputes — all in one place.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/login"
                className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition inline-flex items-center gap-2 shadow-sm"
              >
                Start Managing Projects
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#features"
                className="px-6 py-3 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-semibold text-sm transition"
              >
                Explore Features
              </a>
            </div>
            <p className="text-xs text-slate-500">
              Tagline: <span className="font-semibold text-slate-700">Never Lose Track of Extra Work.</span>
            </p>
          </div>

          <div className="lg:col-span-6">
            <div className="relative rounded-2xl overflow-hidden shadow-lg border border-slate-200 bg-slate-100 aspect-[16/10]">
              <img
                src="/images/hero-construction.jpg"
                alt="Civil engineer reviewing construction blueprints and tile scope on site"
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur rounded-xl p-3.5 border border-slate-200 shadow-sm flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-blue-700">COR-2026-0001 • Approved</div>
                  <div className="text-sm font-bold text-slate-900">
                    +2 Rooms Vitrified Tiling &amp; Skirting
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs text-slate-500">Additional Value</div>
                  <div className="text-sm font-bold text-emerald-700">₹21,240</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Problem & Solution */}
      <section className="py-16 lg:py-24 bg-white border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20">
          {/* Problem */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 order-2 lg:order-1">
              <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-sm aspect-[16/10] bg-slate-100">
                <img
                  src="/images/site-inspection.jpg"
                  alt="Contractor and client discussing site changes during walkthrough"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <div className="lg:col-span-6 order-1 lg:order-2 space-y-4">
              <div className="inline-flex items-center gap-1.5 text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full text-xs font-semibold">
                <AlertTriangle className="w-3.5 h-3.5" />
                The Hidden Margin Leak
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0B192C]">
                Verbal site changes turn into unpaid extra work.
              </h2>
              <p className="text-slate-600 leading-relaxed">
                During construction and interior fit-outs, clients routinely ask for extra electrical points, additional rooms of tiling, or upgraded finishes. When executed without formal documentation, contractors face:
              </p>
              <ul className="space-y-2.5 text-sm text-slate-700">
                {[
                  'Unpaid additional work because instructions were never logged',
                  'Payment disputes at handover over what was in the original quote',
                  'Missing evidence of WhatsApp or verbal client approvals',
                  'Delayed final settlements and eroded project profitability',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-2 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Solution */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-4">
              <div className="inline-flex items-center gap-1.5 text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full text-xs font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                The ChangeOrder Radar Solution
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0B192C]">
                A transparent, audit-ready trail from instruction to payment.
              </h2>
              <p className="text-slate-600 leading-relaxed">
                ChangeOrder Radar gives your firm a structured workflow: store the original scope with version history, log every new client instruction, compare changes with AI assistance, estimate costs in INR, and collect explicit client sign-off before execution.
              </p>
              <div className="grid grid-cols-2 gap-4 pt-2">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-lg font-bold text-[#0B192C]">COR-YYYY-XXXX</div>
                  <div className="text-xs text-slate-600 mt-0.5">Unique reference for every change</div>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-lg font-bold text-[#0B192C]">1-Click Portal</div>
                  <div className="text-xs text-slate-600 mt-0.5">Client approves without login</div>
                </div>
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-sm aspect-[16/10] bg-slate-100">
                <img
                  src="/images/interior-execution.jpg"
                  alt="Completed vitrified floor tiling and recessed ceiling electrical points"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-16 lg:py-24 bg-slate-50 border-t border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B192C]">How ChangeOrder Radar Works</h2>
            <p className="text-slate-600 mt-2">
              Six simple steps to eliminate scope creep and get paid for every extra rupee of work.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {HOW_IT_WORKS.map((item) => (
              <div
                key={item.step}
                className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs hover:shadow-md transition"
              >
                <div className="text-xs font-bold text-blue-600 tracking-wider uppercase mb-2">
                  Step {item.step}
                </div>
                <h3 className="text-lg font-bold text-slate-900">{item.title}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-16 lg:py-24 bg-white border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B192C]">
              Everything You Need to Control Scope &amp; Costs
            </h2>
            <p className="text-slate-600 mt-2">
              Purpose-built for civil contractors, interior execution teams, and renovation firms.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="p-6 rounded-2xl border border-slate-200 bg-white hover:border-blue-300 transition"
                >
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-slate-900">{f.title}</h3>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-16 lg:py-24 bg-slate-50 border-t border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="inline-block px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold mb-3">
              Proposed Indicative Plans (Not Established Market Prices)
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B192C]">Simple, Transparent Pricing</h2>
            <p className="text-slate-600 mt-2">
              Indicative proposed tiers that can be adjusted as your firm scales.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                className={`rounded-2xl p-6 flex flex-col justify-between bg-white border ${
                  plan.featured
                    ? 'border-blue-600 ring-2 ring-blue-600/15 shadow-md'
                    : 'border-slate-200 shadow-xs'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-slate-900">{plan.name}</h3>
                    {plan.featured && (
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-blue-600 text-white">
                        Recommended
                      </span>
                    )}
                  </div>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold text-[#0B192C]">{plan.price}</span>
                    <span className="text-sm text-slate-500">{plan.period}</span>
                  </div>
                  <p className="text-sm text-slate-600 mt-2">{plan.desc}</p>
                  <ul className="mt-6 space-y-2.5 text-sm text-slate-700">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  to="/signup"
                  className={`mt-8 block w-full py-2.5 px-4 rounded-xl text-center text-sm font-semibold transition ${
                    plan.featured
                      ? 'bg-blue-600 hover:bg-blue-700 text-white'
                      : 'bg-slate-900 hover:bg-slate-800 text-white'
                  }`}
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-16 lg:py-24 bg-white border-t border-slate-100">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#0B192C] text-center mb-10">
            Frequently Asked Questions
          </h2>
          <div className="space-y-3">
            {FAQS.map((faq, idx) => (
              <div key={faq.q} className="border border-slate-200 rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-semibold text-slate-900 text-sm hover:bg-slate-50"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-500 transition-transform ${
                      openFaq === idx ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {openFaq === idx && (
                  <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed">{faq.a}</div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#0B192C] text-slate-300 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5 text-white font-bold text-lg">
              <Radar className="w-5 h-5 text-blue-400" />
              ChangeOrder Radar
            </div>
            <p className="text-sm text-slate-400 mt-2 max-w-md">
              Never Lose Track of Extra Work. Built for Indian construction contractors, civil engineers, and interior execution firms.
            </p>
          </div>
          <div>
            <div className="text-sm font-semibold text-white mb-3">Product</div>
            <ul className="space-y-2 text-sm text-slate-400">
              <li><a href="#features" className="hover:text-white">Features</a></li>
              <li><a href="#how-it-works" className="hover:text-white">How It Works</a></li>
              <li><a href="#pricing" className="hover:text-white">Pricing</a></li>
              <li><Link to="/login" className="hover:text-white">Sign In</Link></li>
            </ul>
          </div>
          <div>
            <div className="text-sm font-semibold text-white mb-3">Legal &amp; Contact</div>
            <ul className="space-y-2 text-sm text-slate-400">
              <li>support@changeorderradar.in</li>
              <li><a href="#faq" className="hover:text-white">Privacy Policy</a></li>
              <li><a href="#faq" className="hover:text-white">Terms of Service</a></li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 pt-6 border-t border-white/10 text-xs text-slate-500">
          © {new Date().getFullYear()} ChangeOrder Radar. All rights reserved.
        </div>
      </footer>
    </div>
  );
};
