# Stockroom frontend

React + TypeScript inventory dashboard backed by the Spring API.

## Run locally

1. Start MongoDB, then start the backend from `backend/` with `./mvnw spring-boot:run`.
2. Install frontend dependencies with `npm install`.
3. Start the dashboard from `frontend/` with `npm run dev`.

Vite serves the app at `http://localhost:5173` and proxies `/api` requests to
`http://localhost:8080`. Set `VITE_API_BASE_URL` in a local `.env` file to
override the API base URL.

Sign in with the initial owner account configured by `OWNER_USERNAME` and
`OWNER_PASSWORD` in the backend, or choose **Create a workspace** to register
an account. Each account's inventory, products, and sales are private to that
account. The JWT is kept in the current browser tab's session storage and sent
as a Bearer token with API requests. Use **Account** in the inventory header to
change the username or password; the current password is required to confirm
changes.

To record sales, create products and configure an **Inventory recipe** for each
one in **Manage products**. Recipe quantities use the unit of the selected
inventory item and describe the amount consumed per product. Sales deduct
those quantities and are rejected when any required ingredient is out of
stock.

## Build

Run `npm run build` to type-check the app and create the production bundle in
`dist/`.
