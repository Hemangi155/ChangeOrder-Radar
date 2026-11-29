import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ChangeRequest, Project, ScopeItem } from '../types';
import { calculateCostBreakdown, formatDate } from '../utils/format';

function pdfINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `Rs. ${safe.toLocaleString('en-IN')}`;
}

export function downloadChangeOrderPDF(
  cr: ChangeRequest,
  project: Project,
  companyName: string,
  scopeItems: ScopeItem[],
) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 40;

  // Header Banner
  doc.setFillColor(11, 25, 44); // Deep Navy
  doc.rect(0, 0, pageWidth, 84, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('CHANGE ORDER REPORT', margin, 36);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`${companyName || 'ChangeOrder Radar'}  |  Never Lose Track of Extra Work`, margin, 56);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(cr.referenceNumber, pageWidth - margin, 36, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Status: ${cr.status}`, pageWidth - margin, 56, { align: 'right' });

  let y = 108;

  // Project & Change Request Metadata
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(cr.title, margin, y);
  y += 18;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 6, textColor: [30, 41, 59] },
    headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
    body: [
      ['Project Name', project.name, 'Client Name', project.clientName],
      ['Location', project.location || '—', 'Requested By', cr.requestedBy || project.clientName],
      ['Date Received', formatDate(cr.dateReceived), 'Priority', cr.priority],
      ['Original Contract', pdfINR(project.originalContractValue), 'Final CO Amount', pdfINR(cr.finalAmount)],
    ],
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;

  // Client Instruction
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. Client Instruction & Description', margin, y);
  y += 14;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const instructionLines = doc.splitTextToSize(
    `Instruction: ${cr.clientInstruction}\n${cr.detailedDescription ? `\nDetails: ${cr.detailedDescription}` : ''}`,
    pageWidth - margin * 2,
  );
  doc.text(instructionLines, margin, y);
  y += instructionLines.length * 13 + 12;

  // Scope Comparison Summary (if present)
  if (cr.aiComparison && cr.aiComparison.comparisons.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('2. Scope Comparison Summary', margin, y);
    y += 10;

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      theme: 'striped',
      styles: { fontSize: 8.5, cellPadding: 5 },
      headStyles: { fillColor: [30, 58, 95], textColor: 255 },
      head: [['Type', 'Original Scope', 'Updated Requirement', 'Difference']],
      body: cr.aiComparison.comparisons.map((c) => [
        c.changeType,
        c.originalRequirement,
        c.updatedRequirement,
        c.difference,
      ]),
    });

    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;
  } else if (scopeItems.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('2. Reference Original Scope Items', margin, y);
    y += 10;

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      theme: 'striped',
      styles: { fontSize: 8.5, cellPadding: 5 },
      headStyles: { fillColor: [30, 58, 95], textColor: 255 },
      head: [['Item', 'Category', 'Qty', 'Unit', 'Total (Rs.)']],
      body: scopeItems.slice(0, 6).map((s) => [
        s.itemName,
        s.category,
        String(s.quantity),
        s.unit,
        pdfINR(s.totalPrice),
      ]),
    });

    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;
  }

  // Cost Breakdown
  const breakdown = calculateCostBreakdown(cr.costEstimate);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('3. Additional Cost Estimation (INR)', margin, y);
  y += 10;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 6 },
    headStyles: { fillColor: [11, 25, 44], textColor: 255 },
    head: [['Cost Component', 'Amount']],
    body: [
      ['Material Cost', pdfINR(cr.costEstimate.materialCost)],
      ['Labour Cost', pdfINR(cr.costEstimate.labourCost)],
      ['Equipment Cost', pdfINR(cr.costEstimate.equipmentCost)],
      ['Transportation Cost', pdfINR(cr.costEstimate.transportationCost)],
      ['Other Expenses', pdfINR(cr.costEstimate.otherExpenses)],
      ['Subtotal', pdfINR(breakdown.subtotal)],
      ['Discount', `- ${pdfINR(breakdown.discount)}`],
      [`Tax (${cr.costEstimate.taxPercent}%)`, pdfINR(breakdown.taxAmount)],
      ['Final Additional Amount', pdfINR(breakdown.finalAmount)],
      ['Amount Paid', pdfINR(cr.paidAmount)],
      ['Balance Pending', pdfINR(Math.max(0, breakdown.finalAmount - cr.paidAmount))],
    ],
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 20;

  // Client Approval Record
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('4. Client Approval Record', margin, y);
  y += 14;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  if (cr.clientDecision) {
    doc.text(
      `Decision: ${cr.clientDecision} by ${cr.clientDecisionName || 'Client'} on ${formatDate(cr.clientDecisionAt)}`,
      margin,
      y,
    );
    if (cr.clientDecisionComments) {
      y += 14;
      doc.text(`Client Comments: ${cr.clientDecisionComments}`, margin, y);
    }
  } else {
    doc.text('Decision: Pending explicit client approval.', margin, y);
  }

  // Footer
  const pageHeight = doc.internal.pageSize.getHeight();
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Generated by ChangeOrder Radar on ${new Date().toLocaleDateString('en-IN')}. Scope comparisons are for estimation assistance only.`,
    margin,
    pageHeight - 24,
  );

  doc.save(`${cr.referenceNumber}-${project.name.replace(/[^a-z0-9]/gi, '_').slice(0, 24)}.pdf`);
}
