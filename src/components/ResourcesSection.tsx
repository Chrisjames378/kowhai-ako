import {
  BookOpen,
  ExternalLink,
  FileText,
  Globe,
  PlayCircle,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { NZ_CURRICULUM_MODULES } from '../data/nzCurriculum';
import { isValidHttpUrl } from '../lib/firestoreService';
import type {
  CurriculumModule,
  NZSubject,
  ResourceType,
  StudyResource,
} from '../types/homeschool';
import { NZ_SUBJECTS, RESOURCE_TYPES } from '../types/homeschool';

interface ResourcesSectionProps {
  resources: StudyResource[];
  canManage: boolean;
  initialModuleFilter?: string;
  onCreateResource: (payload: {
    module: CurriculumModule;
    title: string;
    resourceType: ResourceType;
    url: string;
    notes: string;
  }) => Promise<void>;
  onDeleteResource: (resourceId: string) => Promise<void>;
  compact?: boolean;
}

function ResourceTypeIcon({ type }: { type: ResourceType }) {
  if (type === 'PDF Notes') return <FileText className="w-4 h-4 text-[#0E6B4E]" />;
  if (type === 'Video Tutorial') return <PlayCircle className="w-4 h-4 text-[#0E6B4E]" />;
  return <Globe className="w-4 h-4 text-[#0E6B4E]" />;
}

export function ResourcesSection({
  resources,
  canManage,
  initialModuleFilter = 'ALL',
  onCreateResource,
  onDeleteResource,
  compact = false,
}: ResourcesSectionProps) {
  const [subjectFilter, setSubjectFilter] = useState<'All' | NZSubject>('All');
  const [moduleFilter, setModuleFilter] = useState<string>(initialModuleFilter);
  const [showAddForm, setShowAddForm] = useState(false);

  const [selectedModId, setSelectedModId] = useState<string>(
    initialModuleFilter !== 'ALL' ? initialModuleFilter : NZ_CURRICULUM_MODULES[0].id
  );
  const [title, setTitle] = useState('');
  const [resourceType, setResourceType] = useState<ResourceType>('Web Link');
  const [url, setUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredResources = useMemo(() => {
    return resources.filter((r) => {
      if (subjectFilter !== 'All' && r.subject !== subjectFilter) return false;
      if (moduleFilter !== 'ALL' && r.moduleId !== moduleFilter) return false;
      return true;
    });
  }, [resources, subjectFilter, moduleFilter]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const mod = NZ_CURRICULUM_MODULES.find((m) => m.id === selectedModId);
    if (!mod) {
      setError('Please select a curriculum module.');
      return;
    }
    if (!title.trim()) {
      setError('Please enter a title for this study material.');
      return;
    }
    if (!isValidHttpUrl(url)) {
      setError('URL must start with http:// or https:// and be at least 10 characters.');
      return;
    }

    setSaving(true);
    try {
      await onCreateResource({
        module: mod,
        title,
        resourceType,
        url,
        notes,
      });
      setTitle('');
      setUrl('');
      setNotes('');
      setShowAddForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save study resource.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      await onDeleteResource(id);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="bg-white border border-[#E2E8E5] rounded-2xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#111C18]">
            Study Resources &amp; Materials
          </h2>
          <p className="text-xs text-[#4A5A53] mt-0.5">
            {canManage
              ? 'Link external websites, PDF notes, and video tutorials directly to curriculum modules for your teens.'
              : 'External readings, PDF study notes, and video tutorials linked by your whānau parent.'}
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={() => {
              setShowAddForm((v) => !v);
              setError(null);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0E6B4E] hover:bg-[#09523B] rounded-lg transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
          >
            {showAddForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            <span>{showAddForm ? 'Close Form' : 'Link Study Resource'}</span>
          </button>
        )}
      </div>

      {canManage && showAddForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-[#F7F8F7] border border-[#E2E8E5] rounded-xl p-5 space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#111C18]">Curriculum Module</span>
              <select
                value={selectedModId}
                onChange={(e) => setSelectedModId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-[#D4DDD8] rounded-lg focus:outline-none focus:border-[#0E6B4E]"
              >
                {NZ_CURRICULUM_MODULES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.subject} — {m.title}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#111C18]">Material Type</span>
              <select
                value={resourceType}
                onChange={(e) => setResourceType(e.target.value as ResourceType)}
                className="w-full px-3 py-2 text-xs bg-white border border-[#D4DDD8] rounded-lg focus:outline-none focus:border-[#0E6B4E]"
              >
                {RESOURCE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#111C18]">Resource Title</span>
              <input
                type="text"
                required
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Te Ara — Signing of Te Tiriti o Waitangi"
                className="w-full px-3 py-2 text-xs bg-white border border-[#D4DDD8] rounded-lg focus:outline-none focus:border-[#0E6B4E]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#111C18]">External URL (https://)</span>
              <input
                type="url"
                required
                maxLength={600}
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://teara.govt.nz/..."
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-[#D4DDD8] rounded-lg focus:outline-none focus:border-[#0E6B4E]"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#111C18]">
              Study Guidance Notes <span className="text-[#6B7C74]">(optional)</span>
            </span>
            <textarea
              rows={2}
              maxLength={600}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Guidance on chapters to focus on, questions to answer, or PDF page numbers..."
              className="w-full px-3 py-2 text-xs bg-white border border-[#D4DDD8] rounded-lg focus:outline-none focus:border-[#0E6B4E]"
            />
          </label>

          {error && (
            <p role="alert" className="text-xs text-[#B91C1C]">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3.5 py-2 text-xs font-medium text-[#4A5A53] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0E6B4E] hover:bg-[#09523B] disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Resource'}
            </button>
          </div>
        </form>
      )}

      {/* Filter Controls */}
      {!compact && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EEF2F0] rounded-xl w-fit">
            {(['All', ...NZ_SUBJECTS] as const).map((subj) => {
              const active = subjectFilter === subj;
              return (
                <button
                  key={subj}
                  type="button"
                  onClick={() => {
                    setSubjectFilter(subj);
                    setModuleFilter('ALL');
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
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

          <select
            aria-label="Filter resources by module"
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-[#F7F8F7] border border-[#D4DDD8] rounded-lg focus:outline-none focus:border-[#0E6B4E] max-w-xs"
          >
            <option value="ALL">All Curriculum Modules</option>
            {NZ_CURRICULUM_MODULES.filter(
              (m) => subjectFilter === 'All' || m.subject === subjectFilter
            ).map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Resources List */}
      {filteredResources.length === 0 ? (
        <div className="py-8 px-4 text-center border border-dashed border-[#D4DDD8] rounded-xl space-y-1.5">
          <BookOpen className="w-5 h-5 text-[#5B6B64] mx-auto" />
          <p className="text-sm font-medium text-[#111C18]">
            No study resources linked for this filter yet
          </p>
          <p className="text-xs text-[#4A5A53]">
            {canManage
              ? 'Use "Link Study Resource" above to attach URLs, PDF notes, or video tutorials to a module.'
              : 'Ask your parent to link external notes, PDFs, or videos to your active modules.'}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#E2E8E5]">
          {filteredResources.map((res) => (
            <div
              key={res.id}
              className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-[#EEF2F0] flex items-center justify-center shrink-0 mt-0.5">
                  <ResourceTypeIcon type={res.resourceType} />
                </div>
                <div className="min-w-0 space-y-1">
                  <p className="text-xs text-[#5B6B64]">
                    {res.resourceType} · {res.subject} · {res.moduleTitle}
                  </p>
                  <p className="text-sm font-semibold text-[#111C18] break-words">
                    {res.title}
                  </p>
                  {res.notes && (
                    <p className="text-xs text-[#4A5A53] leading-relaxed">{res.notes}</p>
                  )}
                  <p className="text-[11px] text-[#5B6B64]">
                    Added by {res.addedByName}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
                <a
                  href={isValidHttpUrl(res.url) ? res.url : '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#111C18] bg-[#EEF2F0] hover:bg-[#E2E8E5] rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>Open Material</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                {canManage && (
                  <button
                    type="button"
                    onClick={() => handleDelete(res.id)}
                    disabled={deletingId === res.id}
                    aria-label={`Remove ${res.title}`}
                    className="p-2 text-[#5B6B64] hover:text-[#B91C1C] hover:bg-[#FEF2F2] rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
