# Stockroom

Stockroom is a React inventory dashboard backed by a Spring Boot API and MongoDB.
The Railway deployment uses separate frontend and backend services; the backend
connects to MongoDB Atlas.

The repository root also contains a backend-only Dockerfile. For this
two-service deployment, set each Railway service's root directory as described
below so it uses the Dockerfile in its own service directory.

## Deploy to Railway

Create two Railway services from this repository:

1. Set the backend service root directory to `/backend` and its config file to
   `/backend/railway.toml`.
2. Set the frontend service root directory to `/frontend` and its config file to
   `/frontend/railway.toml`.
3. Generate a public domain for the backend. Set these backend service variables:
   - `MONGODB_ATLAS_URI`: Atlas connection URI including the `Shop` database.
   - `JWT_SECRET`: a randomly generated secret with at least 32 bytes, for example
     `openssl rand -base64 48`.
   - `OWNER_USERNAME` and `OWNER_PASSWORD`: credentials for the initial owner
     account.
   - `APP_CORS_ALLOWED_ORIGINS`: the frontend's exact public origin, including
     `https://` and without a trailing slash.
4. Set `VITE_API_BASE_URL` on the frontend service to the backend's public origin,
   including `https://` and without `/api`. This must be available during the
   Docker build because Vite embeds it in the static bundle.
5. Deploy the backend, then the frontend. Check `/actuator/health` on the backend
   and `/health` on the frontend before signing in.

The backend Docker image activates the `railway` Spring profile. That profile
requires the Atlas URI, JWT secret, initial owner credentials, and allowed
frontend origin; deployment fails at startup rather than using development
defaults when any are missing. The owner account is only created if it does not
already exist. Change its password after the first sign-in.

Keep all credentials in Railway service variables; do not commit them or place
them in the frontend. Atlas access must be configured for the Railway backend.

## Sign-up, products, and recipes

Sign in with the initial owner credentials or choose **Create a workspace** on
the sign-in screen. Workspaces are isolated by owner account.

Before recording sales, add inventory items with their units, then create each
product and configure its inventory recipe from **Manage products**. Recipe
quantities are the amounts of each inventory item used for one product, in that
item's unit (for example, `0.25 kg` of flour). Only active products with a
saved recipe can be added to a sale. The backend checks all required stock,
deducts it, and records the corresponding stock movements when a sale is
recorded; a sale is rejected if stock is insufficient.

Railway's `railway` profile uses MongoDB transactions to keep the sale, stock
deductions, and stock movements consistent. MongoDB transactions require a
replica set; Atlas provides this. Local standalone MongoDB is suitable for
development but does not provide the same cross-document rollback behavior.

## Local development

Start MongoDB and the backend from `backend/` with `./mvnw spring-boot:run`.
Start the dashboard from `frontend/` with `npm install` and `npm run dev`. The
frontend's empty `VITE_API_BASE_URL` uses Vite's `/api` proxy to
`http://localhost:8080`; local backend settings retain their development
fallbacks.
