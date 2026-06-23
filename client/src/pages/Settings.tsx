import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import type { Preferences } from '../types';

export default function Settings() {
  const queryClient = useQueryClient();

  const { data: preferences, isLoading } = useQuery<Preferences>({
    queryKey: ['preferences'],
    queryFn: async () => {
      const response = await api.get('/preferences');
      return response.data;
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: Partial<Preferences>) => {
      const response = await api.put('/preferences/update', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['preferences'] });
    },
  });

  const [targetHours, setTargetHours] = useState(preferences?.targetHours || 8);
  const [breakScenariosStr, setBreakScenariosStr] = useState(
    preferences?.futureBreakScenarios?.join(', ') || '0, 30, 60, 90, 120'
  );
  const [usualBreakMin, setUsualBreakMin] = useState(preferences?.usualDailyBreakMinutes || 80);
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>(preferences?.theme || 'system');
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    const scenarios = breakScenariosStr
      .split(',')
      .map(s => parseInt(s.trim()))
      .filter(n => !isNaN(n) && n >= 0);

    updateMutation.mutate({
      targetHours,
      futureBreakScenarios: scenarios,
      usualDailyBreakMinutes: usualBreakMin,
      theme,
    });

    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  // Apply theme
  const applyTheme = (t: 'light' | 'dark' | 'system') => {
    if (t === 'dark') {
      document.documentElement.classList.add('dark');
    } else if (t === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
  };

  const handleThemeChange = (t: 'light' | 'dark' | 'system') => {
    setTheme(t);
    applyTheme(t);
  };

  if (isLoading) {
    return <div className="text-center text-gray-500 py-12">Loading settings...</div>;
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Settings</h1>

      {/* Target Hours */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Target Working Hours</h2>
        <div className="flex items-center gap-3">
          <input
            type="range"
            min="1"
            max="12"
            value={targetHours}
            onChange={(e) => setTargetHours(parseInt(e.target.value))}
            className="flex-1"
          />
          <span className="text-lg font-semibold text-gray-900 dark:text-white w-16 text-right">{targetHours}h</span>
        </div>
        <div className="flex justify-between text-xs text-gray-400 mt-1">
          <span>1h</span>
          <span>12h</span>
        </div>
      </div>

      {/* Future Break Scenarios */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Future Break Scenarios (min)</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">Comma-separated list of break durations</p>
        <input
          type="text"
          value={breakScenariosStr}
          onChange={(e) => setBreakScenariosStr(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
          placeholder="0, 15, 30, 45, 60, 90, 120"
        />
      </div>

      {/* Usual Daily Break Time */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Usual Daily Break Time</h2>
        <div className="flex items-center gap-3">
          <input
            type="range"
            min="0"
            max="180"
            value={usualBreakMin}
            onChange={(e) => setUsualBreakMin(parseInt(e.target.value))}
            className="flex-1"
          />
          <span className="text-lg font-semibold text-gray-900 dark:text-white w-20 text-right">{usualBreakMin} min</span>
        </div>
        <div className="flex justify-between text-xs text-gray-400 mt-1">
          <span>0 min</span>
          <span>180 min</span>
        </div>
      </div>

      {/* Theme */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Theme</h2>
        <div className="flex gap-3">
          {(['light', 'dark', 'system'] as const).map((t) => (
            <button
              key={t}
              onClick={() => handleThemeChange(t)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors capitalize ${
                theme === t
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Save Button */}
      <button
        onClick={handleSave}
        disabled={updateMutation.isPending}
        className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-medium rounded-lg transition-colors"
      >
        {updateMutation.isPending ? 'Saving...' : saved ? 'Saved!' : 'Save Settings'}
      </button>
    </div>
  );
}