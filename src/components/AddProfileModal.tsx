import { X } from 'lucide-react';
import { useState } from 'react';
import type { UserRole, YearLevel } from '../types/homeschool';
import { USER_ROLES, YEAR_LEVELS } from '../types/homeschool';

interface AddProfileModalProps {
  onClose: () => void;
  onAdd: (payload: {
    fullName: string;
    role: UserRole;
    yearLevel: YearLevel;
    dateOfBirth: string;
    dailyGoalHours: number;
  }) => Promise<void>;
}

export function AddProfileModal({ onClose, onAdd }: AddProfileModalProps) {
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<UserRole>('Student');
  const [yearLevel, setYearLevel] = useState<YearLevel>('Year 9');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [dailyGoalHours, setDailyGoalHours] = useState<number>(3);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!fullName.trim()) return;
    setError(null);
    setSaving(true);
    try {
      await onAdd({ fullName, role, yearLevel, dateOfBirth, dailyGoalHours });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add profile.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-profile-title"
      className="fixed inset-0 z-50 bg-[#111C18]/45 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div className="bg-white border border-[#E2E8E5] rounded-2xl max-w-md w-full p-6 sm:p-7 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#0E6B4E]">Whānau Directory</p>
            <h2 id="add-profile-title" className="font-display text-xl font-semibold text-[#111C18]">
              Add Teen or Parent Profile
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
            <span className="text-xs font-medium text-[#111C18]">Full Name</span>
            <input
              type="text"
              required
              maxLength={100}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Maia Rangi"
              className="w-full px-3.5 py-2.5 text-sm bg-[#F7F8F7] border border-[#D4DDD8] rounded-lg focus:outline-none focus:border-[#0E6B4E]"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#111C18]">Role</span>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full px-3 py-2 text-sm bg-[#F7F8F7] border border-[#D4DDD8] rounded-lg focus:outline-none focus:border-[#0E6B4E]"
              >
                {USER_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#111C18]">Year Level</span>
              <select
                value={yearLevel}
                onChange={(e) => setYearLevel(e.target.value as YearLevel)}
                className="w-full px-3 py-2 text-sm bg-[#F7F8F7] border border-[#D4DDD8] rounded-lg focus:outline-none focus:border-[#0E6B4E]"
              >
                {YEAR_LEVELS.map((yl) => (
                  <option key={yl} value={yl}>
                    {yl}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#111C18]">
                Date of Birth <span className="text-[#6B7C74]">(optional)</span>
              </span>
              <input
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F7F8F7] border border-[#D4DDD8] rounded-lg focus:outline-none focus:border-[#0E6B4E]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#111C18]">Daily Goal (hrs)</span>
              <input
                type="number"
                min={0.5}
                max={12}
                step={0.5}
                required
                value={dailyGoalHours}
                onChange={(e) => setDailyGoalHours(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#F7F8F7] border border-[#D4DDD8] rounded-lg focus:outline-none focus:border-[#0E6B4E]"
              />
            </label>
          </div>

          {error && (
            <p role="alert" className="text-sm text-[#B91C1C]">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#4A5A53] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-semibold text-white bg-[#0E6B4E] hover:bg-[#09523B] disabled:opacity-60 rounded-xl cursor-pointer"
            >
              {saving ? 'Adding...' : 'Add Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
