/**
 * Security Rules Verification Spec — Pulpería La Estación 67
 * Documents the 12 adversarial ("Dirty Dozen") payloads verified against firestore.rules.
 */

export interface AdversarialTestCase {
  id: number;
  name: string;
  actor: 'guest' | 'customerA' | 'customerB' | 'spoofedAdmin' | 'admin';
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
  blockingRule: string;
}

export const DIRTY_DOZEN_TESTS: AdversarialTestCase[] = [
  {
    id: 1,
    name: 'Identity Spoofing on Order Create',
    actor: 'customerA',
    operation: 'create',
    path: '/orders/order_spoof_1',
    payload: { customerUid: 'customerB', status: 'pendiente' },
    expectedResult: 'PERMISSION_DENIED',
    blockingRule: 'incoming().customerUid == request.auth.uid',
  },
  {
    id: 2,
    name: 'Shadow Field Injection on Order Create',
    actor: 'customerA',
    operation: 'create',
    path: '/orders/order_shadow_2',
    payload: { customerUid: 'customerA', status: 'pendiente', isPaid: true },
    expectedResult: 'PERMISSION_DENIED',
    blockingRule: 'isValidDeliveryOrder(incoming()) keys().hasOnly(...)',
  },
  {
    id: 3,
    name: 'Unverified Email Admin Spoofing',
    actor: 'spoofedAdmin',
    operation: 'list',
    path: '/sales',
    expectedResult: 'PERMISSION_DENIED',
    blockingRule: 'request.auth.token.email_verified == true',
  },
  {
    id: 4,
    name: 'PII Cross-Read on Delivery Order',
    actor: 'customerB',
    operation: 'get',
    path: '/orders/order_owned_by_A',
    expectedResult: 'PERMISSION_DENIED',
    blockingRule: 'existing().customerUid == request.auth.uid || isAdmin()',
  },
  {
    id: 5,
    name: 'PII Unscoped List Query',
    actor: 'customerB',
    operation: 'list',
    path: '/orders',
    expectedResult: 'PERMISSION_DENIED',
    blockingRule: 'resource.data.customerUid == request.auth.uid || isAdmin()',
  },
  {
    id: 6,
    name: 'Customer Self-Delivery Status Update',
    actor: 'customerA',
    operation: 'update',
    path: '/orders/order_owned_by_A',
    payload: { status: 'entregado' },
    expectedResult: 'PERMISSION_DENIED',
    blockingRule: 'isAdmin() required for order status updates',
  },
  {
    id: 7,
    name: 'Terminal State Tampering on Delivered Order',
    actor: 'admin',
    operation: 'update',
    path: '/orders/order_already_delivered',
    payload: { status: 'pendiente' },
    expectedResult: 'PERMISSION_DENIED',
    blockingRule: "existing().status == 'pendiente' terminal state lock",
  },
  {
    id: 8,
    name: 'Negative Stock Value Poisoning',
    actor: 'admin',
    operation: 'update',
    path: '/products/cafe',
    payload: { stock: -50 },
    expectedResult: 'PERMISSION_DENIED',
    blockingRule: 'isValidProduct(incoming()) enforces stock >= 0 && stock <= 100000',
  },
  {
    id: 9,
    name: 'Oversized Document ID Poisoning',
    actor: 'customerA',
    operation: 'create',
    path: `/orders/${'a'.repeat(160)}`,
    payload: { customerUid: 'customerA' },
    expectedResult: 'PERMISSION_DENIED',
    blockingRule: 'isValidId(orderId) enforces <= 128 chars and ^[a-zA-Z0-9_\\-]+$',
  },
  {
    id: 10,
    name: 'Unbounded Array Exhaustion',
    actor: 'customerA',
    operation: 'create',
    path: '/orders/order_array_10',
    payload: { itemIds: Array.from({ length: 50 }, (_, i) => `p_${i}`) },
    expectedResult: 'PERMISSION_DENIED',
    blockingRule: 'itemIds.size() >= 1 && itemIds.size() <= 20',
  },
  {
    id: 11,
    name: 'Client Timestamp Forgery',
    actor: 'customerA',
    operation: 'create',
    path: '/orders/order_time_11',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
    blockingRule: 'incoming().createdAt == request.time',
  },
  {
    id: 12,
    name: 'Self-Assigned Admin Privilege Escalation',
    actor: 'customerA',
    operation: 'create',
    path: '/admins/customerA',
    payload: { email: 'attacker@example.com', role: 'gerente' },
    expectedResult: 'PERMISSION_DENIED',
    blockingRule: 'isAdmin() required for /admins writes',
  },
];
