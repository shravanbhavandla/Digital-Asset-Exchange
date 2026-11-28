
import React, { useEffect, useState } from "react";

import {
  Link,
  useNavigate,
  useLocation,
} from "react-router-dom";

function Navbar({
  cartCount = 0,
  wishlistCount = 0,
}) {
  const navigate = useNavigate();
  const location = useLocation();

  // =====================================================
  // LOGIN STATE
  // =====================================================

  const [loggedIn, setLoggedIn] = useState(
    localStorage.getItem("digitalAssetExchangeLoggedIn") === "true"
  );

  const [userName, setUserName] = useState(
    localStorage.getItem("digitalAssetExchangeUserName") || ""
  );

  const [role, setRole] = useState(
    localStorage.getItem("digitalAssetExchangeUserRole") || ""
  );

  const [search, setSearch] = useState("");

  // =====================================================
  // PROFILE PHOTO
  // =====================================================

  const [profilePhoto, setProfilePhoto] = useState("");

  // =====================================================
  // LOAD CURRENT ACCOUNT PHOTO
  // =====================================================

  const loadProfilePhoto = () => {
    const email =
      localStorage.getItem("digitalAssetExchangeCurrentUser") || "";

    const currentRole =
      localStorage.getItem("digitalAssetExchangeUserRole") || "";

    if (!email || !currentRole) {
      setProfilePhoto("");
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedRole = currentRole.trim().toLowerCase();

    const profilePhotoKey =
      `digitalAssetExchangeProfilePhoto_${encodeURIComponent(
        normalizedEmail
      )}_${encodeURIComponent(normalizedRole)}`;

    setProfilePhoto(localStorage.getItem(profilePhotoKey) || "");
  };

  // =====================================================
  // UPDATE LOGIN INFORMATION
  // =====================================================

  useEffect(() => {
    const updateUser = () => {
      setLoggedIn(
        localStorage.getItem("digitalAssetExchangeLoggedIn") === "true"
      );

      setUserName(
        localStorage.getItem("digitalAssetExchangeUserName") || ""
      );

      setRole(
        localStorage.getItem("digitalAssetExchangeUserRole") || ""
      );

      loadProfilePhoto();
    };

    updateUser();

    window.addEventListener("digitalAssetExchangeLogin", updateUser);
    window.addEventListener("digitalAssetExchangeLogout", updateUser);

    window.addEventListener(
      "digitalAssetExchangeProfilePhotoUpdated",
      loadProfilePhoto
    );

    return () => {
      window.removeEventListener("digitalAssetExchangeLogin", updateUser);
      window.removeEventListener("digitalAssetExchangeLogout", updateUser);

      window.removeEventListener(
        "digitalAssetExchangeProfilePhotoUpdated",
        loadProfilePhoto
      );
    };
  }, []);

  // =====================================================
  // LOGOUT
  // =====================================================

  const logout = () => {
    localStorage.removeItem("digitalAssetExchangeLoggedIn");
    localStorage.removeItem("digitalAssetExchangeUserName");
    localStorage.removeItem("digitalAssetExchangeCurrentUser");
    localStorage.removeItem("digitalAssetExchangeUserRole");
    localStorage.removeItem("digitalAssetExchangeVendorVerified");

    setLoggedIn(false);
    setUserName("");
    setRole("");
    setProfilePhoto("");

    window.dispatchEvent(
      new Event("digitalAssetExchangeLogout")
    );

    navigate("/");
  };

  // =====================================================
  // SEARCH
  // =====================================================

  const handleSearch = (e) => {
    e.preventDefault();

    const value = search.trim();

    if (value) {
      navigate(`/products?search=${encodeURIComponent(value)}`);
    } else {
      navigate("/products");
    }
  };

  // =====================================================
  // VENDOR VERIFICATION
  // =====================================================

  const vendorVerified =
    role === "vendor" &&
    localStorage.getItem("digitalAssetExchangeVendorVerified") === "true";

  // =====================================================
  // PROFILE BUTTON
  // =====================================================

  const profileButton = profilePhoto ? (
    <img
      src={profilePhoto}
      alt="Profile"
      style={{
        width: "30px",
        height: "30px",
        objectFit: "cover",
        borderRadius: "50%",
        marginRight: "6px",
        border: "2px solid rgba(255,255,255,0.8)",
      }}
    />
  ) : (
    <i className="bi bi-person-circle me-1"></i>
  );

  // =====================================================
  // ADMIN DASHBOARD NAVBAR HIDDEN
  // All hooks above execute on every render.
  // =====================================================

  return (
    <>
      {location.pathname !== "/admin-dashboard" && (
        <nav className="navbar navbar-expand-lg navbar-light bg-white shadow-sm sticky-top">

          <div className="container">

            {/* BRAND */}

            <Link
              className="navbar-brand fw-bold fs-4"
              to={
                loggedIn && role === "delivery"
                  ? "/delivery-dashboard"
                  : "/"
              }
            >
              Digital Asset Exchange
            </Link>

            {/* MOBILE TOGGLE */}

            <button
              className="navbar-toggler"
              type="button"
              data-bs-toggle="collapse"
              data-bs-target="#mainNavbar"
              aria-controls="mainNavbar"
              aria-expanded="false"
              aria-label="Toggle navigation"
            >
              <span className="navbar-toggler-icon"></span>
            </button>

            <div
              className="collapse navbar-collapse"
              id="mainNavbar"
            >

              {/* LEFT MENU */}

              <ul className="navbar-nav me-auto mb-2 mb-lg-0">

                {/* HOME AND PRODUCTS */}

                {(!loggedIn || role !== "delivery") && (
                  <>
                    <li className="nav-item">
                      <Link className="nav-link" to="/">
                        Home
                      </Link>
                    </li>

                    <li className="nav-item">
                      <Link className="nav-link" to="/products">
                        Products
                      </Link>
                    </li>
                  </>
                )}

                {/* DELIVERY DASHBOARD */}

                {loggedIn && role === "delivery" && (
                  <li className="nav-item">
                    <Link
                      className="nav-link fw-semibold text-success"
                      to="/delivery-dashboard"
                    >
                      <i className="bi bi-truck me-1"></i>
                      Items to Deliver
                    </Link>
                  </li>
                )}

                {/* ADMIN */}

                {loggedIn && role === "admin" && (
                  <li className="nav-item">
                    <Link
                      className="nav-link fw-semibold text-primary"
                      to="/admin-dashboard"
                    >
                      <i className="bi bi-shield-check me-1"></i>
                      Admin Dashboard
                    </Link>
                  </li>
                )}

                {/* VENDEE ORDERS */}

                {loggedIn && role === "vendee" && (
                  <li className="nav-item">
                    <Link
                      className="nav-link fw-semibold"
                      to="/orders"
                    >
                      <i className="bi bi-box-seam me-1"></i>
                      My Orders
                    </Link>
                  </li>
                )}

                {/* VENDEE CHAT */}

                {loggedIn && role === "vendee" && (
                  <li className="nav-item">
                    <Link
                      className="nav-link fw-semibold"
                      to="/chat"
                    >
                      <i className="bi bi-chat-dots me-1"></i>
                      Messages
                    </Link>
                  </li>
                )}

                {/* VENDOR CHAT */}

                {loggedIn && role === "vendor" && (
                  <li className="nav-item">
                    <Link
                      className="nav-link fw-semibold"
                      to="/chat"
                    >
                      <i className="bi bi-chat-dots me-1"></i>
                      Messages
                    </Link>
                  </li>
                )}

                {/* VENDOR LINKS */}

                {vendorVerified && (
                  <>
                    <li className="nav-item">
                      <Link className="nav-link" to="/sell-product">
                        Sell Product
                      </Link>
                    </li>

                    <li className="nav-item">
                      <Link className="nav-link" to="/my-products">
                        My Products
                      </Link>
                    </li>
                  </>
                )}

              </ul>

              {/* SEARCH */}

              {role !== "delivery" && (
                <form
                  className="d-flex me-3 navbar-search"
                  onSubmit={handleSearch}
                >
                  <input
                    className="form-control"
                    type="search"
                    placeholder="Search products..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />

                  <button
                    className="btn btn-dark ms-2"
                    type="submit"
                  >
                    <i className="bi bi-search"></i>
                  </button>
                </form>
              )}

              {/* RIGHT SIDE */}

              <div className="d-flex align-items-center gap-2">

                {/* WISHLIST */}

                {role !== "delivery" && (
                  <Link
                    to="/wishlist"
                    className="btn btn-outline-danger position-relative"
                  >
                    <i className="bi bi-heart"></i>

                    {wishlistCount > 0 && (
                      <span className="badge bg-danger position-absolute top-0 start-100 translate-middle">
                        {wishlistCount}
                      </span>
                    )}
                  </Link>
                )}

                {/* CART */}

                {role !== "delivery" && (
                  <Link
                    to="/cart"
                    className="btn btn-outline-dark position-relative"
                  >
                    <i className="bi bi-cart3"></i>

                    {cartCount > 0 && (
                      <span className="badge bg-dark position-absolute top-0 start-100 translate-middle">
                        {cartCount}
                      </span>
                    )}
                  </Link>
                )}

                {/* ACCOUNT */}

                {loggedIn ? (
                  <div className="dropdown">

                    <button
                      className="btn btn-primary dropdown-toggle d-flex align-items-center"
                      data-bs-toggle="dropdown"
                      type="button"
                    >
                      {profileButton}
                      {userName || "Account"}
                    </button>

                    <ul className="dropdown-menu dropdown-menu-end">

                      {/* ADMIN */}

                      {role === "admin" && (
                        <li>
                          <Link
                            className="dropdown-item"
                            to="/admin-dashboard"
                          >
                            <i className="bi bi-speedometer2 me-2"></i>
                            Admin Dashboard
                          </Link>
                        </li>
                      )}

                      {/* DELIVERY DASHBOARD */}

                      {role === "delivery" && (
                        <li>
                          <Link
                            className="dropdown-item fw-semibold text-success"
                            to="/delivery-dashboard"
                          >
                            <i className="bi bi-truck me-2"></i>
                            Items to Deliver
                          </Link>
                        </li>
                      )}

                      {/* PROFILE */}

                      <li>
                        <Link
                          className="dropdown-item"
                          to="/profile"
                        >
                          <i className="bi bi-person me-2"></i>
                          Profile
                        </Link>
                      </li>

                      {/* VENDEE ORDERS */}

                      {role === "vendee" && (
                        <li>
                          <Link
                            className="dropdown-item"
                            to="/orders"
                          >
                            <i className="bi bi-truck me-2"></i>
                            My Orders
                          </Link>
                        </li>
                      )}

                      {/* CHAT */}

                      {(role === "vendee" || role === "vendor") && (
                        <li>
                          <Link
                            className="dropdown-item"
                            to="/chat"
                          >
                            <i className="bi bi-chat-dots me-2"></i>
                            Messages
                          </Link>
                        </li>
                      )}

                      {/* VENDOR PRODUCTS */}

                      {vendorVerified && (
                        <li>
                          <Link
                            className="dropdown-item"
                            to="/my-products"
                          >
                            <i className="bi bi-box me-2"></i>
                            My Products
                          </Link>
                        </li>
                      )}

                      <li>
                        <hr className="dropdown-divider" />
                      </li>

                      {/* LOGOUT */}

                      <li>
                        <button
                          className="dropdown-item text-danger"
                          onClick={logout}
                        >
                          <i className="bi bi-box-arrow-right me-2"></i>
                          Logout
                        </button>
                      </li>

                    </ul>
                  </div>
                ) : (
                  <>
                    <Link
                      to="/login"
                      className="btn btn-outline-primary"
                    >
                      Login
                    </Link>

                    <Link
                      to="/register"
                      className="btn btn-primary"
                    >
                      Register
                    </Link>
                  </>
                )}

              </div>
            </div>
          </div>
        </nav>
      )}
    </>
  );
}

export default Navbar;
