import { useState } from 'react';
import { completeWhanauOnboarding, normalizeFamilyCode } from '../lib/firestoreService';
import type { Family, FamilyProfile, UserAccount, UserRole, YearLevel } from '../types/homeschool';
import { USER_ROLES, YEAR_LEVELS } from '../types/homeschool';

interface WhanauOnboardingProps {
  uid: string;
  email: string;
  displayName: string;
  onComplete: (result: { account: UserAccount; family: Family; profile: FamilyProfile }) => void;
}

function suggestFamilyCode(name: string): string {
  const base = (name.split(' ')[0] || 'WHANAU')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 10);
  const suffix = Math.floor(100 + Math.random() * 900);
  return `${base || 'WHANAU'}-${suffix}`;
}

export function WhanauOnboarding({ uid, email, displayName, onComplete }: WhanauOnboardingProps) {
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const [fullName, setFullName] = useState(displayName || '');
  const [role, setRole] = useState<UserRole>('Parent');
  const [yearLevel, setYearLevel] = useState<YearLevel>('Year 10');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [familyName, setFamilyName] = useState(
    displayName ? `${displayName.split(' ')[0]}'s Whānau` : 'Aotearoa Whānau'
  );
  const [familyId, setFamilyId] = useState(() => suggestFamilyCode(displayName || 'WHANAU'));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const result = await completeWhanauOnboarding({
        uid,
        email,
        fullName,
        role,
        yearLevel,
        dateOfBirth,
        mode,
        familyId: normalizeFamilyCode(familyId),
        familyName,
      });
      onComplete(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save whānau setup.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
      <div className="bg-white border border-[#E2E8E5] rounded-2xl p-8 space-y-6">
        <div>
          <p className="text-xs font-medium text-[#0E6B4E]">Kia ora · Whānau Setup</p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#111C18] mt-1">
            Set up your Aotearoa homeschool space
          </h1>
          <p className="text-sm text-[#4A5A53] mt-2">
            Create a new Whānau code for your household or join an existing Whānau using a code
            shared by your parent.
          </p>
        </div>

        {/* Mode Segmented Control */}
        <div className="inline-flex p-1 bg-[#EEF2F0] rounded-lg gap-1">
          <button
            type="button"
            onClick={() => setMode('create')}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'create'
                ? 'bg-white text-[#111C18] shadow-sm'
                : 'text-[#4A5A53] hover:text-[#111C18]'
            }`}
          >
            Create New Whānau
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('join');
              setFamilyId('');
            }}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              mode === 'join'
                ? 'bg-white text-[#111C18] shadow-sm'
                : 'text-[#4A5A53] hover:text-[#111C18]'
            }`}
          >
            Join Existing Whānau
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#111C18]">Your Full Name</span>
              <input
                type="text"
                required
                maxLength={100}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Tane Rangi"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F7F8F7] border border-[#D4DDD8] rounded-lg focus:outline-none focus:border-[#0E6B4E]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#111C18]">Account Role</span>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F7F8F7] border border-[#D4DDD8] rounded-lg focus:outline-none focus:border-[#0E6B4E]"
              >
                {USER_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#111C18]">
                {role === 'Parent' ? 'Primary Learner Year Level' : 'Your Year Level'}
              </span>
              <select
                value={yearLevel}
                onChange={(e) => setYearLevel(e.target.value as YearLevel)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F7F8F7] border border-[#D4DDD8] rounded-lg focus:outline-none focus:border-[#0E6B4E]"
              >
                {YEAR_LEVELS.map((yl) => (
                  <option key={yl} value={yl}>
                    {yl}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#111C18]">
                Date of Birth <span className="text-[#6B7C74]">(optional, for MoE records)</span>
              </span>
              <input
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F7F8F7] border border-[#D4DDD8] rounded-lg focus:outline-none focus:border-[#0E6B4E]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E2E8E5]">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#111C18]">Whānau Join Code</span>
              <input
                type="text"
                required
                minLength={3}
                maxLength={64}
                value={familyId}
                onChange={(e) => setFamilyId(e.target.value.toUpperCase())}
                placeholder="e.g. KOWHAI-204"
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#F7F8F7] border border-[#D4DDD8] rounded-lg focus:outline-none focus:border-[#0E6B4E]"
              />
            </label>

            {mode === 'create' && (
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#111C18]">Whānau Display Name</span>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={familyName}
                  onChange={(e) => setFamilyName(e.target.value)}
                  placeholder="e.g. Rangi Whānau"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F7F8F7] border border-[#D4DDD8] rounded-lg focus:outline-none focus:border-[#0E6B4E]"
                />
              </label>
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

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 text-sm font-semibold text-white bg-[#0E6B4E] hover:bg-[#09523B] disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
            >
              {submitting
                ? 'Saving Whānau...'
                : mode === 'create'
                ? 'Create Whānau & Start'
                : 'Join Whānau & Start'}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
