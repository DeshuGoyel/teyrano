import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/apiClient';
import { TaskItem, TaskStatus } from '../../types/api';
import { CheckSquare, Plus, User, Sparkles, X } from 'lucide-react';
import { errorMessage } from '../../lib/errors';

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

  const loadTasks = useCallback(async () => {
    if (!currentWorkspace) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const list = await api.getTasks(currentWorkspace.id);
      setTasks(list || []);
    } catch (e) {
      setLoadError(errorMessage(e, 'Could not load tasks from the server.'));
    } finally {
      setLoading(false);
    }
  }, [currentWorkspace]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const handleStatusChange = async (taskId: string, newStatus: TaskStatus) => {
    if (role === 'viewer') {
      showToast('Viewer role cannot modify task status', 'error');
      return;
    }
    try {
      await api.updateTask(taskId, { status: newStatus });
      setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t)));
      showToast(`Task moved to ${newStatus.replace('_', ' ')}`, 'info');
    } catch (e) {
      showToast(errorMessage(e, 'Failed to update task'), 'error');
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
    } catch (e) {
      showToast(errorMessage(e, 'Failed to create task'), 'error');
    }
  };

  const columns: { status: TaskStatus; label: string; color: string }[] = [
    { status: 'todo', label: 'To Do', color: 'border-[#E8E6E1]' },
    { status: 'in_progress', label: 'In Progress', color: 'border-[#AFD5C6]' },
    { status: 'done', label: 'Done', color: 'border-[#AFD5C6]' },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {!currentWorkspace && (
        <div className="p-3 rounded-xl bg-[#FDF2E2] border border-[#EBD3A8] text-[#8A5200] text-xs">
          No workspace is attached to this session, so tasks cannot be loaded.
        </div>
      )}
      {loadError && (
        <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
          {loadError} — showing nothing rather than an empty placeholder board.
        </div>
      )}
      {loading && <div className="text-xs text-[#5C615D]">Loading tasks…</div>}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1D1F1E] tracking-tight flex items-center space-x-2">
            <CheckSquare className="w-5 h-5 text-[#0F766E]" />
            <span>Action Items & Tasks</span>
          </h2>
          <p className="text-xs text-[#5C615D] mt-1">
            Track implementation items extracted automatically from AI RAG chats and manual team workflows.
          </p>
        </div>

        <button
          onClick={() => setIsAddModalOpen(true)}
          disabled={role === 'viewer'}
          className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center space-x-2 shadow-lg transition-all touch-target ${
            role === 'viewer'
              ? 'bg-[#F7F6F3] text-[#5C615D] cursor-not-allowed'
              : 'bg-[#0E7A55] hover:bg-[#0A6346] text-white shadow-[#0E7A55]/10 active:scale-95'
          }`}
        >
          <Plus className="w-4 h-4" />
          <span>New Task</span>
        </button>
      </div>

      {/* Mobile Segmented Tab Selector (<768px) */}
      <div className="md:hidden flex rounded-xl bg-[#F7F6F3] p-1 border border-[#E8E6E1]">
        {columns.map((col) => (
          <button
            key={col.status}
            onClick={() => setMobileTab(col.status)}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all text-center ${
              mobileTab === col.status
                ? 'bg-[#0E7A55] text-white shadow-md'
                : 'text-[#5C615D] hover:text-[#4A4F4C]'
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
            <div key={col.status} className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#E8E6E1] space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[#E8E6E1]">
                <span className="text-xs font-bold text-[#4A4F4C] uppercase tracking-wider">{col.label}</span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#F7F6F3] text-[#5C615D]">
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
          <div className="p-8 text-center text-xs text-[#5C615D] rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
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
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateTask}
            className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl w-full max-w-md p-5 shadow-lg space-y-4 animate-in zoom-in-95"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#E8E6E1]">
              <h3 className="font-bold text-sm text-[#1D1F1E]">Create New Task</h3>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                aria-label="Close new task form"
                className="p-1 rounded-lg text-[#5C615D] hover:text-[#1D1F1E]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-[#4A4F4C] block mb-1">Task Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Audit staging index tuning"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3.5 py-2 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl text-xs text-[#4A4F4C] focus:border-[#0E7A55]"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-[#4A4F4C] block mb-1">Description</label>
                <textarea
                  rows={3}
                  placeholder="Additional execution details..."
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full px-3.5 py-2 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl text-xs text-[#4A4F4C] focus:border-[#0E7A55] resize-none"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-[#4A4F4C] block mb-1">Assignee</label>
                <input
                  type="text"
                  placeholder="e.g. Alex Mercer"
                  value={newAssignee}
                  onChange={(e) => setNewAssignee(e.target.value)}
                  className="w-full px-3.5 py-2 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl text-xs text-[#4A4F4C] focus:border-[#0E7A55]"
                />
              </div>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-[#E8E6E1]">
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="px-3.5 py-2 rounded-xl text-xs text-[#5C615D] hover:text-[#1D1F1E]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold shadow-md shadow-[#0E7A55]/10"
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
    <div className="p-4 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] hover:border-[#E8E6E1] space-y-2.5 transition-all shadow-md">
      <div className="flex items-start justify-between gap-2">
        <h4 className="text-xs font-semibold text-[#4A4F4C] leading-snug">{task.title}</h4>
        {task.source_message_id && (
          <span className="p-1 rounded bg-[#E6F4F1] text-[#0F766E] shrink-0" title="Generated from AI chat">
            <Sparkles className="w-3 h-3" />
          </span>
        )}
      </div>

      {task.description && (
        <p className="text-[11px] text-[#5C615D] leading-relaxed line-clamp-2">{task.description}</p>
      )}

      <div className="flex items-center justify-between text-[10px] text-[#5C615D] pt-1 border-t border-[#E8E6E1]">
        <div className="flex items-center space-x-1.5">
          <User className="w-3 h-3 text-[#5C615D]" />
          <span>{task.assignee || 'Unassigned'}</span>
        </div>

        {!isViewer && (
          <div className="flex items-center space-x-1">
            {task.status !== 'todo' && (
              <button
                onClick={() => onStatusChange(task.id, 'todo')}
                className="px-1.5 py-0.5 rounded bg-[#F7F6F3] hover:bg-[#F7F6F3] text-[#4A4F4C]"
              >
                To Do
              </button>
            )}
            {task.status !== 'in_progress' && (
              <button
                onClick={() => onStatusChange(task.id, 'in_progress')}
                className="px-1.5 py-0.5 rounded bg-[#E5F3EC] hover:bg-[#E5F3EC] text-[#0A6346]"
              >
                In Progress
              </button>
            )}
            {task.status !== 'done' && (
              <button
                onClick={() => onStatusChange(task.id, 'done')}
                className="px-1.5 py-0.5 rounded bg-[#E5F3EC] hover:bg-[#E5F3EC] text-[#0A6346]"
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
