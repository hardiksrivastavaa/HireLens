import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  EXPERIENCE_FIT_LABELS,
  QUALIFICATION_FIT_LABELS,
  formatDate,
  formatExperienceRange,
  formatYears,
  orDash,
} from './format.js';

const MARGIN = 14;
const BRAND = [37, 99, 235];

/** Builds and downloads a PDF report for one comparison. */
export function downloadReport(comparison) {
  const { jd, candidate, result } = comparison;
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const textWidth = pageWidth - MARGIN * 2;

  doc.setFontSize(18).setTextColor(...BRAND).text('HireLens Match Report', MARGIN, 20);
  doc.setFontSize(10).setTextColor(100).text(formatDate(comparison.createdAt), MARGIN, 27);

  doc.setFontSize(14).setTextColor(20).text(`Match Score: ${result.score} / 100 · ${result.verdict}`, MARGIN, 40);
  doc
    .setFontSize(10)
    .text(
      `Skills ${result.skillScore} · Experience ${result.experienceScore} · Qualification ${result.qualificationScore}`,
      MARGIN,
      47,
    );

  autoTable(doc, {
    startY: 54,
    head: [['Candidate', '', 'Job Description', '']],
    body: [
      ['Name', orDash(candidate.name), 'Title', orDash(jd.title)],
      ['Email', orDash(candidate.email), 'Company', orDash(jd.company)],
      ['Phone', orDash(candidate.phone), 'Experience', formatExperienceRange(jd.experienceMin, jd.experienceMax)],
      ['Current role', orDash(candidate.currentRole), 'Qualification', orDash(jd.qualification)],
      ['Experience', formatYears(candidate.totalExperienceYears), 'Experience fit', EXPERIENCE_FIT_LABELS[result.experienceFit]],
      ['Qualification', orDash(candidate.qualification), 'Qualification fit', QUALIFICATION_FIT_LABELS[result.qualificationFit]],
    ],
    headStyles: { fillColor: BRAND },
    styles: { fontSize: 9 },
    columnStyles: { 0: { fontStyle: 'bold' }, 2: { fontStyle: 'bold' } },
  });

  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 8,
    head: [['Skill', 'Type', 'Status', 'Evidence']],
    body: result.skills.map((s) => [s.skill, s.type, s.status, s.evidence || '—']),
    headStyles: { fillColor: BRAND },
    styles: { fontSize: 9 },
    columnStyles: { 3: { cellWidth: 90 } },
  });

  let y = doc.lastAutoTable.finalY + 10;
  const writeBlock = (title, lines) => {
    if (y > 260) {
      doc.addPage();
      y = 20;
    }
    doc.setFontSize(12).setTextColor(20).text(title, MARGIN, y);
    y += 6;
    doc.setFontSize(10).setTextColor(60);
    for (const line of lines) {
      const wrapped = doc.splitTextToSize(line, textWidth);
      doc.text(wrapped, MARGIN, y);
      y += wrapped.length * 5 + 1;
    }
    y += 4;
  };

  writeBlock('Summary', [result.summary || '—']);
  if (result.suggestions.length) writeBlock('Suggestions', result.suggestions.map((s) => `• ${s}`));

  const name = (candidate.name || 'candidate').replace(/[^a-z0-9]+/gi, '-').toLowerCase();
  doc.save(`hirelens-${name}-${result.score}.pdf`);
}
