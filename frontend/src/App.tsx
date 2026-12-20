import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  accountApi,
  ApiError,
  authApi,
  clearAuthToken,
  getAuthToken,
  getAuthUsername,
  inventoryApi,
  setAuthToken,
  setAuthUsername,
} from "./api";
import type { CreateInventoryItem, InventoryItem } from "./api";
import RecordSalePage from "./pages/RecordSalePage";
import SalesReportPage from "./pages/SalesReportPage";
import { applyTheme, getInitialTheme, themeStorageKey } from "./theme";

type DialogState =
  | { kind: "create" }
  | { kind: "stock"; item: InventoryItem }
  | { kind: "account" }
  | null;

const numberFormat = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 2,
});

function formatNumber(value: number) {
  return numberFormat.format(value);
}

function ThemeToggle({
  darkMode,
  onToggle,
  className = "",
}: {
  darkMode: boolean;
  onToggle: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={`theme-toggle ${className}`}
      aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={darkMode}
      onClick={onToggle}
    >
      {darkMode ? (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20.2 15.1A8.5 8.5 0 0 1 8.9 3.8 8.5 8.5 0 1 0 20.2 15.1Z" />
        </svg>
      )}
      <span>{darkMode ? "Light" : "Dark"}</span>
    </button>
  );
}

