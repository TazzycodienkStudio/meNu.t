const CART_STORAGE_KEY = "muaroCartItems";
const RECEIPT_STORAGE_KEY = "pesananNasipadang";

let cart = [];

const cartCountEl = document.getElementById("cartCount");
const distinctItemCountEl = document.getElementById("distinctItemCount");
const stickyTotalPriceEl = document.getElementById("stickyTotalPrice");
const cartModal = document.getElementById("cartModal");
const cartItemsList = document.getElementById("cartItemsList");
const cartTotalPrice = document.getElementById("cartTotalPrice");

// Bersihkan harga supaya "15.000" atau "Rp 15.000" tetap jadi angka 15000
function parseHarga(rawPrice) {
  const cleaned = String(rawPrice ?? "").replace(/[^\d]/g, "");
  return Number(cleaned) || 0;
}

function formatRupiah(angka) {
  return "Rp " + Number(angka || 0).toLocaleString("id-ID");
}

function saveCartToStorage() {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  } catch (_) {
    // Abaikan jika storage penuh atau diblokir
  }
}

function loadCartFromStorage() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => ({
        name: String(item.name || "").trim(),
        price: parseHarga(item.price),
        qty: Math.max(1, Number(item.qty || 1)),
      }))
      .filter((item) => item.name && item.price > 0);
  } catch (_) {
    return [];
  }
}

function addItemToCart(name, price) {
  const cleanName = String(name || "").trim();
  const cleanPrice = parseHarga(price);
  if (!cleanName || cleanPrice <= 0) return;

  const existing = cart.find((item) => item.name === cleanName);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ name: cleanName, price: cleanPrice, qty: 1 });
  }

  saveCartToStorage();
  renderCart();
}

function bindCartButtons() {
  const buttons = document.querySelectorAll(".menu-cart-btn");
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const name = btn.getAttribute("data-name");
      const price = parseHarga(btn.getAttribute("data-price"));
      if (!name || price <= 0) return;

      addItemToCart(name, price);

      const labelSpan = btn.querySelector("span");
      const originalText = labelSpan ? labelSpan.textContent : "";
      if (labelSpan) labelSpan.textContent = "Masuk ✓";
      btn.classList.add("added");

      setTimeout(() => {
        if (labelSpan) labelSpan.textContent = originalText;
        btn.classList.remove("added");
      }, 650);
    });
  });
}

function renderCart() {
  const totalQty = cart.reduce((sum, item) => sum + Number(item.qty || 0), 0);
  const totalHarga = cart.reduce(
    (sum, item) => sum + parseHarga(item.price) * Number(item.qty || 0),
    0
  );

  if (cartCountEl) cartCountEl.textContent = totalQty;
  if (distinctItemCountEl) distinctItemCountEl.textContent = cart.length;
  if (stickyTotalPriceEl) stickyTotalPriceEl.textContent = formatRupiah(totalHarga);
  if (cartTotalPrice) cartTotalPrice.textContent = formatRupiah(totalHarga);

  if (!cartItemsList) return;

  if (cart.length === 0) {
    cartItemsList.innerHTML =
      '<p class="empty-cart-text">Belum ada menu dipilih. Klik keranjang pada menu saat scroll.</p>';
    return;
  }

  cartItemsList.innerHTML = cart
    .map((item, index) => {
      const hargaSatuan = parseHarga(item.price);
      const qty = Number(item.qty || 1);
      const subtotal = hargaSatuan * qty;

      return `
        <div class="cart-item-row">
          <div>
            <strong>${item.name}</strong>
            <div class="cart-item-sub">${formatRupiah(hargaSatuan)} x ${qty} porsi</div>
          </div>
          <div class="cart-item-right">
            <span>${formatRupiah(subtotal)}</span>
            <button type="button" class="btn-remove-item" data-index="${index}">Hapus</button>
          </div>
        </div>
      `;
    })
    .join("");

  cartItemsList.querySelectorAll(".btn-remove-item").forEach((delBtn) => {
    delBtn.addEventListener("click", () => {
      const idx = Number(delBtn.getAttribute("data-index"));
      cart.splice(idx, 1);
      saveCartToStorage();
      renderCart();
    });
  });
}

function openCartModal() {
  renderCart();
  if (cartModal) cartModal.classList.add("active");
}

const btnOpenCart = document.getElementById("btnOpenCart");
const btnOpenCartDetail = document.getElementById("btnOpenCartDetail");
const btnCloseCart = document.getElementById("btnCloseCart");
const btnClearCart = document.getElementById("btnClearCart");
const btnCheckout = document.getElementById("btnCheckout");

if (btnOpenCart) btnOpenCart.addEventListener("click", openCartModal);
if (btnOpenCartDetail) btnOpenCartDetail.addEventListener("click", openCartModal);

if (btnCloseCart) {
  btnCloseCart.addEventListener("click", () => {
    if (cartModal) cartModal.classList.remove("active");
  });
}

if (cartModal) {
  cartModal.addEventListener("click", (e) => {
    if (e.target === cartModal) {
      cartModal.classList.remove("active");
    }
  });
}

if (btnClearCart) {
  btnClearCart.addEventListener("click", () => {
    cart = [];
    saveCartToStorage();
    renderCart();
  });
}

if (btnCheckout) {
  btnCheckout.addEventListener("click", () => {
    if (!cart || cart.length === 0) {
      alert("Belum ada menu di total pesanan!");
      return;
    }

    const cleanItems = cart.map((item) => ({
      name: String(item.name),
      price: parseHarga(item.price),
      qty: Number(item.qty || 1),
    }));

    const totalBayar = cleanItems.reduce(
      (sum, item) => sum + item.price * item.qty,
      0
    );

    const orderData = {
      orderId: "MRT-" + Date.now().toString().slice(-6),
      date: new Date().toLocaleString("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
      }),
      storeName: "RM Muaro Tiram (Masakan Padang Pariaman)",
      storeAddress:
        "Jl. Raya Sumedang - Cibeureum No.56, Empangsari, Kec. Tawang, Kota Tasikmalaya",
      storePhone: "6281266649675",
      items: cleanItems,
      total: totalBayar,
    };

    localStorage.setItem(RECEIPT_STORAGE_KEY, JSON.stringify(orderData));

    cart = [];
    saveCartToStorage();
    renderCart();
    if (cartModal) cartModal.classList.remove("active");

    window.location.href = "struk.html";
  });
}

cart = loadCartFromStorage();
bindCartButtons();
renderCart();