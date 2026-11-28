import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

function AdminLogin() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");

    const ADMIN_EMAIL = "shravanbhavandla@gmail.com";
    const ADMIN_PASSWORD = "Shravan@123";

    if (
      email.trim().toLowerCase() !==
        ADMIN_EMAIL.toLowerCase() ||
      password !== ADMIN_PASSWORD
    ) {
      setError("Invalid admin email or password.");
      return;
    }

    localStorage.setItem(
      "digitalAssetExchangeLoggedIn",
      "true"
    );

    localStorage.setItem(
      "digitalAssetExchangeCurrentUser",
      ADMIN_EMAIL
    );

    localStorage.setItem(
      "digitalAssetExchangeUserName",
      "Admin"
    );

    localStorage.setItem(
      "digitalAssetExchangeUserRole",
      "admin"
    );

    localStorage.setItem(
      "digitalAssetExchangeVendorVerified",
      "false"
    );

    window.dispatchEvent(
      new Event("digitalAssetExchangeLogin")
    );

    navigate("/admin-dashboard");
  };

  return (
    <div className="dae-auth-page">

      <div className="dae-auth-wrapper">

        {/* LEFT SIDE */}
        <div className="dae-auth-brand">

          <div className="dae-brand-content">

            <div className="dae-brand-icon">
              <i className="bi bi-shield-lock"></i>
            </div>

            <h1>
              Digital Asset
              <br />
              <span>Exchange</span>
            </h1>

            <p className="dae-brand-tagline">
              Administration Portal
              <br />
              Manage your marketplace.
            </p>

            <div className="dae-brand-feature">

              <div className="dae-feature-icon">
                <i className="bi bi-people"></i>
              </div>

              <div>
                <strong>User Management</strong>
                <small>
                  Manage Vendees and Vendors.
                </small>
              </div>

            </div>

            <div className="dae-brand-feature">

              <div className="dae-feature-icon">
                <i className="bi bi-box-seam"></i>
              </div>

              <div>
                <strong>Marketplace Management</strong>
                <small>
                  Manage products and orders.
                </small>
              </div>

            </div>

          </div>

        </div>

        {/* RIGHT SIDE */}
        <div className="dae-auth-form-section">

          <div className="dae-auth-form-container">

            <div className="dae-login-icon">
              <i className="bi bi-shield-lock"></i>
            </div>

            <h2>Admin Login</h2>

            <p className="dae-auth-subtitle">
              Login to manage the marketplace
            </p>

            {error && (
              <div className="dae-auth-error">
                <i className="bi bi-exclamation-circle me-2"></i>
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>

              {/* EMAIL */}
              <div className="dae-form-group">

                <label>
                  Admin Email Address
                </label>

                <div className="dae-input-wrapper">

                  <i className="bi bi-envelope"></i>

                  <input
                    type="email"
                    placeholder="Enter admin email"
                    value={email}
                    onChange={(e) =>
                      setEmail(e.target.value)
                    }
                    required
                  />

                </div>

              </div>

              {/* PASSWORD */}
              <div className="dae-form-group">

                <label>
                  Admin Password
                </label>

                <div className="dae-input-wrapper">

                  <i className="bi bi-lock"></i>

                  <input
                    type={
                      showPassword
                        ? "text"
                        : "password"
                    }
                    placeholder="Enter admin password"
                    value={password}
                    onChange={(e) =>
                      setPassword(e.target.value)
                    }
                    required
                  />

                  <button
                    type="button"
                    className="dae-password-button"
                    onClick={() =>
                      setShowPassword(
                        !showPassword
                      )
                    }
                  >
                    <i
                      className={
                        showPassword
                          ? "bi bi-eye-slash"
                          : "bi bi-eye"
                      }
                    ></i>
                  </button>

                </div>

              </div>

              {/* LOGIN BUTTON */}
              <button
                type="submit"
                className="dae-login-button"
              >
                Login as Admin
                <i className="bi bi-arrow-right"></i>
              </button>

            </form>

            {/* BACK TO NORMAL LOGIN */}
            <div
              className="dae-register-text"
              style={{ marginTop: "20px" }}
            >
              <Link to="/login">
                ← Back to Vendee / Vendor Login
              </Link>
            </div>

            <div className="dae-security-note">

              <i className="bi bi-shield-check"></i>

              <span>
                This page is only for marketplace
                administration.
              </span>

            </div>

          </div>

        </div>

      </div>

    </div>
  );
}

export default AdminLogin;