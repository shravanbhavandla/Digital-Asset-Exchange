
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const Checkout = ({ cart = [], clearCart }) => {
  const navigate = useNavigate();

  // LOGIN CHECK
  useEffect(() => {
    const loggedIn =
      localStorage.getItem("digitalAssetExchangeLoggedIn") === "true";

    const role = localStorage.getItem("digitalAssetExchangeUserRole");

    if (!loggedIn || role !== "vendee") {
      navigate("/login");
    }
  }, [navigate]);

  // PAYMENT STATE
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [onlineMethod, setOnlineMethod] = useState("upi");

  // DELIVERY FORM
  const [formData, setFormData] = useState({
    name: localStorage.getItem("digitalAssetExchangeUserName") || "",
    email: localStorage.getItem("digitalAssetExchangeCurrentUser") || "",
    phone: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
  });

  // PAYMENT FORM
  const [paymentData, setPaymentData] = useState({
    upiId: "",
    cardNumber: "",
    cardName: "",
    expiry: "",
    cvv: "",
    bank: "",
    wallet: "",
  });

  const [errors, setErrors] = useState({});
  const [processing, setProcessing] = useState(false);

  // CALCULATIONS
  const subtotal = cart.reduce(
    (total, item) =>
      total +
      Number(item.price || 0) * Number(item.quantity || 1),
    0
  );

  const discount = cart.reduce(
    (total, item) =>
      total +
      Math.max(
        0,
        Number(item.oldPrice || item.price || 0) -
          Number(item.price || 0)
      ) *
        Number(item.quantity || 1),
    0
  );

  const deliveryCharge = subtotal >= 1000 ? 0 : 50;
  const total = subtotal + deliveryCharge;

  // HANDLE DELIVERY FORM
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setErrors((prev) => ({
      ...prev,
      [name]: "",
    }));
  };

  // HANDLE PAYMENT FORM
  const handlePaymentChange = (e) => {
    const { name, value } = e.target;

    setPaymentData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setErrors((prev) => ({
      ...prev,
      [name]: "",
    }));
  };

  // VALIDATE ADDRESS
  const validateAddress = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = "Name is required";
    }

    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    }

    if (!formData.phone.trim()) {
      newErrors.phone = "Phone number is required";
    } else if (!/^[6-9][0-9]{9}$/.test(formData.phone)) {
      newErrors.phone = "Enter a valid 10-digit phone number";
    }

    if (!formData.address.trim()) {
      newErrors.address = "Address is required";
    }

    if (!formData.city.trim()) {
      newErrors.city = "City is required";
    }

    if (!formData.state.trim()) {
      newErrors.state = "State is required";
    }

    if (!formData.pincode.trim()) {
      newErrors.pincode = "Pincode is required";
    } else if (!/^[0-9]{6}$/.test(formData.pincode)) {
      newErrors.pincode = "Enter a valid 6-digit pincode";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // VALIDATE ONLINE PAYMENT
  const validateOnlinePayment = () => {
    const newErrors = {};

    if (onlineMethod === "upi") {
      if (!paymentData.upiId.trim()) {
        newErrors.upiId = "UPI ID is required";
      } else if (!/^[\w.-]+@[\w.-]+$/.test(paymentData.upiId)) {
        newErrors.upiId = "Enter a valid UPI ID";
      }
    }

    if (onlineMethod === "card") {
      const cardNumber = paymentData.cardNumber.replace(/\s/g, "");

      if (!cardNumber) {
        newErrors.cardNumber = "Card number is required";
      } else if (!/^[0-9]{16}$/.test(cardNumber)) {
        newErrors.cardNumber = "Enter a valid 16-digit card number";
      }

      if (!paymentData.cardName.trim()) {
        newErrors.cardName = "Cardholder name is required";
      }

      if (!paymentData.expiry.trim()) {
        newErrors.expiry = "Expiry date is required";
      }

      if (!paymentData.cvv.trim()) {
        newErrors.cvv = "CVV is required";
      } else if (!/^[0-9]{3,4}$/.test(paymentData.cvv)) {
        newErrors.cvv = "Enter a valid CVV";
      }
    }

    if (onlineMethod === "netbanking" && !paymentData.bank) {
      newErrors.bank = "Please select a bank";
    }

    if (onlineMethod === "wallet" && !paymentData.wallet) {
      newErrors.wallet = "Please select a wallet";
    }

    setErrors((prev) => ({
      ...prev,
      ...newErrors,
    }));

    return Object.keys(newErrors).length === 0;
  };

  // CREATE ORDER AND VENDOR NOTIFICATIONS
  const createOrder = (paymentStatus, transactionId = "") => {
    const currentUser =
      localStorage.getItem("digitalAssetExchangeCurrentUser") || "";

    const userName =
      localStorage.getItem("digitalAssetExchangeUserName") || "Vendee";

    let existingOrders = [];
    let existingNotifications = [];

    try {
      existingOrders = JSON.parse(
        localStorage.getItem("digitalAssetExchangeOrders") || "[]"
      );

      existingNotifications = JSON.parse(
        localStorage.getItem("digitalAssetExchangeNotifications") || "[]"
      );

      if (!Array.isArray(existingOrders)) existingOrders = [];
      if (!Array.isArray(existingNotifications)) {
        existingNotifications = [];
      }
    } catch (error) {
      console.error("Unable to read saved order data:", error);
      existingOrders = [];
      existingNotifications = [];
    }

    let selectedPaymentMethod = "";

    if (paymentMethod === "cod") {
      selectedPaymentMethod = "Cash on Delivery";
    } else {
      const paymentMethods = {
        upi: "Online Payment - UPI",
        card: "Online Payment - Card",
        netbanking: "Online Payment - Net Banking",
        wallet: "Online Payment - Wallet",
      };

      selectedPaymentMethod =
        paymentMethods[onlineMethod] || "Online Payment";
    }

    const orderCreatedAt = new Date();

    const estimatedDeliveryDate = new Date(orderCreatedAt);
    estimatedDeliveryDate.setDate(
      estimatedDeliveryDate.getDate() + 5
    );

    const orderId = "ORD" + Date.now();

    const orderItems = cart.map((item) => ({
      ...item,
      quantity: item.quantity || 1,
    }));

    const newOrder = {
      id: orderId,
      buyerName: userName,
      buyerEmail: currentUser,

      items: orderItems,

      subtotal,
      discount,
      deliveryCharge,
      total,

      paymentMethod: selectedPaymentMethod,
      paymentStatus,
      transactionId,

      address: {
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        address: formData.address.trim(),
        city: formData.city.trim(),
        state: formData.state.trim(),
        pincode: formData.pincode.trim(),
      },

      status: "Order Placed",
      orderStatus: "Order Placed",

      trackingNumber: "DAE" + Date.now(),

      date: orderCreatedAt.toLocaleDateString("en-IN"),
      time: orderCreatedAt.toLocaleTimeString("en-IN"),
      createdAt: orderCreatedAt.toISOString(),

      estimatedDeliveryDate: estimatedDeliveryDate.toISOString(),
    };

    // SAVE ORDER
    localStorage.setItem(
      "digitalAssetExchangeOrders",
      JSON.stringify([newOrder, ...existingOrders])
    );

    localStorage.setItem(
      "digitalAssetExchangeLastOrderId",
      newOrder.id
    );

    // =================================================
    // GROUP ORDER ITEMS BY VENDOR EMAIL
    // =================================================

    const vendorGroups = {};

    orderItems.forEach((item) => {
      const vendorEmail = String(
        item.sellerEmail || item.vendorEmail || ""
      )
        .trim()
        .toLowerCase();

      if (!vendorEmail) {
        console.warn(
          "Vendor email missing for product:",
          item.name || item.title || item.id
        );
        return;
      }

      if (!vendorGroups[vendorEmail]) {
        vendorGroups[vendorEmail] = [];
      }

      vendorGroups[vendorEmail].push(item);
    });

    // =================================================
    // CREATE ONE NOTIFICATION FOR EACH VENDOR
    // =================================================

    const newNotifications = Object.entries(vendorGroups).map(
      ([vendorEmail, vendorItems], index) => {
        const productNames = vendorItems
          .map((item) => item.name || item.title || "Product")
          .join(", ");

        const totalVendorItems = vendorItems.reduce(
          (sum, item) =>
            sum +
            Number(item.price || 0) *
              Number(item.quantity || 1),
          0
        );

        return {
          id: `NOTIF_${Date.now()}_${index}_${Math.random()
            .toString(36)
            .slice(2, 8)}`,

          recipientEmail: vendorEmail,
          recipientRole: "vendor",

          type: "new_order",
          title: "New Order Received!",

          message: `${userName} placed a new order (${orderId}) containing your product(s): ${productNames}. Your product total is ₹${totalVendorItems.toLocaleString(
            "en-IN"
          )}.`,

          orderId: newOrder.id,
          buyerName: userName,
          buyerEmail: currentUser,

          products: vendorItems.map((item) => ({
            id: item.id,
            name: item.name || item.title || "Product",
            quantity: Number(item.quantity || 1),
            price: Number(item.price || 0),
          })),

          read: false,
          createdAt: orderCreatedAt.toISOString(),
        };
      }
    );

    if (newNotifications.length > 0) {
      localStorage.setItem(
        "digitalAssetExchangeNotifications",
        JSON.stringify([
          ...newNotifications,
          ...existingNotifications,
        ])
      );

      // Notify vendor dashboards immediately in the same tab
      window.dispatchEvent(
        new Event("digitalAssetExchangeNotificationsUpdated")
      );
    }

    // UPDATE ORDER LISTENERS
    window.dispatchEvent(
      new Event("digitalAssetExchangeOrderUpdated")
    );

    console.log("Order created:", newOrder);
    console.log("Vendor notifications created:", newNotifications);

    return newOrder;
  };

  // CLEAR CART AFTER SUCCESSFUL ORDER
  const clearCartAfterOrder = () => {
    if (typeof clearCart === "function") {
      clearCart();
    }

    localStorage.removeItem("digitalAssetExchangeCart");

    window.dispatchEvent(
      new Event("digitalAssetExchangeCartUpdate")
    );
  };

  // CASH ON DELIVERY
  const placeCODOrder = () => {
    if (!validateAddress()) return;

    if (!cart || cart.length === 0) {
      alert("Your cart is empty.");
      navigate("/cart");
      return;
    }

    setProcessing(true);

    setTimeout(() => {
      try {
        const order = createOrder("Pending - COD");

        clearCartAfterOrder();
        setProcessing(false);

        navigate("/order-success", {
          state: {
            order,
            paymentSuccess: false,
            cod: true,
          },
        });
      } catch (error) {
        console.error("COD order creation failed:", error);
        setProcessing(false);
        alert("Unable to place your order. Please try again.");
      }
    }, 800);
  };

  // ONLINE PAYMENT
  const makeOnlinePayment = () => {
    if (!validateAddress()) return;
    if (!validateOnlinePayment()) return;

    if (!cart || cart.length === 0) {
      alert("Your cart is empty.");
      navigate("/cart");
      return;
    }

    setProcessing(true);

    setTimeout(() => {
      try {
        const transactionId = "TXN" + Date.now();

        const order = createOrder("Paid", transactionId);

        clearCartAfterOrder();
        setProcessing(false);

        navigate("/order-success", {
          state: {
            order,
            paymentSuccess: true,
            cod: false,
          },
        });
      } catch (error) {
        console.error("Online order creation failed:", error);
        setProcessing(false);
        alert("Unable to complete your order. Please try again.");
      }
    }, 1500);
  };

  // CANCEL CHECKOUT
  const handleCancelCheckout = () => {
    if (processing) return;

    const confirmed = window.confirm(
      "Are you sure you want to cancel this checkout?"
    );

    if (confirmed) {
      navigate("/cart");
    }
  };

  // SUBMIT
  const handleSubmit = (e) => {
    e.preventDefault();

    if (paymentMethod === "cod") {
      placeCODOrder();
    } else {
      makeOnlinePayment();
    }
  };

  // EMPTY CART
  if (!cart || cart.length === 0) {
    return (
      <div className="container py-5 text-center">
        <h3>Your cart is empty</h3>

        <p className="text-muted">
          Add some products before proceeding to checkout.
        </p>

        <button
          className="btn btn-primary"
          onClick={() => navigate("/products")}
        >
          Continue Shopping
        </button>
      </div>
    );
  }

  return (
    <div className="container py-5">
      <div className="mb-4">
        <h2>Checkout</h2>
        <p className="text-muted">
          Complete your delivery and payment details to place your order.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="row g-4">
          {/* LEFT SIDE */}
          <div className="col-lg-7">
            {/* CUSTOMER INFORMATION */}
            <div className="card border-0 shadow-sm mb-4">
              <div className="card-body">
                <h5 className="mb-4">Customer Information</h5>

                <div className="row">
                  <div className="col-md-6 mb-3">
                    <label className="form-label">Full Name</label>

                    <input
                      type="text"
                      name="name"
                      className={`form-control ${
                        errors.name ? "is-invalid" : ""
                      }`}
                      value={formData.name}
                      onChange={handleChange}
                      placeholder="Enter your full name"
                    />

                    {errors.name && (
                      <div className="invalid-feedback">
                        {errors.name}
                      </div>
                    )}
                  </div>

                  <div className="col-md-6 mb-3">
                    <label className="form-label">Email Address</label>

                    <input
                      type="email"
                      name="email"
                      className={`form-control ${
                        errors.email ? "is-invalid" : ""
                      }`}
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="Enter your email"
                    />

                    {errors.email && (
                      <div className="invalid-feedback">
                        {errors.email}
                      </div>
                    )}
                  </div>

                  <div className="col-md-6 mb-3">
                    <label className="form-label">Phone Number</label>

                    <input
                      type="tel"
                      name="phone"
                      maxLength="10"
                      className={`form-control ${
                        errors.phone ? "is-invalid" : ""
                      }`}
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="Enter 10-digit phone number"
                    />

                    {errors.phone && (
                      <div className="invalid-feedback">
                        {errors.phone}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* DELIVERY ADDRESS */}
            <div className="card border-0 shadow-sm mb-4">
              <div className="card-body">
                <h5 className="mb-4">Delivery Address</h5>

                <div className="mb-3">
                  <label className="form-label">Address</label>

                  <textarea
                    name="address"
                    rows="3"
                    className={`form-control ${
                      errors.address ? "is-invalid" : ""
                    }`}
                    value={formData.address}
                    onChange={handleChange}
                    placeholder="Enter your complete address"
                  />

                  {errors.address && (
                    <div className="invalid-feedback">
                      {errors.address}
                    </div>
                  )}
                </div>

                <div className="row">
                  <div className="col-md-4 mb-3">
                    <label className="form-label">City</label>

                    <input
                      type="text"
                      name="city"
                      className={`form-control ${
                        errors.city ? "is-invalid" : ""
                      }`}
                      value={formData.city}
                      onChange={handleChange}
                      placeholder="Enter city"
                    />

                    {errors.city && (
                      <div className="invalid-feedback">
                        {errors.city}
                      </div>
                    )}
                  </div>

                  <div className="col-md-4 mb-3">
                    <label className="form-label">State</label>

                    <input
                      type="text"
                      name="state"
                      className={`form-control ${
                        errors.state ? "is-invalid" : ""
                      }`}
                      value={formData.state}
                      onChange={handleChange}
                      placeholder="Enter state"
                    />

                    {errors.state && (
                      <div className="invalid-feedback">
                        {errors.state}
                      </div>
                    )}
                  </div>

                  <div className="col-md-4 mb-3">
                    <label className="form-label">Pincode</label>

                    <input
                      type="text"
                      name="pincode"
                      maxLength="6"
                      className={`form-control ${
                        errors.pincode ? "is-invalid" : ""
                      }`}
                      value={formData.pincode}
                      onChange={handleChange}
                      placeholder="Enter 6-digit pincode"
                    />

                    {errors.pincode && (
                      <div className="invalid-feedback">
                        {errors.pincode}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* PAYMENT METHOD */}
            <div className="card border-0 shadow-sm mb-4">
              <div className="card-body">
                <h5 className="mb-4">
                  <i className="bi bi-credit-card me-2"></i>
                  Payment Method
                </h5>

                {/* COD */}
                <div
                  className={`border rounded p-3 mb-3 ${
                    paymentMethod === "cod"
                      ? "border-primary bg-light"
                      : ""
                  }`}
                  style={{ cursor: "pointer" }}
                  onClick={() => setPaymentMethod("cod")}
                >
                  <div className="form-check">
                    <input
                      className="form-check-input"
                      type="radio"
                      name="paymentMethod"
                      id="cod"
                      checked={paymentMethod === "cod"}
                      onChange={() => setPaymentMethod("cod")}
                    />

                    <label className="form-check-label" htmlFor="cod">
                      <strong>
                        <i className="bi bi-cash-stack me-2"></i>
                        Cash on Delivery
                      </strong>
                      <br />
                      <small className="text-muted">
                        Pay when your order is delivered.
                      </small>
                    </label>
                  </div>
                </div>

                {/* ONLINE */}
                <div
                  className={`border rounded p-3 ${
                    paymentMethod === "online"
                      ? "border-primary bg-light"
                      : ""
                  }`}
                  style={{ cursor: "pointer" }}
                  onClick={() => setPaymentMethod("online")}
                >
                  <div className="form-check">
                    <input
                      className="form-check-input"
                      type="radio"
                      name="paymentMethod"
                      id="online"
                      checked={paymentMethod === "online"}
                      onChange={() => setPaymentMethod("online")}
                    />

                    <label className="form-check-label" htmlFor="online">
                      <strong>
                        <i className="bi bi-wallet2 me-2"></i>
                        Online Payment
                      </strong>
                      <br />
                      <small className="text-muted">
                        Pay using UPI, Card, Net Banking or Wallet.
                      </small>
                    </label>
                  </div>
                </div>

                {paymentMethod === "online" && (
                  <div className="mt-4">
                    <h6 className="mb-3">Select Payment Option</h6>

                    <div className="row g-2">
                      {[
                        { value: "upi", label: "UPI", icon: "bi-phone" },
                        {
                          value: "card",
                          label: "Card",
                          icon: "bi-credit-card",
                        },
                        {
                          value: "netbanking",
                          label: "Banking",
                          icon: "bi-bank",
                        },
                        {
                          value: "wallet",
                          label: "Wallet",
                          icon: "bi-wallet",
                        },
                      ].map((option) => (
                        <div className="col-6 col-md-3" key={option.value}>
                          <button
                            type="button"
                            className={`btn w-100 ${
                              onlineMethod === option.value
                                ? "btn-primary"
                                : "btn-outline-primary"
                            }`}
                            onClick={() =>
                              setOnlineMethod(option.value)
                            }
                          >
                            <i className={`bi ${option.icon} me-1`}></i>
                            {option.label}
                          </button>
                        </div>
                      ))}
                    </div>

                    {/* UPI */}
                    {onlineMethod === "upi" && (
                      <div className="mt-4">
                        <label className="form-label">UPI ID</label>

                        <input
                          type="text"
                          name="upiId"
                          placeholder="example@upi"
                          className={`form-control ${
                            errors.upiId ? "is-invalid" : ""
                          }`}
                          value={paymentData.upiId}
                          onChange={handlePaymentChange}
                        />

                        <small className="text-muted">
                          Example: yourname@upi
                        </small>

                        {errors.upiId && (
                          <div className="invalid-feedback">
                            {errors.upiId}
                          </div>
                        )}
                      </div>
                    )}

                    {/* CARD */}
                    {onlineMethod === "card" && (
                      <div className="mt-4">
                        <div className="mb-3">
                          <label className="form-label">Card Number</label>

                          <input
                            type="text"
                            name="cardNumber"
                            maxLength="16"
                            inputMode="numeric"
                            placeholder="1234567812345678"
                            className={`form-control ${
                              errors.cardNumber ? "is-invalid" : ""
                            }`}
                            value={paymentData.cardNumber}
                            onChange={handlePaymentChange}
                          />

                          {errors.cardNumber && (
                            <div className="invalid-feedback">
                              {errors.cardNumber}
                            </div>
                          )}
                        </div>

                        <div className="mb-3">
                          <label className="form-label">
                            Cardholder Name
                          </label>

                          <input
                            type="text"
                            name="cardName"
                            placeholder="Name on card"
                            className={`form-control ${
                              errors.cardName ? "is-invalid" : ""
                            }`}
                            value={paymentData.cardName}
                            onChange={handlePaymentChange}
                          />

                          {errors.cardName && (
                            <div className="invalid-feedback">
                              {errors.cardName}
                            </div>
                          )}
                        </div>

                        <div className="row">
                          <div className="col-md-6 mb-3">
                            <label className="form-label">
                              Expiry Date
                            </label>

                            <input
                              type="text"
                              name="expiry"
                              maxLength="5"
                              placeholder="MM/YY"
                              className={`form-control ${
                                errors.expiry ? "is-invalid" : ""
                              }`}
                              value={paymentData.expiry}
                              onChange={handlePaymentChange}
                            />

                            {errors.expiry && (
                              <div className="invalid-feedback">
                                {errors.expiry}
                              </div>
                            )}
                          </div>

                          <div className="col-md-6 mb-3">
                            <label className="form-label">CVV</label>

                            <input
                              type="password"
                              name="cvv"
                              maxLength="4"
                              inputMode="numeric"
                              placeholder="•••"
                              className={`form-control ${
                                errors.cvv ? "is-invalid" : ""
                              }`}
                              value={paymentData.cvv}
                              onChange={handlePaymentChange}
                            />

                            {errors.cvv && (
                              <div className="invalid-feedback">
                                {errors.cvv}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* NET BANKING */}
                    {onlineMethod === "netbanking" && (
                      <div className="mt-4">
                        <label className="form-label">Select Bank</label>

                        <select
                          name="bank"
                          className={`form-select ${
                            errors.bank ? "is-invalid" : ""
                          }`}
                          value={paymentData.bank}
                          onChange={handlePaymentChange}
                        >
                          <option value="">Select your bank</option>
                          <option value="SBI">State Bank of India</option>
                          <option value="HDFC">HDFC Bank</option>
                          <option value="ICICI">ICICI Bank</option>
                          <option value="AXIS">Axis Bank</option>
                          <option value="KOTAK">Kotak Mahindra Bank</option>
                        </select>

                        {errors.bank && (
                          <div className="invalid-feedback">
                            {errors.bank}
                          </div>
                        )}
                      </div>
                    )}

                    {/* WALLET */}
                    {onlineMethod === "wallet" && (
                      <div className="mt-4">
                        <label className="form-label">
                          Select Wallet
                        </label>

                        <select
                          name="wallet"
                          className={`form-select ${
                            errors.wallet ? "is-invalid" : ""
                          }`}
                          value={paymentData.wallet}
                          onChange={handlePaymentChange}
                        >
                          <option value="">Select wallet</option>
                          <option value="Paytm">Paytm</option>
                          <option value="PhonePe">PhonePe</option>
                          <option value="Amazon Pay">Amazon Pay</option>
                        </select>

                        {errors.wallet && (
                          <div className="invalid-feedback">
                            {errors.wallet}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT SIDE - ORDER SUMMARY */}
          <div className="col-lg-5">
            <div
              className="card border-0 shadow-sm"
              style={{ position: "sticky", top: "90px" }}
            >
              <div className="card-body">
                <h5 className="mb-4">
                  <i className="bi bi-receipt me-2"></i>
                  Order Summary
                </h5>

                {/* PRODUCTS */}
                {cart.map((item, index) => (
                  <div
                    key={item.id || index}
                    className="d-flex gap-3 mb-3"
                  >
                    {(item.image || item.images?.[0]) && (
                      <img
                        src={item.image || item.images?.[0]}
                        alt={item.name || "Product"}
                        style={{
                          width: "70px",
                          height: "70px",
                          objectFit: "cover",
                        }}
                        className="rounded"
                      />
                    )}

                    <div className="flex-grow-1">
                      <h6 className="mb-1">
                        {item.name || item.title || "Product"}
                      </h6>

                      <small className="text-muted">
                        Quantity: {item.quantity || 1}
                      </small>

                      <div className="fw-semibold">
                        ₹
                        {Number(item.price || 0) *
                          Number(item.quantity || 1)}
                      </div>
                    </div>
                  </div>
                ))}

                <hr />

                <div className="d-flex justify-content-between mb-2">
                  <span>Subtotal</span>
                  <span>₹{subtotal}</span>
                </div>

                {discount > 0 && (
                  <div className="d-flex justify-content-between mb-2 text-success">
                    <span>Discount</span>
                    <span>-₹{discount}</span>
                  </div>
                )}

                <div className="d-flex justify-content-between mb-2">
                  <span>Delivery</span>

                  <span
                    className={
                      deliveryCharge === 0 ? "text-success" : ""
                    }
                  >
                    {deliveryCharge === 0
                      ? "FREE"
                      : `₹${deliveryCharge}`}
                  </span>
                </div>

                <hr />

                <div className="d-flex justify-content-between align-items-center">
                  <strong className="fs-5">Total</strong>

                  <strong className="fs-5 text-primary">
                    ₹{total}
                  </strong>
                </div>

                <div className="alert alert-light border mt-3 mb-0">
                  <small className="text-muted">
                    Payment Method
                  </small>

                  <div className="fw-semibold">
                    {paymentMethod === "cod"
                      ? "Cash on Delivery"
                      : onlineMethod === "upi"
                      ? "UPI"
                      : onlineMethod === "card"
                      ? "Credit / Debit Card"
                      : onlineMethod === "netbanking"
                      ? "Net Banking"
                      : "Wallet"}
                  </div>
                </div>

                {/* PLACE ORDER */}
                <button
                  type="submit"
                  className="btn btn-primary w-100 mt-4 py-2"
                  disabled={processing}
                >
                  {processing ? (
                    <>
                      <span
                        className="spinner-border spinner-border-sm me-2"
                        role="status"
                      ></span>
                      Processing...
                    </>
                  ) : paymentMethod === "cod" ? (
                    <>
                      <i className="bi bi-lock-fill me-2"></i>
                      Place Order
                    </>
                  ) : (
                    <>
                      <i className="bi bi-credit-card me-2"></i>
                      Pay ₹{total}
                    </>
                  )}
                </button>

                {/* CANCEL */}
                <button
                  type="button"
                  className="btn btn-outline-danger w-100 mt-2"
                  onClick={handleCancelCheckout}
                  disabled={processing}
                >
                  <i className="bi bi-x-circle me-2"></i>
                  Cancel Checkout
                </button>

                {/* BACK TO CART */}
                <button
                  type="button"
                  className="btn btn-outline-secondary w-100 mt-2"
                  onClick={() => navigate("/cart")}
                  disabled={processing}
                >
                  <i className="bi bi-arrow-left me-2"></i>
                  Back to Cart
                </button>

                <div className="text-center mt-3">
                  <small className="text-muted">
                    <i className="bi bi-shield-check text-success me-1"></i>
                    Secure checkout
                  </small>
                </div>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default Checkout;
