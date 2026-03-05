import { auth } from '@/auth';
import { redirect } from 'next/navigation';

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) redirect('/login');

  return (
    <div className="min-h-screen bg-teal-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <h1 className="text-xl font-bold text-teal-700">FormKit ⚡</h1>
          <span className="text-sm text-gray-600">{session.user.email}</span>
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-6 py-10">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">Dashboard</h2>
        <p className="text-gray-600 mb-8">Welcome, {session.user.name ?? session.user.email}!</p>
        <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
          <p className="text-gray-500">Your forms will appear here.</p>
          <a
            href="/api/forms"
            className="inline-block mt-4 bg-teal-600 text-white px-6 py-2 rounded-lg hover:bg-teal-700 text-sm"
          >
            Manage Forms via API
          </a>
        </div>
      </main>
    </div>
  );
}
