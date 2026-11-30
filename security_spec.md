# Security Specification — Kōwhai Ako (Aotearoa NZ Homeschool)

## 1. Data Invariants
1. **Owner-Only PII**: `/users/{userId}` contains user email and DOB and is readable/writable strictly by `request.auth.uid == userId`.
2. **Family Scoped Access**: All `/families/{familyId}/profiles/{profileId}`, `/studyLogs/{logId}`, `/tutorSessions/{sessionId}`, and `/tutorSessions/{sessionId}/messages/{messageId}` documents are strictly gated to users whose `request.auth.uid` is present in the bounded `memberUids` array (`size() >= 1 && size() <= 10`).
3. **Referential Existence**: Creating a `FamilyProfile`, `StudyLog`, or `TutorSession` requires `exists(/databases/$(database)/documents/families/$(incoming().familyId))`. Creating an `AIMessage` requires `get()` on the parent `/tutorSessions/{sessionId}` confirming `request.auth.uid in parent.memberUids`.
4. **Immutable Ownership & Timestamps**: `ownerUid`, `familyId`, `createdAt`, `id` cannot be mutated after creation. `createdAt == request.time` on create; `updatedAt == request.time` on update.
5. **Terminal State Lock on Verified Logs**: Once a `StudyLog` reaches `status == 'Parent Verified'`, it becomes an immutable MoE record and cannot be edited or deleted.
6. **Zero List-Query Lookups**: All `allow list` rules evaluate solely `request.auth.uid in resource.data.memberUids` with zero `get()` or `exists()` calls.
7. **Verified Achievement Unlocking**: Creating an `EarnedAchievement` document requires `get()` on `unlockedByLogId` confirming `status == 'Parent Verified'`.
8. **Safe StudyResource URLs**: External resources under `/families/{familyId}/resources/{resourceId}` strictly validate `^https?://.+$` to block unsafe URI schemes (`javascript:`, `data:`).

## 2. Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read on `/users/u1`**: `auth = null` -> DENIED.
2. **Cross-user PII read on `/users/u2`**: `auth.uid = 'u1'` reading `/users/u2` -> DENIED.
3. **Shadow field on `/users/u1` create**: adding `isAdmin: true` -> DENIED (`keys().hasOnly(...)`).
4. **UID spoofing on `/studyLogs/log1` create**: `ownerUid: 'victim_uid'` when `auth.uid = 'attacker'` -> DENIED.
5. **Orphaned StudyLog**: `familyId: 'nonexistent_family'` -> DENIED (`exists()` check).
6. **Client timestamp forgery**: `createdAt: '2020-01-01T00:00:00Z'` instead of `request.time` -> DENIED.
7. **ID poisoning**: document ID `a`.repeat(200) or `'bad/id$!'` -> DENIED (`isValidId()`).
8. **Value poisoning on reflectionNotes**: 10,000-char string (> 3000 limit) -> DENIED.
9. **Unbounded array**: `evidenceFiles` with 15 items (> 10 limit) or non-string first element -> DENIED.
10. **Blanket list query on `/studyLogs`**: querying without `where('memberUids', 'array-contains', uid)` -> DENIED.
11. **Mutating a locked `'Parent Verified'` StudyLog**: attempting to change `durationMinutes` after verification -> DENIED.
12. **Unverified email write**: `auth.token.email_verified = false` -> DENIED.
