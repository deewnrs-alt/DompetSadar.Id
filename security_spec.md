# DompetSadar Firestore Security Specification

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections (`incomeSources`, `plannedNeeds`, `allocations`, `transactions`, `scenarios`) belongs strictly to `userId` and must carry `ownerId == request.auth.uid`.
2. Unauthenticated requests (`request.auth == null`) are denied on all reads and writes.
3. Cross-user access (`request.auth.uid != userId`) is strictly denied for `get`, `list`, `create`, `update`, and `delete`.
4. All document IDs (`userId`, `sourceId`, `needId`, `allocationId`, `txId`, `scenarioId`) must match `^[a-zA-Z0-9_-]+$` and be <= 128 chars.
5. `ownerId` and `createdAt` are immutable after document creation.
6. `createdAt` on create and `updatedAt` on update must equal `request.time`.
7. Shadow fields (unexpected keys) are rejected on both create (`hasOnly`) and update (`affectedKeys().hasOnly(...)`).
8. All strings have explicit `.size()` upper bounds matching `firebase-blueprint.json`; all numeric amounts are validated as numbers within safe bounds (`>= 0` where applicable, except `actualBalance` which can be negative if user records overdraft/deficit).
9. `plannedNeeds` and `scenarios` enforce valid enum values (`status`, `category`, `scenarioType`, `priority`).

## 2. Dirty Dozen Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. Unauthenticated read of `/users/userA`.
2. UserB attempting `get` on `/users/userA`.
3. UserB attempting `list` on `/users/userA/transactions`.
4. UserA creating `/users/userA` with `ownerId: "userB"` (identity spoofing).
5. UserA creating `/users/userA` with an extra shadow field `isAdmin: true` or `role: "admin"`.
6. UserA creating `/users/userA/incomeSources/bad$id` with invalid characters in document ID.
7. UserA creating `/users/userA/plannedNeeds/need1` with client-forged `createdAt` string instead of `request.time`.
8. UserA updating `/users/userA` trying to mutate `ownerId` or `createdAt`.
9. UserA updating `/users/userA/allocations/alloc1` with a 2,000-character `name` string (resource poisoning).
10. UserA creating `/users/userA/transactions/tx1` with invalid `type: "hacked"` or negative `amount: -50000`.
11. UserA creating `/users/userA/scenarios/sc1` with `status: "invalid_state"` or `waitingPeriodHours: 99999`.
12. UserA updating `/users/userA/transactions/tx1` with `updatedAt` not matching `request.time` or adding undeclared keys.
