import { CostEstimate } from '../types';

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatDate(dateStr?: string | null): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(dateStr?: string | null): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function calculateCostBreakdown(est: CostEstimate) {
  const subtotal =
    (Number(est.materialCost) || 0) +
    (Number(est.labourCost) || 0) +
    (Number(est.equipmentCost) || 0) +
    (Number(est.transportationCost) || 0) +
    (Number(est.otherExpenses) || 0);

  const discount = Math.max(0, Number(est.discountAmount) || 0);
  const taxable = Math.max(0, subtotal - discount);
  const taxPercent = Math.max(0, Number(est.taxPercent) || 0);
  const taxAmount = Math.round((taxable * taxPercent) / 100);
  const finalAmount = Math.max(0, taxable + taxAmount);

  return {
    subtotal,
    discount,
    taxable,
    taxAmount,
    finalAmount,
  };
}

export function generateReferenceNumber(existingCount: number): string {
  const year = new Date().getFullYear();
  const seq = String(existingCount + 1).padStart(4, '0');
  return `COR-${year}-${seq}`;
}

export function generateSecureToken(): string {
  const array = new Uint8Array(18);
  crypto.getRandomValues(array);
  return Array.from(array, (b) => b.toString(16).padStart(2, '0')).join('');
}
