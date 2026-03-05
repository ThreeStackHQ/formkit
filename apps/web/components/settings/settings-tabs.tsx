'use client';

import { useState, type FormEvent } from 'react';
import { Save, Eye, EyeOff } from 'lucide-react';

type Tab = 'general' | 'notifications' | 'security';

interface InputProps {
  label: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  readOnly?: boolean;
  hint?: string;
}

function Field({ label, type = 'text', value, onChange, placeholder, readOnly, hint }: InputProps) {
  const [show, setShow] = useState(false);
  const isPassword = type === 'password';
  return (
    <div>
      <label className="block text-sm font-medium text-gray-300 mb-1.5">{label}</label>
      <div className="relative">
        <input
          type={isPassword && show ? 'text' : type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          readOnly={readOnly}
          className={`w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-teal-500/50 focus:border-teal-500 ${
            readOnly ? 'opacity-60 cursor-not-allowed font-mono' : ''
          } ${isPassword ? 'pr-10' : ''}`}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
          >
            {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        )}
      </div>
      {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
    </div>
  );
}

function Toggle({ label, enabled, onToggle, description }: { label: string; enabled: boolean; onToggle: () => void; description?: string }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <div className="text-sm font-medium text-gray-300">{label}</div>
        {description && <div className="text-xs text-gray-500 mt-0.5">{description}</div>}
      </div>
      <button
        type="button"
        onClick={onToggle}
        className={`relative flex-shrink-0 w-11 h-6 rounded-full transition-colors ${enabled ? 'bg-teal-500' : 'bg-gray-700'}`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${enabled ? 'translate-x-5' : 'translate-x-0'}`}
        />
      </button>
    </div>
  );
}

function SaveButton({ loading }: { loading: boolean }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="flex items-center gap-2 bg-teal-500 hover:bg-teal-600 disabled:opacity-50 text-white rounded-lg px-5 py-2.5 text-sm font-medium transition-colors"
    >
      <Save className="w-4 h-4" />
      {loading ? 'Saving…' : 'Save Settings'}
    </button>
  );
}

function GeneralTab() {
  const [workspaceName, setWorkspaceName] = useState('My Workspace');
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    // Store in localStorage for now
    localStorage.setItem('formkit_workspace_name', workspaceName);
    await new Promise((r) => setTimeout(r, 600));
    setLoading(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {saved && (
        <div className="bg-teal-500/10 border border-teal-500/30 rounded-lg px-4 py-3 text-sm text-teal-400">
          Settings saved successfully.
        </div>
      )}
      <Field
        label="Workspace Name"
        value={workspaceName}
        onChange={setWorkspaceName}
        placeholder="My Workspace"
      />
      <Field
        label="Form Endpoint Base URL"
        value="https://formkit.threestack.io/f/"
        onChange={() => {}}
        readOnly
        hint="Append your form slug to this URL to get the submission endpoint."
      />
      <SaveButton loading={loading} />
    </form>
  );
}

function NotificationsTab() {
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [notifyEmail, setNotifyEmail] = useState('');
  const [frequency, setFrequency] = useState('instant');
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    localStorage.setItem('formkit_notifications', JSON.stringify({ emailEnabled, notifyEmail, frequency }));
    await new Promise((r) => setTimeout(r, 600));
    setLoading(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {saved && (
        <div className="bg-teal-500/10 border border-teal-500/30 rounded-lg px-4 py-3 text-sm text-teal-400">
          Notification settings saved.
        </div>
      )}
      <Toggle
        label="Email Notifications"
        enabled={emailEnabled}
        onToggle={() => setEmailEnabled((v) => !v)}
        description="Receive an email when a new submission arrives."
      />
      {emailEnabled && (
        <Field
          label="Notification Email"
          type="email"
          value={notifyEmail}
          onChange={setNotifyEmail}
          placeholder="you@example.com"
        />
      )}
      <div>
        <label className="block text-sm font-medium text-gray-300 mb-1.5">Digest Frequency</label>
        <select
          value={frequency}
          onChange={(e) => setFrequency(e.target.value)}
          className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-teal-500/50"
        >
          <option value="instant">Instant</option>
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
        </select>
      </div>
      <SaveButton loading={loading} />
    </form>
  );
}

function SecurityTab() {
  const [honeypot, setHoneypot] = useState('_honey');
  const [akismet, setAkismet] = useState('');
  const [rateLimit, setRateLimit] = useState('60');
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await fetch('/api/user/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ honeypotField: honeypot, akismetKey: akismet, rateLimitPerMin: Number(rateLimit) }),
      });
    } catch {
      // fallback to localStorage
    }
    localStorage.setItem('formkit_security', JSON.stringify({ honeypot, akismet, rateLimit }));
    await new Promise((r) => setTimeout(r, 600));
    setLoading(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {saved && (
        <div className="bg-teal-500/10 border border-teal-500/30 rounded-lg px-4 py-3 text-sm text-teal-400">
          Security settings saved.
        </div>
      )}
      <Field
        label="Honeypot Field Name"
        value={honeypot}
        onChange={setHoneypot}
        placeholder="_honey"
        hint="Hidden form field name. Bots fill this in; real users don't see it."
      />
      <Field
        label="Akismet API Key"
        type="password"
        value={akismet}
        onChange={setAkismet}
        placeholder="your-akismet-key"
        hint="Get a free key at akismet.com for enhanced spam detection."
      />
      <div>
        <label className="block text-sm font-medium text-gray-300 mb-1.5">Rate Limit (submissions / IP / min)</label>
        <input
          type="number"
          value={rateLimit}
          onChange={(e) => setRateLimit(e.target.value)}
          min={1}
          max={1000}
          className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-teal-500/50"
        />
      </div>
      <button
        type="submit"
        disabled={loading}
        className="flex items-center gap-2 bg-teal-500 hover:bg-teal-600 disabled:opacity-50 text-white rounded-lg px-5 py-2.5 text-sm font-medium transition-colors"
      >
        <Save className="w-4 h-4" />
        {loading ? 'Saving…' : 'Save Security Settings'}
      </button>
    </form>
  );
}

export function SettingsTabs() {
  const [activeTab, setActiveTab] = useState<Tab>('general');

  const tabs: Array<{ key: Tab; label: string }> = [
    { key: 'general', label: 'General' },
    { key: 'notifications', label: 'Notifications' },
    { key: 'security', label: 'Security' },
  ];

  return (
    <div>
      {/* Tab bar */}
      <div className="flex border-b border-gray-800 mb-6">
        {tabs.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`px-5 py-3 text-sm font-medium border-b-2 transition-colors -mb-px ${
              activeTab === key
                ? 'border-teal-500 text-teal-400'
                : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === 'general' && <GeneralTab />}
      {activeTab === 'notifications' && <NotificationsTab />}
      {activeTab === 'security' && <SecurityTab />}
    </div>
  );
}
