import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import type { BreakTemplate } from '../types';

export default function BreakTemplates() {
  const queryClient = useQueryClient();
  const [newName, setNewName] = useState('');
  const [newDuration, setNewDuration] = useState('');
  const [newPreferredTime, setNewPreferredTime] = useState('');
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDuration, setEditDuration] = useState('');
  const [editPreferredTime, setEditPreferredTime] = useState('');
  const [error, setError] = useState('');

  const { data: templates, isLoading } = useQuery<BreakTemplate[]>({
    queryKey: ['breakTemplates'],
    queryFn: async () => {
      const response = await api.get('/breaktemplates');
      return response.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: { name: string; durationMinutes: number; preferredTime?: string }) => {
      const response = await api.post('/breaktemplates/create', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['breakTemplates'] });
      queryClient.invalidateQueries({ queryKey: ['dailyLog'] }); // Recalculate predictions with new template
      setNewName('');
      setNewDuration('');
      setNewPreferredTime('');
    },
    onError: (err: any) => {
      setError(err.response?.data?.message || 'Failed to create template');
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<BreakTemplate> }) => {
      const response = await api.put(`/breaktemplates/update/${id}`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['breakTemplates'] });
      queryClient.invalidateQueries({ queryKey: ['dailyLog'] }); // Recalculate predictions
      setEditId(null);
    },
    onError: (err: any) => {
      setError(err.response?.data?.message || 'Failed to update template');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await api.delete(`/breaktemplates/delete/${id}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['breakTemplates'] });
      queryClient.invalidateQueries({ queryKey: ['dailyLog'] });
    },
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newDuration) return;
    setError('');
    createMutation.mutate({
      name: newName.trim(),
      durationMinutes: parseInt(newDuration),
      preferredTime: newPreferredTime.trim() || undefined,
    });
  };

  const handleUpdate = (template: BreakTemplate) => {
    if (!editName.trim() || !editDuration) return;
    setError('');
    updateMutation.mutate({
      id: template._id,
      data: {
        name: editName.trim(),
        durationMinutes: parseInt(editDuration),
        preferredTime: editPreferredTime.trim() || undefined,
      },
    });
  };

  const startEdit = (template: BreakTemplate) => {
    setEditId(template._id);
    setEditName(template.name);
    setEditDuration(template.durationMinutes.toString());
    setEditPreferredTime(template.preferredTime || '');
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Delete this break template?')) {
      deleteMutation.mutate(id);
    }
  };

  const formatTimeDisplay = (time?: string) => {
    if (!time) return '';
    const [h, m] = time.split(':').map(Number);
    const date = new Date();
    date.setHours(h, m, 0, 0);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  if (isLoading) {
    return <div className="text-center text-gray-500 py-12">Loading templates...</div>;
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Break Templates</h1>

      {error && (
        <div className="bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 px-4 py-2 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Create new template */}
      <form onSubmit={handleCreate} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">New Break Template</h2>
        <div className="flex flex-wrap gap-3 items-end">
          <div className="flex-1 min-w-[140px]">
            <label className="block text-sm text-gray-500 dark:text-gray-400 mb-1">Name</label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
              placeholder="Tea Break"
              required
            />
          </div>
          <div className="w-24">
            <label className="block text-sm text-gray-500 dark:text-gray-400 mb-1">Minutes</label>
            <input
              type="number"
              value={newDuration}
              onChange={(e) => setNewDuration(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
              min="1"
              required
            />
          </div>
          <div className="w-32">
            <label className="block text-sm text-gray-500 dark:text-gray-400 mb-1">Usual Time</label>
            <input
              type="time"
              value={newPreferredTime}
              onChange={(e) => setNewPreferredTime(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={createMutation.isPending}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors"
          >
            Add
          </button>
        </div>
        <p className="text-xs text-gray-400 mt-2">Set a usual time to get reminded if you miss this break.</p>
      </form>

      {/* Template list */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Your Break Templates</h2>
        <div className="space-y-2">
          {templates?.map((template) => (
            <div key={template._id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
              {editId === template._id ? (
                <div className="flex items-center gap-2 flex-1 flex-wrap">
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="flex-1 min-w-[100px] px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                  />
                  <input
                    type="number"
                    value={editDuration}
                    onChange={(e) => setEditDuration(e.target.value)}
                    className="w-20 px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                    min="1"
                  />
                  <input
                    type="time"
                    value={editPreferredTime}
                    onChange={(e) => setEditPreferredTime(e.target.value)}
                    className="w-28 px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                  />
                  <button
                    onClick={() => handleUpdate(template)}
                    className="px-3 py-1 bg-green-600 text-white rounded text-xs"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setEditId(null)}
                    className="px-3 py-1 bg-gray-500 text-white rounded text-xs"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-900 dark:text-white">{template.name}</span>
                    <span className="text-sm text-gray-500 dark:text-gray-400">{template.durationMinutes} min</span>
                    {template.preferredTime && (
                      <span className="text-xs bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400 px-2 py-0.5 rounded-full">
                        ~{formatTimeDisplay(template.preferredTime)}
                      </span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => startEdit(template)}
                      className="px-3 py-1 bg-blue-600 text-white rounded text-xs hover:bg-blue-700 transition-colors"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(template._id)}
                      className="px-3 py-1 bg-red-600 text-white rounded text-xs hover:bg-red-700 transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}
          {(!templates || templates.length === 0) && (
            <p className="text-sm text-gray-400 text-center py-4">No break templates yet</p>
          )}
        </div>
      </div>
    </div>
  );
}