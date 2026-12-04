# Security Specification — Meridian Clinical Firestore Rules

## 1. Data Invariants
1. **Strict Workspace & PHI Isolation**: Every clinical document (`patients`, `prescriptions`, `labResults`, `appointments`, `messages`, `milestones`, `auditLogs`) MUST carry `workspaceOwnerUid == request.auth.uid` on creation and preserve `workspaceOwnerUid` immutably on update. No user may read or list another user's PHI unless verified as bootstrapped admin (`shahdmohamed555666@gmail.com` with `email_verified == true`).
2. **Immutable HIPAA Audit & Messaging Integrity**: `auditLogs` and `messages` are strictly append-only (`allow update, delete: if false;`) to comply with HIPAA §164.312(b) audit controls.
3. **Referential & Terminal Integrity**: Every `prescription`, `labResult`, `appointment`, `message`, and `milestone` must reference an existing `patients/{patientId}` document belonging to the same `workspaceOwnerUid`. Appointments in terminal state `completed` or `cancelled` cannot be modified except by an admin.
4. **Verified Identity & Strict Server Timestamps**: Write operations require `request.auth != null && request.auth.token.email_verified == true`, bounded string/array sizes, regex-validated document IDs (`^[a-zA-Z0-9_\-]+$`), and server-enforced `request.time` timestamps.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Read/Write**: `get('/patients/pat_1')` with `auth = null`.
2. **Unverified Email Spoofing**: `create('/patients/pat_1', { ...valid, workspaceOwnerUid: uid })` with `email_verified: false`.
3. **Cross-Tenant PHI Read**: `get('/patients/pat_other')` where `resource.data.workspaceOwnerUid != auth.uid`.
4. **Identity Spoofing on Create**: `create('/prescriptions/rx_9', { ...valid, workspaceOwnerUid: 'victim_uid' })`.
5. **Shadow / Ghost Field Injection**: `create('/prescriptions/rx_9', { ...valid, isVerifiedByBoard: true })`.
6. **Document ID Poisoning**: `create('/patients/bad$id/with/spaces', validPatient)` (>128 chars or invalid regex).
7. **Resource Exhaustion (1MB String)**: `create('/messages/msg_1', { ...valid, body: 'A'.repeat(20000) })`.
8. **Unbounded Array Injection**: `create('/patients/pat_1', { ...valid, allergies: Array(50).fill('Penicillin') })`.
9. **Client Timestamp Forgery**: `create('/auditLogs/log_1', { ...valid, createdAt: new Date('2020-01-01') })` instead of `request.time`.
10. **Audit Log Tampering**: `update('/auditLogs/log_1', { summary: 'redacted' })` or `delete('/auditLogs/log_1')`.
11. **Terminal State Bypass**: `update('/appointments/apt_1', { status: 'scheduled' })` when existing `status == 'completed'`.
12. **Immortal Owner Reassignment**: `update('/patients/pat_1', { workspaceOwnerUid: 'attacker_uid' })`.
