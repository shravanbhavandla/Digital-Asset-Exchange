
import React, { useEffect, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  useLocation,
} from "react-router-dom";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";

import Home from "./pages/Home";
import Products from "./pages/Products";
import ProductDetails from "./pages/ProductDetails";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Profile from "./pages/Profile";
import SellProduct from "./pages/SellProduct";
import MyProducts from "./pages/MyProducts";
import Wishlist from "./pages/Wishlist";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import OrderSuccess from "./pages/OrderSuccess";
import Orders from "./pages/Orders";
import ForgotPassword from "./pages/ForgotPassword";
import VendorDashboard from "./pages/VendorDashboard";
import VendeeDashboard from "./pages/VendeeDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import AdminLogin from "./pages/AdminLogin";
import Chat from "./pages/Chat";
import Invoice from "./pages/Invoice";
import DeliveryDashboard from "./pages/DeliveryDashboard";

// =====================================================
// PRODUCT STOCK
// =====================================================

const getProductStock = (product) => {
  const stock = Number(product?.stock);

  if (Number.isFinite(stock) && stock >= 0) {
    return stock;
  }

  return 1;
};

// =====================================================
// APP LAYOUT
// CONTROLS NAVBAR AND FOOTER VISIBILITY
// =====================================================

function AppLayout({
  cart,
  wishlist,
  loggedIn,
  addToCart,
  removeFromCart,
  updateCartQuantity,
  clearCart,
  toggleWishlist,
  isInWishlist,
}) {
  const location = useLocation();

  // Hide normal Navbar and Footer on Admin Dashboard
  const isAdminDashboard =
  location.pathname === "/admin-dashboard" ||
  location.pathname.startsWith("/admin-dashboard/");

  return (
    <>
      {/* NAVBAR - HIDDEN ON ADMIN DASHBOARD */}

      {!isAdminDashboard && (
        <Navbar
          cartCount={cart.reduce(
            (total, item) =>
              total + (Number(item.quantity) || 1),
            0
          )}
          wishlistCount={wishlist.length}
          loggedIn={loggedIn}
        />
      )}

      {/* ALL APPLICATION ROUTES */}

      <Routes>

        {/* HOME */}

        <Route
          path="/"
          element={
            <Home
              addToCart={addToCart}
              toggleWishlist={toggleWishlist}
              isInWishlist={isInWishlist}
            />
          }
        />

        {/* PRODUCTS */}

        <Route
          path="/products"
          element={
            <Products
              addToCart={addToCart}
              toggleWishlist={toggleWishlist}
              isInWishlist={isInWishlist}
            />
          }
        />

        {/* PRODUCT DETAILS */}

        <Route
          path="/product/:id"
          element={
            <ProductDetails
              addToCart={addToCart}
              toggleWishlist={toggleWishlist}
              isInWishlist={isInWishlist}
            />
          }
        />

        {/* CUSTOMER LOGIN */}

        <Route
          path="/login"
          element={<Login />}
        />

        {/* ADMIN LOGIN */}

        <Route
          path="/admin"
          element={<AdminLogin />}
        />

        {/* OLD ADMIN LOGIN URL */}

        <Route
          path="/admin-login"
          element={<AdminLogin />}
        />

        {/* REGISTER */}

        <Route
          path="/register"
          element={<Register />}
        />

        {/* VENDOR DASHBOARD */}

        <Route
          path="/vendor-dashboard"
          element={<VendorDashboard />}
        />

        {/* VENDEE DASHBOARD */}

        <Route
          path="/vendee-dashboard"
          element={<VendeeDashboard />}
        />

        {/* DELIVERY DASHBOARD */}

        <Route
          path="/delivery-dashboard"
          element={<DeliveryDashboard />}
        />

        {/* ADMIN DASHBOARD */}

        <Route
          path="/admin-dashboard"
          element={<AdminDashboard />}
        />

        {/* CHAT */}

        <Route
          path="/chat"
          element={<Chat />}
        />

        {/* FORGOT PASSWORD */}

        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />

        {/* PROFILE */}

        <Route
          path="/profile"
          element={<Profile />}
        />

        {/* SELL PRODUCT */}

        <Route
          path="/sell-product"
          element={<SellProduct />}
        />

        {/* MY PRODUCTS */}

        <Route
          path="/my-products"
          element={<MyProducts />}
        />

        {/* WISHLIST */}

        <Route
          path="/wishlist"
          element={
            <Wishlist
              wishlist={wishlist}
              addToCart={addToCart}
              toggleWishlist={toggleWishlist}
            />
          }
        />

        {/* CART */}

        <Route
          path="/cart"
          element={
            <Cart
              cart={cart}
              removeFromCart={removeFromCart}
              updateCartQuantity={updateCartQuantity}
            />
          }
        />

        {/* CHECKOUT */}

        <Route
          path="/checkout"
          element={
            <Checkout
              cart={cart}
              clearCart={clearCart}
            />
          }
        />

        {/* ORDER SUCCESS */}

        <Route
          path="/order-success"
          element={<OrderSuccess />}
        />

        {/* VENDEE ORDERS */}

        <Route
          path="/orders"
          element={<Orders />}
        />

        {/* INVOICE */}

        <Route
          path="/invoice"
          element={<Invoice />}
        />

        <Route
          path="/invoices"
          element={<Invoice />}
        />

        <Route
          path="/invoice/:orderId"
          element={<Invoice />}
        />

      </Routes>

      {/* FOOTER - HIDDEN ON ADMIN DASHBOARD */}

      {!isAdminDashboard && <Footer />}
    </>
  );
}

// =====================================================
// MAIN APP
// =====================================================

