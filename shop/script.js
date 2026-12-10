
document.addEventListener("DOMContentLoaded", () => {

    "use strict";


    /* ========================================
       PRODUCTS
    ======================================== */

    const products = {

        collection: {
            name: "The Complete Collection",
            price: 120,
            image: "collection.webp"
        },

        keychains: {
            name: "Mini CD Keychain Set",
            price: 35,
            image: "keychains.webp"
        },

        cassette: {
            name: "Cassette Tape",
            price: 18,
            image: "cassette.webp"
        },

        book: {
            name: "Artist Book",
            price: 45,
            image: "book.webp"
        },

        stickers: {
            name: "Sticker Pack",
            price: 15,
            image: "stickers.webp"
        }

    };


    /* ========================================
       ELEMENTS
    ======================================== */

    const bagDialog = document.getElementById("shop-bag");

    const bagItems = document.getElementById("shop-items");

    const bagCount = document.getElementById("shop-count");

    const bagTotal = document.getElementById("shop-total");

    const openButton = document.getElementById("shop-open");

    const closeButton = document.getElementById("shop-close");

    const checkoutButton = document.getElementById("shop-checkout");

    const shopNote = document.getElementById("shop-note");

    const toast = document.getElementById("shop-toast");

    const addButtons = document.querySelectorAll(
        ".shop-product .shop-add"
    );

    if (!bagDialog || !bagItems) return;


    /* ========================================
       LOAD SAVED BAG
    ======================================== */

    let bag = {};

    try {

        const savedBag = JSON.parse(
            localStorage.getItem("hn-shop-bag") || "{}"
        );

        if (
            savedBag &&
            typeof savedBag === "object" &&
            !Array.isArray(savedBag)
        ) {

            Object.keys(products).forEach(key => {

                const quantity = Number(savedBag[key]);

                if (
                    Number.isFinite(quantity) &&
                    quantity > 0
                ) {

                    bag[key] = Math.floor(quantity);

                }

            });

        }

    } catch (error) {

        bag = {};

    }

    let toastTimer = null;


    /* ========================================
       FORMAT PRICE
    ======================================== */

    function formatPrice(value) {

        return new Intl.NumberFormat(
            "en-US",
            {
                style: "currency",
                currency: "USD"
            }
        ).format(value);

    }


    /* ========================================
       SAVE BAG
    ======================================== */

    function saveBag() {

        try {

            localStorage.setItem(
                "hn-shop-bag",
                JSON.stringify(bag)
            );

        } catch (error) {}

    }


    /* ========================================
       RENDER SHOPPING BAG
    ======================================== */

    function renderBag() {

        let totalQuantity = 0;
        let subtotal = 0;

        bagItems.replaceChildren();

        Object.entries(products).forEach(
            ([key, product]) => {

                const quantity = Math.max(
                    0,
                    Math.floor(Number(bag[key]) || 0)
                );

                if (!quantity) return;

                totalQuantity += quantity;

                subtotal += product.price * quantity;

                const item = document.createElement("div");

                item.className = "shop-bag-item";

                item.innerHTML = `

                    <img
                        src="image/${product.image}"
                        alt="${product.name}"
                    >

                    <div>

                        <h3>${product.name}</h3>

                        <p>
                            ${formatPrice(
                                product.price * quantity
                            )}
                        </p>

                        <div class="shop-qty">

                            <button
                                type="button"
                                data-key="${key}"
                                data-step="-1"
                                aria-label="Decrease ${product.name}"
                            >
                                −
                            </button>

                            <span>${quantity}</span>

                            <button
                                type="button"
                                data-key="${key}"
                                data-step="1"
                                aria-label="Increase ${product.name}"
                            >
                                +
                            </button>

                        </div>

                    </div>

                `;

                bagItems.appendChild(item);

            }
        );

        if (totalQuantity === 0) {

            bagItems.textContent =
                "Your bag is empty.";

        }

        bagCount.textContent = totalQuantity;

        bagTotal.textContent = formatPrice(subtotal);

        checkoutButton.disabled =
            totalQuantity === 0;

        saveBag();

    }


    /* ========================================
       UPDATE PRODUCT QUANTITY
    ======================================== */

    function changeQuantity(key, step) {

        if (
            !Object.prototype.hasOwnProperty.call(
                products,
                key
            )
        ) return;

        const quantity = Math.max(
            0,
            (Number(bag[key]) || 0) + step
        );

        if (quantity === 0) {

            delete bag[key];

        } else {

            bag[key] = quantity;

        }

        renderBag();

    }


    /* ========================================
       NOTIFICATION
    ======================================== */

    function showToast(message) {

        toast.textContent = message;

        toast.classList.add("visible");

        clearTimeout(toastTimer);

        toastTimer = setTimeout(() => {

            toast.classList.remove("visible");

        }, 1800);

    }


    /* ========================================
       ADD TO BAG
    ======================================== */

    addButtons.forEach(button => {

        button.addEventListener("click", () => {

            const key = button.dataset.key;

            changeQuantity(key, 1);

            showToast("ADDED TO BAG");

        });

    });


    /* ========================================
       CHANGE QUANTITY
    ======================================== */

    bagItems.addEventListener("click", event => {

        const button = event.target.closest(
            "button[data-step]"
        );

        if (!button) return;

        const key = button.dataset.key;

        const step = Number(button.dataset.step);

        changeQuantity(key, step);

    });


    /* ========================================
       OPEN SHOPPING BAG
    ======================================== */

    openButton.addEventListener("click", () => {

        if (!bagDialog.open) {

            bagDialog.showModal();

        }

    });


    /* ========================================
       CLOSE SHOPPING BAG
    ======================================== */

    closeButton.addEventListener("click", () => {

        bagDialog.close();

    });


    /* CLOSE WHEN CLICKING OUTSIDE */

    bagDialog.addEventListener("click", event => {

        if (event.target !== bagDialog) return;

        const rect = bagDialog.getBoundingClientRect();

        const outside =
            event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom;

        if (outside) {

            bagDialog.close();

        }

    });


    /* ========================================
       CHECKOUT
    ======================================== */

    checkoutButton.addEventListener("click", () => {

        shopNote.textContent =
            "Checkout is unavailable in this concept store. No payment has been collected.";

    });


    /* ========================================
       INITIAL RENDER
    ======================================== */

    renderBag();

});
