
import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

function Register() {
  const navigate = useNavigate();
  const canvasRef = useRef(null);

  const [deliveryMode, setDeliveryMode] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    phone: "",
    role: "vendee",

    // Delivery partner details
    gender: "",
    deliveryPhoto: "",
    idProofPhoto: "",
    deliveryAddress: "",
    deliveryCity: "",
    deliveryPincode: "",
    idProofType: "",
    idProofNumber: "",
    vehicleType: "",
    vehicleNumber: "",

    // Vendor details
    businessName: "",
    businessType: "",
    gstin: "",
    businessAddress: "",
    idNumber: "",

    // Vendor subscription
    subscriptionMonths: "",
    paymentId: "",
    paymentScreenshot: "",

    // Signature
    signature: "",
    signatureFingerprint: "",
    signatureConfirmed: false,
  });

  const subscriptionPlans = {
    1: {
      months: 1,
      amount: 0,
      name: "1 Month Free Trial",
      type: "free_trial",
    },
    3: {
      months: 3,
      amount: 1299,
      name: "3 Months",
      type: "paid",
    },
    6: {
      months: 6,
      amount: 2399,
      name: "6 Months",
      type: "paid",
    },
    12: {
      months: 12,
      amount: 3999,
      name: "12 Months",
      type: "paid",
    },
  };

  const selectedPlan =
    subscriptionPlans[Number(form.subscriptionMonths)] || null;

  const isFreeTrial =
    form.role === "vendor" &&
    Number(form.subscriptionMonths) === 1;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#111827";
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  }, []);

  const getCanvasPosition = (event) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();

    const clientX = event.touches
      ? event.touches[0].clientX
      : event.clientX;

    const clientY = event.touches
      ? event.touches[0].clientY
      : event.clientY;

    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const startDrawing = (event) => {
    event.preventDefault();

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const { x, y } = getCanvasPosition(event);

    ctx.beginPath();
    ctx.moveTo(x, y);

    setIsDrawing(true);
    setHasSignature(true);
    setError("");
  };

  const drawSignature = (event) => {
    event.preventDefault();

    if (!isDrawing) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const { x, y } = getCanvasPosition(event);

    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => setIsDrawing(false);

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#111827";
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    setHasSignature(false);

    setForm((prev) => ({
      ...prev,
      signature: "",
      signatureFingerprint: "",
      signatureConfirmed: false,
    }));
  };

  const createSignatureFingerprint = (signature) => {
    let hash = 0;

    for (let i = 0; i < signature.length; i++) {
      hash = (hash << 5) - hash + signature.charCodeAt(i);
      hash |= 0;
    }

    return String(hash);
  };

  const readUsers = () => {
    try {
      const savedUsers = localStorage.getItem(
        "digitalAssetExchangeUsers"
      );

      const parsed = savedUsers ? JSON.parse(savedUsers) : [];

      if (Array.isArray(parsed)) return parsed;
      if (Array.isArray(parsed?.users)) return parsed.users;

      throw new Error("Unsupported saved account format.");
    } catch (err) {
      throw new Error(
        "Unable to read saved accounts. Please refresh and try again."
      );
    }
  };

<<<<<<< HEAD
  const isStrongPassword = (password) =>
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9])\S{8,}$/.test(password);

  const passwordRulesMessage =
    "Password must be at least 8 characters and include uppercase, lowercase, number and special character (no spaces).";