function LoginScreen({
  onAuthenticated,
  darkMode,
  onToggleTheme,
}: {
  onAuthenticated: (token: string, username: string) => void;
  darkMode: boolean;
  onToggleTheme: () => void;
}) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isCreatingWorkspace, setIsCreatingWorkspace] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submitLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (isCreatingWorkspace && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = isCreatingWorkspace
        ? await authApi.register(username.trim(), password)
        : await authApi.login(username.trim(), password);
      onAuthenticated(response.token, response.username);
    } catch (loginError) {
      setError(
        loginError instanceof Error
          ? loginError.message
          : isCreatingWorkspace ? "Could not create your workspace." : "Could not sign in.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="auth-shell">
      <aside className="auth-aside">
        <div className="brand auth-brand" aria-label="Stockroom">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M4 8.5 12 4l8 4.5v8L12 21l-8-4.5v-8Z" />
              <path d="m4.5 8.7 7.5 4.2 7.5-4.2M12 13v7.5M8 6.2l8 4.5" />
            </svg>
          </span>
          <span>stockroom</span>
        </div>
        <div className="auth-story">
          <span className="auth-kicker"><span /> INVENTORY, IN GOOD ORDER</span>
          <h1>Know what you have. Plan what’s next.</h1>
          <p>One clear view of your stock, so you can focus on running your business.</p>
          <div className="auth-preview" aria-hidden="true">
            <div className="preview-heading">
              <span className="preview-mark">▦</span>
              <span><strong>Stock overview</strong><small>Everything in its place</small></span>
              <span className="preview-live"><i /> Live</span>
            </div>
            <div className="preview-row"><span className="preview-item"><i className="preview-leaf">C</i><b>Coffee beans</b></span><span>12 kg</span><em>In stock</em></div>
            <div className="preview-row"><span className="preview-item"><i className="preview-citrus">O</i><b>Olive oil</b></span><span>3 bottles</span><em className="preview-low">Low stock</em></div>
            <div className="preview-row"><span className="preview-item"><i className="preview-grain">F</i><b>Flour</b></span><span>24 kg</span><em>In stock</em></div>
          </div>
        </div>
        <div className="auth-aside-footer"><span className="status-dot" /> A little more clarity, every day.</div>
      </aside>

      <main className="auth-main">
        <ThemeToggle
          darkMode={darkMode}
          onToggle={onToggleTheme}
          className="auth-theme-toggle"
        />
        <div className="auth-mobile-brand">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M4 8.5 12 4l8 4.5v8L12 21l-8-4.5v-8Z" />
              <path d="m4.5 8.7 7.5 4.2 7.5-4.2M12 13v7.5M8 6.2l8 4.5" />
            </svg>
          </span>
          <span>stockroom</span>
        </div>
        <section className="login-card">
          <div className="login-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M12 3.5 19 6v5.3c0 4.1-2.8 7.7-7 9.2-4.2-1.5-7-5.1-7-9.2V6l7-2.5Z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          </div>
          <div className="eyebrow">{isCreatingWorkspace ? "GET STARTED" : "WELCOME BACK"}</div>
          <h2>{isCreatingWorkspace ? "Create your workspace" : "Sign in to Stockroom"}</h2>
          <p className="login-subtitle">
            {isCreatingWorkspace
              ? "Create a private workspace for your inventory."
              : "Enter your owner account details to continue."}
          </p>

          {error && <div className="alert alert-error login-error" role="alert">{error}</div>}

          <form className="login-form" onSubmit={(event) => void submitLogin(event)}>
            <label htmlFor="login-username">Username</label>
            <input
              id="login-username"
              name="username"
              autoComplete="username"
              placeholder="Your username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              disabled={isSubmitting}
              minLength={isCreatingWorkspace ? 3 : undefined}
              maxLength={isCreatingWorkspace ? 50 : undefined}
              pattern={isCreatingWorkspace ? "[A-Za-z0-9][A-Za-z0-9._-]{2,49}" : undefined}
              title={isCreatingWorkspace
                ? "Use 3–50 letters, numbers, dots, underscores or hyphens."
                : undefined}
              required
              autoFocus
            />
            <div className="password-label">
              <label htmlFor="login-password">Password</label>
            </div>
            <input
              id="login-password"
              name="password"
              type="password"
              autoComplete={isCreatingWorkspace ? "new-password" : "current-password"}
              placeholder="Your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={isSubmitting}
              minLength={isCreatingWorkspace ? 8 : undefined}
              maxLength={isCreatingWorkspace ? 72 : undefined}
              required
            />
            {isCreatingWorkspace && (
              <>
                <label htmlFor="confirm-password">Confirm password</label>
                <input
                  id="confirm-password"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  disabled={isSubmitting}
                  minLength={8}
                  maxLength={72}
                  required
                />
              </>
            )}
            <button className="button button-primary login-submit" disabled={isSubmitting}>
              {isSubmitting
                ? isCreatingWorkspace ? "Creating workspace…" : "Signing in…"
                : isCreatingWorkspace ? "Create workspace" : "Sign in"}
              {!isSubmitting && <span aria-hidden="true">→</span>}
            </button>
          </form>
          <div className="login-divider">
            <span>{isCreatingWorkspace ? "PRIVATE WORKSPACE" : "SECURE OWNER ACCESS"}</span>
          </div>
          <p className="login-account-toggle">
            {isCreatingWorkspace ? "Already have an account?" : "New to Stockroom?"}{" "}
            <button
              type="button"
              className="text-button"
              disabled={isSubmitting}
              onClick={() => {
                setIsCreatingWorkspace((creating) => !creating);
                setPassword("");
                setConfirmPassword("");
                setError("");
              }}
            >
              {isCreatingWorkspace ? "Sign in" : "Create a workspace"}
            </button>
          </p>
        </section>
        <div className="auth-main-footer">Stockroom <span>·</span> Simple, clear inventory management</div>
      </main>
    </div>
  );
}

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => Boolean(getAuthToken()));
  const [username, setUsername] = useState(() => getAuthUsername() ?? "");
  const [activeSection, setActiveSection] = useState<"inventory" | "record-sale" | "sales">("inventory");
  const [darkMode, setDarkMode] = useState(() => getInitialTheme() === "dark");
  const [isNarrowScreen, setIsNarrowScreen] = useState(
    () => window.matchMedia("(max-width: 767px)").matches,
  );
  const [headerAddButtonVisible, setHeaderAddButtonVisible] = useState(true);
  const [fabMounted, setFabMounted] = useState(false);
  const [fabVisible, setFabVisible] = useState(false);
  const [accountUsername, setAccountUsername] = useState("");
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(() => Boolean(getAuthToken()));
  const [isAccountLoading, setIsAccountLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [dialog, setDialog] = useState<DialogState>(null);
  const [notice, setNotice] = useState("");
  const headerAddButtonRef = useRef<HTMLButtonElement>(null);
  const showFab =
    activeSection === "inventory" &&
    !dialog &&
    (isNarrowScreen || !headerAddButtonVisible);

  useEffect(() => {
    applyTheme(darkMode ? "dark" : "light");
  }, [darkMode]);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 767px)");
    const onChange = (event: MediaQueryListEvent) => setIsNarrowScreen(event.matches);
    mediaQuery.addEventListener("change", onChange);
    return () => mediaQuery.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (activeSection !== "inventory") return undefined;
    const target = headerAddButtonRef.current;
    if (!target) return undefined;
    setHeaderAddButtonVisible(true);
    if (!("IntersectionObserver" in window)) {
      setHeaderAddButtonVisible(false);
      return undefined;
    }

    const observer = new IntersectionObserver(([entry]) => {
      setHeaderAddButtonVisible(entry.isIntersecting);
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [activeSection]);

  useEffect(() => {
    if (showFab) {
      setFabMounted(true);
      const frame = window.requestAnimationFrame(() => setFabVisible(true));
      return () => window.cancelAnimationFrame(frame);
    }

    setFabVisible(false);
    if (!fabMounted) return undefined;
    const timer = window.setTimeout(() => setFabMounted(false), 200);
    return () => window.clearTimeout(timer);
  }, [showFab, fabMounted]);

  function toggleTheme() {
    setDarkMode((isDark) => {
      const nextTheme = isDark ? "light" : "dark";
      window.localStorage.setItem(themeStorageKey, nextTheme);
      return nextTheme === "dark";
    });
  }

  const endSession = useCallback(() => {
    clearAuthToken();
    setIsAuthenticated(false);
    setUsername("");
    setAccountUsername("");
    setItems([]);
    setDialog(null);
    setNotice("");
  }, []);

  const loadItems = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      setItems(await inventoryApi.list());
    } catch (loadError) {
      if (loadError instanceof ApiError && loadError.status === 401) {
        endSession();
        return;
      }
      setError(
        loadError instanceof Error ? loadError.message : "Could not load inventory.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [endSession]);

  useEffect(() => {
    if (!isAuthenticated) {
      setIsLoading(false);
      return undefined;
    }

    let active = true;
    setIsLoading(true);
    setError("");
    void accountApi.get()
      .then((account) => {
        if (!active) return undefined;
        setUsername(account.username);
        setAuthUsername(account.username);
        return inventoryApi.list();
      })
      .then((inventory) => {
        if (active && inventory) setItems(inventory);
      })
      .catch((loadError) => {
        if (!active) return;
        if (loadError instanceof ApiError && loadError.status === 401) {
          endSession();
          return;
        }
        setError(
          loadError instanceof Error ? loadError.message : "Could not load your workspace.",
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated, endSession]);

  function signOut() {
    endSession();
    setActiveSection("inventory");
    setError("");
    setSearch("");
  }

  function openCreateItem() {
    setDialog({ kind: "create" });
  }

  function openAccountSettings() {
    setError("");
    setDialog({ kind: "account" });
    setAccountUsername(username);
    if (!username) {
      setIsAccountLoading(true);
      void accountApi.get()
        .then((account) => {
          setUsername(account.username);
          setAuthUsername(account.username);
          setAccountUsername(account.username);
        })
        .catch((accountError) => {
          if (accountError instanceof ApiError && accountError.status === 401) {
            endSession();
            return;
          }
          setError(
            accountError instanceof Error
              ? accountError.message
              : "Could not load account details.",
          );
        })
        .finally(() => {
          setIsAccountLoading(false);
        });
    }
  }

  const lowStockCount = useMemo(
    () => items.filter((item) => item.quantity <= item.reorderLevel).length,
    [items],
  );
  const stockValue = useMemo(
    () => items.reduce((total, item) => total + item.quantity * item.price, 0),
    [items],
  );
  const visibleItems = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase();
    if (!normalizedSearch) return items;
    return items.filter(
      (item) =>
        item.name.toLocaleLowerCase().includes(normalizedSearch) ||
        item.unit.toLocaleLowerCase().includes(normalizedSearch),
    );
  }, [items, search]);

  async function createItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const item: CreateInventoryItem = {
      name: String(form.get("name")).trim(),
      unit: String(form.get("unit")).trim(),
      initialQuantity: Number(form.get("quantity")),
      reorderLevel: Number(form.get("reorderLevel")),
      price: Number(form.get("price")),
    };
    await save(async () => inventoryApi.create(item), "Item added to inventory.");
  }

  async function adjustStock(event: FormEvent<HTMLFormElement>, item: InventoryItem) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const adjustment = {
      quantity: Number(form.get("quantity")),
      reason: String(form.get("reason")).trim(),
    };
    const direction = String(form.get("direction"));
    await save(
      () =>
        direction === "add"
          ? inventoryApi.addStock(item.id, adjustment)
          : inventoryApi.removeStock(item.id, adjustment),
      direction === "add" ? "Stock added." : "Stock removed.",
    );
  }

  async function save(action: () => Promise<InventoryItem>, message: string) {
    setIsSaving(true);
    setError("");
    setNotice("");
    try {
      await action();
      setDialog(null);
      setNotice(message);
      await loadItems();
    } catch (saveError) {
      if (saveError instanceof ApiError && saveError.status === 401) {
        endSession();
        return;
      }
      setError(
        saveError instanceof Error ? saveError.message : "Could not save your changes.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function updateAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const newPassword = String(form.get("newPassword"));
    const confirmPassword = String(form.get("confirmPassword"));
    if (confirmPassword && !newPassword) {
      setError("Enter a new password to confirm it.");
      return;
    }
    if (newPassword && newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    const nextUsername = String(form.get("username")).trim();
    const update = {
      currentPassword: String(form.get("currentPassword")),
      ...(nextUsername !== username ? { username: nextUsername } : {}),
      ...(newPassword ? { newPassword } : {}),
    };
    if (nextUsername === username && !newPassword) {
      setError("Enter a new username or password.");
      return;
    }

    setIsSaving(true);
    setError("");
    setNotice("");
    try {
      const account = await accountApi.update(update);
      setAuthToken(account.token);
      setAuthUsername(account.username);
      setUsername(account.username);
      setAccountUsername(account.username);
      setDialog(null);
      setNotice("Account details updated.");
    } catch (accountError) {
      if (accountError instanceof ApiError && accountError.status === 401) {
        endSession();
        return;
      }
      setError(
        accountError instanceof Error
          ? accountError.message
          : "Could not update your account.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  if (!isAuthenticated) {
    return (
      <LoginScreen
        darkMode={darkMode}
        onToggleTheme={toggleTheme}
        onAuthenticated={(token, authenticatedUsername) => {
          setAuthToken(token);
          setAuthUsername(authenticatedUsername);
          setUsername(authenticatedUsername);
          setIsAuthenticated(true);
        }}
      />
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <button
          type="button"
          className="brand"
          aria-label="Stockroom home"
          onClick={() => setActiveSection("inventory")}
        >
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M4 8.5 12 4l8 4.5v8L12 21l-8-4.5v-8Z" />
              <path d="m4.5 8.7 7.5 4.2 7.5-4.2M12 13v7.5M8 6.2l8 4.5" />
            </svg>
          </span>
          <span>stockroom</span>
        </button>
        <div className="nav-label">WORKSPACE</div>
        <nav aria-label="Main navigation">
          <button
            type="button"
            className={`nav-link${activeSection === "inventory" ? " active" : ""}`}
            aria-current={activeSection === "inventory" ? "page" : undefined}
            onClick={() => setActiveSection("inventory")}
          >
            <span className="nav-icon" aria-hidden="true">▦</span>
            Inventory
          </button>
          <button
            type="button"
            className={`nav-link${activeSection === "record-sale" ? " active" : ""}`}
            aria-current={activeSection === "record-sale" ? "page" : undefined}
            onClick={() => setActiveSection("record-sale")}
          >
            <span className="nav-icon" aria-hidden="true">＋</span>
            Record sale
          </button>
          <button
            type="button"
            className={`nav-link${activeSection === "sales" ? " active" : ""}`}
            aria-current={activeSection === "sales" ? "page" : undefined}
            onClick={() => setActiveSection("sales")}
          >
            <span className="nav-icon" aria-hidden="true">↗</span>
            Sales reports
          </button>
        </nav>
        <div className="sidebar-footer">
          <span className="status-dot" />
          <span>Inventory workspace</span>
        </div>
      </aside>

      <main className="main-content" id={activeSection}>
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <span>/</span>
            {activeSection === "inventory"
              ? "Inventory"
              : activeSection === "record-sale"
                ? "Record sale"
                : "Sales reports"}
          </div>
          <div className="topbar-right">
            <span className="live-indicator"><span className="status-dot" /> Live data</span>
            <ThemeToggle darkMode={darkMode} onToggle={toggleTheme} />
            <div className="avatar" aria-label={`${username} account`}>
              {username.charAt(0).toUpperCase() || "S"}
            </div>
            <button className="logout-button" onClick={openAccountSettings}>Account</button>
            <button className="logout-button" onClick={signOut}>Sign out</button>
          </div>
        </header>

        {activeSection === "sales" ? (
          <SalesReportPage
            darkMode={darkMode}
            onToggleDarkMode={toggleTheme}
            onUnauthorized={endSession}
          />
        ) : activeSection === "record-sale" ? (
          <RecordSalePage onUnauthorized={endSession} />
        ) : (
        <div className="page-content">
          <section className="page-heading">
            <div>
              <div className="eyebrow">OVERVIEW</div>
              <h1>Inventory</h1>
              <p className="subtitle">Keep your stock organized and up to date.</p>
            </div>
            <button
              ref={headerAddButtonRef}
              className="button button-primary"
              onClick={openCreateItem}
            >
              <span aria-hidden="true">＋</span> Add item
            </button>
          </section>

          {error && (
            <div className="alert alert-error" role="alert">
              <span>{error}</span>
              <button className="text-button" onClick={() => void loadItems()}>Try again</button>
            </div>
          )}
          {notice && !error && (
            <div className="alert alert-success" role="status">{notice}</div>
          )}

          <section className="stats-grid" aria-label="Inventory summary">
            <article className="stat-card">
              <div className="stat-top"><span className="stat-icon icon-mint">▦</span><span className="stat-caption">ALL ITEMS</span></div>
              <div key={isLoading ? "loading" : "loaded"} className="stat-value">{isLoading ? "—" : formatNumber(items.length)}</div>
              <div className="stat-foot">Tracked in your inventory</div>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span className="stat-icon icon-amber">!</span><span className="stat-caption">LOW STOCK</span></div>
              <div key={isLoading ? "loading" : "loaded"} className="stat-value">{isLoading ? "—" : formatNumber(lowStockCount)}</div>
              <div className="stat-foot">At or below reorder level</div>
            </article>
            <article className="stat-card">
              <div className="stat-top"><span className="stat-icon icon-blue">↗</span><span className="stat-caption">STOCK VALUE</span></div>
              <div key={isLoading ? "loading" : "loaded"} className="stat-value">{isLoading ? "—" : formatNumber(stockValue)}</div>
              <div className="stat-foot">Quantity × unit price</div>
            </article>
          </section>

          <section className="inventory-card">
            <div className="card-heading">
              <div>
                <h2>Stock overview</h2>
                <p>Manage quantities and keep an eye on restocking.</p>
              </div>
              <label className="search-field">
                <span className="search-icon" aria-hidden="true">⌕</span>
                <input
                  type="search"
                  placeholder="Search items"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  aria-label="Search inventory items"
                />
                <kbd>/</kbd>
              </label>
            </div>

            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>ITEM</th>
                    <th>IN STOCK</th>
                    <th>REORDER LEVEL</th>
                    <th>UNIT PRICE</th>
                    <th>STATUS</th>
                    <th><span className="visually-hidden">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr>
                      <td className="table-message" colSpan={6}>
                        <span className="skeleton-line" role="status" aria-label="Loading inventory" />
                      </td>
                    </tr>
                  ) : visibleItems.length === 0 ? (
                    <tr>
                      <td className="table-message" colSpan={6}>
                        {items.length === 0 ? (
                          <div className="empty-state">
                            <span className="empty-icon">▦</span>
                            <strong>Your inventory is ready</strong>
                            <span>Add your first item to start tracking stock.</span>
                            <button className="button button-secondary" onClick={openCreateItem}>Add an item</button>
                          </div>
                        ) : "No items match your search."}
                      </td>
                    </tr>
                  ) : (
                    visibleItems.map((item) => {
                      const low = item.quantity <= item.reorderLevel;
                      return (
                        <tr key={item.id}>
                          <td>
                            <div className="item-cell">
                              <span className="item-avatar">{item.name.trim().charAt(0).toUpperCase()}</span>
                              <span className="item-name">{item.name}</span>
                            </div>
                          </td>
                          <td><span className={low ? "quantity quantity-low" : "quantity"}>{formatNumber(item.quantity)}</span> <span className="unit">{item.unit}</span></td>
                          <td>{formatNumber(item.reorderLevel)} <span className="unit">{item.unit}</span></td>
                          <td>{formatNumber(item.price)}</td>
                          <td><span className={low ? "badge badge-low" : "badge badge-good"}><span />{low ? "Low stock" : "In stock"}</span></td>
                          <td className="action-cell">
                            <button className="button button-small" onClick={() => setDialog({ kind: "stock", item })}>Adjust stock</button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <div className="table-footer">
              <span>{isLoading ? " " : `Showing ${visibleItems.length} of ${items.length} items`}</span>
              <button className="refresh-button" onClick={() => void loadItems()} disabled={isLoading}>
                <span aria-hidden="true">↻</span> Refresh
              </button>
            </div>
          </section>
          <footer className="page-footer">Stockroom <span>·</span> Simple, clear inventory management</footer>
        </div>
        )}
      </main>

      {fabMounted && (
          <button
            type="button"
            className={`inventory-fab${fabVisible ? " is-visible" : ""}`}
            aria-label="Add item"
            aria-hidden={!fabVisible}
            tabIndex={fabVisible ? 0 : -1}
            disabled={!fabVisible}
            onClick={openCreateItem}
          >
            <svg className="inventory-fab-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
            <span className="inventory-fab-label" aria-hidden="true">Add item</span>
          </button>
        )}

      {dialog && (
        <div className="modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !isSaving) setDialog(null);
        }}>
          <section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <div className="modal-heading">
              <div>
                <div className="eyebrow">
                  {dialog.kind === "create"
                    ? "NEW ITEM"
                    : dialog.kind === "stock"
                      ? "STOCK UPDATE"
                      : "ACCOUNT"}
                </div>
                <h2 id="modal-title">
                  {dialog.kind === "create"
                    ? "Add inventory item"
                    : dialog.kind === "stock"
                      ? `Adjust ${dialog.item.name}`
                      : "Account settings"}
                </h2>
              </div>
              <button className="close-button" aria-label="Close dialog" onClick={() => setDialog(null)} disabled={isSaving}>×</button>
            </div>
            {error && <div className="alert alert-error modal-error" role="alert">{error}</div>}
            {dialog.kind === "create" ? (
              <form className="form" onSubmit={(event) => void createItem(event)}>
                <label>Item name<input name="name" placeholder="e.g. Coffee beans" required autoFocus /></label>
                <div className="form-row">
                  <label>Unit<input name="unit" placeholder="e.g. kg, cases" required /></label>
                  <label>Unit price<input name="price" type="number" min="0.01" step="0.01" placeholder="0.00" required /></label>
                </div>
                <div className="form-row">
                  <label>Starting quantity<input name="quantity" type="number" min="0" step="0.01" defaultValue="0" required /></label>
                  <label>Reorder level<input name="reorderLevel" type="number" min="0" step="0.01" defaultValue="0" required /></label>
                </div>
                <div className="form-actions">
                  <button type="button" className="button button-secondary" onClick={() => setDialog(null)} disabled={isSaving}>Cancel</button>
                  <button className="button button-primary" disabled={isSaving}>{isSaving ? "Saving…" : "Add item"}</button>
                </div>
              </form>
            ) : dialog.kind === "stock" ? (
              <form className="form" onSubmit={(event) => void adjustStock(event, dialog.item)}>
                <div className="current-stock">
                  Current stock <strong>{formatNumber(dialog.item.quantity)} {dialog.item.unit}</strong>
                </div>
                <label>Adjustment
                  <select name="direction" defaultValue="add">
                    <option value="add">Add stock</option>
                    <option value="remove">Remove stock</option>
                  </select>
                </label>
                <label>Quantity<input name="quantity" type="number" min="0.01" step="0.01" placeholder="0" required autoFocus /></label>
                <label>Reason<input name="reason" placeholder="e.g. New delivery" required /></label>
                <div className="form-actions">
                  <button type="button" className="button button-secondary" onClick={() => setDialog(null)} disabled={isSaving}>Cancel</button>
                  <button className="button button-primary" disabled={isSaving}>{isSaving ? "Saving…" : "Save adjustment"}</button>
                </div>
              </form>
            ) : (
              <form className="form" onSubmit={(event) => void updateAccount(event)}>
                <p className="account-form-help">
                  Confirm your current password before changing account details.
                </p>
                <label>Username
                  <input
                    name="username"
                    value={accountUsername}
                    onChange={(event) => setAccountUsername(event.target.value)}
                    autoComplete="username"
                    minLength={3}
                    maxLength={50}
                    pattern="[A-Za-z0-9][A-Za-z0-9._-]{2,49}"
                    title="Use 3–50 letters, numbers, dots, underscores or hyphens."
                    required
                    disabled={isSaving || isAccountLoading}
                  />
                </label>
                <label>Current password
                  <input
                    name="currentPassword"
                    type="password"
                    autoComplete="current-password"
                    required
                    disabled={isSaving || isAccountLoading}
                  />
                </label>
                <div className="account-form-divider">OPTIONAL PASSWORD CHANGE</div>
                <label>New password
                  <input
                    name="newPassword"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={72}
                    placeholder="At least 8 characters"
                    disabled={isSaving || isAccountLoading}
                  />
                </label>
                <label>Confirm new password
                  <input
                    name="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={72}
                    disabled={isSaving || isAccountLoading}
                  />
                </label>
                <div className="form-actions">
                  <button type="button" className="button button-secondary" onClick={() => setDialog(null)} disabled={isSaving}>Cancel</button>
                  <button className="button button-primary" disabled={isSaving || isAccountLoading}>
                    {isAccountLoading ? "Loading account…" : isSaving ? "Saving…" : "Save changes"}
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default App;
