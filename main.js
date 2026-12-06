const header2 = document.querySelector(".header2");
const header3 = document.querySelector(".header3");
const headtext = document.querySelector(".headtext");
const header = document.querySelector(".header");
const searchBar = document.querySelector(".timkiem");
const headerDescription = document.querySelector(".header-description");
const textMetricsContext = document.createElement("canvas").getContext("2d");

document.querySelectorAll('a[href="login.html"]').forEach(link => {
    link.addEventListener("click", () => {
        alert("tk: 12345    ,mk:123");
    });
});

const cartOverlay = document.createElement("div");
cartOverlay.className = "cart-overlay";
cartOverlay.hidden = true;
cartOverlay.innerHTML = `
    <div class="cart-overlay-scrim" aria-hidden="true"></div>
    <aside class="cart-overlay-panel" role="dialog" aria-modal="true" aria-labelledby="cart-overlay-title">
        <header class="cart-overlay-header">
            <h2 id="cart-overlay-title">Cart</h2>
            <button class="cart-overlay-close" type="button" aria-label="Close cart">×</button>
        </header>
        <section class="cart-overlay-empty" aria-label="Empty cart">
            <svg class="cart-overlay-icon" viewBox="0 0 32 32" aria-hidden="true">
                <path d="M3 5h4l3.2 15.1a3 3 0 0 0 2.9 2.4h11.3a3 3 0 0 0 2.9-2.2L30 11H9"></path>
                <circle cx="13" cy="27" r="1.7"></circle>
                <circle cx="24" cy="27" r="1.7"></circle>
            </svg>
            <h3>Your cart is empty</h3>
            <p>Add items to get started</p>
        </section>
        <section class="cart-overlay-items" aria-label="Items in cart" hidden></section>
        <section class="cart-overlay-success" role="status" aria-live="polite" hidden></section>
        <footer class="cart-overlay-summary">
            <div class="cart-overlay-subtotal"><strong>Subtotal:</strong><span>0đ</span></div>
            <button class="cart-overlay-checkout" type="button" disabled>Checkout</button>
            <p class="cart-overlay-hint">Add an item to your cart to checkout</p>
        </footer>
    </aside>
`;
document.body.appendChild(cartOverlay);

const cartOverlayCloseButton = cartOverlay.querySelector(".cart-overlay-close");
const cartOverlayScrim = cartOverlay.querySelector(".cart-overlay-scrim");
let cartTrigger = null;

const closeCartOverlay = () => {
    cartOverlay.hidden = true;
    document.body.classList.remove("cart-open");
    if (cartTrigger) {
        cartTrigger.focus();
        cartTrigger = null;
    }
};

document.querySelectorAll('a[href="cart.html"]').forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();
        cartTrigger = link;
        cartOverlay.hidden = false;
        document.body.classList.add("cart-open");
        cartOverlayCloseButton.focus();
        cartOverlay.dispatchEvent(new Event("cart:open"));
    });
});

cartOverlayCloseButton.addEventListener("click", closeCartOverlay);
cartOverlayScrim.addEventListener("click", closeCartOverlay);
document.addEventListener("keydown", event => {
    if (cartOverlay.hidden) {
        return;
    }
    if (event.key === "Escape") {
        closeCartOverlay();
        return;
    }
    if (event.key === "Tab") {
        const focusableElements = Array.from(cartOverlay.querySelectorAll(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )).filter(element => !element.closest("[hidden]") && element.getClientRects().length);
        if (!focusableElements.length) {
            event.preventDefault();
            cartOverlayCloseButton.focus();
            return;
        }

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];
        if (event.shiftKey && document.activeElement === firstElement) {
            event.preventDefault();
            lastElement.focus();
        } else if (!event.shiftKey && document.activeElement === lastElement) {
            event.preventDefault();
            firstElement.focus();
        }
    }
});

const filterButton = document.querySelector(".filter-button");
const productGrid = Array.from(document.querySelectorAll(".product-grid"))
    .find(grid => grid.querySelector(".san-pham"));

