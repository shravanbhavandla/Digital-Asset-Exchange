
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

function Login() {
  const navigate = useNavigate();

  const [role, setRole] = useState("vendee");
  const [deliveryMode, setDeliveryMode] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

<<<<<<< HEAD
  const isStrongPassword = (value) =>
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9])\S{8,}$/.test(value);

=======
>>>>>>> 6907e8ae1754f2d54037263948e5e1a94eb0106f
  const openDeliveryPortal = () => {
    setDeliveryMode(true);
    setRole("delivery");
    setError("");
    setPassword("");
  };

  const backToCustomerLogin = () => {
    setDeliveryMode(false);
    setRole("vendee");
    setError("");
    setPassword("");
  };

  const getDeliveryStatus = (user) => {
    const details = user?.deliveryDetails || {};

    return String(
      user?.deliveryVerificationStatus ||
      user?.deliveryStatus ||
      details?.verificationStatus ||
      details?.deliveryVerificationStatus ||
      "pending"
    ).toLowerCase();
  };

  const isDeliveryApproved = (user) => {
    const details = user?.deliveryDetails || {};
    const status = getDeliveryStatus(user);

    return (
      status === "approved" &&
      (user?.deliveryVerified === true ||
        details?.verified === true ||
        details?.deliveryVerified === true)
    );
  };

  const isDeliveryInactive = (user) => {
    const details = user?.deliveryDetails || {};

    return (
      user?.deliveryActive === false ||
      user?.isDeliveryActive === false ||
      user?.active === false ||
      user?.isActive === false ||
      user?.accountActive === false ||
      details?.active === false ||
      details?.isActive === false ||
      String(user?.accountStatus || "").toLowerCase() === "inactive"
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");

<<<<<<< HEAD
    if (!isStrongPassword(password)) {
      setError(
        "Password must be at least 8 characters and include uppercase, lowercase, number and special character (no spaces)."
      );
      return;
    }

=======
>>>>>>> 6907e8ae1754f2d54037263948e5e1a94eb0106f
    let users = [];

    try {
      const savedUsers = localStorage.getItem(
        "digitalAssetExchangeUsers"
      );

      const parsedUsers = savedUsers
        ? JSON.parse(savedUsers)
        : [];

      users = Array.isArray(parsedUsers)
        ? parsedUsers
        : Array.isArray(parsedUsers?.users)
        ? parsedUsers.users
        : [];
    } catch (storageError) {
      console.error("Unable to read registered users:", storageError);
      setError(
        "Unable to load user accounts. Please refresh and try again."
      );
      return;
    }

    const enteredEmail = email.trim().toLowerCase();

    const foundUser = users.find((user) => {
      const savedEmail = String(
        user?.email ??
        user?.userEmail ??
        user?.username ??
        ""
      ).trim().toLowerCase();

      return savedEmail === enteredEmail;
    });

    if (!foundUser) {
      setError(
        "Account not found. Please register with this email first."
      );
      return;
    }

    const savedPassword = String(
      foundUser.password ?? foundUser.userPassword ?? ""
    );

    if (savedPassword !== password) {
      setError(
        "Incorrect password. Please enter the password used during registration."
      );
      return;
    }

    if (foundUser.role === "admin") {
      setError(
        "Admin accounts must use the Admin Login page."
      );
      return;
    }

    if (foundUser.role !== role) {
      setError(
        `This account is registered as a ${
          foundUser.role === "vendor"
            ? "Vendor"
            : foundUser.role === "delivery"
            ? "Delivery Partner"
            : "Vendee"
        }. Please use the correct login portal.`
      );
      return;
    }

    // VENDOR VERIFICATION
    if (
      foundUser.role === "vendor" &&
      foundUser.vendorVerified !== true
    ) {
      setError(
        "Your vendor account is waiting for verification."
      );
      return;
    }

    // DELIVERY PARTNER VERIFICATION
    if (foundUser.role === "delivery") {
      const deliveryStatus = getDeliveryStatus(foundUser);
      const deliveryDetails = foundUser.deliveryDetails || {};

      if (
        deliveryStatus === "rejected" ||
        deliveryDetails.verificationStatus === "rejected"
      ) {
        const reason =
          foundUser.deliveryRejectionReason ||
          deliveryDetails.rejectionReason ||
          "";

        setError(
          reason
            ? `Your delivery application was rejected. Reason: ${reason}`
            : "Your delivery application has been rejected. Please contact the administrator."
        );
        return;
      }

      if (!isDeliveryApproved(foundUser)) {
        setError(
          "Your delivery partner application is pending admin verification. You can log in after the administrator approves your profile and ID proof."
        );
        return;
      }

      if (isDeliveryInactive(foundUser)) {
        setError(
          "Your delivery partner account is currently inactive. Please contact the administrator."
        );
        return;
      }
    }

    // SAVE LOGIN SESSION
    try {
      localStorage.setItem(
        "digitalAssetExchangeLoggedIn",
        "true"
      );

      localStorage.setItem(
        "digitalAssetExchangeCurrentUser",
        String(
          foundUser.email ?? foundUser.userEmail ?? email
        ).trim().toLowerCase()
      );

      localStorage.setItem(
        "digitalAssetExchangeUserName",
        String(foundUser.name ?? foundUser.fullName ?? "User")
      );

      localStorage.setItem(
        "digitalAssetExchangeUserRole",
        foundUser.role
      );

      localStorage.setItem(
        "digitalAssetExchangeVendorVerified",
        foundUser.vendorVerified === true ? "true" : "false"
      );

      window.dispatchEvent(
        new Event("digitalAssetExchangeLogin")
      );
    } catch (storageError) {
      console.error("Unable to save login session:", storageError);
      setError("Unable to create your login session. Please try again.");
      return;
    }

    // ROLE-BASED NAVIGATION
    if (foundUser.role === "vendor") {
      navigate("/vendor-dashboard");
    } else if (foundUser.role === "delivery") {
      navigate("/delivery-dashboard");
    } else {
      navigate("/");
    }
  };

  return (
    <div className="dae-auth-page">
      <div className="dae-auth-wrapper">

        {/* LEFT SIDE */}
        <div className="dae-auth-brand">
          <div className="dae-brand-content">

            <div className="dae-brand-icon">
              <i className="bi bi-arrow-left-right"></i>
            </div>

            <h1>
              Digital Asset
              <br />
              <span>Exchange</span>
            </h1>

            <p className="dae-brand-tagline">
              Buy smart. Sell easy.
              <br />
              Reuse technology.
            </p>

            <div className="dae-brand-feature">
              <div className="dae-feature-icon">
                <i className="bi bi-shield-check"></i>
              </div>

              <div>
                <strong>Trusted Marketplace</strong>
                <small>
                  Discover quality pre-owned electronics.
                </small>
              </div>
            </div>

            <div className="dae-brand-feature">
              <div className="dae-feature-icon">
                <i className="bi bi-phone"></i>
              </div>

              <div>
                <strong>Multiple Categories</strong>
                <small>
                  Mobiles, laptops, gaming and more.
                </small>
              </div>
            </div>

          </div>
        </div>

        {/* RIGHT SIDE */}
        <div className="dae-auth-form-section">
          <div className="dae-auth-form-container">

            <div className="dae-login-icon">
              <i
                className={
                  deliveryMode
                    ? "bi bi-truck"
                    : "bi bi-person-circle"
                }
              ></i>
            </div>

            <h2>
              {deliveryMode
                ? "Delivery Partner Login"
                : "Welcome Back"}
            </h2>

            <p className="dae-auth-subtitle">
              {deliveryMode
                ? "Access your delivery workspace"
                : "Login to continue to your account"}
            </p>

            {/* CUSTOMER ROLE SELECTION */}
            {!deliveryMode && (
              <>
                <div className="dae-role-label">
                  Login as
                </div>

                <div className="dae-role-selection">

                  <button
                    type="button"
                    className={`dae-role-card ${
                      role === "vendee" ? "active" : ""
                    }`}
                    onClick={() => {
                      setRole("vendee");
                      setError("");
                    }}
                  >
                    <div className="dae-role-icon">
                      <i className="bi bi-person"></i>
                    </div>

                    <div className="dae-role-text">
                      <strong>Vendee</strong>
                      <span>Buy Products</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    className={`dae-role-card ${
                      role === "vendor" ? "active" : ""
                    }`}
                    onClick={() => {
                      setRole("vendor");
                      setError("");
                    }}
                  >
                    <div className="dae-role-icon">
                      <i className="bi bi-shop"></i>
                    </div>

                    <div className="dae-role-text">
                      <strong>Vendor</strong>
                      <span>Sell Products</span>
                    </div>
                  </button>

                </div>

                {/* DELIVERY PORTAL */}
                <div
                  onClick={openDeliveryPortal}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      openDeliveryPortal();
                    }
                  }}
                  style={{
                    marginTop: "24px",
                    padding: "17px",
                    borderRadius: "14px",
                    background:
                      "linear-gradient(135deg, #252653, #4542a0)",
                    color: "#ffffff",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "12px",
                    transition: "transform 0.2s ease",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "13px",
                    }}
                  >
                    <div
                      style={{
                        width: "43px",
                        height: "43px",
                        borderRadius: "12px",
                        background: "rgba(255,255,255,0.15)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "21px",
                      }}
                    >
                      <i className="bi bi-truck"></i>
                    </div>

                    <div>
                      <strong
                        style={{
                          display: "block",
                          fontSize: "14px",
                        }}
                      >
                        Delivery Partner Portal
                      </strong>

                      <small
                        style={{
                          color: "#d5d5ff",
                          fontSize: "11px",
                        }}
                      >
                        Access your delivery workspace
                      </small>
                    </div>
                  </div>

                  <i
                    className="bi bi-arrow-right-circle"
                    style={{ fontSize: "23px" }}
                  ></i>
                </div>
              </>
            )}

            {/* DELIVERY BACK BUTTON */}
            {deliveryMode && (
              <button
                type="button"
                onClick={backToCustomerLogin}
                style={{
                  border: "none",
                  background: "none",
                  color: "#6c63ff",
                  cursor: "pointer",
                  padding: "0",
                  marginBottom: "20px",
                  fontWeight: "600",
                  fontSize: "13px",
                }}
              >
                <i className="bi bi-arrow-left me-2"></i>
                Back to Customer Login
              </button>
            )}

            {/* ERROR */}
            {error && (
              <div className="dae-auth-error">
                <i className="bi bi-exclamation-circle me-2"></i>
                {error}
              </div>
            )}

            {/* LOGIN FORM */}
            <form onSubmit={handleSubmit}>

              <div className="dae-form-group">
                <label>Email Address</label>

                <div className="dae-input-wrapper">
                  <i className="bi bi-envelope"></i>

                  <input
                    type="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="dae-form-group">
                <label>Password</label>

                <div className="dae-input-wrapper">
                  <i className="bi bi-lock"></i>

                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />

                  <button
                    type="button"
                    className="dae-password-button"
                    onClick={() =>
                      setShowPassword(!showPassword)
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
<<<<<<< HEAD
                <small style={{ display: "block", marginTop: "8px", color: "#6c757d" }}>
                  Use 8+ characters including uppercase, lowercase, number and special character.
                </small>
=======
>>>>>>> 6907e8ae1754f2d54037263948e5e1a94eb0106f
              </div>

              <div className="dae-forgot">
                <Link to="/forgot-password">
                  Forgot Password?
                </Link>
              </div>

              <button
                type="submit"
                className="dae-login-button"
              >
                Login as{" "}
                {deliveryMode
                  ? "Delivery Partner"
                  : role === "vendor"
                  ? "Vendor"
                  : "Vendee"}

                <i className="bi bi-arrow-right"></i>
              </button>

            </form>

            {/* REGISTER */}
            {!deliveryMode && (
              <>
                <div className="dae-divider">
                  <span>OR</span>
                </div>

                <div className="dae-register-text">
                  Don't have an account?{" "}
                  <Link to="/register">
                    Create Account
                  </Link>
                </div>
              </>
            )}

            <div className="dae-security-note">
              <i className="bi bi-shield-check"></i>

              <span>
                Your account information is stored
                securely for this frontend application.
              </span>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}

export default Login;
