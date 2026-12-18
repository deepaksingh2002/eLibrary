# eLibrary · Phase 1

A digital library with a Next.js reader and an Express API. Students can resume a PDF, save bookmarks and practice with questions based on the selected chapter. The quiz review displays a passage and its physical PDF page when the source checks pass.

This version is for local evaluation with sample material. See [verification and limits](PHASE1.md) before using it for a client.

## Windows quick start

Install Node.js 24 and Docker Desktop with Linux containers enabled. Extract the ZIP to a new folder. Open PowerShell in the folder containing this README.

```powershell
Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env.local
node -e "for(let i=0;i<3;i++) console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

Put the three different generated values into JWT_ACCESS_SECRET, JWT_REFRESH_SECRET and CRON_SECRET in server/.env. Fill in the three Cloudinary settings for uploads. For AI, set GEMINI_API_KEY, GEMINI_MODEL and GEMINI_EMBEDDING_MODEL to values available to your provider account. Leave SMTP values empty unless setting up email. Never commit real environment files.

```powershell
docker compose up --build -d
docker compose logs api
Invoke-RestMethod http://localhost:5000/ready
Set-Location client
npm ci
npm run dev
```

Open [the frontend](http://localhost:3000) after the API reports ready. Compose runs a separate local MongoDB with a persistent volume and overrides MONGO_URI. It also provides the PDF and OCR tools inside the API container. To stop the backend run `docker compose down` from the project root. The named volume remains.

### Optional local admin

For the new local demo database only, temporarily set ADMIN_EMAIL and ADMIN_PASSWORD in server/.env to a new dedicated test account. The provided admin script promotes and resets any matching account. In a second terminal at project root run `docker compose run --rm api node dist/scripts/createAdmin.js`. Remove those temporary settings afterwards. Sign in and upload your own test PDF. A two-page extraction sample is in server/tests/mixed.pdf. Use longer notes for quizzes.

## Native setup and tests

Use Node.js 24. MuPDF, Sharp and Tesseract.js are installed with the server. Tesseract.js needs access to English language data on first use. For offline tests copy eng.traineddata into server/.cache/tessdata before running npm test. Run the following from the root in the same environment.

```sh
cd server
npm ci
npm test
```

The tests use Jest and Node's test runner, live local PDF processing and controlled substitutes for external services. They do not require database or API credentials. Keep client and server together because the tests import the reader position helper. For native development, configure server/.env and a running MongoDB first, then run `npm run dev` in server. Use a separate terminal for the frontend.

```sh
cd client
npm ci
npm run build
npm start
```

Set NEXT_PUBLIC_API_URL to the API origin without /api before building. The API exposes /health for process health and /ready for database connectivity. Do not run the native and Compose backends simultaneously on port 5000.


## Background processing

Local development can use inline execution without Redis. For production queue jobs configure REDIS_URL and run `npm run start:worker` in server after building. The study endpoints still generate results directly. See [the engineering log](docs/FIXLOG.md) for the earlier worker, search and flashcard changes.
