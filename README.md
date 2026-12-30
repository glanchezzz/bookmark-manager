# Link Cabinet

A personal, local link library with collections, tags and a deliberate reading queue. Its pale rose card catalogue uses serif link titles, compact state markers and horizontal library views, distinct from the portfolio's stock sheet and helpdesk workbench.

Use Node 22 or newer. Run `npm start` and open http://127.0.0.1:3118. Run `npm test` for automated checks. No dependency installation is required; Ruby and Le Wagon stay untouched. The server binds only to this computer.

Links live in this browser's storage. Use fictional/public example links; do not save sensitive or private information in this portfolio demo. No previews, favicons or target URLs are fetched automatically. Links open only when you activate them. Reading status is explicit, not visit tracking. There are no accounts or cloud synchronization. Browser storage may be cleared; download full backups regularly. See [the backlog](BACKLOG.md) for remaining scope. Use one editing tab: snapshot checks detect known stale state but are not an atomic lock.

Browser visual/end-to-end verification and public hosting remain deferred. Automated domain, persistence and HTTP checks do not imply browser testing.

## Keeping and finding links

Create collections under **Organize your cabinet**, then save links with a title, optional notes and comma-separated tags. Tags normalize Unicode, trim whitespace and lowercase; duplicate normalized tags reject. Collection names are unique ignoring case/Unicode compatibility forms. Search covers titles, addresses, notes, tags and collection names; collection and exact-tag filters combine with the current view. Sort by saved time, last change or title. Expand a card's saved note to read/copy it in full.

**Mark read/unread** and **Favorite** record explicit choices. **Archive** hides the link from Saved/To read/Read/Favorites views while retaining its read/favorite state, notes and collection. Restore from Archive; Everything includes both archived and active links. These actions preserve link identity and never visit the target. Only activating the link opens a new tab with `noopener noreferrer`; no preview, favicon or background request is made.

Only HTTP/HTTPS URLs without embedded credentials or raw whitespace/control characters are accepted. URL parsing normalizes hostnames/default ports, and the canonical address must remain within 2,048 characters. Query order and fragments are retained; distinct anchors remain distinct bookmarks. Exact canonical URLs must be unique even when archived. No tracking parameters are removed automatically.

Saved data validates before a single guarded write. Known stale, corrupt, inaccessible or full storage preserves the previous source and failed capture/collection drafts. **Reload saved library** refreshes saved data while keeping live forms; a removed capture collection pauses reload until the draft is copied and another collection selected. Browser page reload still loses memory-only drafts. Corrupt/inaccessible source pauses submissions/structured exports while keeping the last readable view and copyable forms. Original-text download never rewrites data; explicit reload can resume after repair. Storage events warn without silently replacing the view.

Limits: 100 collections, 2,000 bookmarks, collection name 60 characters, title 160, notes 5,000 and up to 12 unique tags of 24 normalized characters. IDs and collection references validate; state changes require booleans and canonical UTC timestamps no earlier than the previous update. There is no externally verified audit history. Tests cover URL safety/idempotence, identities/references, filters, states/chronology, immutable changes, persistence failures, capture-to-archive restoration and HTTP asset boundaries.

Full JSON backups contain all collections, links, notes and states. Incoming, saved and merged libraries validate before a preview/write. Existing IDs retain saved versions; an imported link referencing a conflicting saved collection ID uses the saved collection name. New IDs colliding with a saved normalized URL or collection name reject the whole merge, without remapping. Repeated imports are idempotent. Restore into a fresh workspace to keep exact exported versions. Import/generated-backup bounds are 4 MiB UTF-8; browser quota may be lower. No target links are fetched during import/export.
