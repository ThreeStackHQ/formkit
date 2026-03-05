import { SettingsTabs } from '@/components/settings/settings-tabs';

export const metadata = {
  title: 'Settings — FormKit',
};

export default function SettingsPage() {
  return (
    <div className="max-w-2xl">
      <h1 className="text-xl font-semibold text-white mb-6">Settings</h1>
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
        <SettingsTabs />
      </div>
    </div>
  );
}
