'use client';

import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { signOut } from 'next-auth/react';
import { Bell, ChevronDown, User } from 'lucide-react';
import { useState } from 'react';

function getPageTitle(pathname: string): string {
  if (pathname.startsWith('/dashboard/forms') && pathname.includes('/dashboard/forms/')) {
    return 'Form Details';
  }
  const map: Record<string, string> = {
    '/dashboard/forms': 'Forms',
    '/dashboard/submissions': 'Submissions',
    '/dashboard/analytics': 'Analytics',
    '/dashboard/settings': 'Settings',
    '/dashboard': 'Dashboard',
  };
  return map[pathname] ?? 'Dashboard';
}

export function Header() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const title = getPageTitle(pathname);
  const initials = session?.user?.name
    ? session.user.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : session?.user?.email?.[0]?.toUpperCase() ?? 'U';

  return (
    <header className="h-14 bg-gray-950 border-b border-gray-800 flex items-center justify-between px-4 md:px-6 flex-shrink-0">
      <h1 className="text-white font-semibold text-base ml-10 md:ml-0">{title}</h1>
      <div className="flex items-center gap-3">
        <button className="text-gray-400 hover:text-white p-1.5 rounded-lg hover:bg-gray-800 transition-colors" aria-label="Notifications">
          <Bell className="w-5 h-5" />
        </button>
        <div className="relative">
          <button
            onClick={() => setDropdownOpen((o) => !o)}
            className="flex items-center gap-2 text-sm text-gray-300 hover:text-white transition-colors"
          >
            <div className="w-7 h-7 rounded-full bg-teal-600 flex items-center justify-center text-xs font-bold text-white">
              {initials}
            </div>
            <span className="hidden sm:block max-w-[120px] truncate">
              {session?.user?.name ?? session?.user?.email ?? ''}
            </span>
            <ChevronDown className="w-4 h-4 text-gray-500" />
          </button>
          {dropdownOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setDropdownOpen(false)} />
              <div className="absolute right-0 mt-2 w-48 bg-gray-900 border border-gray-700 rounded-xl shadow-xl z-20 py-1">
                <div className="px-4 py-2 text-xs text-gray-500 border-b border-gray-800 truncate">
                  {session?.user?.email}
                </div>
                <button
                  onClick={() => signOut({ callbackUrl: '/login' })}
                  className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-gray-800 hover:text-white transition-colors flex items-center gap-2"
                >
                  <User className="w-4 h-4" />
                  Sign Out
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
