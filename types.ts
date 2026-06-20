/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Branch {
  id: string;
  code: string; // e.g. "BR01", "BR02"
  name: string;
  location?: string;
  username?: string;
  password?: string;
}

export interface BranchManager {
  id: string;
  username: string; // login identifier, e.g. "bm01", "manager_north"
  password: string; // password set by admin, e.g. "123456"
  name: string; // printable full name e.g. "ผู้จัดการสายเหนือ"
  branchIds: string[]; // branch IDs that this manager has rights to see/approve
}

export interface Asset {
  id: string;
  code: string; // e.g. "AST-BR01-001"
  name: string;
  branchId: string; // Foreign Key to Branch.id
  category: string; // e.g. IT, Electrical, AC, Facility
  status: 'Active' | 'Under Maintenance' | 'Inactive' | 'Pending Transfer';
  imageUrl?: string;
}

export interface AssetTransfer {
  id: string;
  transferNo: string; // e.g., TRF-2026-0001
  assetId: string;
  assetCode: string;
  assetName: string;
  category: string;
  sourceBranchId: string;
  targetBranchId: string;
  reason: string;
  status: 'Pending Approval' | 'Approved' | 'Completed' | 'Rejected';
  requesterName: string;
  approvedBy?: string;
  approvedAt?: string;
  receivedBy?: string;
  receivedAt?: string;
  conditionRating?: 'Excellent' | 'Good' | 'Fair' | 'Poor';
  receiverNote?: string;
  beforeTransferImageUrl?: string; // Image showing the asset state before transfer
  afterTransferImageUrl?: string; // Image showing the asset state after transfer (on destination arrival)
  carrierName?: string; // Officer/Courier carrying the asset (or Courier service)
  trackingNo?: string; // Tracking code / tracking number / parcel number
  createdAt: string; // ISO String
  updatedAt: string; // ISO String
  pdfUrl?: string; // Auto-generated CJS-compatible Base64 PDF simulation
  managerApproval?: 'Pending' | 'Approved' | 'Rejected';
  managerApprovedBy?: string;
  managerApprovedAt?: string;
  managerNotes?: string;
}

export interface AssetWriteOff {
  id: string;
  writeOffNo: string; // e.g., WOF-2026-0001
  assetId: string;
  assetCode: string;
  assetName: string;
  category: string;
  branchId: string;
  reason: string;
  status: 'Pending Approval' | 'Approved' | 'Rejected';
  requesterName: string;
  createdAt: string; // ISO String
  updatedAt: string; // ISO String
  approvedBy?: string;
  approvedAt?: string;
  managerNotes?: string;
  imageUrl?: string;
}

export type UrgencyLevel = 'Low' | 'Medium' | 'High' | 'Critical';
export type TicketStatus = 'Pending' | 'In Progress' | 'Resolved';

export interface SparePart {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface MaintenanceTicket {
  id: string;
  ticketNo: string; // e.g., MNT-2026-0001
  branchId: string; // Foreign key
  assetId: string; // Foreign key
  category?: string; // Explicitly declared category
  reporterName: string;
  issueDetail: string;
  urgency: UrgencyLevel;
  imageUrl?: string;
  status: TicketStatus;
  technicianNotes?: string;
  spareParts?: SparePart[];
  createdAt: string; // ISO String
  updatedAt: string; // ISO String
  assignedTo?: string; // Technician name
  deviceLocationStatus?: 'At Branch' | 'Shipping to BKK' | 'In BKK Center' | 'Shipping Back' | 'Returned';
  repairKeeper?: string;
  trackingNo?: string;
  returnTrackingNo?: string;
  buildingName?: string;
  logisticsHistory?: Array<{ id: string; timestamp: string; statusText: string; note: string; locationStatus: string }>;
}

export interface NotificationLog {
  id: string;
  ticketId: string;
  ticketNo: string;
  type: 'LINE' | 'EMAIL';
  recipient: string;
  message: string;
  status: 'Sent' | 'Failed';
  timestamp: string;
}

export interface NotificationConfig {
  emailEnabled: boolean;
  emailRecipient: string;
  lineNotifyEnabled: boolean;
  lineNotifyToken: string;
  lineTargetId?: string;
}

export interface TechAsset {
  id: string;
  code: string;
  name: string;
  category: string;
  serialNumber?: string;
  ownerTechnician: string; // The technician's name who owns/registered this asset
  status: 'Available' | 'In Use' | 'Maintenance' | 'Broken';
  notes?: string;
  createdAt: string;
  loanedBranchId?: string; // Optional ID of the branch borrowing this asset
  imageUrl?: string;
}

