# Ledger frontend

Next.js App Router frontend for the Express expense-tracker API.

## Run locally

1. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_API_URL` if the
   backend is not at `http://localhost:4000/api`.
2. Start the backend from the repository root with `npm start`. Configure its
   `FRONTEND_URL` as `http://localhost:3001`.
3. From this directory, install dependencies and start the frontend:

   ```sh
   npm install
   npm run dev
   ```

   Open `http://localhost:3001`.

Useful checks:

```sh
npm run lint
npx tsc --noEmit
npm run build
```

The browser sends the backend's HttpOnly auth cookie with credentialed API
requests. The frontend stores no session token. Set the production frontend's
`NEXT_PUBLIC_API_URL` to the deployed API URL (including `/api`) before the
Vercel build, and set the API's `FRONTEND_URL` to the frontend's exact origin.
In production, the API sets a `Secure`, `SameSite=None` cookie so cross-site
API requests can include the session.
Browsers may block third-party cookies, so deploying both apps under the same
site (for example, on subdomains of one custom domain) is the most reliable
setup.

## API constraints reflected in the UI

- The backend monthly summary accepts a month number and uses the server's
  current year. The month selector therefore covers months in that year only.
- Category totals are calculated from the authenticated expense list because
  the backend has no category-summary endpoint.
- Amounts have no currency metadata in the API, so the UI formats them as
  localized decimal numbers without assuming a currency.
