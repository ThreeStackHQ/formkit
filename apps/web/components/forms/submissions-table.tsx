'use client';

import { useState, useMemo } from 'react';
import { Search, ChevronDown, ChevronUp, Paperclip, Download, ChevronLeft, ChevronRight } from 'lucide-react';

interface Submission {
  id: string;
  formId: string;
  data: Record<string, unknown>;
  fileUrls: Record<string, unknown> | null;
  ip: string | null;
  isSpam: boolean;
  spamScore: number;
  createdAt: string;
}

interface SubmissionsTableProps {
  submissions: Submission[];
  formId: string;
}

const PAGE_SIZE = 20;

function StatusBadge({ isSpam }: { isSpam: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
        isSpam ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'
      }`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${isSpam ? 'bg-red-400' : 'bg-green-400'}`} />
      {isSpam ? 'Spam' : 'Clean'}
    </span>
  );
}

export function SubmissionsTable({ submissions, formId }: SubmissionsTableProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'clean' | 'spam'>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    return submissions.filter((s) => {
      if (statusFilter === 'clean' && s.isSpam) return false;
      if (statusFilter === 'spam' && !s.isSpam) return false;
      if (dateFrom && new Date(s.createdAt) < new Date(dateFrom)) return false;
      if (dateTo && new Date(s.createdAt) > new Date(dateTo + 'T23:59:59')) return false;
      if (search) {
        const hay = JSON.stringify(s.data).toLowerCase() + (s.ip ?? '').toLowerCase();
        if (!hay.includes(search.toLowerCase())) return false;
      }
      return true;
    });
  }, [submissions, statusFilter, dateFrom, dateTo, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const hasFiles = (s: Submission) => s.fileUrls && Object.keys(s.fileUrls).length > 0;

  return (
    <div>
      {/* Filter bar */}
      <div className="flex flex-wrap gap-3 mb-5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search submissions…"
            className="w-full bg-gray-900 border border-gray-800 rounded-lg pl-9 pr-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-teal-500/50 focus:border-teal-500"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value as 'all' | 'clean' | 'spam'); setPage(1); }}
          className="bg-gray-900 border border-gray-800 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-teal-500/50"
        >
          <option value="all">All Status</option>
          <option value="clean">Clean</option>
          <option value="spam">Spam</option>
        </select>

        <input
          type="date"
          value={dateFrom}
          onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
          className="bg-gray-900 border border-gray-800 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-teal-500/50"
        />
        <input
          type="date"
          value={dateTo}
          onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
          className="bg-gray-900 border border-gray-800 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-teal-500/50"
        />

        <a
          href={`/api/forms/${formId}/export`}
          className="flex items-center gap-2 bg-teal-500 hover:bg-teal-600 text-white rounded-lg px-4 py-2.5 text-sm font-medium transition-colors"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </a>
      </div>

      {/* Table */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        {paginated.length === 0 ? (
          <div className="p-12 text-center text-gray-400 text-sm">No submissions match your filters.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-800 text-gray-400 text-xs uppercase tracking-wider">
                  <th className="text-left px-4 py-3 font-medium">Timestamp</th>
                  <th className="text-left px-4 py-3 font-medium">IP</th>
                  <th className="text-left px-4 py-3 font-medium">Status</th>
                  <th className="text-left px-4 py-3 font-medium">Files</th>
                  <th className="text-left px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {paginated.map((sub) => (
                  <>
                    <tr
                      key={sub.id}
                      className="hover:bg-gray-800/50 transition-colors"
                    >
                      <td className="px-4 py-3 text-gray-300 whitespace-nowrap">
                        {new Date(sub.createdAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-gray-400 font-mono text-xs">
                        {sub.ip ?? '—'}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge isSpam={sub.isSpam} />
                      </td>
                      <td className="px-4 py-3">
                        {hasFiles(sub) ? (
                          <Paperclip className="w-4 h-4 text-teal-400" />
                        ) : (
                          <span className="text-gray-600">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => setExpandedId(expandedId === sub.id ? null : sub.id)}
                          className="flex items-center gap-1 text-gray-400 hover:text-white transition-colors text-xs"
                        >
                          {expandedId === sub.id ? (
                            <><ChevronUp className="w-4 h-4" /> Hide</>
                          ) : (
                            <><ChevronDown className="w-4 h-4" /> Expand</>
                          )}
                        </button>
                      </td>
                    </tr>
                    {expandedId === sub.id && (
                      <tr key={`${sub.id}-expanded`} className="bg-gray-800/30">
                        <td colSpan={5} className="px-4 py-4">
                          <pre className="text-xs text-gray-300 bg-gray-900 rounded-lg p-4 overflow-x-auto font-mono whitespace-pre-wrap">
                            {JSON.stringify(sub.data, null, 2)}
                          </pre>
                          {hasFiles(sub) && (
                            <div className="mt-3">
                              <div className="text-xs text-gray-400 mb-2 font-medium">Attachments</div>
                              <pre className="text-xs text-gray-400 bg-gray-900 rounded-lg p-3 font-mono">
                                {JSON.stringify(sub.fileUrls, null, 2)}
                              </pre>
                            </div>
                          )}
                        </td>
                      </tr>
                    )}
                  </>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4 text-sm text-gray-400">
          <span>
            {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filtered.length)} of {filtered.length}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-white">
              Page {currentPage} / {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-lg hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
