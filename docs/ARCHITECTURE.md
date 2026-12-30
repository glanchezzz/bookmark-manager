# Link Cabinet local release

Core local scope is complete: capture, collections/tags, search/views, read/favorite/archive states, stable editing, backups, draft recovery and reports. Browser visual/end-to-end verification and public hosting remain deferred. Automated domain/storage/HTTP checks do not imply browser testing.

## Safe identities and state

A version-one library holds at most 100 collections and 2,000 bookmarks. IDs are stable and bounded. Collection names are unique after Unicode compatibility normalization/case folding. Tags normalize compatibility forms, trim, lowercase and sort; at most 12 unique tags of 24 characters are allowed. Notes/titles are bounded inert text. Bookmark references must target a saved collection or null.

Only HTTP/HTTPS URLs without credentials or embedded raw whitespace/control characters are accepted. Native URL parsing canonicalizes hostname/default ports; both input and canonical output are bounded to 2,048 characters. Normalization is idempotent. Query order and fragments remain meaningful; exact canonical addresses are unique across active and archived records. No target URL, preview or favicon is fetched automatically. User-activated anchors use noopener/noreferrer in a new tab; dynamic content uses textContent/value.

New bookmarks start unread, unarchived and not favorited. Explicit boolean state changes reject no-ops and timestamps earlier than the previous update. Saved time remains fixed. Archive preserves read/favorite state; active/unread/read/favorite views exclude archived records, while Everything includes them. Search, exact tag/collection and view filters compose with deterministic saved/update/title sorting.

## Editing and draft references

Bookmark edits change only title, URL, notes, tags and collection. Original editable fields must match; unrelated reading/favorite/archive changes do not stale that baseline. IDs, creation time and current states persist. URL uniqueness, collection references and timestamp chronology revalidate. Collection renames require their original name, preserve IDs/references and reject duplicate names. There is no externally verified or tamper-proof audit history.

Capture and new-collection forms remain static. Bookmark-edit and collection-rename drafts are keyed by ID and retain their original bases through filtering and other actions. Explicit reload checks all original bases and both capture and newly selected edit collection references before replacing the readable library. A removed selected draft collection blocks reload even if the saved bookmark itself is unchanged. Changed/removed original records pause reload until the draft is copied/canceled. An actual browser page reload loses memory-only drafts.

## Persistence and portability

One validated library lives under `linkCabinet.v1`. Full validation and a raw snapshot comparison precede one write; memory changes and form resets follow successful persistence. Quota, corruption, access and known-stale failures preserve source/drafts. localStorage lacks an atomic compare-and-write lock, so use one editing tab. Storage events warn without silently rebasing. Read-only mode retains the last readable view and editable/copyable fields while pausing submissions/structured exports. Original-text download never rewrites data; explicit reload can resume after repair.

JSON backups use wrapper version one and a 4 MiB UTF-8 bound before parsing and on generation. Incoming, saved and merged libraries validate before a preview/write. Existing collection/bookmark IDs retain saved versions. Imported links referencing a conflicting saved collection ID use its saved name. Different IDs colliding on collection names or canonical URLs reject the entire merge; IDs are never remapped and timestamps do not choose winners. Repeated imports are idempotent. Exact restoration requires a fresh workspace; browser quota may be lower than the backup bound.

CSV/text reports reuse the current view, search, tag, collection and ordering. They include complete notes/URLs, current collection names, states and UTC timestamps. CSV cells are quoted and formula-like text is prefixed. Reports are not restorable backups. Every structured export checks source freshness and fetches no targets.

## Runtime and verification

The dependency-free Node server binds to loopback and serves only app assets, excluding Git/runtime data/tests. There are no accounts, cloud synchronization, extensions, scraping, background link checks, analytics or external fonts. Use fictional/public example links in the portfolio demo.

Tests cover URL safety/idempotence, normalized identities, bounds/references, immutable editing, states/chronology, filters, backup collisions, quota/corrupt/stale failures, selected-draft-reference recovery, report safety and HTTP boundaries. The fictional fixture and portable lifecycle verify edits, collection renames, state restoration, fresh backup restore, repeated imports and conflict retention. WALKTHROUGH.md describes manual checks without claiming completion.
