import { BookOpen, Download, MessageSquare, Play } from 'lucide-react';
import { useEffect, useState } from 'react';
import { curriculumToCsv, NZ_CURRICULUM_MODULES } from '../data/nzCurriculum';
import type {
  CurriculumModule,
  NZSubject,
  ResourceType,
  StudyLog,
  StudyResource,
} from '../types/homeschool';
import { NZ_SUBJECTS } from '../types/homeschool';
import { ResourcesSection } from './ResourcesSection';

interface CurriculumExplorerProps {
  logs: StudyLog[];
  resources: StudyResource[];
  canManageResources: boolean;
  activeStudentId: string;
  initialSubTab?: 'modules' | 'resources';
  initialResourceModuleId?: string;
  onStartTimerForModule: (module: CurriculumModule) => void;
  onAskMentorForModule: (module: CurriculumModule) => void;
  onCreateResource: (payload: {
    module: CurriculumModule;
    title: string;
    resourceType: ResourceType;
    url: string;
    notes: string;
  }) => Promise<void>;
  onDeleteResource: (resourceId: string) => Promise<void>;
}

export function CurriculumExplorer({
  logs,
  resources,
  canManageResources,
  activeStudentId,
  initialSubTab = 'modules',
  initialResourceModuleId = 'ALL',
  onStartTimerForModule,
  onAskMentorForModule,
  onCreateResource,
  onDeleteResource,
}: CurriculumExplorerProps) {
  const [subTab, setSubTab] = useState<'modules' | 'resources'>(initialSubTab);
  const [resourceModuleFilter, setResourceModuleFilter] = useState<string>(initialResourceModuleId);
  const [selectedSubject, setSelectedSubject] = useState<'All' | NZSubject>('All');
  const [stemImgFailed, setStemImgFailed] = useState(false);
  const [humImgFailed, setHumImgFailed] = useState(false);

  useEffect(() => {
    setSubTab(initialSubTab);
    setResourceModuleFilter(initialResourceModuleId);
  }, [initialSubTab, initialResourceModuleId]);

  const filteredModules =
    selectedSubject === 'All'
      ? NZ_CURRICULUM_MODULES
      : NZ_CURRICULUM_MODULES.filter((m) => m.subject === selectedSubject);

  function getLoggedHours(moduleId: string): number {
    const mins = logs
      .filter((l) => l.studentProfileId === activeStudentId && l.moduleId === moduleId)
      .reduce((acc, l) => acc + l.durationMinutes, 0);
    return Number((mins / 60).toFixed(1));
  }

  function handleDownloadCsv() {
    const csv = curriculumToCsv();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'nz_curriculum.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#0E6B4E]">
            Te Mātaiaho Phase 4 &amp; NCEA Foundational Pathways
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#111C18] mt-1">
            Aotearoa Curriculum &amp; Study Resources
          </h1>
          <p className="text-sm text-[#4A5A53] mt-1">
            Select any module to start a timed session, chat with your AI mentor, or open parent-linked
            study materials.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
          <div className="inline-flex p-1 bg-[#EEF2F0] rounded-xl gap-1">
            <button
              type="button"
              onClick={() => setSubTab('modules')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                subTab === 'modules'
                  ? 'bg-white text-[#111C18] shadow-sm'
                  : 'text-[#4A5A53] hover:text-[#111C18]'
              }`}
            >
              Modules ({NZ_CURRICULUM_MODULES.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('resources')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                subTab === 'resources'
                  ? 'bg-white text-[#111C18] shadow-sm'
                  : 'text-[#4A5A53] hover:text-[#111C18]'
              }`}
            >
              Resources ({resources.length})
            </button>
          </div>

          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#111C18] bg-white border border-[#D4DDD8] hover:bg-[#EEF2F0] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download CSV</span>
          </button>
        </div>
      </div>

      {subTab === 'resources' ? (
        <ResourcesSection
          key={resourceModuleFilter}
          resources={resources}
          canManage={canManageResources}
          initialModuleFilter={resourceModuleFilter}
          onCreateResource={onCreateResource}
          onDeleteResource={onDeleteResource}
        />
      ) : (
        <>
          {/* Editorial Pathway Showcase Cards (2-Column) */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            <div className="bg-white border border-[#E2E8E5] rounded-2xl overflow-hidden grid grid-cols-1 sm:grid-cols-12 items-stretch">
              <div className="sm:col-span-5 min-h-[160px] bg-[#0F172A]">
                {!stemImgFailed ? (
                  <img
                    src="/src/assets/images/subject_matariki_stem_1796039097121.jpg"
                    alt="Brass navigation compass and Matariki star chart on basalt slate"
                    referrerPolicy="no-referrer"
                    onError={() => setStemImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-4 text-xs text-slate-300">
                    STEM &amp; Matariki
                  </div>
                )}
              </div>
              <div className="sm:col-span-7 p-6 flex flex-col justify-between space-y-3">
                <div>
                  <p className="text-xs text-[#5B6B64]">Maths · Science · Digital &amp; Trades</p>
                  <h2 className="font-display text-lg font-semibold text-[#111C18] mt-1">
                    STEM &amp; Applied Trades in Aotearoa
                  </h2>
                  <p className="text-xs text-[#4A5A53] leading-relaxed mt-1.5">
                    Financial literacy, Matariki navigation geometry, kaitiakitanga conservation, and
                    NZ renewable energy physics.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedSubject('Maths')}
                  className="text-xs font-semibold text-[#0E6B4E] hover:underline text-left cursor-pointer"
                >
                  Filter STEM Modules
                </button>
              </div>
            </div>

            <div className="bg-white border border-[#E2E8E5] rounded-2xl overflow-hidden grid grid-cols-1 sm:grid-cols-12 items-stretch">
              <div className="sm:col-span-5 min-h-[160px] bg-[#1F2A24]">
                {!humImgFailed ? (
                  <img
                    src="/src/assets/images/subject_aotearoa_humanities_1796039096521.jpg"
                    alt="Woven harakeke flax kete, green pounamu stone, and Aotearoa history books"
                    referrerPolicy="no-referrer"
                    onError={() => setHumImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-4 text-xs text-slate-200">
                    Aotearoa Humanities
                  </div>
                )}
              </div>
              <div className="sm:col-span-7 p-6 flex flex-col justify-between space-y-3">
                <div>
                  <p className="text-xs text-[#5B6B64]">English · Social Sciences · Te Reo Māori</p>
                  <h2 className="font-display text-lg font-semibold text-[#111C18] mt-1">
                    Aotearoa Voices, Histories &amp; Tikanga
                  </h2>
                  <p className="text-xs text-[#4A5A53] leading-relaxed mt-1.5">
                    Te Tiriti o Waitangi, New Zealand literature, multimedia community storytelling, and
                    conversational Te Reo Māori.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedSubject('Te Reo Māori')}
                  className="text-xs font-semibold text-[#0E6B4E] hover:underline text-left cursor-pointer"
                >
                  Filter Te Reo &amp; Humanities
                </button>
              </div>
            </div>
          </section>

          {/* Interactive Subject Filter Bar */}
          <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#EEF2F0] rounded-xl w-fit">
            {(['All', ...NZ_SUBJECTS] as const).map((subj) => {
              const active = selectedSubject === subj;
              return (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setSelectedSubject(subj)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-white text-[#111C18] shadow-sm'
                      : 'text-[#4A5A53] hover:text-[#111C18]'
                  }`}
                >
                  {subj}
                </button>
              );
            })}
          </div>

          {/* Module Cards Grid */}
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredModules.map((mod) => {
              const loggedHrs = getLoggedHours(mod.id);
              const pct = Math.min(100, Math.round((loggedHrs / mod.estimatedHours) * 100));
              const prereqNames = mod.prerequisites
                .map((pid) => NZ_CURRICULUM_MODULES.find((m) => m.id === pid)?.title)
                .filter(Boolean);
              const modResourceCount = resources.filter((r) => r.moduleId === mod.id).length;

              return (
                <article
                  key={mod.id}
                  className="bg-white border border-[#E2E8E5] rounded-2xl p-6 flex flex-col justify-between space-y-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-[#5B6B64]">
                        {mod.subject} · {mod.nzAlignment}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setResourceModuleFilter(mod.id);
                          setSubTab('resources');
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#0E6B4E] hover:underline cursor-pointer shrink-0"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span className="font-mono tabular-nums">{modResourceCount}</span>
                      </button>
                    </div>
                    <h3 className="text-base font-semibold text-[#111C18] leading-snug">
                      {mod.title}
                    </h3>
                    <p className="text-xs text-[#4A5A53] leading-relaxed">{mod.description}</p>
                    {prereqNames.length > 0 && (
                      <p className="text-xs text-[#5B6B64]">
                        Recommended prerequisite: {prereqNames.join(', ')}
                      </p>
                    )}
                  </div>

                  <div className="space-y-4 pt-2 border-t border-[#E2E8E5]">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#5B6B64]">Logged progress</span>
                        <span className="font-mono tabular-nums text-[#111C18] font-medium">
                          {loggedHrs} / {mod.estimatedHours} hrs
                        </span>
                      </div>
                      <div className="h-1.5 bg-[#EEF2F0] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#0E6B4E] rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => onStartTimerForModule(mod)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#0E6B4E] hover:bg-[#09523B] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Start Timer</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onAskMentorForModule(mod)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#111C18] bg-[#EEF2F0] hover:bg-[#E2E8E5] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>AI Mentor</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        </>
      )}
    </main>
  );
}
