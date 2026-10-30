import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/apiClient';
import { MemoryItem } from '../../types/api';
import {
  Brain,
  ShieldCheck,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  ToggleLeft,
  ToggleRight,
  Lock,
  AlertCircle,
} from 'lucide-react';

export const MemoryView: React.FC = () => {
  const { currentWorkspace, role, showToast } = useApp();
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [newKey, setNewKey] = useState('');
  const [newValue, setNewValue] = useState('');
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  const canWrite = role !== 'viewer';

  const loadMemory = async () => {
    if (!currentWorkspace) {
      setMemories([]);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setLoadError(null);
      const list = await api.getMemory(currentWorkspace.id);
      setMemories(list ?? []);
    } catch (err: any) {
      setMemories([]);
      setLoadError(err?.message || 'Could not load stored memory facts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setMemories([]);
    setEditingId(null);
    loadMemory();
  }, [currentWorkspace]);

  const handleCreateMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKey.trim() || !newValue.trim() || !currentWorkspace) return;

    if (!canWrite) {
      showToast('Viewer role cannot store new memory facts', 'error');
      return;
    }

    try {
      setCreating(true);
      const item = await api.createMemory(currentWorkspace.id, newKey.trim(), newValue.trim());
      setMemories((prev) => [item, ...prev]);
      setNewKey('');
      setNewValue('');
      showToast(`Saved fact "${item.key}" to assistant memory`, 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to save memory fact', 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleConsent = async (item: MemoryItem) => {
    const newConsent = !item.consent;
    try {
      setBusyId(item.id);
      const updated = await api.updateMemory(item.id, { consent: newConsent });
      setMemories((prev) => prev.map((m) => (m.id === item.id ? updated : m)));
      showToast(
        newConsent
          ? `Consent granted — "${item.key}" is used in your answers`
          : `Consent revoked — "${item.key}" is no longer sent to the assistant`,
        'info',
      );
    } catch (err: any) {
      showToast(err?.message || 'Failed to toggle consent', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: MemoryItem) => {
    try {
      setBusyId(item.id);
      await api.deleteMemory(item.id);
      setMemories((prev) => prev.filter((m) => m.id !== item.id));
      showToast(`Purged memory fact "${item.key}"`, 'info');
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete fact', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveEdit = async (item: MemoryItem) => {
    try {
      setBusyId(item.id);
      const updated = await api.updateMemory(item.id, { value: editValue });
      setMemories((prev) => prev.map((m) => (m.id === item.id ? updated : m)));
      setEditingId(null);
      showToast('Updated memory fact', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to update fact', 'error');
    } finally {
      setBusyId(null);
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
          Facts you store here are personal to you in this workspace. Only records with active consent are sent to the
          assistant as context for your own answers.
        </p>
      </div>

      {/* Privacy Guarantee Card — states only what the system actually does */}
      <div className="p-4 rounded-xl bg-indigo-950/20 border border-indigo-500/20 flex items-start space-x-3 text-xs text-slate-300">
        <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p>
            <strong className="text-white">Scoped and consent-gated:</strong> memory is read per user and per workspace,
            so no other member ever sees your facts.
          </p>
          <p className="text-slate-400">
            Revoking consent takes effect on your next question — the fact is no longer included in the prompt.
          </p>
        </div>
      </div>

      {!currentWorkspace && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200">
          No workspace selected. Create or join a workspace to keep memory facts.
        </div>
      )}

      {/* Add Fact Form */}
      <form onSubmit={handleCreateMemory} className="p-4 sm:p-5 rounded-2xl bg-[#1A2234] border border-slate-800 shadow-md space-y-3">
        <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Store Explicit User Preference / Fact</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <input
            type="text"
            placeholder="Key (e.g. preferred_tone)"
            value={newKey}
            onChange={(e) => setNewKey(e.target.value)}
            disabled={!canWrite || creating || !currentWorkspace}
            className="px-3.5 py-2.5 bg-[#131926] border border-slate-800 rounded-xl text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 disabled:opacity-60"
          />
          <input
            type="text"
            placeholder="Value (e.g. Concise with bullet points)"
            value={newValue}
            onChange={(e) => setNewValue(e.target.value)}
            disabled={!canWrite || creating || !currentWorkspace}
            className="sm:col-span-2 px-3.5 py-2.5 bg-[#131926] border border-slate-800 rounded-xl text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 disabled:opacity-60"
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          <p className="text-[11px] text-slate-500">
            {canWrite
              ? 'New facts start with consent granted and can be edited or revoked at any time.'
              : 'Viewer role is read-only. Ask a workspace owner or editor to store facts.'}
          </p>
          <button
            type="submit"
            disabled={!newKey.trim() || !newValue.trim() || !canWrite || creating}
            className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center space-x-2 transition-all touch-target shrink-0 ${
              !canWrite
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/25 active:scale-95'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>{creating ? 'Saving...' : 'Remember Fact'}</span>
          </button>
        </div>
      </form>

      {loadError && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200 flex items-start space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold">Could not load stored memory.</p>
            <p className="text-rose-200/80">{loadError}</p>
            <button onClick={loadMemory} className="underline text-rose-100 hover:text-white">
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Memory Fact Cards */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-1">Retained Memory Facts</h3>
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400 rounded-2xl bg-[#1A2234] border border-slate-800">
            Loading memory facts...
          </div>
        ) : memories.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 rounded-2xl bg-[#1A2234] border border-slate-800">
            {loadError
              ? 'Stored facts could not be retrieved.'
              : 'No memories stored yet. Add preferences or factual guidelines above.'}
          </div>
        ) : (
          memories.map((m) => (
            <div
              key={m.id}
              className="p-4 rounded-xl bg-[#1A2234] border border-slate-800/80 hover:border-slate-700 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 transition-all"
            >
              <div className="space-y-1 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-indigo-400">{m.key}</span>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                      m.consent
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                        : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                    }`}
                  >
                    {m.consent ? 'Consent Granted' : 'Consent Revoked'}
                  </span>
                  {!m.editable && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full border bg-slate-500/10 text-slate-300 border-slate-500/30 flex items-center space-x-1">
                      <Lock className="w-2.5 h-2.5" />
                      <span>Locked</span>
                    </span>
                  )}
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
                      onClick={() => handleSaveEdit(m)}
                      disabled={busyId === m.id}
                      className="p-1.5 rounded-lg bg-emerald-600 text-white disabled:opacity-40"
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
                {!m.editable && editingId !== m.id && (
                  <p className="text-[10px] text-slate-500">
                    Content is locked and cannot be edited. You can still revoke consent or delete it.
                  </p>
                )}
              </div>

              {/* Action buttons: consent + delete stay available even when locked */}
              <div className="flex items-center space-x-2 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-800/60 w-full sm:w-auto justify-end">
                <button
                  onClick={() => handleToggleConsent(m)}
                  disabled={busyId === m.id}
                  className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-[#131926] hover:bg-[#222C42] border border-slate-800 text-xs text-slate-300 disabled:opacity-40"
                  title={m.consent ? 'Revoke consent (stop using this fact)' : 'Grant consent (use this fact)'}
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
                  disabled={!m.editable || busyId === m.id}
                  className="p-1.5 rounded-lg bg-[#131926] hover:bg-[#222C42] border border-slate-800 text-slate-400 hover:text-white disabled:opacity-30 disabled:hover:text-slate-400"
                  title={m.editable ? 'Edit this fact' : 'This fact is locked by design'}
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={() => handleDelete(m)}
                  disabled={busyId === m.id}
                  className="p-1.5 rounded-lg bg-[#131926] hover:bg-rose-950/40 border border-slate-800 text-slate-400 hover:text-rose-400 disabled:opacity-40"
                  title="Delete permanently"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
