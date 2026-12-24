# Glow Haven — Frontend

React + Vite storefront for Glow Haven, covering the Cosmetics and Atelier departments.

## Tech Stack

- React 18 + Vite 8
- React Router 7
- Tailwind CSS 3
- HttpOnly cookie sessions through `src/api/http.js` (no auth tokens in `localStorage`)
- Backend-owned Google OAuth with one-time code exchange

## Getting Started

```bash
npm install
npm run dev
```

The frontend sends API requests to same-origin `/api` by default. Local Vite proxies `/api` to `http://localhost:5000`, and the production Netlify proxy (`public/_redirects`) forwards `/api/*` to `https://glowhaven-bn.onrender.com/api/:splat`. Configure `frontend/.env` from `frontend/.env.example`:

```env
VITE_API_URL=/api
VITE_OAUTH_START_URL=http://localhost:5000/api/auth/google
```

For production builds, set `VITE_API_URL=/api` and `VITE_OAUTH_START_URL=https://glowhaven-bn.onrender.com/api/auth/google` in the build environment (or `frontend/.env.production` locally). Environment files are ignored by Git; configure the same values in Netlify when the repository does not include them.

The backend requires the variables documented in `backend/.env.example`, including `FRONTEND_URL`, `GOOGLE_CALLBACK_URL`, independent strong `JWT_SECRET` and `OAUTH_STATE_SECRET` values, and MongoDB/Google OAuth credentials. Production rejects insecure URLs and placeholder secrets. Set `TRUST_PROXY_HOPS=1` (the production default) behind one trusted reverse proxy and confirm that Netlify forwards the backend's `/api`-scoped `Set-Cookie` headers and `X-CSRF-Token` requests.

### Scripts

- `npm run dev` — start the dev server
- `npm run build` — production build
- `npm run preview` — preview the production build
- `npm test` — run the `http.js` cookie/CSRF/refresh tests with Node's test runner

## Landing Page (`/`)

Sections render in this order (`src/pages/Home.jsx`):

1. `Hero`
2. `FeaturedCollections`
3. `BestSellers` — featured best sellers (max 4)
4. `BrandStory`
5. `TrendingProducts` — "Trending Now" (max 4)
6. `SareeSale` — "Draped in Grandeur": Atelier sarees with 30%+ off, sorted by highest discount (max 4), fetched via `GET /api/products?department=atelier&category=Sarees&minDiscount=30`, with "View All" linking to `/atelier?category=Sarees`
7. `Testimonials`
8. `Newsletter`

## Routes

| Route | Page |
| --- | --- |
| `/` | Home |
| `/cosmetics` | Cosmetics storefront (supports `?category=`, `?search=`, `?sort=`, `?page=`) |
| `/atelier` | Atelier storefront (supports `?category=`, `?search=`, `?sort=`, `?page=`) |
| `/shop` | Redirects to `/cosmetics` preserving query params |
| `/product/:id` | Product detail (color variants, Add to Bag) |
| `/cart` | Cart |
| `/checkout` | Checkout (protected) |
| `/order-placed` | Order confirmation |
| `/offers` | Offers |
| `/about` | About |
| `/login`, `/auth/callback` | Auth |
| `/profile`, `/orders`, `/order/:orderId` | Account + orders (protected) |
| `/admin/*` | Admin dashboard (protected, admin only) |

## Key Frontend Behavior

- **Departments**: Cosmetics (`/cosmetics`) and Atelier (`/atelier`) share the storefront components; `/shop` redirects to Cosmetics.
- **Color variants**: Products with `hasColors` expose per-color `colorId`, `name`, `hex`, `img`, `price`, and `stock`. Cart identity uses `getCartItemKey` from `src/contexts/CartContext.jsx` (`colorId`, falling back to color `id` or `hex`) so different colors of the same product stay separate.
- **Cart**: Carted product names on `/cart` link back to `/product/:id`.
- **Add to Bag**: On product detail, the button shows "Bagged It Beautifully" with a check icon for 2 seconds after adding.
- **Checkout**: Sends color snapshots (`colorId`, `name`, `hex`, `img`) with each order item and includes color details in the WhatsApp order message.
- **Product cards**: `ProductCard` quick-add uses the first color variant (if any) with its `colorId` and image.
- **Cookie authentication**: `src/api/http.js` sends `credentials: 'include'`; the backend sets `HttpOnly` `gh_access` (`/api`) and `gh_refresh` (`/api/auth`) cookies plus a readable `gh_csrf` cookie (`/`). Mutating requests send `X-CSRF-Token`. A single-flight refresh retries an expired request once, and failed refresh dispatch `glowhaven-auth-expired` so `AuthContext` clears the user. Production cookies are `Secure`, `SameSite=Lax`.
- **Google sign-in**: the login page navigates to `VITE_OAUTH_START_URL`; the backend handles Google OAuth and redirects to `/auth/callback#code=...`. `AuthCallback` removes the fragment and exchanges the 60-second single-use code at `POST /api/auth/google/exchange`. Failures redirect to `/login?error=google_auth_failed`.
- **Logout and password change**: both use cookie-authenticated API calls. Logout revokes the refresh-token family; password change revokes all sessions and increments `tokenVersion`, then navigates to `/login`. Access JWTs are stateless and can remain valid for up to 15 minutes after logout.

## Project Structure

```
src/
  api/          http.js cookie client, config.js, database.js API wrappers
  components/   common, home, products, cart, admin
  contexts/     AuthContext, CartContext
  pages/        Route pages
tests/
  http.test.js  Cookie/CSRF/refresh client tests
```

## Catalog Data

Both departments carry 20 seeded products (40 total) with INR pricing, MRP/discounts, and Pexels imagery.

- **Cosmetics (20 products, 13 categories)**: defined in `backend/src/config/productsData.js`; seed with `npm run seed:cosmetics` (or `npm run seed`) from `backend/`.
- **Atelier (20 garments)**: defined in `backend/src/config/garmentsData.js`; seed with `npm run seed:garments` from `backend/`.

Both seeders are idempotent (upsert by SKU) and only clean up stale SKUs matching their managed prefixes.

See the root `CHANGELOG.md` for recent changes, the root `AGENTS.md` for project rules, the root `SECURITY_RISK_REPORT.md` for the latest security risk assessment and remediation priorities, and the root `DEPLOYMENT_READINESS_REPORT.md` for deployment configuration and the secret-scan results.
