import { Check, Pencil, Target } from 'lucide-react';
import { useEffect, useState } from 'react';
import { clampDailyGoalHours } from '../lib/firestoreService';

interface DailyGoalRingProps {
  learnerName: string;
  todayMinutes: number;
  goalHours: number;
  canEditGoal: boolean;
  onSaveGoal: (hours: number) => Promise<void>;
}

export function getLocalTodayDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function DailyGoalRing({
  learnerName,
  todayMinutes,
  goalHours,
  canEditGoal,
  onSaveGoal,
}: DailyGoalRingProps) {
  const [editing, setEditing] = useState(false);
  const [draftGoal, setDraftGoal] = useState<number>(clampDailyGoalHours(goalHours));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraftGoal(clampDailyGoalHours(goalHours));
  }, [goalHours]);

  const safeGoal = clampDailyGoalHours(goalHours);
  const todayHours = todayMinutes / 60;
  const pct = Math.min(100, Math.round((todayHours / safeGoal) * 100));
  const remainingHours = Math.max(0, safeGoal - todayHours);

  // SVG Ring Math
  const size = 104;
  const strokeWidth = 9;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - pct / 100);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveGoal(clampDailyGoalHours(draftGoal));
      setEditing(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="bg-white border border-[#E2E8E5] rounded-2xl p-6 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Target className="w-4 h-4 text-[#0E6B4E]" />
          <h2 className="font-display text-base font-semibold text-[#111C18]">
            Daily Study Goal
          </h2>
        </div>

        {canEditGoal && !editing && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#0E6B4E] hover:underline cursor-pointer"
          >
            <Pencil className="w-3 h-3" />
            <span>Edit Goal</span>
          </button>
        )}
      </div>

      <div className="flex items-center gap-5">
        <div className="relative w-[104px] h-[104px] shrink-0">
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            role="img"
            aria-label={`${pct}% of daily study goal completed`}
            className="-rotate-90"
          >
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="#EEF2F0"
              strokeWidth={strokeWidth}
            />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={pct >= 100 ? '#0E6B4E' : '#0E6B4E'}
              strokeWidth={strokeWidth}
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              strokeLinecap="round"
              className="transition-all duration-500 ease-out"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-mono text-xl font-semibold text-[#111C18] tabular-nums leading-none">
              {pct}%
            </span>
            <span className="text-[11px] text-[#5B6B64] mt-1">today</span>
          </div>
        </div>

        <div className="min-w-0 space-y-1.5">
          <p className="text-xs text-[#5B6B64] truncate">{learnerName}</p>
          <p className="font-mono text-lg font-semibold text-[#111C18] tabular-nums">
            {todayHours.toFixed(1)} / {safeGoal.toFixed(1)} hrs
          </p>
          <p className="text-xs text-[#4A5A53]">
            {pct >= 100
              ? 'Daily target achieved — ka pai!'
              : `${remainingHours.toFixed(1)} hrs left to reach today's target`}
          </p>
        </div>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="pt-3 border-t border-[#E2E8E5] space-y-3"
        >
          <div className="flex items-end gap-2.5">
            <label className="flex-1 block space-y-1">
              <span className="text-xs font-medium text-[#111C18]">
                Target Hours / Day (0.5–12)
              </span>
              <input
                type="number"
                min={0.5}
                max={12}
                step={0.5}
                required
                value={draftGoal}
                onChange={(e) => setDraftGoal(Number(e.target.value))}
                className="w-full px-3 py-1.5 text-sm font-mono tabular-nums bg-[#F7F8F7] border border-[#D4DDD8] rounded-lg focus:outline-none focus:border-[#0E6B4E]"
              />
            </label>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-white bg-[#0E6B4E] hover:bg-[#09523B] disabled:opacity-60 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDraftGoal(safeGoal);
                setEditing(false);
              }}
              className="px-2.5 py-2 text-xs font-medium text-[#4A5A53] hover:text-[#111C18] cursor-pointer"
            >
              Cancel
            </button>
          </div>
          <div className="flex items-center gap-1.5 text-[11px]">
            <span className="text-[#5B6B64]">Presets:</span>
            {[2, 3, 4, 5].map((hrs) => (
              <button
                key={hrs}
                type="button"
                onClick={() => setDraftGoal(hrs)}
                className={`px-2 py-0.5 rounded font-mono tabular-nums cursor-pointer ${
                  draftGoal === hrs
                    ? 'bg-[#0E6B4E] text-white'
                    : 'bg-[#EEF2F0] text-[#4A5A53] hover:text-[#111C18]'
                }`}
              >
                {hrs}h
              </button>
            ))}
          </div>
        </form>
      )}
    </section>
  );
}
