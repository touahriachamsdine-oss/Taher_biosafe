
export type UserRole = 'owner' | 'admin' | 'customer' | 'driver';
export type CustomerTier = 'standard' | 'recommended' | 'partner';
export type ContractStatus = 'requested' | 'approving' | 'failed' | 'awaiting_signatures' | 'active' | 'completed' | 'expired' | 'archived';
export type WasteType = 'chemical' | 'biohazard' | 'medical' | 'industrial' | 'general';
export type PickupStatus = 'requested' | 'scheduled' | 'completed' | 'cancelled';
export type Language = 'en' | 'ar';

export interface User {
  id: string; // User ID
  name: string;
  email: string;
  role: UserRole;
  tier?: CustomerTier;
  avatarUrl?: string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export interface Contract {
  id: string; // Contract ID
  customerId: string;
  customerName?: string; // This will be the Representative Name
  customerEmail?: string;
  companyName?: string;
  address?: string;
  city?: string;
  contactTitle?: string;
  serviceDescription: string;
  tier: CustomerTier;
  status: ContractStatus;
  requestedDate: Date | string;
  createdAt: Date | string;
  updatedAt?: Date | string;
  startDate?: Date | string;
  endDate?: Date | string;
  documentUrl?: string;
  pandaDocId?: string;
  customerSignature?: string;
  ownerSignature?: string;
  archived?: boolean;
  notes?: string;
  lastError?: string;
  approvedBy?: string;
}

export interface PickupOrder {
  id: string; // Pickup ID
  customerId: string;
  customerName?: string;
  customerEmail?: string;
  wasteType: WasteType;
  quantity: string;
  preferredDate: Date | string;
  actualPickupDate?: Date | string;
  status: PickupStatus;
  driverId?: string;
  driverName?: string;
  notes?: string;
  address?: string;
  createdAt: Date | string;
  updatedAt?: Date | string;
}

export interface IncinerationReport {
  id: string;
  date: Date | string;
  facility: string;
  originalContent: string;
  summary?: string;
  categories?: string[];
  keyMetrics?: Record<string, string>;
  generatedBy?: string;
  createdAt: Date | string;
}

// This mockUser is for local/context fallback, not primary user source
export const mockUser: User = {
  id: 'mock-user-123',
  name: 'Djamel Khermiche', // Algerian name
  email: 'djamel.khermiche@example.dz',
  role: 'customer',
  tier: 'standard',
  avatarUrl: 'https://source.unsplash.com/100x100/?portrait,algerian',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};
