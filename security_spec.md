# Security Specification — Near by Store

## 1. Data Invariants
1. **Default-Deny Baseline**: Every unmapped path under `/databases/{database}/documents` is denied for both reads and writes.
2. **Admin-Only Catalog Mutations**: Only verified store administrators (`isAdmin()`) may create, update, or delete documents in `/products/{productId}` or `/categories/{categoryId}`. Public shoppers can only read (`get`, `list`) catalog items.
3. **Order Ownership & PII Isolation**: Every order in `/orders/{orderId}` contains customer PII (`customerMobile`, `deliveryAddress`). Customers may only `create` orders where `customerId == request.auth.uid` and `status == 'Confirmed'`, and may only `get` or `list` orders where `resource.data.customerId == request.auth.uid`. Only `isAdmin()` may list all orders or update order `status`.
4. **Immutable Order Financials & Timestamps**: Once an order is created with `createdAt == request.time`, `customerId`, `invoiceNumber`, `grandTotal`, and `createdAt` cannot be modified.
5. **Strict User Profile Isolation**: Documents in `/users/{userId}` are readable and writable only when `request.auth.uid == userId` (or `isAdmin()`), and cannot contain privilege escalation fields (`role`, `isAdmin`).
6. **Verified Admin Email Protection**: Any admin email check (`admin@nearbystore.com` or runtime admin) mandates `request.auth.token.email_verified == true` alongside `/admins/{uid}` membership lookup.
7. **Admin-Only Store Payment Settings**: Store UPI ID and merchant name in `/storeSettings/{settingId}` are single-document readable (`get`) for checkout QR generation, with `list` disabled and all writes (`create`, `update`, `delete`) strictly limited to `isAdmin()` with strict UPI handle regex validation.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on Order**: Creating an order with an extra `"isPaid": true` or `"adminOverride": true` field -> Rejected by `keys().hasOnly(...)`.
2. **Spoofed Customer UID on Order**: Authenticated user `uid_A` submits an order with `customerId: "uid_B"` -> Rejected by `incoming().customerId == request.auth.uid`.
3. **Client-Side Price Tampering / Zero Total**: Submitting an order with `grandTotal: 0` or `subtotal: -50` -> Rejected by `data.grandTotal > 0 && data.subtotal > 0`.
4. **Status Shortcut on Order Create**: Customer creates an order with `status: "Delivered"` instead of `"Confirmed"` -> Rejected by `incoming().status == 'Confirmed'`.
5. **Customer Self-Updating Order Status**: Customer attempts to update their own order's `status` from `"Confirmed"` to `"Delivered"` -> Rejected because only `isAdmin()` can update orders.
6. **Unverified Admin Email Spoof**: User signs up with `admin@nearbystore.com` with `email_verified: false` and tries to create a product -> Rejected because `isAdmin()` requires `email_verified == true` (or `/admins/{uid}` existence).
7. **PII Blanket Read on Orders**: Signed-in user `uid_A` runs `getDocs(collection(db, 'orders'))` without filtering by `customerId == uid_A` -> Rejected by `allow list` evaluating `resource.data.customerId == request.auth.uid`.
8. **Cross-User Profile Read**: Signed-in user `uid_A` requests `getDoc(doc(db, 'users', 'uid_B'))` -> Rejected by `request.auth.uid == userId`.
9. **Privilege Escalation on User Profile**: User writes `{ uid: uid_A, name: "Attacker", isAdmin: true, role: "admin" }` to `/users/uid_A` -> Rejected by `keys().hasOnly(...)`.
10. **Oversized Document ID Poisoning**: Attempting to write a product with a 500-character ID or invalid characters `../etc` -> Rejected by `isValidId(productId)`.
11. **Timestamp Forgery on Order**: Submitting `createdAt: "2020-01-01T00:00:00Z"` instead of server `request.time` -> Rejected by `incoming().createdAt == request.time`.
12. **Selling Price Greater Than MRP**: Admin or attacker attempts to create a product where `sellingPrice > mrp` -> Rejected by `data.sellingPrice <= data.mrp`.