function App() {

  // =====================================================
  // LOAD CART
  // =====================================================

  const [cart, setCart] = useState(() => {
    try {
      const savedCart =
        JSON.parse(
          localStorage.getItem("digitalAssetExchangeCart")
        ) || [];

      return savedCart.map((item) => {
        const stock = getProductStock(item);

        return {
          ...item,
          quantity: Math.min(
            Math.max(Number(item.quantity) || 1, 1),
            stock
          ),
        };
      });
    } catch {
      return [];
    }
  });

  // =====================================================
  // LOAD WISHLIST
  // =====================================================

  const [wishlist, setWishlist] = useState(() => {
    try {
      return (
        JSON.parse(
          localStorage.getItem(
            "digitalAssetExchangeWishlist"
          )
        ) || []
      );
    } catch {
      return [];
    }
  });

  // =====================================================
  // LOGIN STATE
  // =====================================================

  const [loggedIn, setLoggedIn] = useState(
    localStorage.getItem(
      "digitalAssetExchangeLoggedIn"
    ) === "true"
  );

  // =====================================================
  // SAVE CART
  // =====================================================

  useEffect(() => {
    localStorage.setItem(
      "digitalAssetExchangeCart",
      JSON.stringify(cart)
    );
  }, [cart]);

  // =====================================================
  // SAVE WISHLIST
  // =====================================================

  useEffect(() => {
    localStorage.setItem(
      "digitalAssetExchangeWishlist",
      JSON.stringify(wishlist)
    );
  }, [wishlist]);

  // =====================================================
  // LOGIN / LOGOUT LISTENER
  // =====================================================

  useEffect(() => {
    const handleLogin = () => {
      setLoggedIn(
        localStorage.getItem(
          "digitalAssetExchangeLoggedIn"
        ) === "true"
      );
    };

    window.addEventListener(
      "digitalAssetExchangeLogin",
      handleLogin
    );

    window.addEventListener(
      "digitalAssetExchangeLogout",
      handleLogin
    );

    return () => {
      window.removeEventListener(
        "digitalAssetExchangeLogin",
        handleLogin
      );

      window.removeEventListener(
        "digitalAssetExchangeLogout",
        handleLogin
      );
    };
  }, []);

  // =====================================================
  // ADD PRODUCT TO CART
  // =====================================================

  const addToCart = (product) => {
    if (product.soldOut) {
      alert("This product is sold out.");
      return;
    }

    const availableStock = getProductStock(product);

    if (availableStock <= 0) {
      alert("This product is sold out.");
      return;
    }

    setCart((prev) => {
      const existing = prev.find(
        (item) => String(item.id) === String(product.id)
      );

      if (existing) {
        const currentQuantity =
          Number(existing.quantity) || 1;

        if (currentQuantity >= availableStock) {
          alert(
            `Only ${availableStock} ${
              availableStock === 1 ? "item" : "items"
            } available.`
          );

          return prev;
        }

        return prev.map((item) =>
          String(item.id) === String(product.id)
            ? {
                ...item,
                quantity: currentQuantity + 1,
              }
            : item
        );
      }

      return [
        ...prev,
        {
          ...product,
          quantity: 1,
        },
      ];
    });

    const existing = cart.find(
      (item) => String(item.id) === String(product.id)
    );

    if (
      !existing ||
      (Number(existing.quantity) || 1) < availableStock
    ) {
      alert("Product added to cart.");
    }
  };

  // =====================================================
  // REMOVE PRODUCT FROM CART
  // =====================================================

  const removeFromCart = (id) => {
    setCart((prev) =>
      prev.filter(
        (item) => String(item.id) !== String(id)
      )
    );
  };

  // =====================================================
  // UPDATE CART QUANTITY
  // =====================================================

  const updateCartQuantity = (id, quantity) => {
    const requestedQuantity = Number(quantity);

    if (
      !Number.isFinite(requestedQuantity) ||
      requestedQuantity < 1
    ) {
      return;
    }

    setCart((prev) =>
      prev.map((item) => {
        if (String(item.id) !== String(id)) {
          return item;
        }

        const availableStock = getProductStock(item);

        if (requestedQuantity > availableStock) {
          alert(
            `Only ${availableStock} ${
              availableStock === 1 ? "item" : "items"
            } available.`
          );

          return {
            ...item,
            quantity: availableStock,
          };
        }

        return {
          ...item,
          quantity: requestedQuantity,
        };
      })
    );
  };

  // =====================================================
  // CLEAR CART
  // =====================================================

  const clearCart = () => {
    setCart([]);
  };

  // =====================================================
  // WISHLIST
  // =====================================================

  const toggleWishlist = (product) => {
    setWishlist((prev) => {
      const exists = prev.some(
        (item) => String(item.id) === String(product.id)
      );

      if (exists) {
        return prev.filter(
          (item) => String(item.id) !== String(product.id)
        );
      }

      return [...prev, product];
    });
  };

  // =====================================================
  // CHECK WISHLIST
  // =====================================================

  const isInWishlist = (id) => {
    return wishlist.some(
      (item) => String(item.id) === String(id)
    );
  };

  // =====================================================
  // RETURN APP
  // =====================================================

  return (
    <BrowserRouter>
      <AppLayout
        cart={cart}
        wishlist={wishlist}
        loggedIn={loggedIn}
        addToCart={addToCart}
        removeFromCart={removeFromCart}
        updateCartQuantity={updateCartQuantity}
        clearCart={clearCart}
        toggleWishlist={toggleWishlist}
        isInWishlist={isInWishlist}
      />
    </BrowserRouter>
  );
}

export default App;
