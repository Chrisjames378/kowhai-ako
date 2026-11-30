import { Pause, Play, CheckCircle2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { NZ_CURRICULUM_MODULES } from '../data/nzCurriculum';
import type { CurriculumModule } from '../types/homeschool';

interface StudyTimerCardProps {
  selectedModuleId: string;
  onSelectModule: (moduleId: string) => void;
  onFinishSession: (minutes: number, module: CurriculumModule) => void;
  autoStartSignal?: number;
}

export function StudyTimerCard({
  selectedModuleId,
  onSelectModule,
  onFinishSession,
  autoStartSignal,
}: StudyTimerCardProps) {
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const intervalRef = useRef<number | null>(null);

  const selectedModule =
    NZ_CURRICULUM_MODULES.find((m) => m.id === selectedModuleId) || NZ_CURRICULUM_MODULES[0];

  useEffect(() => {
    if (autoStartSignal && autoStartSignal > 0) {
      setRunning(true);
    }
  }, [autoStartSignal]);

  useEffect(() => {
    if (running) {
      intervalRef.current = window.setInterval(() => {
        setSeconds((prev) => prev + 1);
      }, 1000);
    } else if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    return () => {
      if (intervalRef.current !== null) {
        window.clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [running]);

  const hrs = String(Math.floor(seconds / 3600)).padStart(2, '0');
  const mins = String(Math.floor((seconds % 3600) / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');

  function handleLogAndFinish() {
    setRunning(false);
    const totalMinutes = Math.max(1, Math.round(seconds / 60));
    onFinishSession(totalMinutes, selectedModule);
    setSeconds(0);
  }

  return (
    <section
      aria-label="Live Study Session Timer"
      className="bg-[#0F172A] text-[#F8FAFC] rounded-2xl p-6 sm:p-7 space-y-5"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-medium text-[#38BDF8]">
          Active Study Session
        </span>
        <span className="text-xs text-[#94A3B8]">
          {running ? 'Recording' : seconds > 0 ? 'Paused' : 'Ready'}
        </span>
      </div>

      <label className="block space-y-1.5">
        <span className="text-xs text-[#94A3B8]">Current Curriculum Module</span>
        <select
          value={selectedModule.id}
          onChange={(e) => onSelectModule(e.target.value)}
          className="w-full px-3 py-2 text-xs font-medium bg-[#1E293B] text-[#F8FAFC] border border-[#334155] rounded-lg focus:outline-none focus:border-[#38BDF8]"
        >
          {NZ_CURRICULUM_MODULES.map((m) => (
            <option key={m.id} value={m.id}>
              {m.subject} — {m.title}
            </option>
          ))}
        </select>
      </label>

      <div
        id="timer-display"
        className="font-mono text-4xl sm:text-[2.75rem] font-semibold tracking-tight tabular-nums text-center py-2 text-white"
      >
        {hrs}:{mins}:{secs}
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={() => setRunning(true)}
          disabled={running}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-white bg-[#10B981] hover:bg-[#059669] disabled:opacity-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
        >
          <Play className="w-3.5 h-3.5" />
          <span>Start</span>
        </button>

        <button
          type="button"
          onClick={() => setRunning(false)}
          disabled={!running}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-white bg-[#D97706] hover:bg-[#B45309] disabled:opacity-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
        >
          <Pause className="w-3.5 h-3.5" />
          <span>Pause</span>
        </button>

        <button
          type="button"
          onClick={handleLogAndFinish}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Log & Finish</span>
        </button>
      </div>
    </section>
  );
}
