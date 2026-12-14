export const REPORT_TYPES = [
  { value: 'lost', label: 'Lost item' },
  { value: 'found', label: 'Found item' },
];

export const CATEGORIES = [
  { value: 'electronics', label: 'Electronics' },
  { value: 'wallet', label: 'Wallet' },
  { value: 'keys', label: 'Keys' },
  { value: 'bag', label: 'Bag & luggage' },
  { value: 'documents', label: 'Documents & ID' },
  { value: 'jewellery', label: 'Jewellery' },
  { value: 'clothing', label: 'Clothing' },
  { value: 'accessories', label: 'Accessories' },
  { value: 'pet', label: 'Pet' },
  { value: 'other', label: 'Other' },
];

export const COLORS = [
  { value: 'black', label: 'Black', swatch: '#18181B' },
  { value: 'white', label: 'White', swatch: '#FFFFFF' },
  { value: 'grey', label: 'Grey', swatch: '#71717A' },
  { value: 'silver', label: 'Silver', swatch: '#CBD5E1' },
  { value: 'gold', label: 'Gold', swatch: '#D97706' },
  { value: 'red', label: 'Red', swatch: '#DC2626' },
  { value: 'orange', label: 'Orange', swatch: '#EA580C' },
  { value: 'yellow', label: 'Yellow', swatch: '#EAB308' },
  { value: 'green', label: 'Green', swatch: '#16A34A' },
  { value: 'blue', label: 'Blue', swatch: '#2563EB' },
  { value: 'purple', label: 'Purple', swatch: '#7C3AED' },
  { value: 'pink', label: 'Pink', swatch: '#DB2777' },
  { value: 'brown', label: 'Brown', swatch: '#78350F' },
  { value: 'beige', label: 'Beige', swatch: '#D6C7AE' },
  {
    value: 'multicolour',
    label: 'Multicolour',
    swatch: 'conic-gradient(#7c3aed, #2563eb, #16a34a, #eab308, #dc2626)',
  },
];

export const PUBLIC_REPORT_STATUSES = [
  { value: 'open', label: 'Open' },
  { value: 'claim_approved', label: 'Claim approved' },
  { value: 'recovered', label: 'Recovered' },
];

export const ALL_REPORT_STATUSES = [
  ...PUBLIC_REPORT_STATUSES,
  { value: 'closed', label: 'Closed' },
];

export const CLAIM_STATUSES = [
  { value: 'pending', label: 'Pending review' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'withdrawn', label: 'Withdrawn' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'recovered', label: 'Recovered' },
];

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'eventDate', label: 'Most recent incident' },
];

export const MAX_PHOTOS = 4;
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const ALLOWED_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export const MATCH_DISCLAIMER = 'Similarity is a suggestion, not proof of ownership.';
