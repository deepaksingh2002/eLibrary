# eLibrary

[![Verify eLibrary](https://github.com/deepaksingh2002/eLibrary/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/deepaksingh2002/eLibrary/actions/workflows/check.yml)

Read a PDF, practice one chapter at a time and check each answer against the original page. eLibrary connects a PDF reader with AI-generated quizzes so students can go straight from a missed question to the passage they need to review.

[Try the sample](#try-the-sample) · [Architecture](docs/ARCHITECTURE.md) · [API collection](server/postman/eLibrary-backend.postman_collection.json) · [Tests](#tests)

![Computer Networks sample with the answer explanation and its highlighted source on page 124](docs/screenshots/study.png)

## Try the sample

With Node.js 24 and npm installed, run the frontend from a fresh checkout.

```sh
git clone https://github.com/deepaksingh2002/eLibrary.git
cd eLibrary/client
npm ci
npm run dev
```

Open [the guest lesson](http://localhost:3000/demo). Select **TCP**, check your answer, then choose **View source**. On a phone, open **Study tools** to start. The sample uses three built-in pages and two fixed questions. It works without a login, database or AI key.

## What students can do

- Search the catalogue, filter books and resume reading at the last saved page.
- Navigate chapters, bookmark pages and adjust the PDF view.
- Generate practice questions for one chapter or the entire book. Follow a citation back to its PDF page and retry missed questions.
- Review reading activity, streaks and monthly goals from the dashboard.

<details>
<summary>View the dashboard with sample student data</summary>

![Student dashboard showing a book in progress, a monthly goal and weekly reading activity](docs/screenshots/dashboard.png)

Captured from the production build with simulated API responses.

</details>

## How it works

The **Next.js and TypeScript** client uses PDF.js for rendering and RTK Query for API requests. **Express and MongoDB** manage the catalogue, user accounts and progress. Cloudinary stores uploaded files.

MuPDF extracts page text. Pages with too little readable text can go through OCR using Sharp and Tesseract.js. When Gemini generates a quiz, the server checks each quoted passage against the selected pages before returning the question. A matching quote helps readers check the answer themselves. It cannot guarantee the answer is correct.

See [architecture and limitations](docs/ARCHITECTURE.md) for the request flow, cache rules, OCR limits and deployment checks.

## Run the full application

Use Node.js 24 and Docker Compose with Linux containers. Start in the repository root. Copy [the server example](server/.env.example) to `server/.env` and [the client example](client/.env.example) to `client/.env.local`. Keep both local files out of Git.

| Configuration | Local setup |
| --- | --- |
| Authentication | Assign different random values to `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` and `CRON_SECRET`. |
| File storage | Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET`. API startup requires all three. |
| AI study tools | Set `GEMINI_API_KEY` and choose `GEMINI_MODEL` and `GEMINI_EMBEDDING_MODEL` supported by your account. Live calls can incur charges. |
| Database and API | Compose sets `MONGO_URI`. Keep `NEXT_PUBLIC_API_URL=http://localhost:5000` without an added `/api`. |
| Optional services | Leave Redis and SMTP credentials blank for local reading. Configure all SMTP fields together to enable email. |

Generate three independent values locally. Use one line per secret.

```sh
node -e "for(let i=0;i<3;i++) console.log(require('node:crypto').randomBytes(48).toString('hex'))"
docker compose up --build -d
docker compose logs api
```

Check [database readiness](http://localhost:5000/ready). Start the client with `npm ci` and `npm run dev` inside `client/`, restarting it if the environment changed. Open [eLibrary](http://localhost:3000). Run `docker compose down` from the root to stop the API and MongoDB. The database volume persists.

<details>
<summary>Load a test book into an empty local database</summary>

Use a dedicated test account. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` temporarily in `server/.env`. The script promotes and resets a matching account, so use it only on your local test database.

```sh
docker compose run --rm api node dist/scripts/createAdmin.js
```

Remove both values, sign in and publish a PDF you have permission to use. [The two-page fixture](server/tests/mixed.pdf) exercises text extraction and OCR. Choose longer material with chapter headings for quiz generation.

</details>

## Tests

From the repository root, run the same checks as [GitHub Actions](.github/workflows/check.yml). The browser suite uses Linux Chromium. OCR needs English language data. For offline OCR, place `eng.traineddata` in `server/.cache/tessdata/` as shown in the workflow.

```sh
cd server
npm ci
npm run lint
npm test
cd ../client
npm ci
npm run lint
npm test
npm run build
npm ci --prefix tests
node tests/ui.mjs
```

The browser suite starts a local production build on port 3436. It uses a real PDF with simulated API responses. For the same environment as CI, build with `NEXT_PUBLIC_API_URL` unset and no local environment files. Live Gemini, Cloudinary, SMTP and database integration need separate checks.

Built by [Deepak Singh](https://github.com/deepaksingh2002) · [LinkedIn](https://www.linkedin.com/in/deepaksingh2002/)
