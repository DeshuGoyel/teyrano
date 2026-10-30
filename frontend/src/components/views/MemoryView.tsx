import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/apiClient';
import { MemoryItem } from '../../types/api';
import { Brain, ShieldCheck, Plus, Trash2, Edit2, Check, X, ToggleLeft, ToggleRight } from 'lucide-react';

export const MemoryView: React.FC = () => {
  const { currentWorkspace, role, showToast } = useApp();
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [newKey, setNewKey] = useState('');
  const [newValue, setNewValue] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  const loadMemory = async () => {
    if (!currentWorkspace) return;
    try {
      const list = await api.getMemory(currentWorkspace.id);
      setMemories(list || []);
    } catch {
      // Fallback
    }
  };

  useEffect(() => {
    loadMemory();
  }, [currentWorkspace]);

  const handleCreateMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKey.trim() || !newValue.trim() || !currentWorkspace) return;

    if (role === 'viewer') {
      showToast('Viewer role cannot store new memory facts', 'error');
      return;
    }

    try {
      const item = await api.createMemory(currentWorkspace.id, newKey.trim(), newValue.trim());
      setMemories((prev) => [item, ...prev]);
      setNewKey('');
      setNewValue('');
      showToast(`Saved fact "${item.key}" to assistant memory`, 'success');
    } catch {
      showToast('Failed to save memory fact', 'error');
    }
  };

  const handleToggleConsent = async (item: MemoryItem) => {
    if (role === 'viewer') {
      showToast('Viewer role cannot modify consent', 'error');
      return;
    }
    const newConsent = !item.consent;
    try {
      await api.updateMemory(item.id, { consent: newConsent });
      setMemories((prev) =>
        prev.map((m) => (m.id === item.id ? { ...m, consent: newConsent } : m))
      );
      showToast(`User consent ${newConsent ? 'granted' : 'revoked'} for "${item.key}"`, 'info');
    } catch {
      showToast('Failed to toggle consent', 'error');
    }
  };

  const handleDelete = async (id: string, key: string) => {
    if (role === 'viewer') {
      showToast('Viewer role cannot delete memory', 'error');
      return;
    }
    try {
      await api.deleteMemory(id);
      setMemories((prev) => prev.filter((m) => m.id !== id));
      showToast(`Purged memory fact "${key}"`, 'info');
    } catch {
      showToast('Failed to delete fact', 'error');
    }
  };

  const handleSaveEdit = async (id: string) => {
    try {
      await api.updateMemory(id, { value: editValue });
      setMemories((prev) =>
        prev.map((m) => (m.id === id ? { ...m, value: editValue } : m))
      );
      setEditingId(null);
      showToast('Updated memory fact', 'success');
    } catch {
      showToast('Failed to update fact', 'error');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div>
        <h2 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
          <Brain className="w-5 h-5 text-indigo-400" />
          <span>Long-Term Memory & User Privacy Controls</span>
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          NEXUS AI retains user facts strictly with explicit consent. All memories are fully editable, revocable, or purgeable at any time.
        </p>
      </div>

      {/* Privacy Guarantee Card */}
      <div className="p-4 rounded-xl bg-indigo-950/20 border border-indigo-500/20 flex items-center space-x-3 text-xs text-slate-300">
        <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
        <div>
          <strong className="text-white">Strict Privacy Non-Negotiable:</strong> Memory facts are solely used to ground responses during your sessions. User data is never included in training sets.
        </div>
      </div>

      {/* Add Fact Form */}
      <form onSubmit={handleCreateMemory} className="p-4 sm:p-5 rounded-2xl bg-[#1A2234] border border-slate-800 shadow-md space-y-3">
        <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Store Explicit User Preference / Fact</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <input
            type="text"
            placeholder="Key (e.g. preferred_tone)"
            value={newKey}
            onChange={(e) => setNewKey(e.target.value)}
            disabled={role === 'viewer'}
            className="px-3.5 py-2.5 bg-[#131926] border border-slate-800 rounded-xl text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
          />
          <input
            type="text"
            placeholder="Value (e.g. Concise with bullet points and code examples)"
            value={newValue}
            onChange={(e) => setNewValue(e.target.value)}
            disabled={role === 'viewer'}
            className="sm:col-span-2 px-3.5 py-2.5 bg-[#131926] border border-slate-800 rounded-xl text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={!newKey.trim() || !newValue.trim() || role === 'viewer'}
            className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center space-x-2 transition-all touch-target ${
              role === 'viewer'
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/25 active:scale-95'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>Remember Fact</span>
          </button>
        </div>
      </form>

      {/* Memory Fact Cards */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-1">Retained Memory Facts</h3>
        {memories.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 rounded-2xl bg-[#1A2234] border border-slate-800">
            No memories stored yet. Add custom preferences or factual guidelines above.
          </div>
        ) : (
          memories.map((m) => (
            <div
              key={m.id}
              className="p-4 rounded-xl bg-[#1A2234] border border-slate-800/80 hover:border-slate-700 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 transition-all"
            >
              <div className="space-y-1 flex-1">
                <div className="flex items-center space-x-2">
                  <span className="font-mono text-xs font-bold text-indigo-400">{m.key}</span>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.2 rounded-full border ${
                      m.consent
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                        : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                    }`}
                  >
                    {m.consent ? 'Consent Granted' : 'Consent Revoked'}
                  </span>
                </div>

                {editingId === m.id ? (
                  <div className="flex items-center space-x-2 pt-1">
                    <input
                      type="text"
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      className="flex-1 px-3 py-1.5 bg-[#131926] border border-slate-800 rounded-lg text-xs text-slate-200"
                    />
                    <button
                      onClick={() => handleSaveEdit(m.id)}
                      className="p-1.5 rounded-lg bg-emerald-600 text-white"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setEditingId(null)}
                      className="p-1.5 rounded-lg bg-slate-800 text-slate-400"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-slate-300 leading-relaxed">{m.value}</p>
                )}
              </div>

              {/* Action buttons */}
              {role !== 'viewer' && (
                <div className="flex items-center space-x-2 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-800/60 w-full sm:w-auto justify-end">
                  <button
                    onClick={() => handleToggleConsent(m)}
                    className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-[#131926] hover:bg-[#222C42] border border-slate-800 text-xs text-slate-300"
                    title="Toggle active consent"
                  >
                    {m.consent ? (
                      <ToggleRight className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <ToggleLeft className="w-4 h-4 text-slate-500" />
                    )}
                    <span>{m.consent ? 'Active' : 'Muted'}</span>
                  </button>

                  <button
                    onClick={() => {
                      setEditingId(m.id);
                      setEditValue(m.value);
                    }}
                    className="p-1.5 rounded-lg bg-[#131926] hover:bg-[#222C42] border border-slate-800 text-slate-400 hover:text-white"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => handleDelete(m.id, m.key)}
                    className="p-1.5 rounded-lg bg-[#131926] hover:bg-rose-950/40 border border-slate-800 text-slate-400 hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
