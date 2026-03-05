import Link from 'next/link';
import type { Metadata } from 'next';
import {
  FileText,
  ShieldCheck,
  Upload,
  Bell,
  Webhook,
  Download,
  Activity,
  CheckCircle,
  XCircle,
  Zap,
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'FormKit — Form Backend for Developers | Free to Start',
  description:
    'Submit HTML forms without writing a backend. Spam protection, file uploads, email notifications, webhooks, CSV export. Free plan available.',
  openGraph: {
    title: 'FormKit — Form Backend for Developers',
    description: 'Collect form submissions without writing a backend. Free to start.',
    url: 'https://formkit.threestack.io',
    siteName: 'FormKit',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'FormKit — Form Backend for Developers',
    description: 'Collect form submissions without writing a backend. Free to start.',
  },
};

const features = [
  {
    icon: ShieldCheck,
    title: 'Spam Protection',
    desc: 'Honeypot fields, Akismet integration, and ML spam scoring block bots before they hit your inbox.',
  },
  {
    icon: Upload,
    title: 'File Uploads',
    desc: 'Accept attachments up to 10MB. Files are stored securely in S3-compatible object storage.',
  },
  {
    icon: Bell,
    title: 'Email Notifications',
    desc: 'Instant or digest emails for every new submission. Powered by Resend for reliable delivery.',
  },
  {
    icon: Webhook,
    title: 'Webhooks',
    desc: 'Forward submissions to Slack, Zapier, Make, or any URL in real-time with our webhook system.',
  },
  {
    icon: Download,
    title: 'CSV Export',
    desc: 'Export all submissions as CSV for analysis in Excel, Google Sheets, or any BI tool.',
  },
  {
    icon: Activity,
    title: '99.9% Uptime',
    desc: 'Built on Cloudflare Workers and PlanetScale. Your forms stay online even during traffic spikes.',
  },
];

