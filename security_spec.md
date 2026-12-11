# Security Specification — Pulpería La Estación 67

## 1. Data Invariants
1. **Catalog Integrity (`products/{productId}`)**: Only verified store administrators (`isAdmin()`) may create, update, or delete inventory items. Active products (`active == true`) are publicly readable so shoppers can browse without exposing any customer PII.
2. **PII Isolation (`orders/{orderId}`)**: Orders contain `customerName` and `address` (Bloque y casa). Reads (`get` and `list`) are strictly restricted to the authenticated owner (`resource.data.customerUid == request.auth.uid`) or verified store administrators (`isAdmin()`).
3. **Order Lifecycle & Terminal State Locking**: New orders can only be created by verified authenticated users with `customerUid == request.auth.uid`, `status == 'pendiente'`, and `createdAt == request.time`. Only admins may update an order's `status` from `'pendiente'` to `'entregado'` or `'cancelado'`. Once in a terminal state (`'entregado'` or `'cancelado'`), mutations are rejected.
4. **Immutable Sales Ledger (`sales/{saleId}`)**: Only verified admins may list, read, or create sales entries (`recordedByUid == request.auth.uid`, `createdAt == request.time`). Sales entries cannot be modified or deleted.
5. **Privilege Escalation Prevention (`admins/{adminUid}`)**: Users cannot self-assign admin or cashier roles. Only existing verified admins (or the bootstrapped verified owner email) may manage `/admins/{adminUid}`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Order Create**: Authenticated user `uidA` attempts to create `/orders/ord_1` with `customerUid: "uidB"`. -> `PERMISSION_DENIED`.
2. **Shadow Field Injection on Order Create**: User `uidA` includes an undeclared ghost field `isPaid: true` on `/orders/ord_2`. -> `PERMISSION_DENIED`.
3. **Unverified Email Bypass**: User attempts to claim admin email `jorgeantonio.marquez66@gmail.com` with `email_verified: false`. -> `PERMISSION_DENIED`.
4. **PII Cross-Read (`get`)**: Customer `uidB` attempts `get(/orders/ord_1)` belonging to `uidA`. -> `PERMISSION_DENIED`.
5. **PII Blanket Scrape (`list`)**: Customer `uidB` attempts unbounded `list(/orders)` without scoping to `customerUid == uidB`. -> `PERMISSION_DENIED`.
6. **Customer Status Manipulation**: Customer `uidA` attempts to update their own order `/orders/ord_1` to `status: "entregado"`. -> `PERMISSION_DENIED`.
7. **Terminal State Tampering**: Admin attempts to mutate an order already marked `status: "entregado"` back to `"pendiente"`. -> `PERMISSION_DENIED`.
8. **Value Poisoning on Stock Update**: Admin attempts to update `/products/cafe` with `stock: -50` or `stock: "mucho"`. -> `PERMISSION_DENIED`.
9. **Resource Poisoning via Oversized ID**: Attacker attempts `create(/orders/${'a'.repeat(200)})` or invalid characters `../admin`. -> `PERMISSION_DENIED`.
10. **Array Exhaustion on Order Items**: Attacker sends `itemIds` with 50 elements (`> 20` cap). -> `PERMISSION_DENIED`.
11. **Timestamp Forgery**: Customer creates an order with a backdated client timestamp `createdAt` not equal to `request.time`. -> `PERMISSION_DENIED`.
12. **Self-Assigned Admin Role**: Regular customer `uidA` attempts to create `/admins/uidA` with `role: "gerente"`. -> `PERMISSION_DENIED`.
