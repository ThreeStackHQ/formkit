'use client';

import { useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Plus,
  Copy,
  Check,
  MoreVertical,
  Trash2,
  ExternalLink,
  FileText,
  Clock,
} from 'lucide-react';
import { CreateFormModal } from './create-form-modal';

interface Form {
  id: string;
  name: string;
  slug: string;
  submissionCount: number;
  createdAt: string;
  updatedAt: string;
  isActive: boolean;
}

interface StatsData {
  totalForms: number;
  totalSubmissions: number;
  thisMonth: number;
  spamBlocked: number;
}

interface FormsListProps {
  initialForms: Form[];
  stats: StatsData;
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function KpiCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
      <div className="text-2xl font-bold text-white mb-1">{value}</div>
      <div className="text-sm text-gray-400">{label}</div>
    </div>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <button
      onClick={handleCopy}
      className="text-gray-500 hover:text-teal-400 transition-colors flex-shrink-0"
      aria-label="Copy endpoint"
    >
      {copied ? <Check className="w-3.5 h-3.5 text-teal-400" /> : <Copy className="w-3.5 h-3.5" />}
    </button>
  );
}

function FormCard({ form, onDelete }: { form: Form; onDelete: (id: string) => void }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const endpoint = `https://formkit.threestack.io/f/${form.slug}`;

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 hover:border-gray-700 transition-colors relative">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-teal-500/20 flex items-center justify-center flex-shrink-0">
            <FileText className="w-4 h-4 text-teal-400" />
          </div>
          <div>
            <h3 className="text-white font-medium text-sm leading-tight">{form.name}</h3>
            {!form.isActive && (
              <span className="text-xs text-gray-500">Inactive</span>
            )}
          </div>
        </div>
        <div className="relative">
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="text-gray-500 hover:text-white p-1 rounded transition-colors"
            aria-label="Form options"
          >
            <MoreVertical className="w-4 h-4" />
          </button>
          {menuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
              <div className="absolute right-0 mt-1 w-36 bg-gray-800 border border-gray-700 rounded-xl shadow-xl z-20 py-1">
                <button
                  onClick={() => { setMenuOpen(false); onDelete(form.id); }}
                  className="flex items-center gap-2 w-full px-4 py-2 text-sm text-red-400 hover:bg-gray-700 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 bg-gray-800 rounded-lg px-3 py-2 mb-4">
        <code className="text-xs text-gray-400 truncate flex-1 font-mono">{endpoint}</code>
        <CopyButton text={endpoint} />
      </div>

      <div className="flex items-center gap-4 text-sm text-gray-400 mb-4">
        <span className="flex items-center gap-1">
          <ExternalLink className="w-3.5 h-3.5" />
          {form.submissionCount} submissions
        </span>
        <span className="flex items-center gap-1">
          <Clock className="w-3.5 h-3.5" />
          {timeAgo(form.updatedAt)}
        </span>
      </div>

      <Link
        href={`/dashboard/forms/${form.id}`}
        className="block w-full text-center bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white rounded-lg py-2 text-sm font-medium transition-colors"
      >
        View Submissions
      </Link>
    </div>
  );
}

export function FormsList({ initialForms, stats }: FormsListProps) {
  const [forms, setForms] = useState<Form[]>(initialForms);
  const [showModal, setShowModal] = useState(false);

  const handleCreated = useCallback(async () => {
    setShowModal(false);
    const res = await fetch('/api/forms');
    if (res.ok) {
      const data = await res.json() as { forms: Form[] };
      setForms(data.forms);
    }
  }, []);

  const handleDelete = useCallback(async (id: string) => {
    if (!confirm('Delete this form? This cannot be undone.')) return;
    await fetch(`/api/forms/${id}`, { method: 'DELETE' });
    setForms((prev) => prev.filter((f) => f.id !== id));
  }, []);

  return (
    <>
      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <KpiCard label="Total Forms" value={stats.totalForms} />
        <KpiCard label="Total Submissions" value={stats.totalSubmissions} />
        <KpiCard label="This Month" value={stats.thisMonth} />
        <KpiCard label="Spam Blocked" value={stats.spamBlocked} />
      </div>

      {/* Header + New Form button */}
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-xl font-semibold text-white">Your Forms</h2>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 bg-teal-500 hover:bg-teal-600 text-white rounded-lg px-4 py-2.5 text-sm font-medium transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Form
        </button>
      </div>

      {/* Forms grid */}
      {forms.length === 0 ? (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-16 text-center">
          <div className="w-14 h-14 bg-teal-500/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <FileText className="w-7 h-7 text-teal-400" />
          </div>
          <h3 className="text-white font-semibold mb-2">No forms yet</h3>
          <p className="text-gray-400 text-sm mb-6">Create your first form to start collecting submissions.</p>
          <button
            onClick={() => setShowModal(true)}
            className="bg-teal-500 hover:bg-teal-600 text-white rounded-lg px-5 py-2.5 text-sm font-medium transition-colors"
          >
            Create Your First Form
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {forms.map((form) => (
            <FormCard key={form.id} form={form} onDelete={handleDelete} />
          ))}
        </div>
      )}

      {showModal && (
        <CreateFormModal onClose={() => setShowModal(false)} onCreated={handleCreated} />
      )}
    </>
  );
}