=======
>>>>>>> 6907e8ae1754f2d54037263948e5e1a94eb0106f
  const validateSignature = () => {
    if (!hasSignature) {
      setError("Please draw your signature before registering.");
      return false;
    }

    if (!form.signatureConfirmed) {
      setError("Please confirm that this is your own signature.");
      return false;
    }

    const canvas = canvasRef.current;

    if (!canvas) {
      setError("Signature area is unavailable. Please refresh.");
      return false;
    }

    const signature = canvas.toDataURL("image/png");

    if (!signature || signature.length < 100) {
      setError("Please provide a valid signature.");
      return false;
    }

    const fingerprint = createSignatureFingerprint(signature);

    try {
      const users = readUsers();

      const duplicate = users.some(
        (user) =>
          (user.signatureFingerprint &&
            user.signatureFingerprint === fingerprint) ||
          (user.signature && user.signature === signature)
      );

      if (duplicate) {
        setError(
          "This signature is already registered. Please sign again with your own signature."
        );
        return false;
      }

      setForm((prev) => ({
        ...prev,
        signature,
        signatureFingerprint: fingerprint,
      }));

      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));

    setError("");
  };

  const changeRole = (role) => {
    setForm((prev) => ({
      ...prev,
      role,
      signature: "",
      signatureFingerprint: "",
      signatureConfirmed: false,
    }));

    setHasSignature(false);
    setError("");

    clearSignature();
  };

  // REUSABLE IMAGE UPLOAD HANDLER
  const handleImageUpload = (e, fieldName, label) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError(`Please select a valid ${label}.`);
      e.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError(`${label} must be smaller than 2 MB.`);
      e.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setForm((prev) => ({
        ...prev,
        [fieldName]: reader.result,
      }));

      setError("");
    };

    reader.onerror = () => {
      setError(`Unable to read the ${label}.`);
    };

    reader.readAsDataURL(file);
  };

  // DELIVERY PROFILE PHOTO
  const handleDeliveryPhoto = (e) => {
    handleImageUpload(
      e,
      "deliveryPhoto",
      "profile photo"
    );
  };

  // DELIVERY ID PROOF PHOTO
  const handleIdProofPhoto = (e) => {
    handleImageUpload(
      e,
      "idProofPhoto",
      "ID proof photo"
    );
  };

  // PAYMENT SCREENSHOT
  const handlePaymentScreenshot = (e) => {
    handleImageUpload(
      e,
      "paymentScreenshot",
      "payment screenshot"
    );
  };

  const addOneMonth = (date) => {
    const result = new Date(date);
    result.setMonth(result.getMonth() + 1);
    return result;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    // COMMON VALIDATION
    if (
      !form.name.trim() ||
      !form.email.trim() ||
      !form.password ||
      !form.confirmPassword ||
      !form.phone.trim()
    ) {
      setError("Please complete all required fields.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

<<<<<<< HEAD
    if (!isStrongPassword(form.password)) {
      setError(passwordRulesMessage);
=======
    if (form.password.length < 6) {
      setError("Password must contain at least 6 characters.");
>>>>>>> 6907e8ae1754f2d54037263948e5e1a94eb0106f
      return;
    }

    if (!/^[6-9][0-9]{9}$/.test(form.phone.trim())) {
      setError("Enter a valid 10-digit Indian mobile number.");
      return;
    }

    // DELIVERY PARTNER VALIDATION
    if (form.role === "delivery") {
      if (
        !form.gender ||
        !form.deliveryAddress.trim() ||
        !form.deliveryCity.trim() ||
        !form.deliveryPincode.trim() ||
        !form.idProofType ||
        !form.idProofNumber.trim() ||
        !form.vehicleType ||
        !form.vehicleNumber.trim()
      ) {
        setError("Please complete all delivery partner details.");
        return;
      }

      if (!/^[0-9]{6}$/.test(form.deliveryPincode.trim())) {
        setError("Enter a valid 6-digit delivery PIN code.");
        return;
      }

      if (!form.deliveryPhoto) {
        setError("Please upload your delivery partner profile photo.");
        return;
      }

      if (!form.idProofPhoto) {
        setError("Please upload your ID proof photo.");
        return;
      }
    }

    // VENDOR VALIDATION
    if (form.role === "vendor") {
      const gstRegex =
        /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

      if (!gstRegex.test(form.gstin.trim().toUpperCase())) {
        setError("Enter a valid GSTIN format.");
        return;
      }

      if (
        !form.businessName.trim() ||
        !form.businessType.trim() ||
        !form.businessAddress.trim() ||
        !form.idNumber.trim()
      ) {
        setError("Please complete all vendor verification fields.");
        return;
      }

      const selectedMonths = Number(form.subscriptionMonths);

      if (![1, 3, 6, 12].includes(selectedMonths)) {
        setError("Please choose a valid vendor subscription duration.");
        return;
      }

      const plan = subscriptionPlans[selectedMonths];

      if (plan.type !== "free_trial") {
        if (!form.paymentId.trim()) {
          setError("Please enter the payment ID.");
          return;
        }

        if (!form.paymentScreenshot) {
          setError("Please upload the payment screenshot.");
          return;
        }
      }
    }

    // SIGNATURE
    if (!validateSignature()) return;

    let users;

    try {
      users = readUsers();
    } catch (err) {
      setError(err.message);
      return;
    }

    const email = form.email.trim().toLowerCase();

    const duplicateEmail = users.some(
      (user) =>
        String(user.email || "").trim().toLowerCase() === email
    );

    if (duplicateEmail) {
      setError("An account with this email already exists. Please login.");
      return;
    }

    const canvas = canvasRef.current;
    const finalSignature = canvas.toDataURL("image/png");
    const finalFingerprint =
      createSignatureFingerprint(finalSignature);

    // VENDOR SUBSCRIPTION
    let vendorSubscription = null;

    if (form.role === "vendor") {
      const selectedMonths = Number(form.subscriptionMonths);
      const plan = subscriptionPlans[selectedMonths];

      if (plan.type === "free_trial") {
        const startDate = new Date();
        const endDate = addOneMonth(startDate);

        vendorSubscription = {
          requestedMonths: 1,
          subscriptionType: "Free Trial",
          planName: plan.name,
          amount: 0,
          paymentRequired: false,
          paymentId: "",
          paymentScreenshot: "",
          status: "Active",
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString(),
          submittedAt: startDate.toISOString(),
          approvedAt: startDate.toISOString(),
          updatedBy: "System - Free Trial",
          isFreeTrial: true,
          trialUsed: true,
          remainingDays: 30,
        };
      } else {
        vendorSubscription = {
          requestedMonths: selectedMonths,
          subscriptionType: "Paid",
          planName: plan.name,
          amount: plan.amount,
          paymentRequired: true,
          paymentId: form.paymentId.trim(),
          paymentScreenshot: form.paymentScreenshot,
          status: "Pending",
          startDate: null,
          endDate: null,
          submittedAt: new Date().toISOString(),
          approvedAt: null,
          updatedBy: null,
          isFreeTrial: false,
          trialUsed: false,
          remainingDays: 0,
        };
      }
    }

    const now = new Date().toISOString();

    // NEW USER OBJECT
    const newUser = {
      id: Date.now(),
      name: form.name.trim(),
      email,
      password: form.password,
      phone: form.phone.trim(),
      role: form.role,

      vendorVerified: form.role === "vendor" ? false : null,
      vendorStatus: form.role === "vendor" ? "pending" : null,

      vendorDetails:
        form.role === "vendor"
          ? {
              businessName: form.businessName.trim(),
              businessType: form.businessType.trim(),
              gstin: form.gstin.trim().toUpperCase(),
              businessAddress: form.businessAddress.trim(),
              idNumber: form.idNumber.trim(),
            }
          : null,

      subscription: vendorSubscription,

      // DELIVERY PARTNER PROFILE AND VERIFICATION
      deliveryVerified:
        form.role === "delivery" ? false : null,

      deliveryVerificationStatus:
        form.role === "delivery" ? "pending" : null,

      deliveryStatus:
        form.role === "delivery" ? "pending" : null,

      deliveryApplicationSubmittedAt:
        form.role === "delivery" ? now : null,

      deliveryRejectionReason: "",

      deliveryDetails:
        form.role === "delivery"
          ? {
              fullName: form.name.trim(),
              email,
              phone: form.phone.trim(),
              gender: form.gender,

              // Uploaded photos
              profilePhoto: form.deliveryPhoto,
              idProofPhoto: form.idProofPhoto,

              // Address
              address: form.deliveryAddress.trim(),
              city: form.deliveryCity.trim(),
              pincode: form.deliveryPincode.trim(),

              // Identity information
              idProofType: form.idProofType,
              idProofNumber: form.idProofNumber.trim(),

              // Vehicle information
              vehicleType: form.vehicleType,
              vehicleNumber: form.vehicleNumber.trim().toUpperCase(),

              availability: "Unavailable",

              // Verification fields
              verificationStatus: "pending",
              verified: false,
              verificationSubmittedAt: now,
              verifiedAt: null,
              rejectionReason: "",

              profileCreatedAt: now,
            }
          : null,

      signature: finalSignature,
      signatureFingerprint: finalFingerprint,
      signatureConfirmed: true,

      signatureType:
        form.role === "vendor"
          ? "vendor"
          : form.role === "delivery"
            ? "delivery"
            : "vendee",

      signatureLabel:
        form.role === "vendor"
          ? "Authorized Vendor Signature"
          : form.role === "delivery"
            ? "Delivery Partner Signature"
            : "Vendee / Customer Signature",

      signatureCreatedAt: now,
    };

    users.push(newUser);

    try {
      localStorage.setItem(
        "digitalAssetExchangeUsers",
        JSON.stringify(users)
      );
    } catch (saveError) {
      console.error(saveError);

      setError(
        "Registration could not be saved. Browser storage may be full. Try smaller images."
      );

      return;
    }

    // NOTIFY ADMIN DASHBOARD TO REFRESH
    window.dispatchEvent(
      new Event("digitalAssetExchangeUsersUpdated")
    );

    // SUCCESS MESSAGES
    if (form.role === "vendor") {
      setSuccess(
        vendorSubscription?.isFreeTrial
          ? "Vendor registration successful! Your 1-month free trial has started. Your account is waiting for verification."
          : "Vendor registration successful. Your payment details have been submitted for admin verification."
      );
    } else if (form.role === "delivery") {
      setSuccess(
        "Application submitted successfully! Your profile photo and ID proof have been sent for admin verification. You can log in after your account is approved."
      );
    } else {
      setSuccess("Registration successful. You can now login.");
    }

    setTimeout(() => navigate("/login"), 3000);
  };

  return (
    <div className="auth-container py-5">
      <div className="card auth-card shadow-sm">
        <div className="card-body p-4">
          <h2 className="text-center mb-4">
            {deliveryMode
              ? "Delivery Partner Registration"
              : "Create Account"}
          </h2>

          {error && (
            <div className="alert alert-danger">
              <i className="bi bi-exclamation-circle me-2"></i>
              {error}
            </div>
          )}

          {success && (
            <div className="alert alert-success">
              <i className="bi bi-check-circle me-2"></i>
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* COMMON DETAILS */}
            <h5 className="fw-bold mb-3">Basic Information</h5>

            <div className="mb-3">
              <label className="form-label">Full Name</label>
              <input
                name="name"
                className="form-control"
                value={form.name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="mb-3">
              <label className="form-label">Email</label>
              <input
                name="email"
                type="email"
                className="form-control"
                value={form.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="mb-3">
              <label className="form-label">Mobile Number</label>
              <input
                name="phone"
                type="tel"
                className="form-control"
                value={form.phone}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    phone: e.target.value.replace(/\D/g, "").slice(0, 10),
                  }))
                }
                placeholder="10 digit mobile number"
                maxLength={10}
                required
              />
            </div>

            <div className="mb-3">
              <label className="form-label">Password</label>
              <div className="input-group">
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  className="form-control"
                  value={form.password}
                  onChange={handleChange}
                  required
                />
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  <i
                    className={
                      showPassword ? "bi bi-eye-slash" : "bi bi-eye"
                    }
                  ></i>
                </button>
              </div>
<<<<<<< HEAD
              <small className="text-muted d-block mt-2">
                Password must be 8+ characters with uppercase, lowercase, number and special character. Spaces are not allowed.
              </small>
=======
>>>>>>> 6907e8ae1754f2d54037263948e5e1a94eb0106f
            </div>

            <div className="mb-3">
              <label className="form-label">Confirm Password</label>
              <div className="input-group">
                <input
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  className="form-control"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  required
                />
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                >
                  <i
                    className={
                      showConfirmPassword
                        ? "bi bi-eye-slash"
                        : "bi bi-eye"
                    }
                  ></i>
                </button>
              </div>
            </div>

            {/* ACCOUNT TYPE */}
            {!deliveryMode ? (
              <>
                <div className="mb-4">
                  <label className="form-label d-block">
                    Account Type
                  </label>

                  <div className="btn-group w-100">
                    <button
                      type="button"
                      className={`btn ${
                        form.role === "vendee"
                          ? "btn-primary"
                          : "btn-outline-primary"
                      }`}
                      onClick={() => changeRole("vendee")}
                    >
                      <i className="bi bi-person me-2"></i>
                      Vendee
                    </button>

                    <button
                      type="button"
                      className={`btn ${
                        form.role === "vendor"
                          ? "btn-primary"
                          : "btn-outline-primary"
                      }`}
                      onClick={() => changeRole("vendor")}
                    >
                      <i className="bi bi-shop me-2"></i>
                      Vendor
                    </button>
                  </div>
                </div>

                <div
                  role="button"
                  tabIndex={0}
                  className="border rounded-3 p-3 mb-4"
                  style={{
                    cursor: "pointer",
                    background: "#eef2ff",
                    borderColor: "#c7d2fe",
                  }}
                  onClick={() => {
                    setDeliveryMode(true);
                    changeRole("delivery");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setDeliveryMode(true);
                      changeRole("delivery");
                    }
                  }}
                >
                  <div className="d-flex align-items-center">
                    <div
                      className="rounded-circle d-flex align-items-center justify-content-center me-3"
                      style={{
                        width: 48,
                        height: 48,
                        background: "#dbeafe",
                        color: "#1d4ed8",
                      }}
                    >
                      <i className="bi bi-truck fs-4"></i>
                    </div>

                    <div className="flex-grow-1">
                      <h5 className="mb-1">Delivery Partner Portal</h5>
                      <p className="text-muted small mb-0">
                        Register as a delivery partner
                      </p>
                    </div>

                    <i className="bi bi-arrow-right fs-5"></i>
                  </div>
                </div>
              </>
            ) : (
              <div
                className="border rounded-3 p-3 mb-4"
                style={{ background: "#eef2ff" }}
              >
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                  <div>
                    <h5 className="mb-1">
                      <i className="bi bi-truck me-2"></i>
                      Delivery Partner Registration
                    </h5>
                    <p className="text-muted small mb-0">
                      Complete your delivery partner profile.
                    </p>
                  </div>

                  <button
                    type="button"
                    className="btn btn-outline-primary btn-sm"
                    onClick={() => {
                      setDeliveryMode(false);
                      changeRole("vendee");
                    }}
                  >
                    <i className="bi bi-arrow-left me-1"></i>
                    Back
                  </button>
                </div>
              </div>
            )}

            {/* DELIVERY PARTNER DETAILS */}
            {form.role === "delivery" && (
              <div className="border rounded-3 p-3 mb-4">
                <h5 className="fw-bold mb-3">
                  <i className="bi bi-person-badge me-2"></i>
                  Delivery Partner Details
                </h5>

                <div className="mb-3">
                  <label className="form-label">Gender</label>
                  <select
                    name="gender"
                    className="form-select"
                    value={form.gender}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                    <option value="Prefer not to say">
                      Prefer not to say
                    </option>
                  </select>
                </div>

                {/* PROFILE PHOTO */}
                <div className="mb-3">
                  <label className="form-label fw-semibold">
                    Profile Photo
                  </label>

                  <input
                    type="file"
                    className="form-control"
                    accept="image/*"
                    onChange={handleDeliveryPhoto}
                    required
                  />

                  <small className="text-muted">
                    Upload a clear recent photo. Maximum size: 2 MB.
                  </small>

                  {form.deliveryPhoto && (
                    <div className="mt-3">
                      <img
                        src={form.deliveryPhoto}
                        alt="Delivery partner profile"
                        className="rounded-circle border"
                        style={{
                          width: 120,
                          height: 120,
                          objectFit: "cover",
                        }}
                      />
                    </div>
                  )}
                </div>

                <div className="mb-3">
                  <label className="form-label">Full Address</label>
                  <textarea
                    name="deliveryAddress"
                    className="form-control"
                    rows={3}
                    value={form.deliveryAddress}
                    onChange={handleChange}
                    placeholder="House number, street, area"
                    required
                  />
                </div>

                <div className="row">
                  <div className="col-md-6 mb-3">
                    <label className="form-label">City</label>
                    <input
                      name="deliveryCity"
                      className="form-control"
                      value={form.deliveryCity}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="col-md-6 mb-3">
                    <label className="form-label">PIN Code</label>
                    <input
                      name="deliveryPincode"
                      className="form-control"
                      inputMode="numeric"
                      maxLength={6}
                      value={form.deliveryPincode}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          deliveryPincode: e.target.value
                            .replace(/\D/g, "")
                            .slice(0, 6),
                        }))
                      }
                      required
                    />
                  </div>
                </div>

                <hr />

                {/* ID PROOF DETAILS */}
                <h6 className="fw-bold mb-3">
                  <i className="bi bi-shield-check me-2"></i>
                  Identity Verification
                </h6>

                <div className="mb-3">
                  <label className="form-label">ID Proof Type</label>
                  <select
                    name="idProofType"
                    className="form-select"
                    value={form.idProofType}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select ID proof</option>
                    <option value="Aadhaar Card">Aadhaar Card</option>
                    <option value="Driving Licence">
                      Driving Licence
                    </option>
                    <option value="Voter ID">Voter ID</option>
                    <option value="Passport">Passport</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="mb-3">
                  <label className="form-label">ID Proof Number</label>
                  <input
                    name="idProofNumber"
                    className="form-control"
                    value={form.idProofNumber}
                    onChange={handleChange}
                    placeholder="Enter ID proof number"
                    required
                  />

                  <small className="text-muted">
                    Use test data while developing this demo. Avoid storing
                    real identity numbers in browser localStorage.
                  </small>
                </div>

                {/* ID PROOF PHOTO */}
                <div className="mb-3">
                  <label className="form-label fw-semibold">
                    ID Proof Photo
                  </label>

                  <input
                    type="file"
                    className="form-control"
                    accept="image/*"
                    onChange={handleIdProofPhoto}
                    required
                  />

                  <small className="text-muted">
                    Upload a clear image of your selected ID proof.
                    Maximum size: 2 MB.
                  </small>

                  {form.idProofPhoto && (
                    <div className="mt-3">
                      <img
                        src={form.idProofPhoto}
                        alt="Uploaded ID proof"
                        className="img-thumbnail"
                        style={{
                          maxWidth: 260,
                          maxHeight: 180,
                          objectFit: "contain",
                        }}
                      />
                    </div>
                  )}
                </div>

                <hr />

                {/* VEHICLE DETAILS */}
                <h6 className="fw-bold mb-3">
                  <i className="bi bi-bicycle me-2"></i>
                  Vehicle Details
                </h6>

                <div className="mb-3">
                  <label className="form-label">Vehicle Type</label>
                  <select
                    name="vehicleType"
                    className="form-select"
                    value={form.vehicleType}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select vehicle type</option>
                    <option value="Bicycle">Bicycle</option>
                    <option value="Two Wheeler">Two Wheeler</option>
                    <option value="Electric Scooter">
                      Electric Scooter
                    </option>
                    <option value="Three Wheeler">Three Wheeler</option>
                    <option value="Car">Car</option>
                    <option value="Van">Van</option>
                  </select>
                </div>

                <div className="mb-3">
                  <label className="form-label">Vehicle Number</label>
                  <input
                    name="vehicleNumber"
                    className="form-control"
                    value={form.vehicleNumber}
                    onChange={handleChange}
                    placeholder="Example: AP05AB1234"
                    required
                  />
                </div>

                <div className="alert alert-warning mb-0 small">
                  <i className="bi bi-clock-history me-2"></i>
                  Your application will remain pending until the admin
                  reviews your profile photo and ID proof. You can log in
                  as a delivery partner only after approval.
                </div>
              </div>
            )}

            {/* VENDOR SECTION */}
            {form.role === "vendor" && (
              <div className="border rounded p-3 mb-4">
                <h5 className="mb-1">Vendor Registration</h5>

                <p className="small text-muted mb-4">
                  Vendor accounts require verification. New vendors receive
                  a 1-month free trial.
                </p>

                <div className="mb-3">
                  <label className="form-label">Business Name</label>
                  <input
                    name="businessName"
                    className="form-control"
                    value={form.businessName}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label">Business Type</label>
                  <input
                    name="businessType"
                    className="form-control"
                    value={form.businessType}
                    onChange={handleChange}
                    placeholder="Retail / Wholesale / Company"
                    required
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label">GSTIN</label>
                  <input
                    name="gstin"
                    className="form-control"
                    value={form.gstin}
                    onChange={handleChange}
                    placeholder="Enter GSTIN"
                    required
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label">Business Address</label>
                  <textarea
                    name="businessAddress"
                    className="form-control"
                    rows={3}
                    value={form.businessAddress}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="mb-4">
                  <label className="form-label">ID Number</label>
                  <input
                    name="idNumber"
                    className="form-control"
                    value={form.idNumber}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="border rounded p-3 bg-light">
                  <h6 className="fw-bold">
                    <i className="bi bi-stars me-2"></i>
                    Vendor Subscription
                  </h6>

                  <div className="mb-3">
                    <label className="form-label">
                      Subscription Duration
                    </label>

                    <select
                      name="subscriptionMonths"
                      className="form-select"
                      value={form.subscriptionMonths}
                      onChange={handleChange}
                      required
                    >
                      <option value="">Choose duration</option>
                      <option value="1">1 Month — FREE TRIAL</option>
                      <option value="3">3 Months — ₹1,299</option>
                      <option value="6">6 Months — ₹2,399</option>
                      <option value="12">12 Months — ₹3,999</option>
                    </select>
                  </div>

                  {selectedPlan && (
                    <div
                      className={`alert ${
                        isFreeTrial ? "alert-success" : "alert-primary"
                      }`}
                    >
                      <strong>{selectedPlan.name}</strong>
                      <div>
                        Amount: ₹
                        {selectedPlan.amount.toLocaleString("en-IN")}
                      </div>

                      {isFreeTrial && (
                        <small>
                          No payment is required for the free trial.
                        </small>
                      )}
                    </div>
                  )}

                  {!isFreeTrial && (
                    <>
                      <div className="mb-3">
                        <label className="form-label">
                          Payment ID / Transaction ID
                        </label>

                        <input
                          name="paymentId"
                          className="form-control"
                          value={form.paymentId}
                          onChange={handleChange}
                          required
                        />
                      </div>

                      <div className="mb-3">
                        <label className="form-label">
                          Payment Screenshot
                        </label>

                        <input
                          type="file"
                          className="form-control"
                          accept="image/*"
                          onChange={handlePaymentScreenshot}
                          required
                        />
                      </div>

                      {form.paymentScreenshot && (
                        <img
                          src={form.paymentScreenshot}
                          alt="Payment screenshot"
                          className="img-fluid rounded"
                          style={{ maxHeight: 180 }}
                        />
                      )}
                    </>
                  )}
                </div>
              </div>
            )}

            {/* SIGNATURE */}
            <div className="card border shadow-sm mb-4">
              <div className="card-body">
                <h5 className="fw-bold mb-2">
                  <i className="bi bi-pen me-2"></i>
                  Registration Signature
                </h5>

                <p className="text-muted small">
                  {form.role === "vendor"
                    ? "Draw your authorized vendor signature."
                    : form.role === "delivery"
                      ? "Draw your delivery partner signature."
                      : "Draw your customer signature."}
                </p>

                <div
                  style={{
                    border: hasSignature
                      ? "2px solid #198754"
                      : "2px dashed #adb5bd",
                    borderRadius: 8,
                    overflow: "hidden",
                    background: "#fff",
                    touchAction: "none",
                  }}
                >
                  <canvas
                    ref={canvasRef}
                    width={700}
                    height={220}
                    style={{
                      display: "block",
                      width: "100%",
                      height: 220,
                      cursor: "crosshair",
                      background: "#fff",
                      touchAction: "none",
                    }}
                    onMouseDown={startDrawing}
                    onMouseMove={drawSignature}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={drawSignature}
                    onTouchEnd={stopDrawing}
                  />
                </div>

                <div className="mt-2">
                  {hasSignature ? (
                    <small className="text-success">
                      <i className="bi bi-check-circle-fill me-1"></i>
                      Signature added.
                    </small>
                  ) : (
                    <small className="text-muted">
                      Draw your signature inside the box.
                    </small>
                  )}
                </div>

                <button
                  type="button"
                  className="btn btn-outline-danger btn-sm mt-3"
                  onClick={clearSignature}
                >
                  <i className="bi bi-eraser me-1"></i>
                  Clear Signature
                </button>

                <div className="form-check mt-3">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    id="signatureConfirmed"
                    checked={form.signatureConfirmed}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        signatureConfirmed: e.target.checked,
                      }))
                    }
                  />

                  <label
                    className="form-check-label"
                    htmlFor="signatureConfirmed"
                  >
                    I confirm that this is my own signature.
                  </label>
                </div>
              </div>
            </div>

            <button type="submit" className="btn btn-primary w-100">
              <i className="bi bi-person-plus me-2"></i>
              Register
            </button>
          </form>

          <p className="text-center mt-4 mb-0">
            Already have an account? <Link to="/login">Login</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Register;
