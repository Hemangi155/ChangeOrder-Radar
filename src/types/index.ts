export type ProjectStatus =
  | 'Planning'
  | 'Active'
  | 'On Hold'
  | 'Completed'
  | 'Archived';

export type ChangeRequestPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export type ChangeRequestStatus =
  | 'Draft'
  | 'Pending Review'
  | 'Pending Approval'
  | 'Approved'
  | 'Rejected'
  | 'In Progress'
  | 'Completed'
  | 'Payment Pending'
  | 'Partially Paid'
  | 'Paid';

export type MediaType =
  | 'cover'
  | 'gallery'
  | 'progress'
  | 'before_after'
  | 'inspection'
  | 'document';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  companyName: string;
  phone?: string;
  gstNumber?: string;
}

export interface Project {
  id: string;
  userId: string;
  name: string;
  clientName: string;
  clientEmail: string;
  location: string;
  description: string;
  originalContractValue: number;
  startDate: string;
  expectedCompletionDate: string;
  status: ProjectStatus;
  coverImageUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectMedia {
  id: string;
  projectId: string;
  fileName: string;
  fileUrl: string;
  mediaType: MediaType;
  caption?: string;
  createdAt: string;
}

export interface ScopeItem {
  id: string;
  projectId: string;
  itemName: string;
  description: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  totalPrice: number;
  category: string;
  versionNumber: number;
  createdAt: string;
  updatedAt: string;
}

export interface ScopeVersion {
  id: string;
  projectId: string;
  versionNumber: number;
  notes: string;
  itemsSnapshot: ScopeItem[];
  totalValue: number;
  createdAt: string;
}

export interface AttachmentItem {
  id: string;
  name: string;
  url: string;
  type: 'image' | 'pdf' | 'drawing' | 'other';
  size?: number;
  uploadedAt: string;
}

export type ComparisonChangeType =
  | 'Additional Work'
  | 'Modified Work'
  | 'Removed Work'
  | 'Unchanged Work';

export interface ScopeComparisonEntry {
  changeType: ComparisonChangeType;
  originalRequirement: string;
  updatedRequirement: string;
  difference: string;
  explanation: string;
  confidence: 'High' | 'Medium' | 'Low';
}

export interface ScopeComparisonResult {
  mode: 'gemini-live' | 'demo-rule-based';
  model?: string;
  generatedAt: string;
  reviewedByContractor: boolean;
  summary: string;
  comparisons: ScopeComparisonEntry[];
  missingInformation: string[];
  potentialCostImplications: string[];
  clarificationQuestions: string[];
  assumptions: string[];
}

export interface CostEstimate {
  materialCost: number;
  labourCost: number;
  equipmentCost: number;
  transportationCost: number;
  otherExpenses: number;
  taxPercent: number;
  discountAmount: number;
}

export interface ChangeRequest {
  id: string;
  projectId: string;
  userId: string;
  referenceNumber: string;
  title: string;
  clientInstruction: string;
  detailedDescription: string;
  dateReceived: string;
  requestedBy: string;
  priority: ChangeRequestPriority;
  status: ChangeRequestStatus;
  internalNotes: string;
  attachments: AttachmentItem[];
  costEstimate: CostEstimate;
  finalAmount: number;
  paidAmount: number;
  aiComparison?: ScopeComparisonResult | null;
  approvalToken?: string;
  clientDecision?: 'Approved' | 'Rejected' | null;
  clientDecisionName?: string;
  clientDecisionComments?: string;
  clientDecisionAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityLog {
  id: string;
  projectId?: string;
  changeRequestId?: string;
  action: string;
  oldStatus?: string;
  newStatus?: string;
  details: string;
  actorName: string;
  createdAt: string;
}
