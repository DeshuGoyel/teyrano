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
import { errorMessage } from '../../lib/errors';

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
    } catch (err) {
      setMemories([]);
      setLoadError(errorMessage(err, 'Could not load stored memory facts'));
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
    } catch (err) {
      showToast(errorMessage(err, 'Failed to save memory fact'), 'error');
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
    } catch (err) {
      showToast(errorMessage(err, 'Failed to toggle consent'), 'error');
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
    } catch (err) {
      showToast(errorMessage(err, 'Failed to delete fact'), 'error');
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
    } catch (err) {
      showToast(errorMessage(err, 'Failed to update fact'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div>
        <h2 className="text-xl font-bold text-[#15171A] tracking-tight flex items-center space-x-2">
          <Brain className="w-5 h-5 text-[#0F5C48]" />
          <span>Long-Term Memory & User Privacy Controls</span>
        </h2>
        <p className="text-xs text-[#5F646D] mt-1">
          Facts you store here are personal to you in this workspace. Only records with active consent are sent to the
          assistant as context for your own answers.
        </p>
      </div>

      {/* Privacy Guarantee Card — states only what the system actually does */}
      <div className="p-4 rounded-xl bg-[#E3F0EB]/20 border border-[#BCDCCF] flex items-start space-x-3 text-xs text-[#3D4148]">
        <ShieldCheck className="w-5 h-5 text-[#0F5C48] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p>
            <strong className="text-[#15171A]">Scoped and consent-gated:</strong> memory is read per user and per workspace,
            so no other member ever sees your facts.
          </p>
          <p className="text-[#5F646D]">
            Revoking consent takes effect on your next question — the fact is no longer included in the prompt.
          </p>
        </div>
      </div>

      {!currentWorkspace && (
        <div className="p-4 rounded-xl bg-[#FCF2E2] border border-[#EBD3A8] text-xs text-[#8A5200]">
          No workspace selected. Create or join a workspace to keep memory facts.
        </div>
      )}

      {/* Add Fact Form */}
      <form onSubmit={handleCreateMemory} className="p-4 sm:p-5 rounded-2xl bg-[#F1EFEA] border border-[#E6E3DC] shadow-md space-y-3">
        <h3 className="text-xs font-semibold text-[#3D4148] uppercase tracking-wider">Store Explicit User Preference / Fact</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <input
            type="text"
            placeholder="Key (e.g. preferred_tone)"
            value={newKey}
            onChange={(e) => setNewKey(e.target.value)}
            disabled={!canWrite || creating || !currentWorkspace}
            className="px-3.5 py-2.5 bg-[#FFFFFF] border border-[#E6E3DC] rounded-xl text-xs text-[#2A2E34] placeholder:text-[#5F646D] focus:border-[#0F5C48] disabled:opacity-60"
          />
          <input
            type="text"
            placeholder="Value (e.g. Concise with bullet points)"
            value={newValue}
            onChange={(e) => setNewValue(e.target.value)}
            disabled={!canWrite || creating || !currentWorkspace}
            className="sm:col-span-2 px-3.5 py-2.5 bg-[#FFFFFF] border border-[#E6E3DC] rounded-xl text-xs text-[#2A2E34] placeholder:text-[#5F646D] focus:border-[#0F5C48] disabled:opacity-60"
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          <p className="text-[11px] text-[#5F646D]">
            {canWrite
              ? 'New facts start with consent granted and can be edited or revoked at any time.'
              : 'Viewer role is read-only. Ask a workspace owner or editor to store facts.'}
          </p>
          <button
            type="submit"
            disabled={!newKey.trim() || !newValue.trim() || !canWrite || creating}
            className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center space-x-2 transition-all touch-target shrink-0 ${
              !canWrite
                ? 'bg-[#F1EFEA] text-[#5F646D] cursor-not-allowed'
                : 'bg-[#0F5C48] hover:bg-[#0B4738] text-white shadow-lg shadow-[#0F5C48]/10 active:scale-95'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>{creating ? 'Saving...' : 'Remember Fact'}</span>
          </button>
        </div>
      </form>

      {loadError && (
        <div className="p-4 rounded-xl bg-[#FBEAE7] border border-[#E7BDB7] text-xs text-[#8E2A21] flex items-start space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold">Could not load stored memory.</p>
            <p className="text-[#8E2A21]/80">{loadError}</p>
            <button onClick={loadMemory} className="underline text-[#8E2A21] hover:text-[#15171A]">
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Memory Fact Cards */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold text-[#5F646D] uppercase tracking-wider px-1">Retained Memory Facts</h3>
        {loading ? (
          <div className="p-8 text-center text-xs text-[#5F646D] rounded-2xl bg-[#F1EFEA] border border-[#E6E3DC]">
            Loading memory facts...
          </div>
        ) : memories.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#5F646D] rounded-2xl bg-[#F1EFEA] border border-[#E6E3DC]">
            {loadError
              ? 'Stored facts could not be retrieved.'
              : 'No memories stored yet. Add preferences or factual guidelines above.'}
          </div>
        ) : (
          memories.map((m) => (
            <div
              key={m.id}
              className="p-4 rounded-xl bg-[#F1EFEA] border border-[#E6E3DC] hover:border-[#E6E3DC] shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 transition-all"
            >
              <div className="space-y-1 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#0F5C48]">{m.key}</span>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                      m.consent
                        ? 'bg-[#E3F0EB] text-[#0F5C48] border-[#BCDCCF]'
                        : 'bg-[#FCF2E2] text-[#9A5B00] border-[#EBD3A8]'
                    }`}
                  >
                    {m.consent ? 'Consent Granted' : 'Consent Revoked'}
                  </span>
                  {!m.editable && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full border bg-[#F1EFEA] text-[#3D4148] border-[#E6E3DC] flex items-center space-x-1">
                      <Lock className="w-2.5 h-2.5" />
                      <span>Locked</span>
                    </span>
                  )}
                </div>

                {editingId === m.id ? (
                  <div className="flex items-center space-x-2 pt-1">
                    <input
                      type="text"
                      aria-label="Memory text"
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      className="flex-1 px-3 py-1.5 bg-[#FFFFFF] border border-[#E6E3DC] rounded-lg text-xs text-[#2A2E34]"
                    />
                    <button
                      onClick={() => handleSaveEdit(m)}
                      disabled={busyId === m.id}
                      aria-label="Save memory"
                      className="p-1.5 rounded-lg bg-[#0F5C48] text-white disabled:opacity-40"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setEditingId(null)}
                      aria-label="Cancel editing"
                      className="p-1.5 rounded-lg bg-[#F1EFEA] text-[#5F646D]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-[#3D4148] leading-relaxed">{m.value}</p>
                )}
                {!m.editable && editingId !== m.id && (
                  <p className="text-[10px] text-[#5F646D]">
                    Content is locked and cannot be edited. You can still revoke consent or delete it.
                  </p>
                )}
              </div>

              {/* Action buttons: consent + delete stay available even when locked */}
              <div className="flex items-center space-x-2 border-t sm:border-t-0 pt-2 sm:pt-0 border-[#E6E3DC] w-full sm:w-auto justify-end">
                <button
                  onClick={() => handleToggleConsent(m)}
                  disabled={busyId === m.id}
                  className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-[#FFFFFF] hover:bg-[#E6E3DC] border border-[#E6E3DC] text-xs text-[#3D4148] disabled:opacity-40"
                  title={m.consent ? 'Revoke consent (stop using this fact)' : 'Grant consent (use this fact)'}
                >
                  {m.consent ? (
                    <ToggleRight className="w-4 h-4 text-[#0F5C48]" />
                  ) : (
                    <ToggleLeft className="w-4 h-4 text-[#5F646D]" />
                  )}
                  <span>{m.consent ? 'Active' : 'Muted'}</span>
                </button>

                <button
                  onClick={() => {
                    setEditingId(m.id);
                    setEditValue(m.value);
                  }}
                  disabled={!m.editable || busyId === m.id}
                  className="p-1.5 rounded-lg bg-[#FFFFFF] hover:bg-[#E6E3DC] border border-[#E6E3DC] text-[#5F646D] hover:text-[#15171A] disabled:opacity-30 disabled:hover:text-[#5F646D]"
                  title={m.editable ? 'Edit this fact' : 'This fact is locked by design'}
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={() => handleDelete(m)}
                  disabled={busyId === m.id}
                  className="p-1.5 rounded-lg bg-[#FFFFFF] hover:bg-[#FBEAE7] border border-[#E6E3DC] text-[#5F646D] hover:text-[#B4362B] disabled:opacity-40"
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
