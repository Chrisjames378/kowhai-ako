import { Download, Printer } from 'lucide-react';
import { useState } from 'react';
import type { FamilyProfile, StudyLog } from '../types/homeschool';
import { NZ_SUBJECTS } from '../types/homeschool';

interface MoeReportViewProps {
  familyId: string;
  familyName: string;
  activeProfile: FamilyProfile;
  logs: StudyLog[];
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function MoeReportView({
  familyId,
  familyName,
  activeProfile,
  logs,
}: MoeReportViewProps) {
  const [onlyVerified, setOnlyVerified] = useState(false);

  const profileLogs = logs
    .filter((l) => l.studentProfileId === activeProfile.id)
    .filter((l) => (onlyVerified ? l.status === 'Parent Verified' : true))
    .sort((a, b) => a.date.localeCompare(b.date));

  const totalMinutes = profileLogs.reduce((acc, l) => acc + l.durationMinutes, 0);
  const totalHours = (totalMinutes / 60).toFixed(1);
  const verifiedHours = (
    profileLogs
      .filter((l) => l.status === 'Parent Verified')
      .reduce((acc, l) => acc + l.durationMinutes, 0) / 60
  ).toFixed(1);

  const subjectSummary = NZ_SUBJECTS.map((subj) => {
    const mins = profileLogs
      .filter((l) => l.subject === subj)
      .reduce((acc, l) => acc + l.durationMinutes, 0);
    return {
      subject: subj,
      sessions: profileLogs.filter((l) => l.subject === subj).length,
      hours: (mins / 60).toFixed(1),
    };
  });

  function handleDownloadHtml() {
    const rowsHtml = profileLogs
      .map(
        (l) => `
      <tr>
        <td>${escapeHtml(l.date)}</td>
        <td>${escapeHtml(l.subject)}</td>
        <td>${escapeHtml(l.moduleTitle)}</td>
        <td style="text-align:right;font-variant-numeric:tabular-nums;">${l.durationMinutes} min</td>
        <td>${escapeHtml(l.reflectionNotes || '—')}</td>
        <td>${escapeHtml(l.status)}</td>
      </tr>`
      )
      .join('');

    const html = `<!doctype html>
<html lang="en-NZ">
<head>
  <meta charset="utf-8" />
  <title>NZ Home Education Regularity & Progress Summary - ${escapeHtml(activeProfile.fullName)}</title>
  <style>
    body { font-family: Arial, sans-serif; color: #1e293b; padding: 40px; line-height: 1.5; max-width: 960px; margin: 0 auto; }
    h1 { color: #0f172a; border-bottom: 2px solid #0e6b4e; padding-bottom: 8px; font-size: 22px; }
    .meta { background: #f1f5f9; padding: 16px; border-radius: 8px; margin-bottom: 24px; font-size: 14px; }
    table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 13px; }
    th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; vertical-align: top; }
    th { background: #f8fafc; font-weight: 600; }
  </style>
</head>
<body>
  <h1>NZ Home Education Regularity &amp; Progress Summary</h1>
  <div class="meta">
    <div><strong>Student Name:</strong> ${escapeHtml(activeProfile.fullName)} (${escapeHtml(activeProfile.yearLevel)})</div>
    <div><strong>Whānau / Family ID:</strong> ${escapeHtml(familyName)} (${escapeHtml(familyId)})</div>
    ${activeProfile.dateOfBirth ? `<div><strong>Date of Birth:</strong> ${escapeHtml(activeProfile.dateOfBirth)}</div>` : ''}
    <div><strong>Total Logged Hours:</strong> ${totalHours} hrs (Parent Verified: ${verifiedHours} hrs)</div>
    <div><strong>Generated:</strong> ${new Date().toLocaleDateString('en-NZ')}</div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Date</th>
        <th>Subject</th>
        <th>Curriculum Module</th>
        <th>Duration</th>
        <th>Reflection &amp; Evidence Summary</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `MoE_Summary_${activeProfile.fullName.replace(/\s+/g, '_')}.html`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function handleDownloadCsv() {
    const header = 'date,student,year_level,subject,module,duration_minutes,status,reflection_notes';
    const rows = profileLogs.map((l) =>
      [
        l.date,
        `"${l.studentName.replace(/"/g, '""')}"`,
        `"${activeProfile.yearLevel}"`,
        `"${l.subject}"`,
        `"${l.moduleTitle.replace(/"/g, '""')}"`,
        l.durationMinutes,
        `"${l.status}"`,
        `"${(l.reflectionNotes || '').replace(/"/g, '""')}"`,
      ].join(',')
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Study_Logs_${activeProfile.fullName.replace(/\s+/g, '_')}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="max-w-[1040px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Action Bar (hidden when printing) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#0E6B4E]">Ministry of Education Documentation</p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#111C18] mt-1">
            MoE Regularity & Progress Summary
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#111C18] bg-white border border-[#D4DDD8] rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={onlyVerified}
              onChange={(e) => setOnlyVerified(e.target.checked)}
              className="accent-[#0E6B4E]"
            />
            <span>Verified Logs Only</span>
          </label>

          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#111C18] bg-white border border-[#D4DDD8] hover:bg-[#EEF2F0] rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadHtml}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#111C18] bg-white border border-[#D4DDD8] hover:bg-[#EEF2F0] rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download HTML</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0E6B4E] hover:bg-[#09523B] rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </div>

      {/* Formal Printable Summary Document */}
      <article className="print-only-container bg-white border border-[#E2E8E5] rounded-2xl p-8 sm:p-10 space-y-8">
        <header className="border-b-2 border-[#0E6B4E] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-[#0E6B4E]">
              Aotearoa New Zealand Home Education Record
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#111C18]">
              NZ Home Education Regularity & Progress Summary
            </h2>
          </div>
          <p className="text-xs font-mono text-[#5B6B64] tabular-nums">
            Generated {new Date().toLocaleDateString('en-NZ')}
          </p>
        </header>

        <section className="bg-[#F7F8F7] border border-[#E2E8E5] rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
          <div>
            <p className="text-xs text-[#5B6B64]">Student Name</p>
            <p className="font-semibold text-[#111C18]">{activeProfile.fullName}</p>
            <p className="text-xs text-[#4A5A53]">{activeProfile.yearLevel}</p>
          </div>
          <div>
            <p className="text-xs text-[#5B6B64]">Whānau & Family Code</p>
            <p className="font-semibold text-[#111C18]">{familyName}</p>
            <p className="text-xs font-mono text-[#4A5A53]">{familyId}</p>
          </div>
          <div>
            <p className="text-xs text-[#5B6B64]">Total Logged Hours</p>
            <p className="font-mono text-lg font-semibold text-[#111C18] tabular-nums">
              {totalHours} hrs
            </p>
          </div>
          <div>
            <p className="text-xs text-[#5B6B64]">Parent Verified Hours</p>
            <p className="font-mono text-lg font-semibold text-[#0E6B4E] tabular-nums">
              {verifiedHours} hrs
            </p>
          </div>
        </section>

        {/* Subject Balance Summary */}
        <section className="space-y-3">
          <h3 className="text-sm font-semibold text-[#111C18]">
            Curriculum Coverage by Learning Area
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-[#F7F8F7] text-[#4A5A53]">
                  <th className="border border-[#E2E8E5] px-3 py-2 text-left font-medium">
                    NZ Learning Area
                  </th>
                  <th className="border border-[#E2E8E5] px-3 py-2 text-right font-medium">
                    Sessions
                  </th>
                  <th className="border border-[#E2E8E5] px-3 py-2 text-right font-medium">
                    Logged Hours
                  </th>
                </tr>
              </thead>
              <tbody>
                {subjectSummary.map((row) => (
                  <tr key={row.subject}>
                    <td className="border border-[#E2E8E5] px-3 py-2 font-medium text-[#111C18]">
                      {row.subject}
                    </td>
                    <td className="border border-[#E2E8E5] px-3 py-2 text-right font-mono tabular-nums text-[#4A5A53]">
                      {row.sessions}
                    </td>
                    <td className="border border-[#E2E8E5] px-3 py-2 text-right font-mono tabular-nums text-[#111C18]">
                      {row.hours} hrs
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Chronological Log Table */}
        <section className="space-y-3">
          <h3 className="text-sm font-semibold text-[#111C18]">
            Chronological Study Evidence & Regularity Log
          </h3>
          {profileLogs.length === 0 ? (
            <p className="text-xs text-[#5B6B64] py-6 text-center border border-dashed border-[#D4DDD8] rounded-xl">
              No study logs recorded yet for this learner.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F7F8F7] text-[#4A5A53]">
                    <th className="border border-[#E2E8E5] px-3 py-2 text-left font-medium">Date</th>
                    <th className="border border-[#E2E8E5] px-3 py-2 text-left font-medium">
                      Subject
                    </th>
                    <th className="border border-[#E2E8E5] px-3 py-2 text-left font-medium">
                      Curriculum Module
                    </th>
                    <th className="border border-[#E2E8E5] px-3 py-2 text-right font-medium">
                      Duration
                    </th>
                    <th className="border border-[#E2E8E5] px-3 py-2 text-left font-medium">
                      Reflection &amp; Evidence
                    </th>
                    <th className="border border-[#E2E8E5] px-3 py-2 text-left font-medium">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {profileLogs.map((l) => (
                    <tr key={l.id}>
                      <td className="border border-[#E2E8E5] px-3 py-2 font-mono tabular-nums whitespace-nowrap text-[#111C18]">
                        {l.date}
                      </td>
                      <td className="border border-[#E2E8E5] px-3 py-2 whitespace-nowrap text-[#4A5A53]">
                        {l.subject}
                      </td>
                      <td className="border border-[#E2E8E5] px-3 py-2 font-medium text-[#111C18]">
                        {l.moduleTitle}
                      </td>
                      <td className="border border-[#E2E8E5] px-3 py-2 text-right font-mono tabular-nums whitespace-nowrap text-[#111C18]">
                        {l.durationMinutes} min
                      </td>
                      <td className="border border-[#E2E8E5] px-3 py-2 text-[#4A5A53]">
                        {l.reflectionNotes || '—'}
                        {l.evidenceFiles.length > 0 ? ` (${l.evidenceFiles.join(', ')})` : ''}
                      </td>
                      <td className="border border-[#E2E8E5] px-3 py-2 whitespace-nowrap text-[#111C18]">
                        {l.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </article>
    </main>
  );
}
