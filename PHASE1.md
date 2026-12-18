# Phase 1 verification and handoff

## What changed

- Reader progress now stores lastPage alongside progress. Existing records use a clamped percentage estimate until a page change. A pending save is sent on navigation and page hide. A lost network connection or forced browser termination can still prevent persistence.
- The quiz UI keeps “All chapters” selected. Chapter requests use a shared deterministic chapter list and pass only text from the chosen range. A missing range or insufficient text stops generation. The quiz service skips unverified fallback questions and checks that each quote occurs on a physical source page. The UI shows that page after submission. The checks cannot prove semantic accuracy.
- Cache reads check publication and deletion before accessing results. Cache scope includes PDF URL, book update and extraction timestamps, requested question count and chapter. The old unique index remains valid. Switching chapters replaces one cache slot and can trigger more AI calls.
- Server middleware checks current account role and deletion. Public catalogue queries select display fields and omit storage identifiers and uploader email. Client data is cleared on account changes. Axios and RTK Query coordinate session refresh.
- PDF extraction uses MuPDF and Tesseract.js with Sharp preprocessing. Sparse pages receive OCR individually. Physical page numbers are preserved. Concurrent requests for the same URL and title share an in-flight operation in the same process.
- Homepage and metadata no longer claim unverified usage totals. The source archive excludes dependencies, logs, local secrets and build output.

## Verification

The Next.js production build succeeded and generated 17 static pages. Signed-in browser flows remain to be tested.

Both apps were installed separately from their lockfiles on Linux using Node 24. The server uses legacy peer dependency resolution for the existing dependency tree. npm test builds TypeScript and executes 6 Jest tests and 12 Node tests, all passing. The mixed PDF fixture exercises actual MuPDF and English OCR. The API test sends local HTTP requests with mocked database lookups. The quiz service test substitutes model output. No private PDF was uploaded or sent to a model.

## Before a client demonstration

1. Start a test database. Check the readiness endpoint. Create a reader and a dedicated admin. Verify sign-in, token refresh, logout and switching between them in one browser.
2. Upload a permitted PDF. Verify that drafts stay hidden. Publish it, open the reader, bookmark a page and reopen after navigation. Check page 123 of a 500-page document and the final page.
3. Review extracted chapter boundaries against printed headings. Try a text PDF, a scan, and mixed pages. Compare each generated answer with the actual cited page. Record rejected, incorrect and duplicate questions. Test missing quota and retry.
4. Replace the PDF and verify the next quiz reflects the replacement. Check long documents for timeouts. Confirm browser behavior on mobile and desktop.
5. Use only demonstration material until private asset delivery, retention and access policies are verified. Existing Cloudinary assets have not been migrated. An authenticated download can still return a shareable URL. Public catalogue filtering alone does not make assets private.

## Remaining work

Live database persistence, Gemini output and quota, Cloudinary delivery, SMTP, Docker Compose and hosted behavior need independent verification. Chapter detection remains heuristic. OCR uses a Tesseract.js worker and defaults to processing eligible pages within the first 100 physical pages. Durable background processing, retry management and long-document performance testing are still open. Redis is optional and enabling it alone does not move these routes into a worker. No teacher portal, new branding, public deployment or live data migration is included.
