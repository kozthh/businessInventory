export interface InventoryItem {
  id: string;
  name: string;
  unit: string;
  quantity: number;
  reorderLevel: number;
  price: number;
  boughtDate: string | null;
  updatedAt: string | null;
}

export interface Product {
  id: string;
  name: string;
  price: number;
  active: boolean;
  recipe: RecipeIngredient[];
}

export interface RecipeIngredient {
  inventoryItemId: string;
  quantityPerProduct: number;
}

export interface UpdateProductRecipeRequest {
  ingredients: RecipeIngredient[];
}

export interface CreateProductRequest {
  name: string;
  price: number;
}

export interface UpdateProductRequest {
  name: string;
  price: number;
}

export interface CreateSaleRequest {
  paymentMethod: string;
  lines: Array<{
    productId: string;
    quantity: number;
  }>;
}

export interface SaleResponse {
  id: string;
  paymentMethod: string;
  items: Array<{
    productId: string;
    name: string;
    quantity: number;
    unitPrice: number;
  }>;
  totalAmount: number;
  createdAt: string;
}

export interface CreateInventoryItem {
  name: string;
  unit: string;
  initialQuantity: number;
  reorderLevel: number;
  price: number;
}

export interface StockAdjustment {
  quantity: number;
  reason: string;
}

export interface LoginResponse {
  username: string;
  token: string;
  tokenType: string;
  expiresInMillis: number;
}

export interface AccountUpdateResponse {
  username: string;
  token: string;
  tokenType: string;
  expiresInMillis: number;
}

export interface UpdateAccount {
  currentPassword: string;
  username?: string;
  newPassword?: string;
}

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");
const authTokenKey = "stockroom.auth.token";
const authUsernameKey = "stockroom.auth.username";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function getAuthToken() {
  return sessionStorage.getItem(authTokenKey);
}

export function setAuthToken(token: string) {
  sessionStorage.setItem(authTokenKey, token);
}

export function getAuthUsername() {
  return sessionStorage.getItem(authUsernameKey);
}

export function setAuthUsername(username: string) {
  sessionStorage.setItem(authUsernameKey, username);
}

export function clearAuthToken() {
  sessionStorage.removeItem(authTokenKey);
  sessionStorage.removeItem(authUsernameKey);
}

async function request<T>(
  path: string,
  init?: RequestInit,
  authenticated = true,
): Promise<T> {
  let response: Response;
  try {
    const headers = new Headers(init?.headers);
    headers.set("Content-Type", "application/json");
    const token = authenticated ? getAuthToken() : null;
    if (token) headers.set("Authorization", `Bearer ${token}`);

    response = await fetch(`${apiBaseUrl}/api${path}`, {
      ...init,
      credentials: "omit",
      headers,
    });
  } catch {
    throw new Error("Could not reach the API. Check that the backend is running.");
  }

  if (!response.ok) {
    const body = await response.text();
    let message = body;
    try {
      const error = JSON.parse(body) as {
        message?: string;
        error?: string;
        detail?: string;
      };
      message = error.message ?? error.detail ?? error.error ?? body;
    } catch {
      // Keep the response body as the error message when it is not JSON.
    }
    throw new ApiError(message || `Request failed (${response.status}).`, response.status);
  }

  return response.json() as Promise<T>;
}

export const authApi = {
  login: (username: string, password: string) =>
    request<LoginResponse>(
      "/auth/login",
      {
        method: "POST",
        body: JSON.stringify({ username, password }),
      },
      false,
    ),
  register: (username: string, password: string) =>
    request<LoginResponse>(
      "/auth/register",
      {
        method: "POST",
        body: JSON.stringify({ username, password }),
      },
      false,
    ),
};

export const accountApi = {
  get: () => request<{ username: string }>("/auth/account"),

  update: (account: UpdateAccount) =>
    request<AccountUpdateResponse>("/auth/account", {
      method: "PUT",
      body: JSON.stringify(account),
    }),
};

export const inventoryApi = {
  list: () => request<InventoryItem[]>("/inventory/items"),

  create: (item: CreateInventoryItem) =>
    request<InventoryItem>("/inventory/items", {
      method: "POST",
      body: JSON.stringify(item),
    }),

  addStock: (id: string, adjustment: StockAdjustment) =>
    request<InventoryItem>(`/inventory/items/${encodeURIComponent(id)}/stock/add`, {
      method: "POST",
      body: JSON.stringify(adjustment),
    }),

  removeStock: (id: string, adjustment: StockAdjustment) =>
    request<InventoryItem>(`/inventory/items/${encodeURIComponent(id)}/stock/remove`, {
      method: "POST",
      body: JSON.stringify(adjustment),
    }),
};

export const productApi = {
  listAll: () => request<Product[]>("/products"),
  listActive: () => request<Product[]>("/products/active"),
  create: (product: CreateProductRequest) =>
    request<Product>("/products", {
      method: "POST",
      body: JSON.stringify(product),
    }),
  update: (id: string, product: UpdateProductRequest) =>
    request<Product>(`/products/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(product),
    }),
  updateRecipe: (id: string, recipe: UpdateProductRecipeRequest) =>
    request<Product>(`/products/${encodeURIComponent(id)}/recipe`, {
      method: "PUT",
      body: JSON.stringify(recipe),
    }),
  setActive: (id: string, active: boolean) =>
    request<Product>(
      `/products/${encodeURIComponent(id)}/active?active=${active}`,
      { method: "PUT" },
    ),
};

export const salesApi = {
  record: (sale: CreateSaleRequest) =>
    request<SaleResponse>("/sales", {
      method: "POST",
      body: JSON.stringify(sale),
    }),
};