const testimonials = [
  {
    quote: 'I shipped my landing page in 2 hours. FormKit handled the contact form — zero backend work.',
    author: 'Alex K.',
    role: 'Indie Hacker',
  },
  {
    quote: 'Moved off Formspree to FormKit. Better spam filtering and the webhook integration is 🔥',
    author: 'Sarah M.',
    role: 'Frontend Developer',
  },
  {
    quote: "The CSV export alone is worth it. Finally stopped copy-pasting emails from my Gmail notifications.",
    author: 'Raj P.',
    role: 'SaaS Founder',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* Sticky Nav */}
      <header className="sticky top-0 z-50 bg-gray-950/90 backdrop-blur border-b border-gray-800">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-7 h-7 bg-teal-500 rounded-md flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-white text-base">FormKit</span>
          </Link>
          <nav className="hidden md:flex items-center gap-6 text-sm text-gray-400">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
            <a href="#" className="hover:text-white transition-colors">Docs</a>
          </nav>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm text-gray-400 hover:text-white transition-colors">
              Sign In
            </Link>
            <Link
              href="/signup"
              className="bg-teal-500 hover:bg-teal-600 text-white rounded-lg px-4 py-2 text-sm font-medium transition-colors"
            >
              Sign Up Free
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-4 pt-24 pb-20 text-center">
        <div className="inline-flex items-center gap-2 bg-teal-500/10 border border-teal-500/30 rounded-full px-4 py-1.5 text-sm text-teal-400 mb-8">
          <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse" />
          Free plan — no credit card required
        </div>
        <h1 className="text-5xl md:text-6xl font-extrabold text-white mb-6 leading-tight tracking-tight">
          Submit Forms<br />
          <span className="text-teal-400">Without a Backend</span>
        </h1>
        <p className="text-xl text-gray-400 mb-10 max-w-2xl mx-auto">
          Point your HTML form at FormKit and get submissions, spam filtering, file uploads, and email
          notifications — all without writing a single line of server code.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-14">
          <Link
            href="/signup"
            className="bg-teal-500 hover:bg-teal-600 text-white rounded-xl px-8 py-3.5 text-base font-semibold transition-colors shadow-lg shadow-teal-500/20"
          >
            Start Free →
          </Link>
          <a
            href="#"
            className="text-gray-300 hover:text-white border border-gray-700 hover:border-gray-500 rounded-xl px-8 py-3.5 text-base font-medium transition-colors"
          >
            View Docs
          </a>
        </div>

        {/* Code block */}
        <div className="max-w-xl mx-auto bg-gray-900 border border-gray-700 rounded-2xl overflow-hidden text-left shadow-2xl">
          <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-700 bg-gray-800">
            <span className="w-3 h-3 rounded-full bg-red-500/70" />
            <span className="w-3 h-3 rounded-full bg-yellow-500/70" />
            <span className="w-3 h-3 rounded-full bg-green-500/70" />
            <span className="ml-2 text-xs text-gray-500 font-mono">contact.html</span>
          </div>
          <pre className="p-5 text-sm font-mono text-gray-300 overflow-x-auto leading-relaxed">
{`<form action="https://formkit.threestack.io/f/YOUR_FORM_ID"
      method="POST">
  <input name="email" type="email"
         placeholder="Your email" />
  <button type="submit">Submit</button>
</form>`}
          </pre>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="max-w-6xl mx-auto px-4 py-20">
        <div className="text-center mb-14">
          <h2 className="text-3xl font-bold text-white mb-4">Everything you need, nothing you don't</h2>
          <p className="text-gray-400 max-w-xl mx-auto">
            A complete form backend in minutes. No server setup, no database migrations, no ops.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="bg-gray-900 border border-gray-800 rounded-2xl p-6 hover:border-gray-700 transition-colors"
            >
              <div className="w-10 h-10 bg-teal-500/20 rounded-xl flex items-center justify-center mb-4">
                <Icon className="w-5 h-5 text-teal-400" />
              </div>
              <h3 className="text-white font-semibold mb-2">{title}</h3>
              <p className="text-sm text-gray-400 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Comparison table */}
      <section className="max-w-4xl mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-white mb-4">How we compare</h2>
          <p className="text-gray-400">See why indie makers choose FormKit over Formspree and Typeform.</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="text-left px-6 py-4 text-gray-400 font-medium w-1/4"></th>
                <th className="text-center px-4 py-4 text-teal-400 font-semibold">FormKit</th>
                <th className="text-center px-4 py-4 text-gray-400 font-medium">Formspree</th>
                <th className="text-center px-4 py-4 text-gray-400 font-medium">Typeform</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {[
                ['Price', 'Free / $9', '$16+/mo', '$25+/mo'],
                ['Submissions', '100 / unlimited', '100/mo', 'Limited'],
                ['Spam Filter', '✅', '⚠️', '❌'],
                ['File Uploads', '✅', '❌', '⚠️'],
                ['Webhooks', '✅', '✅', '✅'],
                ['CSV Export', '✅', '✅', '✅'],
              ].map(([label, fk, fs, tf]) => (
                <tr key={label} className="hover:bg-gray-800/30 transition-colors">
                  <td className="px-6 py-3.5 text-gray-300 font-medium">{label}</td>
                  <td className="text-center px-4 py-3.5 text-teal-300">{fk}</td>
                  <td className="text-center px-4 py-3.5 text-gray-400">{fs}</td>
                  <td className="text-center px-4 py-3.5 text-gray-400">{tf}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="max-w-6xl mx-auto px-4 py-20">
        <div className="text-center mb-14">
          <h2 className="text-3xl font-bold text-white mb-4">Simple, transparent pricing</h2>
          <p className="text-gray-400">Start free. Upgrade when you need more submissions.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Free */}
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-7">
            <div className="text-gray-300 font-semibold mb-2">Free</div>
            <div className="text-4xl font-extrabold text-white mb-1">$0</div>
            <div className="text-sm text-gray-500 mb-6">Forever free</div>
            <ul className="space-y-3 mb-8 text-sm text-gray-400">
              {['100 submissions/mo', 'Up to 3 forms', 'Spam filtering', 'Email notifications'].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-teal-400 flex-shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
            <Link
              href="/signup"
              className="block w-full text-center bg-gray-800 hover:bg-gray-700 text-white rounded-xl py-3 text-sm font-medium transition-colors"
            >
              Get Started Free
            </Link>
          </div>

          {/* Pro (highlighted) */}
          <div className="relative bg-gray-900 border-2 border-teal-500 rounded-2xl p-7 shadow-lg shadow-teal-500/10">
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-teal-500 text-white text-xs font-bold px-4 py-1 rounded-full">
              MOST POPULAR
            </div>
            <div className="text-teal-400 font-semibold mb-2">Pro</div>
            <div className="text-4xl font-extrabold text-white mb-1">$9</div>
            <div className="text-sm text-gray-500 mb-6">per month</div>
            <ul className="space-y-3 mb-8 text-sm text-gray-400">
              {['5,000 submissions/mo', 'Unlimited forms', 'Webhooks', 'CSV export', 'File uploads'].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-teal-400 flex-shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
            <Link
              href="/signup"
              className="block w-full text-center bg-teal-500 hover:bg-teal-600 text-white rounded-xl py-3 text-sm font-semibold transition-colors"
            >
              Start Pro Trial
            </Link>
          </div>

          {/* Business */}
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-7">
            <div className="text-gray-300 font-semibold mb-2">Business</div>
            <div className="text-4xl font-extrabold text-white mb-1">$29</div>
            <div className="text-sm text-gray-500 mb-6">per month</div>
            <ul className="space-y-3 mb-8 text-sm text-gray-400">
              {[
                'Unlimited submissions',
                'Unlimited forms',
                'Priority support',
                '99.9% SLA',
                'Custom domains',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-teal-400 flex-shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
            <Link
              href="/signup"
              className="block w-full text-center bg-gray-800 hover:bg-gray-700 text-white rounded-xl py-3 text-sm font-medium transition-colors"
            >
              Start Business Trial
            </Link>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="max-w-5xl mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-white mb-4">Loved by indie makers</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map(({ quote, author, role }) => (
            <div key={author} className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
              <div className="text-teal-400 text-2xl mb-4">&ldquo;</div>
              <p className="text-gray-300 text-sm leading-relaxed mb-5">{quote}</p>
              <div>
                <div className="text-white font-medium text-sm">{author}</div>
                <div className="text-gray-500 text-xs">{role}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-4xl mx-auto px-4 py-20 text-center">
        <div className="bg-gradient-to-br from-teal-900/40 to-gray-900 border border-teal-500/20 rounded-3xl p-14">
          <h2 className="text-4xl font-bold text-white mb-4">Ready to ship your form?</h2>
          <p className="text-gray-400 mb-8 text-lg">
            Join thousands of indie makers collecting form submissions with FormKit.
            Free forever, no credit card required.
          </p>
          <Link
            href="/signup"
            className="inline-block bg-teal-500 hover:bg-teal-600 text-white rounded-xl px-10 py-4 text-base font-semibold transition-colors shadow-xl shadow-teal-500/20"
          >
            Get Started Free →
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-800 py-10">
        <div className="max-w-6xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-6 h-6 bg-teal-500 rounded-md flex items-center justify-center">
              <Zap className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="font-bold text-white text-sm">FormKit</span>
          </Link>
          <nav className="flex items-center gap-6 text-sm text-gray-500">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
            <a href="#" className="hover:text-white transition-colors">Docs</a>
            <a href="#" className="hover:text-white transition-colors">Blog</a>
          </nav>
          <div className="text-sm text-gray-600">© 2026 ThreeStack. All rights reserved.</div>
        </div>
      </footer>
    </div>
  );
}
