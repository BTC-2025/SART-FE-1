# Kanchira Admin

The Kanchira React Admin interface now runs inside the Next.js App Router. The
admin and super-admin screens use same-origin Next.js Route Handlers at `/api/*`;
the route handlers reuse the existing MongoDB models and controller logic from
`SART-BE-1-Admin`.

## Setup

1. The app automatically loads the sibling `SART-BE-1-Admin/.env` for local
   development when that file exists. Otherwise, copy `.env.example` to
   `.env.local` and provide the MongoDB, JWT, Cloudinary, and OTP-provider
   values required by the features you use.
2. Install dependencies with `npm install`.
3. Start the app with `npm run dev`, then open `http://localhost:3000`.

`MONGO_URI` (or `MONGODB_URI`), `JWT_SECRET`, and `JWT_REFRESH_SECRET` are
required for database access and authentication. Explicit environment values
and `.env.local` take precedence over the sibling backend `.env`. Cloudinary
credentials are required for image uploads. SMS and email credentials are
needed for their respective OTP flows. MongoDB `mongodb+srv` URLs are resolved
using the same public DNS resolvers as the existing backend.

The previous `REACT_APP_API_URL` setting is no longer used. Set
`NEXT_PUBLIC_API_URL` only when the API should be mounted somewhere other than
the default same-origin `/api` path.

## Build

Run `npm run build` to validate the production app.
