# V2 — PO documents / test only
- Issue PO, then attach quotations, invoices, pro forma invoices, comparisons or other supporting documents. PDF/JPG/PNG only, 10 MiB per file, 12 linked files per PO. Final approver signature is now in the approval dialog, not the initial form. Preparer signature remains.
- Open each attachment before signing and tick the review confirmation. SHA-256, byte size and type are checked on authenticated blob download. Signing uses a Firestore transaction to compare the current order and manifest to the reviewed snapshot. Rules freeze the manifest and signature, including legacy signed orders. No mandatory attachment policy was assumed: zero files may be signed after explicit acknowledgement.
- Storage objects are immutable for client users. Removing a draft attachment unlinks it rather than physically deleting it; administrative cleanup of unlinked objects is required. Never remove approved objects with privileged tools. Firestore cannot verify Storage object existence; app verifies hashes and files before approval. Rules do not prove the reviewer actually read a file. The operator account UID is recorded, not proof of the manually typed approver identity. Admin IAM bypasses client rules.
- Files are not merged into the PO PDF. Post-sign invoices are outside the scope of this immutable approval packet.

## Isolated testing, not production
1. Create a separate Firebase project, with Auth, Firestore and Storage enabled; configure test accounts authorized by the rules. Use dummy data only. Storage may require billing. Replace firebase-config.js placeholders in this branch with TEST project config only. Main remains unchanged.
2. Deploy firestore.rules and storage.rules to the test project/bucket only. Grant cross-service rules permissions if prompted. If other Storage rules exist, merge carefully. Set bucket CORS for the test origin (sample cors.v2.json for localhost). See https://firebase.google.com/docs/storage/web/download-files.
3. Serve branch locally or in an isolated HTTPS preview; do not change GitHub Pages source. Test PDF preview on desktop/iOS; if embedded viewer fails use the open/download link. No tests against production.
4. Before release run Firebase emulator Rules tests and browser integration tests. The repository does not contain a preconfigured emulator test suite.

## Acceptance checklist
- Create PO, upload PDF/JPG/PNG, reload and open; remove before signing. Reject oversized or invalid format. Non-team users denied.
- Sign dialog: try without opening a file, or without confirming; both blocked. Open each file, confirm, sign; verify locked list after reload.
- Two sessions: open approval A, modify attachments B; signing A must fail transaction.
- Direct client attempt to modify signed manifest, approved manifest, signatures or delete signed PO must fail. Attempt storage overwrite/delete must fail. Existing receipt/date/status actions remain.
- Test legacy signed/unsigned orders, no-file acknowledgement, PDF export, and absence of production writes. Validate PDF viewer and CORS. Rules enforce file size and MIME; consider malware scanning before wider deployment.
- Before release, back up Firestore and Storage separately, review billing/region/IAM with IT, restore production config only after separate release approval, and publish rules and code in coordinated deployment.

## Free local demo
The branch has Firebase Emulator Suite configuration and a Windows launcher START-V2.cmd. The demo uses project ID demo-value-procurement and localhost only. It cannot access production. Extract the branch ZIP, install Node 22 and Java 21 if absent, then double-click START-V2.cmd. Once ready, open http://127.0.0.1:4000/auth and add a fake local account with the authorized procurement email and a new demo-only password. Then open http://127.0.0.1:5000/index.html#orders. Internet is needed initially for emulator downloads and existing CDN libraries. No cloud billing is required. This launcher has not yet been executed end-to-end. Do not publish the emulator configuration to production.
