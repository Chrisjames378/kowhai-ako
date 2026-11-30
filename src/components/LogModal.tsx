import { Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { NZ_CURRICULUM_MODULES } from '../data/nzCurriculum';
import type { CurriculumModule, StudyLog } from '../types/homeschool';

interface LogModalProps {
  initialModule?: CurriculumModule;
  initialDurationMinutes?: number;
  existingLog?: StudyLog | null;
  studentName: string;
  onClose: () => void;
  onSave: (payload: {
    module: CurriculumModule;
    date: string;
    durationMinutes: number;
    reflectionNotes: string;
    evidenceFiles: string[];
    status: 'In Progress' | 'Completed';
  }) => Promise<void>;
}

function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function LogModal({
  initialModule,
  initialDurationMinutes,
  existingLog,
  studentName,
  onClose,
  onSave,
}: LogModalProps) {
  const defaultMod =
    NZ_CURRICULUM_MODULES.find((m) => m.id === (existingLog?.moduleId || initialModule?.id)) ||
    NZ_CURRICULUM_MODULES[0];

  const [moduleId, setModuleId] = useState(defaultMod.id);
  const [date, setDate] = useState(existingLog?.date || todayIso());
  const [durationMinutes, setDurationMinutes] = useState<number>(
    existingLog?.durationMinutes ?? initialDurationMinutes ?? 45
  );
  const [reflectionNotes, setReflectionNotes] = useState(existingLog?.reflectionNotes || '');
  const [status, setStatus] = useState<'In Progress' | 'Completed'>(
    existingLog?.status === 'In Progress' ? 'In Progress' : 'Completed'
  );
  const [evidenceInput, setEvidenceInput] = useState('');
  const [evidenceFiles, setEvidenceFiles] = useState<string[]>(existingLog?.evidenceFiles || []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function addEvidence() {
    const clean = evidenceInput.trim().slice(0, 300);
    if (!clean || evidenceFiles.length >= 10) return;
    setEvidenceFiles((prev) => [...prev, clean]);
    setEvidenceInput('');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const mod = NZ_CURRICULUM_MODULES.find((m) => m.id === moduleId) || NZ_CURRICULUM_MODULES[0];
    setSaving(true);
    try {
      await onSave({
        module: mod,
        date,
        durationMinutes,
        reflectionNotes,
        evidenceFiles,
        status,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save study log.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="log-modal-title"
      className="fixed inset-0 z-50 bg-[#111C18]/45 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div className="bg-white border border-[#E2E8E5] rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs text-[#0E6B4E] font-medium">
              Learner: {studentName}
            </p>
            <h2 id="log-modal-title" className="font-display text-xl font-semibold text-[#111C18]">
              {existingLog ? 'Update Study Log' : 'Save Study Log'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-[#4A5A53] hover:text-[#111C18] rounded-lg hover:bg-[#EEF2F0] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#111C18]">Curriculum Module</span>
            <select
              value={moduleId}
              onChange={(e) => setModuleId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F8F7] border border-[#D4DDD8] rounded-lg focus:outline-none focus:border-[#0E6B4E]"
            >
              {NZ_CURRICULUM_MODULES.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.subject} — {m.title}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#111C18]">Date</span>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F7F8F7] border border-[#D4DDD8] rounded-lg focus:outline-none focus:border-[#0E6B4E]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#111C18]">Duration (minutes)</span>
              <input
                type="number"
                required
                min={1}
                max={1440}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#F7F8F7] border border-[#D4DDD8] rounded-lg focus:outline-none focus:border-[#0E6B4E]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#111C18]">Status</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'In Progress' | 'Completed')}
                className="w-full px-3 py-2 text-sm bg-[#F7F8F7] border border-[#D4DDD8] rounded-lg focus:outline-none focus:border-[#0E6B4E]"
              >
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#111C18]">
              Reflection & Mahi Notes <span className="text-[#6B7C74]">(included in MoE summary)</span>
            </span>
            <textarea
              rows={4}
              maxLength={3000}
              value={reflectionNotes}
              onChange={(e) => setReflectionNotes(e.target.value)}
              placeholder="Summarise key concepts practised, questions explored, or practical work completed..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F8F7] border border-[#D4DDD8] rounded-lg focus:outline-none focus:border-[#0E6B4E]"
            />
          </label>

          <div className="space-y-2">
            <span className="block text-xs font-medium text-[#111C18]">
              Evidence References / Files <span className="text-[#6B7C74]">(max 10)</span>
            </span>
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={300}
                value={evidenceInput}
                onChange={(e) => setEvidenceInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addEvidence();
                  }
                }}
                placeholder="e.g. Waitangi_Essay_Draft.pdf or KiwiSaver_Sheet_v2"
                className="flex-1 px-3 py-2 text-sm bg-[#F7F8F7] border border-[#D4DDD8] rounded-lg focus:outline-none focus:border-[#0E6B4E]"
              />
              <button
                type="button"
                onClick={addEvidence}
                className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-medium text-[#111C18] bg-[#EEF2F0] hover:bg-[#E2E8E5] rounded-lg cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>

            {evidenceFiles.length > 0 && (
              <ul className="space-y-1.5 pt-1">
                {evidenceFiles.map((item, idx) => (
                  <li
                    key={`${item}-${idx}`}
                    className="flex items-center justify-between gap-2 text-xs text-[#33413B] bg-[#F7F8F7] border border-[#E2E8E5] rounded-lg px-3 py-1.5"
                  >
                    <span className="truncate">{item}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setEvidenceFiles((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label={`Remove ${item}`}
                      className="text-[#6B7C74] hover:text-[#B91C1C] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {error && (
            <p
              role="alert"
              className="text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-4 py-2.5"
            >
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E2E8E5]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#4A5A53] hover:text-[#111C18] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-semibold text-white bg-[#0E6B4E] hover:bg-[#09523B] disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
            >
              {saving ? 'Saving...' : existingLog ? 'Update Log' : 'Save Study Log'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
