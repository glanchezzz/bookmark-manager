# Portable library walkthrough

Use a fresh browser profile. Back up personal data before experimenting. The demo contains fictional notes and public example.com links.

1. Import demo-backup.json and confirm its preview: two collections, a favorite unread guide, and a read archived reference.
2. Edit the guide title and URL to https://example.com/reading-updated. Rename its collection. IDs, collection references, creation time and states should remain intact.
3. Mark the guide read, archive, then restore it. Reading and favorite states should survive. These actions fetch no remote page; opening a link yourself navigates in a new tab.
4. Export fresh JSON and import into a fresh workspace for an exact restore. Re-importing should add no duplicates. Import into an existing workspace is additive: saved IDs win conflicts. New IDs colliding with normalized URLs or collection names reject the merge.
5. Start an edit in one tab, change its fields in another, then try the app data-reload action. Changed editable context should block reload until the draft is copied or cancelled. Unchanged drafts may survive app reload; a full browser page reload discards in-memory drafts. Collection rename drafts have the same stale-name protection.

This is a manual guide, not a claim of completed browser checks. Browser visual and end-to-end verification remain deferred. Automated tests use in-memory storage and fetch no remote addresses.
