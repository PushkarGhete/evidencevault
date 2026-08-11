import PDFDocument from 'pdfkit';

const COLORS = {
  heading: '#0f1524',
  label: '#475569',
  value: '#0f172a',
  muted: '#64748b',
  rule: '#cbd5e1',
  accent: '#2563eb',
};

function ensureSpace(doc, needed = 80) {
  const bottom = doc.page.height - doc.page.margins.bottom;
  if (doc.y + needed > bottom) {
    doc.addPage();
  }
}

function sectionTitle(doc, text) {
  ensureSpace(doc, 60);
  doc.moveDown(0.5);
  doc.fillColor(COLORS.accent).fontSize(13).font('Helvetica-Bold').text(text);
  doc
    .moveTo(doc.x, doc.y + 2)
    .lineTo(doc.page.width - doc.page.margins.right, doc.y + 2)
    .strokeColor(COLORS.rule)
    .stroke();
  doc.moveDown(0.6);
  doc.fillColor(COLORS.value).font('Helvetica').fontSize(10);
}

function keyValueLine(doc, label, value) {
  ensureSpace(doc, 20);
  doc
    .font('Helvetica-Bold')
    .fillColor(COLORS.label)
    .fontSize(9.5)
    .text(`${label}: `, { continued: true })
    .font('Helvetica')
    .fillColor(COLORS.value)
    .text(value ?? '—');
}

function emptyNote(doc, text) {
  ensureSpace(doc, 20);
  doc.font('Helvetica-Oblique').fillColor(COLORS.muted).fontSize(9.5).text(text);
  doc.font('Helvetica').fillColor(COLORS.value);
}

function listItem(doc, lines) {
  ensureSpace(doc, 18 * lines.length + 10);
  for (const [label, value, opts] of lines) {
    doc
      .fontSize(9)
      .font(opts?.bold ? 'Helvetica-Bold' : 'Helvetica')
      .fillColor(opts?.color ?? COLORS.value)
      .text(label ? `${label}: ${value ?? '—'}` : (value ?? '—'));
  }
  doc.moveDown(0.4);
}

/**
 * Renders a full investigation report as a PDF, returned as a Buffer.
 * Content mirrors the JSON/CSV snapshot exactly (see reportService.js) so
 * every export format carries the same information — case details, assigned
 * investigators, evidence inventory with SHA-256 fingerprints, chain-of-
 * custody history, verification history, audit history, and security events.
 */
