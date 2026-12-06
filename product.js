const productParams = new URLSearchParams(window.location.search);
const productTitle = productParams.get("title");
const productImage = productParams.get("image");
const productPrice = productParams.get("price");
const originalPrice = productParams.get("original");
const productImagePattern = /^[A-Za-z0-9_-][A-Za-z0-9._-]*\.(jpg|jpeg|png|webp|avif)$/i;
const productPricePattern = /^\d{1,3}(?:\.\d{3})*đ$/;

if (
    productTitle
    && productTitle.length <= 120
    && productImage
    && !productImage.includes("..")
    && productImagePattern.test(productImage)
    && productPrice
    && productPricePattern.test(productPrice)
) {
    const cover = document.querySelector(".product-cover-frame img");
    const title = document.querySelector("#product-title");
    const breadcrumbTitle = document.querySelector(".product-breadcrumb [aria-current='page']");
    const kicker = document.querySelector(".product-kicker");
    const currentPrice = document.querySelector(".product-current-price");
    const oldPrice = document.querySelector(".product-price del");
    const saleLabel = document.querySelector(".product-sale-label");
    const caption = document.querySelectorAll(".product-cover-caption span");
    const facts = document.querySelectorAll(".product-facts dd");

    cover.src = productImage;
    cover.alt = productTitle + " cover";
    title.textContent = productTitle;
    breadcrumbTitle.textContent = productTitle;
    document.title = productTitle + " | Comic Verse";
    currentPrice.textContent = productPrice;

    const separatorIndex = productTitle.search(/[:#]/);
    const series = separatorIndex > 0
        ? productTitle.slice(0, separatorIndex).trim()
        : productTitle;
    const itemDetail = separatorIndex > 0
        ? productTitle.slice(separatorIndex + 1).trim()
        : "Special edition";
    kicker.textContent = series.toUpperCase() + " · COMIC VERSE COLLECTION";
    caption[0].textContent = series.toUpperCase();
    caption[1].textContent = itemDetail.match(/^\d+$/)
        ? "VOLUME " + itemDetail
        : itemDetail.toUpperCase();
    facts[0].textContent = series;
    facts[1].textContent = itemDetail;

    if (originalPrice && productPricePattern.test(originalPrice)) {
        const currentValue = Number(productPrice.replace(/\D/g, ""));
        const originalValue = Number(originalPrice.replace(/\D/g, ""));
        if (originalValue > currentValue) {
            oldPrice.textContent = originalPrice;
            saleLabel.textContent = Math.round((1 - currentValue / originalValue) * 100) + "% OFF";
        } else {
            oldPrice.hidden = true;
            saleLabel.hidden = true;
        }
    } else {
        oldPrice.hidden = true;
        saleLabel.hidden = true;
    }
}

document.querySelectorAll(".product-related-card").forEach(card => {
    const image = card.querySelector("img");
    const title = card.querySelector("h3");
    const priceContainer = card.querySelector("p");
    if (!image || !title || !priceContainer) {
        return;
    }

    const discountedPrice = priceContainer.querySelector("strong");
    const originalPrice = priceContainer.querySelector("del");
    const currentPrice = discountedPrice
        ? discountedPrice.textContent.trim()
        : priceContainer.textContent.trim();
    const params = new URLSearchParams({
        title: title.textContent.trim(),
        image: image.getAttribute("src"),
        price: currentPrice
    });
    if (originalPrice) {
        params.set("original", originalPrice.textContent.trim());
    }

    const link = document.createElement("a");
    link.className = "product-related-link";
    link.href = "product.html?" + params.toString();
    link.setAttribute("aria-label", "View " + title.textContent.trim() + " product details");
    card.insertBefore(link, card.firstChild);
    link.append(image, title, priceContainer);
});
