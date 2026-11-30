/**
 * Security Rules Specification & Verification Matrix ("Dirty Dozen")
 * Maps each adversarial payload from security_spec.md to the enforcing gate in firestore.rules.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: 'products' | 'categories' | 'orders' | 'users' | 'storeSettings';
  operation: 'create' | 'update' | 'get' | 'list';
  payload: Record<string, unknown>;
  expectedOutcome: 'PERMISSION_DENIED';
  enforcedByRule: string;
}

export const DIRTY_DOZEN_TESTS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Shadow Field Injection on Order',
    collection: 'orders',
    operation: 'create',
    payload: { id: 'ord_1', isPaid: true, adminOverride: true },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidOrder(data) -> data.keys().hasOnly([...])',
  },
  {
    id: 2,
    name: 'Spoofed Customer UID on Order',
    collection: 'orders',
    operation: 'create',
    payload: { id: 'ord_2', customerId: 'victim_uid' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'incoming().customerId == request.auth.uid',
  },
  {
    id: 3,
    name: 'Client-Side Zero Grand Total Tampering',
    collection: 'orders',
    operation: 'create',
    payload: { id: 'ord_3', subtotal: -50, grandTotal: 0 },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidOrder(data) -> data.subtotal > 0 && data.grandTotal > 0',
  },
  {
    id: 4,
    name: 'Status Shortcut on Order Create',
    collection: 'orders',
    operation: 'create',
    payload: { id: 'ord_4', status: 'Delivered' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: "incoming().status == 'Confirmed'",
  },
  {
    id: 5,
    name: 'Customer Self-Updating Order Status',
    collection: 'orders',
    operation: 'update',
    payload: { status: 'Delivered' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'orders allow update: if isAdmin() ...',
  },
  {
    id: 6,
    name: 'Unverified Admin Email Spoof',
    collection: 'products',
    operation: 'create',
    payload: { id: 'prod_spoof', name: 'Spoof Item' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'isAdminEmailVerified() -> request.auth.token.email_verified == true',
  },
  {
    id: 7,
    name: 'PII Blanket List on Orders',
    collection: 'orders',
    operation: 'list',
    payload: {},
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'allow list: if isAdminEmailVerified() || (isSignedIn() && resource.data.customerId == request.auth.uid)',
  },
  {
    id: 8,
    name: 'Cross-User Profile Read',
    collection: 'users',
    operation: 'get',
    payload: {},
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'users allow get: if isOwner(userId) || isAdmin()',
  },
  {
    id: 9,
    name: 'Privilege Escalation on User Profile',
    collection: 'users',
    operation: 'create',
    payload: { uid: 'attacker_uid', name: 'Attacker', isAdmin: true, role: 'admin' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidUserProfile(data, userId) -> data.keys().hasOnly([...])',
  },
  {
    id: 10,
    name: 'Oversized / Malformed Document ID Poisoning',
    collection: 'products',
    operation: 'create',
    payload: { id: '../etc/passwd' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: "isValidId(id) -> id.matches('^[a-zA-Z0-9_\\\\-]+$')",
  },
  {
    id: 11,
    name: 'Timestamp Forgery on Order Create',
    collection: 'orders',
    operation: 'create',
    payload: { id: 'ord_time', createdAt: '2020-01-01T00:00:00Z' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'incoming().createdAt == request.time',
  },
  {
    id: 12,
    name: 'Selling Price Greater Than MRP',
    collection: 'products',
    operation: 'create',
    payload: { id: 'prod_price', sellingPrice: 500, mrp: 200 },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidProduct(data) -> data.mrp >= data.sellingPrice',
  },
  {
    id: 13,
    name: 'Non-Admin Overwriting Store UPI ID',
    collection: 'storeSettings',
    operation: 'update',
    payload: { id: 'payment', upiId: 'attacker@ybl', merchantName: 'Fake Store' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'storeSettings allow create, update: if isAdmin() && isValidStorePaymentSettings(incoming())',
  },
];
