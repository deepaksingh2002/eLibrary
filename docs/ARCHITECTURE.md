# How eLibrary connects a quiz to a PDF

[Project overview](../README.md) · [Postman collection](../server/postman/eLibrary-backend.postman_collection.json)

A student reading chapter 3 should be able to check an answer without searching the entire book. eLibrary keeps physical page numbers through extraction, chapter selection and question review. Printed page labels can differ from PDF page numbers.

## Components

```mermaid
flowchart TD
    Client[Next.js reader and PDF.js] --> API[Express API]
    API --> DB[(MongoDB)]
    API --> Files[Cloudinary]
    API --> Study[Study service]
    Study --> Extract[MuPDF page extraction]
    Extract -->|Sparse text| OCR[Sharp and Tesseract.js]
    Extract -->|Readable text| Scope[Select chapter pages]
    OCR --> Scope
    Scope --> AI[Gemini quiz generation]
    AI --> Verify[Match quotes to selected pages]
    Verify --> Result[Questions with source pages]
```

The diagram shows a quiz request that needs extraction and generation. A valid cache hit skips this work. The [guest lesson](../client/app/demo/page.tsx) uses the same reader layout and quiz controls with built-in content.

## A chapter quiz request

1. **Check access.** The [study routes](../server/src/routes/aiStudy.routes.ts) authenticate the request and look up the book before reading cached results. Deleted books are excluded. Readers can access published books.
2. **Check the cache.** The [scope key](../server/src/services/studyScope.ts) combines PDF URL, update and extraction timestamps, question count and chapter. Changing the chapter or replacing the PDF changes the key. The cache stores one slot per book and result type, so switching scopes can trigger regeneration.
3. **Select text.** The [study service](../server/src/services/aiStudyService.ts) uses an inclusive page range for a selected chapter. A missing range or fewer than 200 characters of readable chapter text produces an error. The service does not silently expand a chapter request to the entire book.
4. **Check evidence.** Questions without a matching quote in the selected pages are dropped. When a passage occurs more than once, the first matching physical page is used. The returned question count can therefore be lower than requested.
5. **Review.** The [quiz](../client/components/reader/MCQQuiz.tsx) shows the explanation and source. The [reader](../client/app/(main)/book/%5Bid%5D/read/page.tsx) jumps to the page and displays the excerpt above the PDF. The sample lesson can also highlight its built-in text inline.

## Useful API calls

Replace `:bookId` with a MongoDB book ID. Study and progress routes require a signed-in user.

| Request | Purpose |
| --- | --- |
| `GET /health` and `GET /ready` | Check process health and database connectivity separately |
| `GET /api/ai-study/:bookId/chapter-index` | Inspect detected chapter boundaries |
| `GET /api/ai-study/:bookId/mcq?chapter=3&count=5` | Request 5 questions for chapter 3. Valid counts range from 5 to 20 |
| `GET /api/ai-study/:bookId/key-points` | Retrieve study notes |
| `PATCH /api/progress/:bookId` | Save the last page and percentage read |

## Operational limits

- **Scanned documents.** [OCR](../server/src/ocr/ocrService.ts) defaults to English and only considers eligible pages within the first 100 physical pages. Adjust `PDF_OCR_MAX_PAGES` and language data for other material. Check chapter boundaries manually on scans.
- **External services.** Source matching verifies that a passage exists. Review answer quality, quota failures and long-document latency with permitted sample material before a client demo.
- **Background work.** The quiz route calls generation directly. The separate [BullMQ worker](../server/src/services/aiQueue.ts) requires Redis for queued work. Setting `REDIS_URL` alone does not move quiz requests to that worker. For a separate worker process, build the server, set `RUN_WORKER_IN_API=false` on the API and use `npm run start:worker` in the server directory. Verify queue and database connectivity before relying on it.
- **Document privacy.** A download may expose a shareable asset URL. Use public or sample PDFs until private delivery and retention have been verified.
- **Live checks.** Use separate reader and admin accounts to check access, token refresh, draft visibility and bookmarks after reopening a book. Replace the PDF and compare new citations with the updated source. Test email delivery and database persistence independently of the simulated browser suite.
