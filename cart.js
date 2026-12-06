(() => {
    const storageKey = "comicVerseCart";
    const imagePattern = /^[A-Za-z0-9_-][A-Za-z0-9._-]*\.(jpg|jpeg|png|webp|avif)$/i;
    const cartStatusElements = document.querySelectorAll("[data-cart-status]");
    const productStatus = document.querySelector(".product-cart-status");
    let checkoutSuccess = "";

    const setStatus = message => {
        cartStatusElements.forEach(element => {
            element.textContent = message;
        });
        if (productStatus) {
            productStatus.textContent = message;
        }
    };

    const isValidItem = item => item
        && typeof item.title === "string"
        && item.title.length > 0
        && item.title.length <= 120
        && typeof item.image === "string"
        && imagePattern.test(item.image)
        && Number.isSafeInteger(item.price)
        && item.price > 0
        && Number.isInteger(item.quantity)
        && item.quantity > 0
        && item.quantity <= 9999;

    const readCart = rawValue => {
        if (!rawValue) {
            return [];
        }

        let parsed;
        try {
            parsed = JSON.parse(rawValue);
        } catch (error) {
            if (error instanceof SyntaxError) {
                setStatus("Saved cart data is invalid. Add a product to create a fresh cart.");
                return [];
            }
            throw error;
        }

        if (!Array.isArray(parsed)) {
            setStatus("Saved cart data is invalid. Add a product to create a fresh cart.");
            return [];
        }

        const validItems = parsed.filter(isValidItem);
        if (validItems.length !== parsed.length) {
            setStatus("Some saved cart items could not be loaded.");
        }
        return validItems.map(item => ({
            title: item.title,
            image: item.image,
            price: item.price,
            quantity: item.quantity
        }));
    };

    const loadCart = () => {
        try {
            return readCart(window.localStorage.getItem(storageKey));
        } catch (error) {
            if (error instanceof DOMException) {
                setStatus("Browser storage is unavailable. The cart cannot be saved.");
                return [];
            }
            throw error;
        }
    };

    let cartItems = loadCart();

    const saveCart = items => {
        try {
            window.localStorage.setItem(storageKey, JSON.stringify(items));
            return true;
        } catch (error) {
            if (error instanceof DOMException) {
                setStatus("Browser storage is unavailable. The cart could not be updated.");
                return false;
            }
            throw error;
        }
    };

    const formatPrice = amount => amount.toLocaleString("vi-VN") + "đ";
    const itemId = item => item.title + "::" + item.image;
    const cartTotal = () => cartItems.reduce((total, item) => total + item.price * item.quantity, 0);

    const createActionButton = (label, action, item) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "cart-item-action";
        button.dataset.cartAction = action;
        button.dataset.cartId = itemId(item);
        button.setAttribute("aria-label", label + " " + item.title);
        button.textContent = action === "decrease" ? "−" : action === "increase" ? "+" : "Remove";
        return button;
    };

    const renderItems = container => {
        container.replaceChildren();
        cartItems.forEach(item => {
            const row = document.createElement("article");
            row.className = "cart-item";

            const image = document.createElement("img");
            image.className = "cart-item-image";
            image.src = item.image;
            image.alt = item.title + " cover";

            const details = document.createElement("div");
            details.className = "cart-item-details";

            const title = document.createElement("h3");
            title.className = "cart-item-title";
            title.textContent = item.title;

            const price = document.createElement("p");
            price.className = "cart-item-price";
            price.textContent = formatPrice(item.price) + " each";

            const controls = document.createElement("div");
            controls.className = "cart-item-controls";
            controls.append(
                createActionButton("Decrease quantity of", "decrease", item)
            );

            const quantity = document.createElement("span");
            quantity.className = "cart-item-quantity";
            quantity.textContent = String(item.quantity);
            quantity.setAttribute("aria-label", "Quantity");
            controls.append(quantity);
            controls.append(
                createActionButton("Increase quantity of", "increase", item),
                createActionButton("Remove", "remove", item)
            );

            details.append(title, price, controls);
            row.append(image, details);
            container.appendChild(row);
        });
    };

    const renderSurface = (surface, isOverlay) => {
        const empty = surface.querySelector(isOverlay ? ".cart-overlay-empty" : ".cart-empty");
        const items = surface.querySelector(isOverlay ? ".cart-overlay-items" : ".cart-items");
        const success = surface.querySelector(isOverlay ? ".cart-overlay-success" : ".cart-success");
        const subtotal = surface.querySelector(isOverlay ? ".cart-overlay-subtotal span" : ".cart-subtotal span");
        const checkout = surface.querySelector(isOverlay ? ".cart-overlay-checkout" : ".cart-checkout");
        const hint = surface.querySelector(isOverlay ? ".cart-overlay-hint" : ".cart-checkout-hint");

        if (!empty || !items || !success || !subtotal || !checkout || !hint) {
            return;
        }

        renderItems(items);
        empty.hidden = cartItems.length > 0 || Boolean(checkoutSuccess);
        items.hidden = cartItems.length === 0 || Boolean(checkoutSuccess);
        success.hidden = !checkoutSuccess;
        success.textContent = checkoutSuccess;
        subtotal.textContent = formatPrice(cartTotal());
        checkout.disabled = cartItems.length === 0;
        hint.textContent = cartItems.length > 0
            ? "Review your cart before checkout."
            : "Add an item to your cart to checkout";
    };

    const render = () => {
        const overlay = document.querySelector(".cart-overlay");
        const page = document.querySelector(".cart-page");
        if (overlay) {
            renderSurface(overlay, true);
        }
        if (page) {
            renderSurface(page, false);
        }
    };

    const updateCart = nextItems => {
        if (!saveCart(nextItems)) {
            return false;
        }
        cartItems = nextItems;
        checkoutSuccess = "";
        render();
        return true;
    };

    document.querySelectorAll(".product-add-to-cart").forEach(button => {
        button.addEventListener("click", () => {
            const titleElement = document.querySelector("#product-title");
            const imageElement = document.querySelector(".product-cover-frame img");
            const priceElement = document.querySelector(".product-current-price");
            const title = titleElement ? titleElement.textContent.trim() : "";
            const image = imageElement ? imageElement.getAttribute("src") : "";
            const price = priceElement
                ? Number(priceElement.textContent.replace(/\D/g, ""))
                : 0;

            if (!title || title.length > 120 || !imagePattern.test(image || "") || !Number.isSafeInteger(price) || price <= 0) {
                setStatus("This product could not be added to the cart.");
                return;
            }

            const currentItem = { title, image, price, quantity: 1 };
            const existing = cartItems.find(item => itemId(item) === itemId(currentItem));
            const nextItems = existing
                ? cartItems.map(item => itemId(item) === itemId(currentItem)
                    ? { ...item, quantity: Math.min(item.quantity + 1, 9999) }
                    : item)
                : [...cartItems, currentItem];

            if (updateCart(nextItems)) {
                button.classList.add("is-added");
                if (productStatus) {
                    productStatus.textContent = "";
                }
            }
        });
    });

    document.querySelectorAll(".cart-overlay-items, .cart-items").forEach(container => {
        container.addEventListener("click", event => {
            const button = event.target.closest("[data-cart-action]");
            if (!button) {
                return;
            }

            const selectedItem = cartItems.find(item => itemId(item) === button.dataset.cartId);
            if (!selectedItem) {
                return;
            }

            let nextItems;
            if (button.dataset.cartAction === "remove") {
                nextItems = cartItems.filter(item => itemId(item) !== button.dataset.cartId);
            } else if (button.dataset.cartAction === "increase") {
                nextItems = cartItems.map(item => itemId(item) === button.dataset.cartId
                    ? { ...item, quantity: Math.min(item.quantity + 1, 9999) }
                    : item);
            } else {
                nextItems = cartItems.map(item => itemId(item) === button.dataset.cartId
                    ? { ...item, quantity: Math.max(item.quantity - 1, 1) }
                    : item);
            }

            updateCart(nextItems);
        });
    });

    document.querySelectorAll(".cart-overlay-checkout, .cart-checkout").forEach(button => {
        button.addEventListener("click", () => {
            if (!cartItems.length) {
                return;
            }

            const total = cartTotal();
            if (!saveCart([])) {
                return;
            }

            cartItems = [];
            checkoutSuccess = "Cart cleared for " + formatPrice(total) + ".";
            render();
        });
    });

    window.addEventListener("storage", event => {
        if (event.key !== storageKey) {
            return;
        }
        cartItems = readCart(event.newValue);
        checkoutSuccess = "";
        render();
    });

    document.addEventListener("cart:open", render);
    render();
})();
