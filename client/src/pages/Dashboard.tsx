import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import { formatDuration, formatDurationShort, formatTime } from '../utils/format';
import type { DailyLogResponse, WorkSession, BreakSession } from '../types';

export default function Dashboard() {
  const queryClient = useQueryClient();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [logInput, setLogInput] = useState('');
  const [customBreakMin, setCustomBreakMin] = useState('');
  const [customTarget, setCustomTarget] = useState('');
  const [error, setError] = useState('');

  // Update current time every second
  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  // Fetch daily log data
  const { data: dailyData, isLoading, isError } = useQuery<DailyLogResponse>({
    queryKey: ['dailyLog'],
    queryFn: async () => {
      const response = await api.get('/dailylogs/today');
      return response.data;
    },
    refetchInterval: 30000,
  });

  // Append timestamp mutation
  const appendMutation = useMutation({
    mutationFn: async (timestamp: string) => {
      const response = await api.post('/dailylogs/append', { timestamp });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dailyLog'] });
    },
  });

  // Save timestamps mutation
  const saveMutation = useMutation({
    mutationFn: async (timestamps: string[]) => {
      const response = await api.post('/dailylogs/save', { timestamps });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dailyLog'] });
    },
  });

  // Reset mutation
  const resetMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post('/dailylogs/reset');
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dailyLog'] });
    },
  });

  const getActionTimestamp = () => {
    return currentTime.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });
  };

  const handleQuickAction = () => {
    appendMutation.mutate(getActionTimestamp());
  };

  const handlePasteLogs = () => {
    if (!logInput.trim()) {
      setError('Please paste your timestamps');
      return;
    }
    const lines = logInput
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0 && line !== 'MISSING');
    
    if (lines.length === 0) {
      setError('No valid timestamps found');
      return;
    }
    setError('');
    saveMutation.mutate(lines);
  };

  const handleReset = () => {
    if (window.confirm('Reset all timestamps for today?')) {
      resetMutation.mutate();
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500 dark:text-gray-400">Loading...</div>
      </div>
    );
  }

  if (isError || !dailyData) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-red-500">Failed to load data. Please try again.</div>
      </div>
    );
  }

  const { calculations, status, timestamps, predictionMatrix, insights } = dailyData;
  const currentSessionDuration = calculations.currentSession
    ? currentTime.getTime() - new Date(calculations.currentSession.start).getTime()
    : 0;

  const statusColors = {
    working: 'bg-green-500',
    'on-break': 'bg-yellow-500',
    completed: 'bg-gray-500',
  };

  const statusLabels = {
    working: 'Working',
    'on-break': 'On Break',
    completed: 'Completed',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
          <p className="text-gray-500 dark:text-gray-400">{dailyData.date}</p>
        </div>
        <div className="text-right">
          <div className="text-3xl font-mono font-bold text-gray-900 dark:text-white">
            {formatTime(currentTime)}
          </div>
          <div className="flex items-center gap-2 mt-1">
            <span className={`w-2 h-2 rounded-full ${statusColors[status]}`} />
            <span className="text-sm text-gray-500 dark:text-gray-400">{statusLabels[status]}</span>
          </div>
        </div>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700">
          <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">Effective Work</div>
          <div className="text-2xl font-bold text-gray-900 dark:text-white">
            {formatDurationShort(calculations.totalWorkMs)}
          </div>
          <div className="text-xs text-gray-400 mt-1">
            {calculations.workSessions.length} session{calculations.workSessions.length !== 1 ? 's' : ''}
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700">
          <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">Break Time</div>
          <div className="text-2xl font-bold text-gray-900 dark:text-white">
            {formatDurationShort(calculations.totalBreakMs)}
          </div>
          <div className="text-xs text-gray-400 mt-1">
            {calculations.breakSessions.length} break{calculations.breakSessions.length !== 1 ? 's' : ''}
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700">
          <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">Progress</div>
          <div className="text-2xl font-bold text-gray-900 dark:text-white">
            {calculations.completedPercent}%
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 mt-2">
            <div
              className="bg-indigo-600 h-2 rounded-full transition-all duration-500"
              style={{ width: `${calculations.completedPercent}%` }}
            />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700">
          <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">Remaining</div>
          <div className="text-2xl font-bold text-gray-900 dark:text-white">
            {formatDurationShort(calculations.remainingWorkMs)}
          </div>
          <div className="text-xs text-gray-400 mt-1">of 8h target</div>
        </div>
      </div>

      {/* Current Session */}
      {status === 'working' && calculations.currentSession && (
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 p-4 rounded-xl">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-semibold text-green-800 dark:text-green-200">Active Session</div>
              <div className="text-sm text-green-600 dark:text-green-400">
                Started at {formatTime(new Date(calculations.currentSession.start))}
              </div>
            </div>
            <div className="text-2xl font-bold text-green-700 dark:text-green-300 font-mono">
              {formatDuration(currentSessionDuration)}
            </div>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Quick Actions</h2>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleQuickAction}
            disabled={appendMutation.isPending}
            className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors"
          >
            Start Work
          </button>
          <button
            onClick={handleQuickAction}
            disabled={appendMutation.isPending}
            className="px-4 py-2 bg-yellow-600 hover:bg-yellow-700 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors"
          >
            Start Break
          </button>
          <button
            onClick={handleQuickAction}
            disabled={appendMutation.isPending}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors"
          >
            Resume Work
          </button>
          <button
            onClick={handleQuickAction}
            disabled={appendMutation.isPending}
            className="px-4 py-2 bg-gray-600 hover:bg-gray-700 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors"
          >
            End Day
          </button>
          <button
            onClick={handleReset}
            disabled={resetMutation.isPending}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Manual Log Entry */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Paste Timestamps</h2>
        <textarea
          value={logInput}
          onChange={(e) => setLogInput(e.target.value)}
          placeholder={`10:53:59 AM\n12:01:49 PM\n12:17:42 PM\n1:59:46 PM\n2:17:22 PM\n3:41:25 PM\n3:51:40 PM\n5:34:35 PM\n6:05:20 PM`}
          className="w-full h-32 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm font-mono focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
        />
        {error && <p className="text-red-500 text-sm mt-1">{error}</p>}
        <button
          onClick={handlePasteLogs}
          disabled={saveMutation.isPending}
          className="mt-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors"
        >
          Parse & Save
        </button>
      </div>

      {/* Work Sessions Breakdown */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Work Sessions</h2>
        <div className="space-y-2">
          {calculations.workSessions.map((session: WorkSession, index: number) => (
            <div key={index} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
              <div>
                <span className="text-sm font-medium text-gray-900 dark:text-white">Session {index + 1}</span>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {formatTime(new Date(session.start))} → {session.end ? formatTime(new Date(session.end)) : 'Now'}
                </div>
              </div>
              <div className="text-sm font-mono font-medium text-gray-900 dark:text-white">
                {formatDuration(session.durationMs)}
              </div>
            </div>
          ))}
          {calculations.workSessions.length === 0 && (
            <p className="text-sm text-gray-400 text-center py-4">No work sessions recorded yet</p>
          )}
        </div>
      </div>

      {/* Break Sessions Breakdown */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Break Sessions</h2>
        <div className="space-y-2">
          {calculations.breakSessions.map((session: BreakSession, index: number) => (
            <div key={index} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
              <div>
                <span className="text-sm font-medium text-gray-900 dark:text-white">Break {index + 1}</span>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {formatTime(new Date(session.start))} → {formatTime(new Date(session.end))}
                </div>
              </div>
              <div className="text-sm font-mono font-medium text-gray-900 dark:text-white">
                {formatDuration(session.durationMs)}
              </div>
            </div>
          ))}
          {calculations.breakSessions.length === 0 && (
            <p className="text-sm text-gray-400 text-center py-4">No breaks recorded yet</p>
          )}
        </div>
      </div>

      {/* Prediction Matrix */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Leave Predictions</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700">
                <th className="text-left py-2 pr-4 text-gray-600 dark:text-gray-400">Future Breaks</th>
                {predictionMatrix.targetHours.map(hours => (
                  <th key={hours} className="py-2 px-3 text-right text-gray-600 dark:text-gray-400">{hours}h</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {predictionMatrix.futureBreakScenarios.map(breakMin => {
                // Find the first prediction for this scenario to get the template name
                const firstPred = predictionMatrix.predictions.find(
                  p => p.futureBreakMinutes === breakMin
                );
                const label = firstPred?.templateName
                  ? `${firstPred.templateName} (${breakMin} min)`
                  : breakMin === 0
                    ? 'No break'
                    : `${breakMin} min`;
                
                return (
                  <tr key={breakMin} className="border-b border-gray-100 dark:border-gray-700/50">
                    <td className="py-2 pr-4 text-gray-900 dark:text-white font-medium">
                      {label}
                    </td>
                    {predictionMatrix.targetHours.map(hours => {
                      const pred = predictionMatrix.predictions.find(
                        p => p.targetHours === hours && p.futureBreakMinutes === breakMin
                      );
                      return (
                        <td key={`${hours}-${breakMin}`} className="py-2 px-3 text-right font-mono text-gray-900 dark:text-white">
                          {pred?.formattedLeaveTime || '-'}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Custom Scenario Calculator */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Custom Scenario</h2>
        <div className="flex flex-wrap gap-3 items-end">
          <div>
            <label className="block text-sm text-gray-500 dark:text-gray-400 mb-1">Future Break (min)</label>
            <input
              type="number"
              value={customBreakMin}
              onChange={(e) => setCustomBreakMin(e.target.value)}
              placeholder="e.g. 45"
              className="w-32 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-500 dark:text-gray-400 mb-1">Target Hours</label>
            <input
              type="number"
              value={customTarget}
              onChange={(e) => setCustomTarget(e.target.value)}
              placeholder="e.g. 8"
              className="w-32 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
            />
          </div>
          <div className="text-lg font-mono font-bold text-gray-900 dark:text-white">
            {customBreakMin && customTarget
              ? (() => {
                  const pred = predictionMatrix.predictions.find(
                    p => p.targetHours === parseInt(customTarget) && p.futureBreakMinutes === parseInt(customBreakMin)
                  );
                  return pred ? `Leave at ${pred.formattedLeaveTime}` : '—';
                })()
              : '—'
            }
          </div>
        </div>
      </div>

      {/* Insights */}
      {insights.length > 0 && (
        <div className="bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800 rounded-xl p-4">
          <h2 className="text-lg font-semibold text-indigo-900 dark:text-indigo-200 mb-3">Insights</h2>
          <ul className="space-y-2">
            {insights.map((insight, index) => (
              <li key={index} className="text-sm text-indigo-800 dark:text-indigo-300 flex items-start gap-2">
                <span className="mt-0.5">•</span>
                <span>{insight}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Raw Timestamps */}
      {timestamps.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Today's Logs ({timestamps.length})</h2>
          <div className="flex flex-wrap gap-2">
            {timestamps.map((ts: string, index: number) => (
              <span key={index} className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded text-sm font-mono">
                {ts}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}