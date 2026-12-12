This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/pages/api-reference/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Firebase Google sign-in

Copy `.env.example` to `.env.local` in the `internarea` directory and fill in the
Firebase web app configuration from your Firebase project settings:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=your_web_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_storage_bucket
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
```

In Firebase Authentication, enable the Google sign-in provider and add the
application's domain to the authorized domains list. If sign-in reports an
invalid API key, verify that `NEXT_PUBLIC_FIREBASE_API_KEY` is the Web API key
for the same Firebase project and that its API restrictions permit Firebase
Authentication. Update the environment variables for deployed environments
separately. Restart the Next.js server after changing environment variables.
Do not commit `.env.local`.

If sign-in reports `auth/configuration-not-found`, enable Firebase
Authentication for the project and verify that the web app configuration in
`.env.local` belongs to that same project.

For Vercel, add the exact hostname shown in the deployed site's address bar to
Firebase Authentication → Settings → Authorized domains (for example,
`your-project.vercel.app`; do not include `https://` or a path). Add any custom
domain separately. Preview deployments can have unique hostnames; use a stable
production/custom domain for sign-in or authorize each preview hostname. Set
the `NEXT_PUBLIC_FIREBASE_*` variables in Vercel for the appropriate
environments and redeploy after changing them. Set Vercel's Root Directory to
`internarea`.

## Languages and French verification

The language selector supports English, Spanish, Hindi, Portuguese, Chinese,
and French. UI text changes in place without navigating away or resetting the
current session. Browser preferences are saved locally; signed-in preferences
are saved to the backend and take precedence on future logins and devices.
Selecting French sends a one-time code to the verified email on the signed-in
Firebase account. French is applied only after code verification.

Configure the backend variables documented in
[backend/README.md](../backend/README.md) for Firebase Admin verification,
MongoDB, and SMTP email delivery. Set `NEXT_PUBLIC_API_BASE_URL` to that
backend's `/api` URL in the frontend environment. Static interface text is
translated from the app's local catalogs; user-authored listings and other
unrecognized text remain in their original language rather than being sent to
a third-party translation service. Preference audit history is shown on the
signed-in user's profile.

You can start editing the page by modifying `pages/index.tsx`. The page auto-updates as you edit the file.

[API routes](https://nextjs.org/docs/pages/building-your-application/routing/api-routes) can be accessed on [http://localhost:3000/api/hello](http://localhost:3000/api/hello). This endpoint can be edited in `pages/api/hello.ts`.

The `pages/api` directory is mapped to `/api/*`. Files in this directory are treated as [API routes](https://nextjs.org/docs/pages/building-your-application/routing/api-routes) instead of React pages.

This project uses [`next/font`](https://nextjs.org/docs/pages/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn-pages-router) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/pages/building-your-application/deploying) for more details.
