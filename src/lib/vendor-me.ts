export type VendorMe = {
  id: string;
  role: string;
  email: string;
  displayName?: string;
  status: string;
  rejectionNote?: string;
  suspensionNote?: string;
  listing?: { slug: string; status: string } | null;
  document?: { type: string; status: string; rejectReason?: string } | null;
};
