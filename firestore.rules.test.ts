/**
 * Security Rules Verification Suite (Dirty Dozen Adversarial Payloads)
 * Intended for execution against Firebase Emulator Suite (@firebase/rules-unit-testing).
 */
export const DIRTY_DOZEN_CASES = [
  { name: 'Unauthenticated read on /users/u1', path: '/users/u1', op: 'get', auth: null, expect: 'PERMISSION_DENIED' },
  { name: 'Cross-user PII read on /users/u2', path: '/users/u2', op: 'get', auth: { uid: 'u1', email_verified: true }, expect: 'PERMISSION_DENIED' },
  { name: 'Shadow field isAdmin on /users/u1 create', path: '/users/u1', op: 'create', auth: { uid: 'u1', email_verified: true }, payload: { isAdmin: true }, expect: 'PERMISSION_DENIED' },
  { name: 'UID spoofing on /studyLogs/log1 create', path: '/studyLogs/log1', op: 'create', auth: { uid: 'attacker', email_verified: true }, payload: { ownerUid: 'victim' }, expect: 'PERMISSION_DENIED' },
  { name: 'Orphaned StudyLog referencing nonexistent family', path: '/studyLogs/log2', op: 'create', auth: { uid: 'u1', email_verified: true }, payload: { familyId: 'missing-fam' }, expect: 'PERMISSION_DENIED' },
  { name: 'Client timestamp forgery on create', path: '/studyLogs/log3', op: 'create', auth: { uid: 'u1', email_verified: true }, payload: { createdAt: '2020-01-01T00:00:00Z' }, expect: 'PERMISSION_DENIED' },
  { name: 'ID poisoning exceeding 128 chars', path: `/studyLogs/${'x'.repeat(160)}`, op: 'create', auth: { uid: 'u1', email_verified: true }, expect: 'PERMISSION_DENIED' },
  { name: 'Value poisoning reflectionNotes > 3000 chars', path: '/studyLogs/log4', op: 'create', auth: { uid: 'u1', email_verified: true }, payload: { reflectionNotes: 'a'.repeat(5000) }, expect: 'PERMISSION_DENIED' },
  { name: 'Unbounded evidenceFiles > 10 items', path: '/studyLogs/log5', op: 'create', auth: { uid: 'u1', email_verified: true }, payload: { evidenceFiles: Array(15).fill('file.pdf') }, expect: 'PERMISSION_DENIED' },
  { name: 'Blanket list query without memberUids filter', path: '/studyLogs', op: 'list', auth: { uid: 'u1', email_verified: true }, expect: 'PERMISSION_DENIED' },
  { name: 'Mutating terminal Parent Verified log', path: '/studyLogs/verified1', op: 'update', auth: { uid: 'u1', email_verified: true }, payload: { durationMinutes: 999 }, expect: 'PERMISSION_DENIED' },
  { name: 'Unverified email write attempt', path: '/users/u1', op: 'create', auth: { uid: 'u1', email_verified: false }, expect: 'PERMISSION_DENIED' },
] as const;
