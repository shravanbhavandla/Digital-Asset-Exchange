import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

function OrderSuccess() {
  const location = useLocation();
  const navigate = useNavigate();

  /*
   * =========================================
   * LOAD ORDER
   * =========================================
   */

  let order = location.state?.order;

  if (!order) {
    try {
      const savedOrder = localStorage.getItem(
        "digitalAssetExchangeLastOrder"
      );

      if (savedOrder) {
        order = JSON.parse(savedOrder);
      }
    } catch (error) {
      console.error("Unable to load saved order:", error);
      order = null;
    }
  }

  /*
   * =========================================
   * NO ORDER
   * =========================================
   */

  if (!order || typeof order !== "object") {
    return (
      <div className="container py-5">
        <div className="row justify-content-center">
          <div className="col-md-7">
            <div className="card border-0 shadow-sm">
              <div className="card-body text-center p-5">

                <i
                  className="bi bi-exclamation-circle text-warning"
                  style={{ fontSize: "60px" }}
                ></i>

                <h3 className="mt-3">
                  Order Not Found
                </h3>

                <p className="text-muted">
                  We could not find your order details.
                </p>

                <Link
                  to="/products"
                  className="btn btn-primary"
                >
                  <i className="bi bi-shop me-2"></i>
                  Continue Shopping
                </Link>

              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /*
   * =========================================
   * CUSTOMER
   *
   * IMPORTANT:
   * Never render:
   *
   * {order.customer}
   *
   * because customer is an object.
   * =========================================
   */

  const customer =
    order.customer &&
    typeof order.customer === "object"
      ? order.customer
      : {};

  /*
   * Some older orders may have address
   * instead of customer.
   */

  const oldAddress =
    order.address &&
    typeof order.address === "object"
      ? order.address
      : {};

  const customerName =
    typeof customer.name === "string"
      ? customer.name
      : typeof order.userName === "string"
      ? order.userName
      : typeof oldAddress.name === "string"
      ? oldAddress.name
      : localStorage.getItem(
          "digitalAssetExchangeUserName"
        ) || "Customer";

  const customerEmail =
    typeof customer.email === "string"
      ? customer.email
      : typeof order.userEmail === "string"
      ? order.userEmail
      : typeof oldAddress.email === "string"
      ? oldAddress.email
      : localStorage.getItem(
          "digitalAssetExchangeCurrentUser"
        ) || "N/A";

  const customerPhone =
    typeof customer.phone === "string"
      ? customer.phone
      : typeof oldAddress.phone === "string"
      ? oldAddress.phone
      : "N/A";

  const customerAddress =
    typeof customer.address === "string"
      ? customer.address
      : typeof oldAddress.address === "string"
      ? oldAddress.address
      : "N/A";

  const customerCity =
    typeof customer.city === "string"
      ? customer.city
      : typeof oldAddress.city === "string"
      ? oldAddress.city
      : "";

  const customerState =
    typeof customer.state === "string"
      ? customer.state
      : typeof oldAddress.state === "string"
      ? oldAddress.state
      : "";

  const customerPincode =
    typeof customer.pincode === "string"
      ? customer.pincode
      : typeof oldAddress.pincode === "string"
      ? oldAddress.pincode
      : "";

  /*
   * =========================================
   * ORDER DETAILS
   * =========================================
   */

  const orderId =
    typeof order.orderId === "string"
      ? order.orderId
      : typeof order.id === "string"
      ? order.id
      : "N/A";

  const status =
    typeof order.orderStatus === "string"
      ? order.orderStatus
      : typeof order.status === "string"
      ? order.status
      : "Order Placed";

  const paymentMethod =
    typeof order.paymentMethod === "string"
      ? order.paymentMethod
      : typeof order.paymentStatus === "string"
      ? order.paymentStatus
      : "Cash on Delivery";

  /*
   * =========================================
   * PRODUCTS
   * =========================================
   */

  let products = [];

  if (Array.isArray(order.items)) {
    products = order.items;
  } else if (Array.isArray(order.products)) {
    products = order.products;
  } else if (
    order.product &&
    typeof order.product === "object"
  ) {
    products = [order.product];
  }

  /*
   * =========================================
   * TOTALS
   * =========================================
   */

  const subtotal = Number(
    order.subtotal || 0
  );

  const shipping = Number(
    order.shipping || order.deliveryCharge || 0
  );

  const total = Number(
    order.total || subtotal + shipping
  );

  /*
   * =========================================
   * PRICE
   * =========================================
   */

  const formatPrice = (value) => {
    return `₹${Number(value || 0).toLocaleString(
      "en-IN"
    )}`;
  };

  /*
   * =========================================
   * DATE
   * =========================================
   */

  const formatDate = (value) => {
    if (!value) {
      return "N/A";
    }

    try {
      return new Date(value).toLocaleString(
        "en-IN",
        {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }
      );
    } catch {
      return "N/A";
    }
  };

  /*
   * =========================================
   * PRODUCT HELPERS
   * =========================================
   */

  const getProductName = (product) => {
    if (!product || typeof product !== "object") {
      return "Product";
    }

    return (
      product.name ||
      product.title ||
      product.productName ||
      "Product"
    );
  };

  const getProductPrice = (product) => {
    if (!product || typeof product !== "object") {
      return 0;
    }

    return Number(
      product.price ||
        product.amount ||
        product.productPrice ||
        0
    );
  };

  const getProductQuantity = (product) => {
    if (!product || typeof product !== "object") {
      return 1;
    }

    return Number(product.quantity || 1);
  };

  const getProductImage = (product) => {
    if (!product || typeof product !== "object") {
      return "https://via.placeholder.com/100";
    }

    if (
      typeof product.image === "string" &&
      product.image
    ) {
      return product.image;
    }

    if (
      Array.isArray(product.images) &&
      product.images.length > 0 &&
      typeof product.images[0] === "string"
    ) {
      return product.images[0];
    }

    if (
      typeof product.img === "string" &&
      product.img
    ) {
      return product.img;
    }

    return "https://via.placeholder.com/100?text=Product";
  };

  /*
   * =========================================
   * TRACK ORDER
   * =========================================
   */

  const handleTrackOrder = () => {
    navigate("/orders");
  };

  return (
    <div className="container py-5">

      {/* =====================================
          SUCCESS HEADER
      ====================================== */}

      <div className="text-center mb-5">

        <div
          className="success-icon"
          style={{
            width: "85px",
            height: "85px",
            margin: "0 auto",
          }}
        >
          <i className="bi bi-check-lg"></i>
        </div>

        <h2 className="fw-bold mt-4">
          Order Placed Successfully!
        </h2>

        <p className="text-muted mb-1">
          Thank you for your purchase,
          {" "}
          <strong>{customerName}</strong>.
        </p>

        <p className="text-muted">
          Your order has been successfully placed.
        </p>

      </div>

      {/* =====================================
          ORDER HEADER
      ====================================== */}

      <div className="card border-0 shadow-sm mb-4">

        <div className="card-body p-4">

          <div className="row">

            <div className="col-md-4 mb-3 mb-md-0">

              <small className="text-muted d-block">
                Order ID
              </small>

              <strong>
                {orderId}
              </strong>

            </div>

            <div className="col-md-4 mb-3 mb-md-0">

              <small className="text-muted d-block">
                Order Date
              </small>

              <strong>
                {formatDate(
                  order.date ||
                    order.createdAt
                )}
              </strong>

            </div>

            <div className="col-md-4">

              <small className="text-muted d-block">
                Status
              </small>

              <span className="badge bg-success">
                {status}
              </span>

            </div>

          </div>

        </div>

      </div>

      <div className="row g-4">

        {/* =====================================
            LEFT
        ====================================== */}

        <div className="col-lg-7">

          {/* PRODUCTS */}

          <div className="card border-0 shadow-sm mb-4">

            <div className="card-body p-4">

              <h5 className="fw-bold mb-4">
                <i className="bi bi-box-seam me-2 text-primary"></i>
                Ordered Products
              </h5>

              {products.length === 0 ? (

                <p className="text-muted">
                  No product information available.
                </p>

              ) : (

                products.map(
                  (product, index) => {

                    const price =
                      getProductPrice(product);

                    const quantity =
                      getProductQuantity(product);

                    const itemTotal =
                      price * quantity;

                    return (
                      <div
                        key={
                          product.id ||
                          product._id ||
                          index
                        }
                        className="d-flex align-items-center border-bottom py-3"
                      >

                        <img
                          src={getProductImage(
                            product
                          )}
                          alt={getProductName(
                            product
                          )}
                          style={{
                            width: "80px",
                            height: "80px",
                            objectFit: "cover",
                            borderRadius: "8px",
                          }}
                        />

                        <div className="flex-grow-1 ms-3">

                          <h6 className="fw-bold mb-1">
                            {getProductName(
                              product
                            )}
                          </h6>

                          <small className="text-muted d-block">
                            Quantity: {quantity}
                          </small>

                          <small className="text-muted">
                            Price:{" "}
                            {formatPrice(price)}
                          </small>

                        </div>

                        <strong>
                          {formatPrice(
                            itemTotal
                          )}
                        </strong>

                      </div>
                    );
                  }
                )

              )}

            </div>

          </div>

          {/* =====================================
              CUSTOMER INFORMATION
          ====================================== */}

          <div className="card border-0 shadow-sm mb-4">

            <div className="card-body p-4">

              <h5 className="fw-bold mb-4">
                <i className="bi bi-person me-2 text-primary"></i>
                Delivery Information
              </h5>

              <div className="row">

                <div className="col-md-6 mb-3">

                  <small className="text-muted d-block">
                    Full Name
                  </small>

                  <strong>
                    {customerName}
                  </strong>

                </div>

                <div className="col-md-6 mb-3">

                  <small className="text-muted d-block">
                    Email
                  </small>

                  <strong>
                    {customerEmail}
                  </strong>

                </div>

                <div className="col-md-6 mb-3">

                  <small className="text-muted d-block">
                    Phone
                  </small>

                  <strong>
                    {customerPhone}
                  </strong>

                </div>

                <div className="col-md-6 mb-3">

                  <small className="text-muted d-block">
                    Pincode
                  </small>

                  <strong>
                    {customerPincode || "N/A"}
                  </strong>

                </div>

                <div className="col-12">

                  <small className="text-muted d-block">
                    Address
                  </small>

                  <strong>
                    {customerAddress}
                  </strong>

                  <div className="text-muted mt-1">

                    {customerCity}

                    {customerCity &&
                    customerState
                      ? ", "
                      : ""}

                    {customerState}

                    {customerPincode
                      ? ` - ${customerPincode}`
                      : ""}

                  </div>

                </div>

              </div>

            </div>

          </div>

        </div>

        {/* =====================================
            RIGHT
        ====================================== */}

        <div className="col-lg-5">

          {/* ORDER SUMMARY */}

          <div className="card border-0 shadow-sm mb-4">

            <div className="card-body p-4">

              <h5 className="fw-bold mb-4">
                <i className="bi bi-receipt me-2 text-primary"></i>
                Order Summary
              </h5>

              <div className="d-flex justify-content-between mb-3">

                <span className="text-muted">
                  Subtotal
                </span>

                <strong>
                  {formatPrice(subtotal)}
                </strong>

              </div>

              <div className="d-flex justify-content-between mb-3">

                <span className="text-muted">
                  Delivery
                </span>

                {shipping === 0 ? (

                  <strong className="text-success">
                    Free
                  </strong>

                ) : (

                  <strong>
                    {formatPrice(shipping)}
                  </strong>

                )}

              </div>

              <hr />

              <div className="d-flex justify-content-between">

                <strong>
                  Total
                </strong>

                <strong className="text-primary fs-5">
                  {formatPrice(total)}
                </strong>

              </div>

            </div>

          </div>

          {/* PAYMENT */}

          <div className="card border-0 shadow-sm mb-4">

            <div className="card-body p-4">

              <h5 className="fw-bold mb-3">
                <i className="bi bi-credit-card me-2 text-success"></i>
                Payment
              </h5>

              <div className="d-flex justify-content-between">

                <span className="text-muted">
                  Payment Method
                </span>

                <strong>
                  {paymentMethod}
                </strong>

              </div>

            </div>

          </div>

          {/* CONFIRMATION */}

          <div className="alert alert-success">

            <i className="bi bi-check-circle-fill me-2"></i>

            Your order has been successfully
            placed and saved.

          </div>

          {/* BUTTONS */}

          <div className="d-grid gap-2">

            <button
              type="button"
              className="btn btn-primary"
              onClick={handleTrackOrder}
            >
              <i className="bi bi-truck me-2"></i>
              Track My Order
            </button>

            <Link
              to="/products"
              className="btn btn-outline-primary"
            >
              <i className="bi bi-shop me-2"></i>
              Continue Shopping
            </Link>

            <Link
              to="/"
              className="btn btn-outline-secondary"
            >
              <i className="bi bi-house me-2"></i>
              Back to Home
            </Link>

          </div>

        </div>

      </div>

    </div>
  );
}

export default OrderSuccess;