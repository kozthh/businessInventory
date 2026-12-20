import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { ApiError, inventoryApi, productApi, salesApi } from "../api";
import type { InventoryItem, Product, RecipeIngredient, SaleResponse } from "../api";

const moneyFormat = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  maximumFractionDigits: 2,
});

export default function RecordSalePage({
  onUnauthorized,
}: {
  onUnauthorized?: () => void;
}) {
  const [products, setProducts] = useState<Product[]>([]);
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [managedProductId, setManagedProductId] = useState("");
  const [recipeDraft, setRecipeDraft] = useState<RecipeIngredient[]>([]);
  const [recipeInventoryItemId, setRecipeInventoryItemId] = useState("");
  const [recipeQuantity, setRecipeQuantity] = useState("1");
  const [isSavingRecipe, setIsSavingRecipe] = useState(false);
  const [productPanel, setProductPanel] = useState<"sale" | "manage">("sale");
  const [productFormMode, setProductFormMode] = useState<"create" | "edit">("create");
  const [newProductName, setNewProductName] = useState("");
  const [newProductPrice, setNewProductPrice] = useState("");
  const [productError, setProductError] = useState("");
  const [productNotice, setProductNotice] = useState("");
  const [isSavingProduct, setIsSavingProduct] = useState(false);
  const [isChangingProductStatus, setIsChangingProductStatus] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [lines, setLines] = useState<Array<{ productId: string; quantity: number }>>([]);
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [completedSale, setCompletedSale] = useState<SaleResponse | null>(null);
  const [reload, setReload] = useState(0);
  const onUnauthorizedRef = useRef(onUnauthorized);
  const unauthorizedNotified = useRef(false);

  useEffect(() => {
    onUnauthorizedRef.current = onUnauthorized;
  }, [onUnauthorized]);

  useEffect(() => {
    let active = true;
    setIsLoadingProducts(true);
    setLoadError("");
    void Promise.all([productApi.listAll(), inventoryApi.list()])
      .then(([allProducts, allInventoryItems]) => {
        if (!active) return;
        const availableProducts = allProducts.filter(
          (product) => product.active && (product.recipe?.length ?? 0) > 0,
        );
        const currentManagedProduct = allProducts[0];
        setProducts(allProducts);
        setInventoryItems(allInventoryItems);
        setRecipeDraft(currentManagedProduct?.recipe ?? []);
        setSelectedProductId((current) => (
          availableProducts.some((product) => product.id === current)
            ? current
            : availableProducts[0]?.id ?? ""
        ));
        setManagedProductId(currentManagedProduct?.id ?? "");
        if (availableProducts.length === 0) {
          setProductPanel("manage");
          setProductFormMode("create");
        }
      })
      .catch((error: unknown) => {
        if (!active) return;
        setLoadError(error instanceof Error ? error.message : "Could not load products.");
        if (
          error instanceof ApiError &&
          error.status === 401 &&
          !unauthorizedNotified.current
        ) {
          unauthorizedNotified.current = true;
          onUnauthorizedRef.current?.();
        }
      })
      .finally(() => {
        if (active) setIsLoadingProducts(false);
      });

    return () => {
      active = false;
    };
  }, [reload]);

  const sellableProducts = useMemo(
    () => products.filter((product) => product.active && (product.recipe?.length ?? 0) > 0),
    [products],
  );
  const managedProduct = products.find((product) => product.id === managedProductId);
  const productById = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products],
  );
  const inventoryItemById = useMemo(
    () => new Map(inventoryItems.map((item) => [item.id, item])),
    [inventoryItems],
  );
  const availableRecipeItems = inventoryItems.filter(
    (item) => !recipeDraft.some((ingredient) => ingredient.inventoryItemId === item.id),
  );
  const total = useMemo(
    () => lines.reduce((sum, line) => {
      const product = productById.get(line.productId);
      return sum + (product ? product.price * line.quantity : 0);
    }, 0),
    [lines, productById],
  );

  function startCreateProduct() {
    setProductError("");
    setProductNotice("");
    setProductFormMode("create");
    setNewProductName("");
    setNewProductPrice("");
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSavingProduct(true);
    setProductError("");
    setProductNotice("");
    try {
      const payload = {
        name: newProductName.trim(),
        price: Number(newProductPrice),
      };
      if (productFormMode === "create") {
        const product = await productApi.create(payload);
        setProducts((current) => [...current, product]);
        setSelectedProductId(product.active && (product.recipe?.length ?? 0) > 0 ? product.id : "");
        setManagedProductId(product.id);
        setRecipeDraft(product.recipe ?? []);
        setProductFormMode("edit");
        setProductNotice(`${product.name} saved. Add its recipe before recording a sale.`);
      } else if (managedProduct) {
        const product = await productApi.update(managedProduct.id, payload);
        setProducts((current) => current.map((item) => item.id === product.id ? product : item));
        setProductNotice(`${product.name} updated.`);
      }
    } catch (error) {
      setProductError(error instanceof Error ? error.message : "Could not save this product.");
      if (
        error instanceof ApiError &&
        error.status === 401 &&
        !unauthorizedNotified.current
      ) {
        unauthorizedNotified.current = true;
        onUnauthorizedRef.current?.();
      }
    } finally {
      setIsSavingProduct(false);
    }
  }

  function addRecipeIngredient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsedQuantity = Number(recipeQuantity);
    if (!recipeInventoryItemId || !Number.isFinite(parsedQuantity) || parsedQuantity <= 0) {
      return;
    }

    setRecipeDraft((current) => [
      ...current,
      { inventoryItemId: recipeInventoryItemId, quantityPerProduct: parsedQuantity },
    ]);
    setRecipeInventoryItemId("");
    setRecipeQuantity("1");
  }

  async function saveRecipe() {
    if (!managedProduct || recipeDraft.length === 0) return;

    setIsSavingRecipe(true);
    setProductError("");
    setProductNotice("");
    try {
      const updatedProduct = await productApi.updateRecipe(managedProduct.id, {
        ingredients: recipeDraft,
      });
      setProducts((current) => current.map((item) => (
        item.id === updatedProduct.id ? updatedProduct : item
      )));
      setRecipeDraft(updatedProduct.recipe ?? []);
      setProductNotice(`${updatedProduct.name} recipe saved.`);
    } catch (error) {
      setProductError(error instanceof Error ? error.message : "Could not save this recipe.");
      if (
        error instanceof ApiError &&
        error.status === 401 &&
        !unauthorizedNotified.current
      ) {
        unauthorizedNotified.current = true;
        onUnauthorizedRef.current?.();
      }
    } finally {
      setIsSavingRecipe(false);
    }
  }

  async function changeProductStatus(product: Product, active: boolean) {
    setIsChangingProductStatus(true);
    setProductError("");
    setProductNotice("");
    try {
      const updatedProduct = await productApi.setActive(product.id, active);
      setProducts((current) => current.map((item) => (
        item.id === updatedProduct.id ? updatedProduct : item
      )));
      if (!active) {
        setLines((current) => current.filter((line) => line.productId !== product.id));
        setSelectedProductId((current) => current === product.id
          ? sellableProducts.find((item) => item.id !== product.id)?.id ?? ""
          : current);
      } else {
        if ((updatedProduct.recipe?.length ?? 0) > 0) {
          setSelectedProductId((current) => current || updatedProduct.id);
        }
      }
      setProductNotice(active
        ? (updatedProduct.recipe?.length ?? 0) > 0
          ? `${product.name} restored to the sale dropdown.`
          : `${product.name} restored. Add its recipe before recording a sale.`
        : `${product.name} removed from the sale dropdown. Past sales are unchanged.`);
      setProductFormMode("edit");
      setNewProductName(updatedProduct.name);
      setNewProductPrice(String(updatedProduct.price));
    } catch (error) {
      setProductError(error instanceof Error ? error.message : "Could not update this product.");
      if (
        error instanceof ApiError &&
        error.status === 401 &&
        !unauthorizedNotified.current
      ) {
        unauthorizedNotified.current = true;
        onUnauthorizedRef.current?.();
      }
    } finally {
      setIsChangingProductStatus(false);
    }
  }

  function addProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError("");
    setCompletedSale(null);
    setLines((current) => {
      const existing = current.find((line) => line.productId === selectedProductId);
      if (existing) {
        return current.map((line) => line.productId === selectedProductId
          ? { ...line, quantity: line.quantity + quantity }
          : line);
      }
      return [...current, { productId: selectedProductId, quantity }];
    });
    setQuantity(1);
  }

  function updateQuantity(productId: string, nextQuantity: number) {
    setLines((current) => current.map((line) => line.productId === productId
      ? { ...line, quantity: nextQuantity }
      : line));
  }

  function removeLine(productId: string) {
    setLines((current) => current.filter((line) => line.productId !== productId));
  }

  async function submitSale() {
    setIsSubmitting(true);
    setSubmitError("");
    setLoadError("");
    setCompletedSale(null);
    try {
      const sale = await salesApi.record({ paymentMethod, lines });
      setCompletedSale(sale);
      setLines([]);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Could not record this sale.");
      if (
        error instanceof ApiError &&
        error.status === 401 &&
        !unauthorizedNotified.current
      ) {
        unauthorizedNotified.current = true;
        onUnauthorizedRef.current?.();
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="sale-entry-page" aria-labelledby="record-sale-title">
      <header className="sale-entry-heading">
        <div>
          <p className="eyebrow">SALES</p>
          <h1 id="record-sale-title">Add sold items</h1>
          <p className="subtitle">Build an order from your active products and record the sale.</p>
        </div>
      </header>

      {loadError && (
        <div className="alert alert-error" role="alert">
          <span>{loadError}</span>
          <button type="button" className="text-button" onClick={() => setReload((count) => count + 1)}>
            Retry
          </button>
        </div>
      )}
      {completedSale && (
        <div className="alert alert-success sale-entry-success" role="status">
          Sale recorded: {moneyFormat.format(completedSale.totalAmount)}.
        </div>
      )}
      {submitError && <div className="alert alert-error" role="alert">{submitError}</div>}

      <div className="sale-builder">
        <section className="sale-builder-card" aria-labelledby="sale-products-title">
          <header className="sale-builder-heading">
            <div>
              <h2 id="sale-products-title">Add products</h2>
              <p>Select a product and quantity to add it to this sale.</p>
            </div>
            <button
              type="button"
              className="button button-secondary sale-product-toggle"
              onClick={() => {
                setProductError("");
                setProductNotice("");
                setProductPanel((panel) => panel === "manage" ? "sale" : "manage");
              }}
            >
              {productPanel === "manage" ? "Done" : "Manage products"}
            </button>
          </header>
          {productError && <div className="alert alert-error sale-product-message" role="alert">{productError}</div>}
          {productNotice && <div className="alert alert-success sale-product-message" role="status">{productNotice}</div>}
          {isLoadingProducts ? (
            <div className="sale-builder-loading" role="status" aria-label="Loading active products">
              <span className="skeleton-line" />
              <span className="skeleton-line" />
            </div>
          ) : productPanel === "manage" ? (
            <div className="sale-product-manager">
              <div className="sale-product-manager-actions">
                <p>Saved products appear in the sale dropdown. Removed products stay in past sales.</p>
                <button type="button" className="button button-secondary" onClick={startCreateProduct}>
                  Add new product
                </button>
              </div>
              {products.length > 0 && (
                <label className="sale-manager-select">
                  Choose a saved product
                  <select
                    value={managedProductId}
                    onChange={(event) => {
                      setManagedProductId(event.target.value);
                      setProductError("");
                      setProductNotice("");
                      setProductFormMode("edit");
                      const product = products.find((item) => item.id === event.target.value);
                      setNewProductName(product?.name ?? "");
                      setNewProductPrice(product ? String(product.price) : "");
                      setRecipeDraft(product?.recipe ?? []);
                    }}
                  >
                    {products.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.name} — {moneyFormat.format(product.price)}{product.active ? "" : " (removed)"}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {managedProduct && productFormMode === "edit" && (
                <p className="sale-manager-status">
                  {managedProduct.active ? "Available in the sale dropdown" : "Removed from the sale dropdown"}
                </p>
              )}
              <form className="sale-create-product-form" onSubmit={(event) => void saveProduct(event)}>
                <label>
                  Product name
                  <input
                    type="text"
                    value={newProductName}
                    onChange={(event) => setNewProductName(event.target.value)}
                    maxLength={120}
                    required
                  />
                </label>
                <label>
                  Price
                  <input
                    type="number"
                    value={newProductPrice}
                    onChange={(event) => setNewProductPrice(event.target.value)}
                    min="0.01"
                    step="0.01"
                    required
                  />
                </label>
                <div className="sale-product-form-actions">
                  <button type="submit" className="button button-primary" disabled={isSavingProduct}>
                    {isSavingProduct
                      ? "Saving…"
                      : productFormMode === "create" ? "Save product" : "Save changes"}
                  </button>
                  {productFormMode === "edit" && managedProduct && (
                    <button
                      type="button"
                      className="button button-danger-outline"
                      disabled={isChangingProductStatus}
                      onClick={() => void changeProductStatus(managedProduct, !managedProduct.active)}
                    >
                      {isChangingProductStatus
                        ? "Updating…"
                        : managedProduct.active ? "Delete from dropdown" : "Restore product"}
                    </button>
                  )}
                  {productFormMode === "edit" && (
                    <button type="button" className="text-button" onClick={startCreateProduct}>
                      Add another
                    </button>
                  )}
                </div>
              </form>
              {managedProduct && productFormMode === "edit" && (
                <section className="sale-recipe-editor" aria-labelledby="product-recipe-title">
                  <h3 id="product-recipe-title">Inventory recipe</h3>
                  <p>
                    Set the inventory quantity used for one product. Sales deduct these amounts
                    and are rejected when stock is insufficient.
                  </p>
                  {recipeDraft.length > 0 ? (
                    <ul className="sale-recipe-list">
                      {recipeDraft.map((ingredient) => {
                        const item = inventoryItemById.get(ingredient.inventoryItemId);
                        return (
                          <li key={ingredient.inventoryItemId}>
                            <span>
                              <strong>{item?.name ?? "Unknown inventory item"}</strong>
                              <small>
                                {ingredient.quantityPerProduct} {item?.unit ?? ""} per product
                              </small>
                            </span>
                            <button
                              type="button"
                              className="text-button"
                              aria-label={`Remove ${item?.name ?? "ingredient"} from recipe`}
                              onClick={() => setRecipeDraft((current) => current.filter(
                                (row) => row.inventoryItemId !== ingredient.inventoryItemId,
                              ))}
                            >
                              Remove
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="sale-recipe-empty">No ingredients added. A recipe is required before this product can be sold.</p>
                  )}
                  {inventoryItems.length === 0 ? (
                    <p className="sale-recipe-empty">Add inventory items before creating a recipe.</p>
                  ) : availableRecipeItems.length > 0 ? (
                    <form className="sale-recipe-form" onSubmit={addRecipeIngredient}>
                      <label>
                        Inventory item
                        <select
                          value={recipeInventoryItemId}
                          onChange={(event) => setRecipeInventoryItemId(event.target.value)}
                          required
                        >
                          <option value="" disabled>Select an item</option>
                          {availableRecipeItems.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name} ({item.unit})
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Quantity per product
                        <input
                          type="number"
                          min="0.000001"
                          step="any"
                          value={recipeQuantity}
                          onChange={(event) => setRecipeQuantity(event.target.value)}
                          required
                        />
                      </label>
                      <button type="submit" className="button button-secondary">Add ingredient</button>
                    </form>
                  ) : (
                    <p className="sale-recipe-empty">All inventory items are already in this recipe.</p>
                  )}
                  <button
                    type="button"
                    className="button button-primary sale-recipe-save"
                    disabled={isSavingRecipe || recipeDraft.length === 0}
                    onClick={() => void saveRecipe()}
                  >
                    {isSavingRecipe ? "Saving recipe…" : "Save recipe"}
                  </button>
                </section>
              )}
            </div>
          ) : sellableProducts.length === 0 ? (
            <div className="sale-builder-empty">
              No active products with recipes are available. Manage products and add a recipe before recording a sale.
            </div>
          ) : (
            <form className="sale-product-form" onSubmit={addProduct}>
              <label>
                Product
                <select
                  value={selectedProductId}
                  onChange={(event) => setSelectedProductId(event.target.value)}
                  required
                >
                  {sellableProducts.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} — {moneyFormat.format(product.price)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Quantity
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={quantity}
                  onChange={(event) => setQuantity(Math.max(1, Number(event.target.value)))}
                  required
                />
              </label>
              <button type="submit" className="button button-primary">Add to sale</button>
            </form>
          )}
        </section>

        <section className="sale-builder-card sale-order-card" aria-labelledby="sale-order-title">
          <header className="sale-builder-heading">
            <h2 id="sale-order-title">Sale order</h2>
            <p>{lines.length} {lines.length === 1 ? "product" : "products"} added</p>
          </header>
          {lines.length === 0 ? (
            <div className="sale-builder-empty">Add a product to start this sale.</div>
          ) : (
            <div className="sale-order-lines">
              {lines.map((line) => {
                const product = productById.get(line.productId);
                if (!product) return null;
                return (
                  <div className="sale-order-line" key={line.productId}>
                    <div className="sale-line-name">
                      <strong>{product.name}</strong>
                      <span>{moneyFormat.format(product.price)} each</span>
                    </div>
                    <label className="sale-line-quantity">
                      <span className="visually-hidden">Quantity for {product.name}</span>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={line.quantity}
                        onChange={(event) => updateQuantity(
                          line.productId,
                          Math.max(1, Number(event.target.value)),
                        )}
                      />
                    </label>
                    <strong className="sale-line-total">
                      {moneyFormat.format(product.price * line.quantity)}
                    </strong>
                    <button
                      type="button"
                      className="sale-remove-button"
                      aria-label={`Remove ${product.name}`}
                      onClick={() => removeLine(line.productId)}
                    >
                      ×
                    </button>
                  </div>
                );
              })}
            </div>
          )}
          <div className="sale-order-footer">
            <label>
              Payment method
              <select
                value={paymentMethod}
                onChange={(event) => setPaymentMethod(event.target.value)}
              >
                <option>Cash</option>
                <option>Card</option>
                <option>Other</option>
              </select>
            </label>
            <div className="sale-total">
              <span>Total</span>
              <strong>{moneyFormat.format(total)}</strong>
            </div>
            <button
              type="button"
              className="button button-primary sale-submit"
              disabled={lines.length === 0 || isSubmitting || isLoadingProducts}
              onClick={() => void submitSale()}
            >
              {isSubmitting ? "Recording sale…" : "Record sale"}
            </button>
          </div>
        </section>
      </div>
    </section>
  );
}
