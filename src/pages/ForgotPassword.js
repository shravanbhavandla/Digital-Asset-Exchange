import React, { useState } from "react";
import {
  Link,
  useNavigate,
} from "react-router-dom";

function ForgotPassword() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const [error, setError] =
    useState("");

  const handleSubmit = (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    const users =
      JSON.parse(
        localStorage.getItem(
          "digitalAssetExchangeUsers"
        )
      ) || [];

    const index = users.findIndex(
      (user) =>
        user.email.toLowerCase() ===
        email.toLowerCase()
    );

    if (index === -1) {
      setError(
        "No account found with this email."
      );
      return;
    }

    users[index].password =
      newPassword;

    localStorage.setItem(
      "digitalAssetExchangeUsers",
      JSON.stringify(users)
    );

    setMessage(
      "Password changed successfully. Please login."
    );

    setTimeout(() => {
      navigate("/login");
    }, 1500);
  };

  return (
    <div className="auth-container">
      <div className="card auth-card shadow-sm">
        <div className="card-body p-4">
          <h2 className="text-center mb-4">
            Change Password
          </h2>

          {error && (
            <div className="alert alert-danger">
              {error}
            </div>
          )}

          {message && (
            <div className="alert alert-success">
              {message}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label">
                Email
              </label>

              <input
                type="email"
                className="form-control"
                value={email}
                onChange={(e) =>
                  setEmail(e.target.value)
                }
                required
              />
            </div>

            <div className="mb-3">
              <label className="form-label">
                New Password
              </label>

              <div className="input-group">
                <input
                  type={
                    showPassword
                      ? "text"
                      : "password"
                  }
                  className="form-control"
                  value={newPassword}
                  onChange={(e) =>
                    setNewPassword(
                      e.target.value
                    )
                  }
                  required
                />

                <button
                  type="button"
                  className="btn btn-outline-secondary"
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

            <button className="btn btn-primary w-100">
              Change Password
            </button>
          </form>

          <div className="text-center mt-3">
            <Link to="/login">
              Back to Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ForgotPassword;