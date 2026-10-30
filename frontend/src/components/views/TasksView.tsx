import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/apiClient';
import { TaskItem, TaskStatus } from '../../types/api';
import { CheckSquare, Plus, Clock, User, Sparkles, X, Check, ArrowRight } from 'lucide-react';

export const TasksView: React.FC = () => {
  const { currentWorkspace, role, showToast } = useApp();
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<TaskStatus>('todo');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newAssignee, setNewAssignee] = useState('');

  const loadTasks = async () => {
    if (!currentWorkspace) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const list = await api.getTasks(currentWorkspace.id);
      setTasks(list || []);
    } catch (e: any) {
      setLoadError(e?.message || 'Could not load tasks from the server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, [currentWorkspace]);

  const handleStatusChange = async (taskId: string, newStatus: TaskStatus) => {
    if (role === 'viewer') {
      showToast('Viewer role cannot modify task status', 'error');
      return;
    }
    try {
      await api.updateTask(taskId, { status: newStatus });
      setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t)));
      showToast(`Task moved to ${newStatus.replace('_', ' ')}`, 'info');
    } catch (e: any) {
      showToast(e?.message || 'Failed to update task', 'error');
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !currentWorkspace) return;

    if (role === 'viewer') {
      showToast('Viewer role cannot create tasks', 'error');
      return;
    }

    try {
      const created = await api.createTask(currentWorkspace.id, newTitle, newDesc || undefined, newAssignee || undefined);
      setTasks((prev) => [created, ...prev]);
      setIsAddModalOpen(false);
      setNewTitle('');
      setNewDesc('');
      setNewAssignee('');
      showToast('New task added', 'success');
    } catch (e: any) {
      showToast(e?.message || 'Failed to create task', 'error');
    }
  };

  const columns: { status: TaskStatus; label: string; color: string }[] = [
    { status: 'todo', label: 'To Do', color: 'border-slate-700' },
    { status: 'in_progress', label: 'In Progress', color: 'border-indigo-500/40' },
    { status: 'done', label: 'Done', color: 'border-emerald-500/40' },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {!currentWorkspace && (
        <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-500/30 text-amber-300 text-xs">
          No workspace is attached to this session, so tasks cannot be loaded.
        </div>
      )}
      {loadError && (
        <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/30 text-rose-300 text-xs">
          {loadError} — showing nothing rather than an empty placeholder board.
        </div>
      )}
      {loading && <div className="text-xs text-slate-400">Loading tasks…</div>}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
            <CheckSquare className="w-5 h-5 text-purple-400" />
            <span>Action Items & Tasks</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Track implementation items extracted automatically from AI RAG chats and manual team workflows.
          </p>
        </div>

        <button
          onClick={() => setIsAddModalOpen(true)}
          disabled={role === 'viewer'}
          className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center space-x-2 shadow-lg transition-all touch-target ${
            role === 'viewer'
              ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
              : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/25 active:scale-95'
          }`}
        >
          <Plus className="w-4 h-4" />
          <span>New Task</span>
        </button>
      </div>

      {/* Mobile Segmented Tab Selector (<768px) */}
      <div className="md:hidden flex rounded-xl bg-[#1A2234] p-1 border border-slate-800">
        {columns.map((col) => (
          <button
            key={col.status}
            onClick={() => setMobileTab(col.status)}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all text-center ${
              mobileTab === col.status
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {col.label} ({tasks.filter((t) => t.status === col.status).length})
          </button>
        ))}
      </div>

      {/* Desktop 3-Column Kanban Board (>=768px) */}
      <div className="hidden md:grid md:grid-cols-3 gap-5">
        {columns.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col.status);
          return (
            <div key={col.status} className="p-4 rounded-2xl bg-[#131926] border border-slate-800 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">{col.label}</span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-slate-400">
                  {colTasks.length}
                </span>
              </div>

              <div className="space-y-3 min-h-[220px]">
                {colTasks.map((t) => (
                  <TaskCard key={t.id} task={t} onStatusChange={handleStatusChange} isViewer={role === 'viewer'} />
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Mobile Card List (<768px, shows only selected tab) */}
      <div className="md:hidden space-y-3">
        {tasks.filter((t) => t.status === mobileTab).length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 rounded-2xl bg-[#1A2234] border border-slate-800">
            No tasks in {mobileTab.replace('_', ' ')}
          </div>
        ) : (
          tasks
            .filter((t) => t.status === mobileTab)
            .map((t) => (
              <TaskCard key={t.id} task={t} onStatusChange={handleStatusChange} isViewer={role === 'viewer'} />
            ))
        )}
      </div>

      {/* Add Task Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateTask}
            className="bg-[#131926] border border-slate-800 rounded-2xl w-full max-w-md p-5 shadow-2xl space-y-4 animate-in zoom-in-95"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="font-bold text-sm text-white">Create New Task</h3>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-slate-300 block mb-1">Task Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Audit staging index tuning"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3.5 py-2 bg-[#1A2234] border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-300 block mb-1">Description</label>
                <textarea
                  rows={3}
                  placeholder="Additional execution details..."
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full px-3.5 py-2 bg-[#1A2234] border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500 resize-none"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-300 block mb-1">Assignee</label>
                <input
                  type="text"
                  placeholder="e.g. Alex Mercer"
                  value={newAssignee}
                  onChange={(e) => setNewAssignee(e.target.value)}
                  className="w-full px-3.5 py-2 bg-[#1A2234] border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="px-3.5 py-2 rounded-xl text-xs text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-md shadow-indigo-600/20"
              >
                Create Task
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

const TaskCard: React.FC<{
  task: TaskItem;
  onStatusChange: (id: string, s: TaskStatus) => void;
  isViewer: boolean;
}> = ({ task, onStatusChange, isViewer }) => {
  return (
    <div className="p-4 rounded-xl bg-[#1A2234] border border-slate-800/80 hover:border-slate-700 space-y-2.5 transition-all shadow-md">
      <div className="flex items-start justify-between gap-2">
        <h4 className="text-xs font-semibold text-slate-200 leading-snug">{task.title}</h4>
        {task.source_message_id && (
          <span className="p-1 rounded bg-purple-500/10 text-purple-400 shrink-0" title="Generated from AI chat">
            <Sparkles className="w-3 h-3" />
          </span>
        )}
      </div>

      {task.description && (
        <p className="text-[11px] text-slate-400 leading-relaxed line-clamp-2">{task.description}</p>
      )}

      <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-800/60">
        <div className="flex items-center space-x-1.5">
          <User className="w-3 h-3 text-slate-400" />
          <span>{task.assignee || 'Unassigned'}</span>
        </div>

        {!isViewer && (
          <div className="flex items-center space-x-1">
            {task.status !== 'todo' && (
              <button
                onClick={() => onStatusChange(task.id, 'todo')}
                className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
              >
                To Do
              </button>
            )}
            {task.status !== 'in_progress' && (
              <button
                onClick={() => onStatusChange(task.id, 'in_progress')}
                className="px-1.5 py-0.5 rounded bg-indigo-950 hover:bg-indigo-900 text-indigo-300"
              >
                In Progress
              </button>
            )}
            {task.status !== 'done' && (
              <button
                onClick={() => onStatusChange(task.id, 'done')}
                className="px-1.5 py-0.5 rounded bg-emerald-950 hover:bg-emerald-900 text-emerald-300"
              >
                Done
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