export function renderReportPdf(snapshot) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: 'A4', bufferPages: true });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // --- Header ---
    doc.fillColor(COLORS.heading).font('Helvetica-Bold').fontSize(20).text('Digital Evidence Vault');
    doc.fontSize(14).fillColor(COLORS.accent).text('Investigation Report');
    doc.moveDown(0.3);
    doc.fontSize(9).fillColor(COLORS.muted).font('Helvetica');
    doc.text(`Report ID: ${snapshot.reportId}`);
    doc.text(`Generated: ${new Date(snapshot.generatedAt).toLocaleString()} by ${snapshot.generatedBy.name} (${snapshot.generatedBy.email})`);
    doc.moveDown(0.5);
    doc
      .moveTo(doc.x, doc.y)
      .lineTo(doc.page.width - doc.page.margins.right, doc.y)
      .strokeColor(COLORS.rule)
      .stroke();

    // --- Case Information ---
    sectionTitle(doc, 'Case Information');
    keyValueLine(doc, 'Case ID', snapshot.case.caseId);
    keyValueLine(doc, 'Title', snapshot.case.title);
    keyValueLine(doc, 'Type', snapshot.case.caseType);
    keyValueLine(doc, 'Status', snapshot.case.status);
    keyValueLine(doc, 'Priority', snapshot.case.priority);
    keyValueLine(doc, 'Created By', snapshot.case.createdBy ? `${snapshot.case.createdBy.name} (${snapshot.case.createdBy.email})` : '—');
    keyValueLine(doc, 'Created At', new Date(snapshot.case.createdAt).toLocaleString());
    if (snapshot.case.closedAt) {
      keyValueLine(doc, 'Closed At', new Date(snapshot.case.closedAt).toLocaleString());
    }
    if (snapshot.case.description) {
      doc.moveDown(0.3);
      doc.font('Helvetica-Bold').fillColor(COLORS.label).fontSize(9.5).text('Description:');
      doc.font('Helvetica').fillColor(COLORS.value).fontSize(9.5).text(snapshot.case.description);
    }

    // --- Assigned Investigators ---
    sectionTitle(doc, `Assigned Investigators (${snapshot.investigators.length})`);
    if (snapshot.investigators.length === 0) {
      emptyNote(doc, 'No investigators assigned.');
    } else {
      for (const inv of snapshot.investigators) {
        listItem(doc, [[null, `${inv.name} — ${inv.email} (${inv.role})`]]);
      }
    }

    // --- Evidence Inventory ---
    sectionTitle(doc, `Evidence Inventory (${snapshot.evidence.length})`);
    if (snapshot.evidence.length === 0) {
      emptyNote(doc, 'No evidence has been uploaded to this case.');
    } else {
      for (const e of snapshot.evidence) {
        listItem(doc, [
          [null, `${e.evidenceId} — ${e.originalFileName}`, { bold: true }],
          ['Type / Status', `${e.fileType} / ${e.status}`],
          ['SHA-256', e.sha256Hash],
          ['Uploaded By', e.uploadedBy ? `${e.uploadedBy.name}` : '—'],
          ['Current Custodian', e.currentCustodian ? `${e.currentCustodian.name}` : '—'],
          ['Uploaded At', new Date(e.createdAt).toLocaleString()],
          ['Last Verification', e.lastVerificationStatus ? `${e.lastVerificationStatus} (${new Date(e.lastVerifiedAt).toLocaleString()})` : 'Never verified'],
        ]);
      }
    }

    // --- Chain of Custody History ---
    sectionTitle(doc, `Chain of Custody History (${snapshot.custodyHistory.length})`);
    if (snapshot.custodyHistory.length === 0) {
      emptyNote(doc, 'No custody events recorded.');
    } else {
      for (const event of snapshot.custodyHistory) {
        const parts = [`[${event.action}]`, event.evidenceId ?? '', new Date(event.timestamp).toLocaleString()];
        listItem(doc, [
          [null, parts.filter(Boolean).join('  '), { bold: true }],
          ['Performed By', event.performedBy?.name ?? 'System'],
          ...(event.action === 'TRANSFERRED' ? [['From \u2192 To', `${event.fromUser?.name ?? '—'} \u2192 ${event.toUser?.name ?? '—'}`]] : []),
          ...(event.reason ? [['Reason', event.reason]] : []),
        ]);
      }
    }

    // --- Verification History ---
    sectionTitle(doc, `Verification History (${snapshot.verificationHistory.length})`);
    if (snapshot.verificationHistory.length === 0) {
      emptyNote(doc, 'No verification checks have been run.');
    } else {
      for (const v of snapshot.verificationHistory) {
        listItem(doc, [
          [null, `${v.evidenceId ?? ''} — ${v.verificationStatus}`, { bold: true, color: v.verificationStatus === 'VERIFIED' ? '#16a34a' : '#dc2626' }],
          ['Verified By', v.verifiedBy?.name ?? '—'],
          ['Verified At', new Date(v.verifiedAt).toLocaleString()],
          ['Original / Calculated Hash', `${v.originalHash?.slice(0, 16)}… / ${v.calculatedHash?.slice(0, 16)}…`],
        ]);
      }
    }

    // --- Audit History ---
    sectionTitle(doc, `Audit History (${snapshot.auditHistory.length})`);
    if (snapshot.auditHistory.length === 0) {
      emptyNote(doc, 'No audit log entries for this case.');
    } else {
      for (const a of snapshot.auditHistory) {
        listItem(doc, [
          [null, `${a.action} — ${a.result}`, { bold: true, color: a.result === 'SUCCESS' ? COLORS.value : '#dc2626' }],
          ['User', a.user?.name ?? 'System'],
          ['Timestamp', new Date(a.timestamp).toLocaleString()],
        ]);
      }
    }

    // --- Security Events ---
    sectionTitle(doc, `Security Events (${snapshot.securityEvents.length})`);
    if (snapshot.securityEvents.length === 0) {
      emptyNote(doc, 'No security events associated with this case.');
    } else {
      for (const s of snapshot.securityEvents) {
        listItem(doc, [
          [null, `[${s.severity}] ${s.eventType}`, { bold: true, color: '#dc2626' }],
          [null, s.description],
          ['Recorded At', new Date(s.createdAt).toLocaleString()],
        ]);
      }
    }

    // --- Footer page numbers ---
    const pageRange = doc.bufferedPageRange();
    for (let i = 0; i < pageRange.count; i += 1) {
      doc.switchToPage(pageRange.start + i);
      doc
        .fontSize(8)
        .fillColor(COLORS.muted)
        .text(`Page ${i + 1} of ${pageRange.count} — Generated by EvidenceVault`, doc.page.margins.left, doc.page.height - 35, {
          width: doc.page.width - doc.page.margins.left - doc.page.margins.right,
          align: 'center',
        });
    }

    doc.end();
  });
}