if (filterButton && productGrid) {
    const filterControl = document.createElement("div");
    const filterMenu = document.createElement("div");
    const sortOptions = [
        ["price-ascending", "Price: low to high"],
        ["price-descending", "Price: high to low"],
        ["series", "Series: A to Z"]
    ];

    filterControl.className = "filter-control";
    filterMenu.className = "filter-menu";
    filterMenu.id = "catalog-sort-menu";
    filterMenu.setAttribute("role", "menu");
    filterMenu.setAttribute("aria-label", "Sort products");
    filterMenu.hidden = true;
    filterButton.setAttribute("aria-haspopup", "menu");
    filterButton.setAttribute("aria-expanded", "false");
    filterButton.setAttribute("aria-controls", filterMenu.id);
    filterButton.parentNode.insertBefore(filterControl, filterButton);
    filterControl.append(filterButton, filterMenu);

    const setMenuOpen = isOpen => {
        filterMenu.hidden = !isOpen;
        filterButton.setAttribute("aria-expanded", String(isOpen));
    };

    sortOptions.forEach(([sortType, label]) => {
        const option = document.createElement("button");
        option.className = "filter-menu-option";
        option.type = "button";
        option.textContent = label;
        option.dataset.sort = sortType;
        option.setAttribute("role", "menuitemradio");
        option.setAttribute("aria-checked", "false");
        filterMenu.appendChild(option);
    });

    filterButton.addEventListener("click", () => {
        const isOpening = filterMenu.hidden;
        setMenuOpen(isOpening);
        if (isOpening) {
            filterMenu.querySelector("button").focus();
        }
    });

    filterMenu.addEventListener("click", event => {
        const option = event.target.closest(".filter-menu-option");
        if (!option) {
            return;
        }

        const cards = Array.from(productGrid.querySelectorAll(".san-pham"));
        const titleOf = card => {
            const title = card.querySelector(".tt-sp h2");
            return title ? title.textContent.trim() : "";
        };
        const priceOf = card => {
            const price = card.querySelector(".sale-price strong")
                || card.querySelector(".tt-sp span");
            return price ? Number(price.textContent.replace(/\D/g, "")) : Number.POSITIVE_INFINITY;
        };
        const seriesOf = title => title.replace(/\s*(?:#\s*\d+|:.*)$/, "").trim();
        const volumeOf = title => {
            const match = title.match(/#\s*(\d+)/);
            return match ? Number(match[1]) : 0;
        };
        const titleCollator = new Intl.Collator(undefined, { sensitivity: "base", numeric: true });

        cards.sort((first, second) => {
            const firstTitle = titleOf(first);
            const secondTitle = titleOf(second);

            if (option.dataset.sort === "price-ascending") {
                return priceOf(first) - priceOf(second) || titleCollator.compare(firstTitle, secondTitle);
            }
            if (option.dataset.sort === "price-descending") {
                return priceOf(second) - priceOf(first) || titleCollator.compare(firstTitle, secondTitle);
            }

            return titleCollator.compare(seriesOf(firstTitle), seriesOf(secondTitle))
                || volumeOf(firstTitle) - volumeOf(secondTitle)
                || titleCollator.compare(firstTitle, secondTitle);
        });

        cards.forEach(card => productGrid.appendChild(card));
        filterMenu.querySelectorAll(".filter-menu-option").forEach(menuOption => {
            menuOption.setAttribute("aria-checked", String(menuOption === option));
        });
        setMenuOpen(false);
        filterButton.focus();
    });

    document.addEventListener("click", event => {
        if (!filterControl.contains(event.target)) {
            setMenuOpen(false);
        }
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && !filterMenu.hidden) {
            setMenuOpen(false);
            filterButton.focus();
        }
    });
}

document.querySelectorAll(".san-pham").forEach(card => {
    const info = card.querySelector(".tt-sp");
    const titleElement = info && info.querySelector("h2");
    const imageLink = card.querySelector(".san-pham-link");
    const image = imageLink
        ? imageLink.querySelector("img")
        : Array.from(card.children).find(child => child.tagName === "IMG");
    if (!info || !titleElement || !image) {
        return;
    }

    const productLink = imageLink || document.createElement("a");
    const title = titleElement.textContent.trim();
    const discountedPrice = info.querySelector(".sale-price strong");
    const originalPrice = info.querySelector(".sale-price del");
    const regularPrice = info.querySelector("span");
    const currentPrice = discountedPrice
        ? discountedPrice.textContent.trim()
        : regularPrice.textContent.trim();
    const productParams = new URLSearchParams({
        title,
        image: image.getAttribute("src"),
        price: currentPrice
    });

    if (originalPrice) {
        productParams.set("original", originalPrice.textContent.trim());
    }
    if (!imageLink) {
        productLink.className = "san-pham-link";
        productLink.appendChild(image);
        productLink.appendChild(info);
        card.insertBefore(productLink, card.firstChild);
    }
    productLink.href = "product.html?" + productParams.toString();
    productLink.setAttribute("aria-label", "View " + title + " product details");
});

document.querySelectorAll(".save-button").forEach(button => {
    button.addEventListener("click", () => {
        const isSaved = button.getAttribute("aria-pressed") === "true";
        const productTitle = button.dataset.productTitle;

        button.setAttribute("aria-pressed", String(!isSaved));
        if (productTitle) {
            button.setAttribute("aria-label", (isSaved ? "Save " : "Remove from saved ") + productTitle);
        }
        button.querySelector("img").src = isSaved ? "nut-save.png" : "nut-saved.png";
    });
});

document.querySelectorAll(".home-product-track").forEach(track => {
    let startX = 0;
    let startScrollLeft = 0;
    let isDragging = false;
    let didDrag = false;

    track.addEventListener("pointerdown", event => {
        if (event.button !== 0 || event.target.closest("button, a")) {
            return;
        }
        isDragging = true;
        didDrag = false;
        startX = event.clientX;
        startScrollLeft = track.scrollLeft;
        track.setPointerCapture(event.pointerId);
        track.classList.add("is-dragging");
    });

    track.addEventListener("pointermove", event => {
        if (!isDragging) {
            return;
        }
        const distance = event.clientX - startX;
        if (Math.abs(distance) > 4) {
            didDrag = true;
        }
        track.scrollLeft = startScrollLeft - distance;
    });

    const stopDragging = () => {
        isDragging = false;
        track.classList.remove("is-dragging");
    };
    track.addEventListener("pointerup", stopDragging);
    track.addEventListener("pointercancel", stopDragging);
    track.addEventListener("click", event => {
        if (didDrag) {
            event.preventDefault();
            event.stopPropagation();
            didDrag = false;
        }
    }, true);
});

const mediaMoreButton = document.querySelector(".media-more-button");
if (mediaMoreButton) {
    const additionalStories = document.querySelectorAll(".media-story-hidden");
    mediaMoreButton.addEventListener("click", () => {
        const isExpanded = mediaMoreButton.getAttribute("aria-expanded") === "true";
        additionalStories.forEach(story => {
            story.hidden = isExpanded;
        });
        mediaMoreButton.setAttribute("aria-expanded", String(!isExpanded));
        mediaMoreButton.textContent = isExpanded ? "VIEW MORE" : "VIEW LESS";
    });
}

function updateFixedHeaders() {
    const progress = Math.min(window.scrollY / 300, 1);
    const headerHeight = 230 - (170 * progress);
    const headerHeight1 = 60 - (20 * progress);
    const header2Top = 60 - (20 * progress);
    const header3Top = 290 - (190 * progress);
    const fontSize = 150 - (100 * progress);
    const searchSize = 36 - (6 * progress);
    const searchTop = 20 - (19 * progress);
    const searchIconSize = 24 - (4 * progress);

    header.style.height = headerHeight1 + "px";
    header2.style.height = headerHeight + "px";
    header2.style.top = header2Top + "px";
    if (header3) {
        header3.style.top = header3Top + "px";
    }
    headtext.style.fontSize = fontSize + "px";

    const textStyle = window.getComputedStyle(headtext);
    textMetricsContext.font = textStyle.font;
    const textMetrics = textMetricsContext.measureText(headtext.textContent);
    const textHeight = textMetrics.actualBoundingBoxAscent + textMetrics.actualBoundingBoxDescent;
    const lineHeight = headtext.offsetHeight;
    const fontAscent = textMetrics.fontBoundingBoxAscent || textMetrics.actualBoundingBoxAscent;
    const fontDescent = textMetrics.fontBoundingBoxDescent || textMetrics.actualBoundingBoxDescent;
    const baseline = (lineHeight - fontAscent - fontDescent) / 2 + fontAscent;
    const textCenter = baseline + (textMetrics.actualBoundingBoxDescent - textMetrics.actualBoundingBoxAscent) / 2;
    const scaleY = header2.clientHeight / textHeight;
    const translateY = (lineHeight / 2 - textCenter) * scaleY - 4;

    headtext.style.transform = "translateY(" + translateY + "px) scaleY(" + scaleY + ")";

    if (searchBar) {
        const searchIcon = searchBar.querySelector(".icon");
        const searchInput = searchBar.querySelector("input");
        searchBar.style.height = searchSize + "px";
        searchBar.style.top = searchTop + "px";
        searchBar.style.borderBottomColor = "rgb(255, "
            + Math.round(255 - (181 * progress)) + ", "
            + Math.round(255 - (227 * progress)) + ")";
        searchIcon.style.width = searchIconSize + "px";
        searchIcon.style.height = searchIconSize + "px";
        searchInput.style.fontSize = (14 - (2 * progress)) + "px";

        const textEnd = headtext.getBoundingClientRect().left + textMetrics.actualBoundingBoxRight;
        const headerRight = header2.getBoundingClientRect().right;
        searchBar.style.width = Math.max(0, headerRight - textEnd - 30) + "px";
        if (headerDescription) {
            headerDescription.style.opacity = 1 - progress;
            headerDescription.style.width = searchBar.style.width;
        }
    }
}

window.addEventListener("scroll", updateFixedHeaders);
window.addEventListener("resize", updateFixedHeaders);
updateFixedHeaders();
