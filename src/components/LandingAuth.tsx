import { ArrowRight, BookOpenCheck, Clock3, Compass, FileCheck2 } from 'lucide-react';
import { useState } from 'react';
import { NZ_CURRICULUM_MODULES } from '../data/nzCurriculum';
import { NZ_SUBJECTS } from '../types/homeschool';

interface LandingAuthProps {
  onSignIn: () => void;
  signingIn: boolean;
  authError: string | null;
}

export function LandingAuth({ onSignIn, signingIn, authError }: LandingAuthProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  return (
    <main className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-16">
      {/* 2-Column Balanced Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between bg-white border border-[#E2E8E5] rounded-2xl p-8 sm:p-10">
          <div className="space-y-5">
            <p className="text-xs font-medium text-[#0E6B4E] tracking-wide">
              Aotearoa New Zealand Home Education · Years 9–13
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold leading-[1.15] text-[#111C18] text-balance">
              Calm, structured secondary study for teens and whānau
            </h1>
            <p className="text-base text-[#4A5A53] leading-relaxed max-w-[54ch]">
              Built around Te Mātaiaho Phase 4 and NCEA foundational pathways. Track live study
              hours, learn step-by-step with a Socratic Aotearoa AI mentor, and export Ministry of
              Education regularity summaries in one click.
            </p>
          </div>

          <div className="pt-8 space-y-4">
            {authError && (
              <p
                role="alert"
                className="text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-4 py-2.5"
              >
                {authError}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onSignIn}
                disabled={signingIn}
                className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-semibold text-white bg-[#0E6B4E] hover:bg-[#09523B] disabled:opacity-60 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>{signingIn ? 'Connecting with Google...' : 'Sign in with Google'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <span className="text-xs text-[#5B6B64]">
                Shared family workspace · Free for NZ home educators
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-[#E2E8E5] bg-[#16241E] min-h-[300px] lg:min-h-[420px]">
          {!heroImgFailed ? (
            <img
              src="/src/assets/images/hero_aotearoa_study_1796039098546.jpg"
              alt="Teenager studying at a timber desk overlooking New Zealand native fern bush in morning light"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-[#E2E8E5]">
              <Compass className="w-10 h-10 text-[#6EE7B7] mb-3" />
              <p className="font-display text-xl font-medium">Aotearoa Secondary Study Desk</p>
              <p className="text-sm text-[#9FB0A8] mt-1">
                Te Mātaiaho Phase 4 & NCEA Foundational Prep
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Full-width 3-Column Feature Strip */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div id="curriculum-overview" className="bg-white border border-[#E2E8E5] rounded-xl p-6 space-y-2">
          <div className="flex items-center gap-2.5 text-[#0E6B4E]">
            <Clock3 className="w-4 h-4" />
            <h2 className="font-sans text-base font-semibold text-[#111C18]">
              Live Session Timer & Study Log
            </h2>
          </div>
          <p className="text-sm text-[#4A5A53] leading-relaxed">
            Time active learning sessions in real time, attach reflection notes and evidence links,
            and build verifiable daily study streaks.
          </p>
        </div>

        <div id="socratic-mentor" className="bg-white border border-[#E2E8E5] rounded-xl p-6 space-y-2">
          <div className="flex items-center gap-2.5 text-[#0E6B4E]">
            <BookOpenCheck className="w-4 h-4" />
            <h2 className="font-sans text-base font-semibold text-[#111C18]">
              Socratic Aotearoa AI Mentor
            </h2>
          </div>
          <p className="text-sm text-[#4A5A53] leading-relaxed">
            Guides teens ages 13+ step by step using NZ English, Te Reo Māori vocabulary, and local
            contexts without handing over quick answers.
          </p>
        </div>

        <div id="moe-compliance" className="bg-white border border-[#E2E8E5] rounded-xl p-6 space-y-2">
          <div className="flex items-center gap-2.5 text-[#0E6B4E]">
            <FileCheck2 className="w-4 h-4" />
            <h2 className="font-sans text-base font-semibold text-[#111C18]">
              Parent Verification & MoE Summary
            </h2>
          </div>
          <p className="text-sm text-[#4A5A53] leading-relaxed">
            Parents verify completed logs into locked records and generate an instant NZ Home
            Education Regularity & Progress Summary.
          </p>
        </div>
      </section>

      {/* Curriculum Snapshot */}
      <section className="border-t border-[#E2E8E5] pt-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#111C18]">
              11 Pre-Loaded Aotearoa Curriculum Modules
            </h2>
            <p className="text-sm text-[#4A5A53] mt-1">
              {NZ_SUBJECTS.join(' · ')}
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-[#5B6B64]">
            254 total guided hours
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {NZ_CURRICULUM_MODULES.slice(0, 6).map((mod) => (
            <div key={mod.id} className="bg-white border border-[#E2E8E5] rounded-xl p-5 space-y-2">
              <p className="text-xs text-[#5B6B64]">
                {mod.subject} · {mod.nzAlignment} ·{' '}
                <span className="font-mono tabular-nums">{mod.estimatedHours} hrs</span>
              </p>
              <h3 className="text-sm font-semibold text-[#111C18] leading-snug">{mod.title}</h3>
              <p className="text-xs text-[#4A5A53] leading-relaxed">{mod.description}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
