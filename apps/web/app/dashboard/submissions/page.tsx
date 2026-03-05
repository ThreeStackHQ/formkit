import Link from 'next/link';
import { Inbox } from 'lucide-react';

export const metadata = {
  title: 'Submissions — FormKit',
};

export default function SubmissionsPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] text-center">
      <div className="w-14 h-14 bg-teal-500/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
        <Inbox className="w-7 h-7 text-teal-400" />
      </div>
      <h2 className="text-white font-semibold text-lg mb-2">All Submissions</h2>
      <p className="text-gray-400 text-sm mb-6 max-w-sm">
        View submissions per form by clicking &ldquo;View Submissions&rdquo; on any form card.
      </p>
      <Link
        href="/dashboard/forms"
        className="bg-teal-500 hover:bg-teal-600 text-white rounded-lg px-5 py-2.5 text-sm font-medium transition-colors"
      >
        Go to Forms
      </Link>
    </div>
  );
}
