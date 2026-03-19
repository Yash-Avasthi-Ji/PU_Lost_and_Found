export type AppRole = 'student' | 'staff' | 'admin';
export type ItemStatus = 'STORED' | 'MATCHED' | 'CLAIM_REQUESTED' | 'VERIFIED' | 'RETURNED' | 'EXPIRED';
export type ClaimStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export const ITEM_CATEGORIES = [
  'Electronics', 'Clothing', 'Books', 'Accessories', 'Documents',
  'Keys', 'Bags', 'Sports Equipment', 'Stationery', 'Other'
] as const;

export const CAMPUS_LOCATIONS = [
  'Library', 'Student Center', 'Science Building', 'Engineering Hall',
  'Arts Building', 'Cafeteria', 'Gymnasium', 'Parking Lot',
  'Lecture Hall A', 'Lecture Hall B', 'Computer Lab', 'Other'
] as const;
