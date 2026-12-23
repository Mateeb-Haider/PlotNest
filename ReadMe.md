# PlotNest

A property listing platform where owners list homes for sale or rent and buyers contact them directly. Built with the MERN stack (MongoDB, Express, React, Node.js) and deployed on Vercel.

- Live app: [plot-nest-estate.vercel.app](https://plot-nest-estate.vercel.app)
- Source: [github.com/Mateeb-Haider/PlotNest](https://github.com/Mateeb-Haider/PlotNest)

## The problem

Property portals are often slow to search and hard to post on. Upload forms are long, layouts are cluttered, and filters rarely match how people actually describe what they want. Owners also end up paying agents just to get a listing seen.

## The solution

PlotNest keeps the flow short on both sides:

- **Owners** create a listing in a few minutes: type, address, rooms, photos and price. They can edit or remove it any time from their account.
- **Buyers and renters** search by city, price, bedrooms, bathrooms, furnishing and parking, save homes they like, and email the owner from the listing page.

## Features

- Sign up and sign in with email or Google, using JWT in an httpOnly cookie
- Create, edit and delete listings with up to six photos, stored on Cloudinary
- Search with filters, sorting and pagination, with filters kept in the URL so results can be shared
- Listing pages with a photo viewer, key facts, a map link and similar homes
- Saved homes, stored in the browser
- An account page to manage your profile and listings

## AI features

PlotNest uses Claude (Anthropic) for:

- **Search by description.** "Furnished 2 bed for rent in Lahore under $1,500" becomes the matching filters.
- **Assistant.** A chat panel on every page that searches live listings and answers questions about using the site.
- **Listing writer.** Drafts a title and description from the owner's details and notes.
- **Price suggestion.** Suggests a price range by comparing similar listings on the site.
- **Listing insights.** Highlights, things to check and a price verdict on each listing page.

Every AI feature has a rule-based fallback, so the app works without an API key. AI endpoints are rate-limited per visitor.

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | React 19, Vite, Tailwind CSS, Redux Toolkit, React Router, Swiper |
| Backend | Node.js, Express 5, Mongoose 8, JWT, bcrypt |
| Services | MongoDB Atlas, Cloudinary, Firebase Auth (Google), Anthropic API |
| Hosting | Vercel (frontend and API) |

## Challenges

**Sign-in broke after deployment.** Everything worked locally, but in production users could not stay signed in. The frontend and API run on different domains, so the browser dropped the auth cookie. The fix was to set the cookie with `httpOnly`, `secure` and `sameSite: "None"` in production (and `Lax` locally), clear it with the same options on sign-out, and send every request with `credentials: "include"`.

**Ownership checks.** Owner checks compared a MongoDB ObjectId with a string, so they failed even for the real owner. Creating a listing also trusted the owner ID sent by the client. The API now compares IDs as strings, takes the owner from the signed-in user, and returns 403 when someone edits or deletes a listing they don't own.

**Keeping AI optional.** The AI features had to work without an API key during development. Each endpoint tries Claude first and falls back to a rule-based version, and the response says which one answered.

## Run locally

1. Start MongoDB. Use an Atlas connection string, or run it in Docker:
   ```bash
   docker run -d --name plotnest-mongo -p 27018:27017 mongo
   ```
2. Copy `api/.env.example` to `api/.env` and `client/.env.example` to `client/.env`, then fill them in. For Docker, use `MONGO=mongodb://localhost:27018/plotnest`.
3. Start the API:
   ```bash
   cd api
   npm install
   npm run seed   # optional: demo users and listings
   npm run dev
   ```
4. Start the frontend:
   ```bash
   cd client
   npm install
   npm run dev
   ```

The seed script creates two local demo accounts: `demo@plotnest.test` and `sara@plotnest.test`, both with password `demo1234`.

To enable Claude, set `ANTHROPIC_API_KEY` in `api/.env`, or sign in with `ant auth login` and set `AI_ENABLED=true`.

If API calls fail, check that the API port matches `VITE_API_BASE_URL`, that `FRONTEND_URL` has no trailing slash, and that `GET /api/health` reports the database as connected.

## What I learned

- Test authentication on the deployed site, not just locally. Cookie settings that work on one domain can fail across two.
- Enforce ownership on the server and never trust IDs sent by the client.
- Clear cookies with the same options used to set them.
- Build a fallback for any external service the app depends on.
