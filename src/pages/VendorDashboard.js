import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

function VendorDashboard() {
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [orderSearch, setOrderSearch] = useState("");
  const [orderFilter, setOrderFilter] = useState("All");

  // NEW: Track which order's delivery person details are expanded
  const [expandedDeliveryOrder, setExpandedDeliveryOrder] = useState("");

  const userEmail =
    localStorage.getItem("digitalAssetExchangeCurrentUser") || "";

  const userName =
    localStorage.getItem("digitalAssetExchangeUserName") || "Vendor";

  const userRole =
    localStorage.getItem("digitalAssetExchangeUserRole") || "";

  // GET ONLY THIS VENDOR'S PRODUCTS FROM AN ORDER
  const getVendorItems = useCallback(
    (order) => {
      const orderItems = order.items || order.products || [];

      if (!Array.isArray(orderItems)) return [];

      return orderItems.filter(
        (product) =>
          String(product.sellerEmail || product.vendorEmail || "")
            .trim()
            .toLowerCase() === userEmail.trim().toLowerCase()
      );
    },
    [userEmail]
  );

  // CUSTOMER DETAILS
  const getCustomerName = (order) =>
    order.userName ||
    order.name ||
    order.customer?.name ||
    order.customer?.fullName ||
    order.address?.fullName ||
    order.buyerName ||
    "Customer";

  const getCustomerEmail = (order) =>
    order.buyerEmail ||
    order.userEmail ||
    order.customer?.email ||
    order.address?.email ||
    "Not available";

  const getCustomerPhone = (order) =>
    order.phone ||
    order.mobile ||
    order.customer?.phone ||
    order.customer?.mobile ||
    order.address?.phone ||
    order.address?.mobile ||
    "Not available";

  const getCustomerAddress = (order) => {
    const address = order.address || order.deliveryAddress || "";

    if (typeof address === "string") {
      return address || "Address not available";
    }

    if (typeof address === "object" && address !== null) {
      return [
        address.house,
        address.street,
        address.area,
        address.city,
        address.state,
        address.pincode || address.zipCode,
      ]
        .filter(Boolean)
        .join(", ") || "Address not available";
    }

    return "Address not available";
  };

  const formatDate = (dateValue) => {
    if (!dateValue) return "N/A";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) return "N/A";

    return date.toLocaleDateString("en-IN");
  };

  const formatDateTime = (dateValue) => {
    if (!dateValue) return "Not available";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) return "Not available";

    return date.toLocaleString("en-IN");
  };

  const getDateInputValue = (dateValue) => {
    if (!dateValue) return "";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) return "";

    return [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("-");
  };

  // NEW: GET DELIVERY PERSON DETAILS FOR THIS ORDER
  const getDeliveryPersonDetails = (order) => {
    const orderId = String(order.id || order.orderId || "");

    // First, check the delivery details saved directly inside the order.
    const savedDetails =
      order.deliveryPersonDetails ||
      order.assignedDeliveryPerson ||
      null;

    if (savedDetails) {
      return savedDetails;
    }

    // Fallback: check this vendor's own notifications for this order.
    const deliveryNotification = notifications.find(
      (notification) =>
        String(notification.orderId || "") === orderId &&
        notification.type === "delivery_assigned" &&
        notification.deliveryPersonDetails
    );

    return deliveryNotification?.deliveryPersonDetails || null;
  };

  // LOAD VENDOR DATA
  const loadData = useCallback(() => {
    try {
      const allProducts = JSON.parse(
        localStorage.getItem("digitalAssetExchangeProducts") || "[]"
      );

      const allOrders = JSON.parse(
        localStorage.getItem("digitalAssetExchangeOrders") || "[]"
      );

      const allNotifications = JSON.parse(
        localStorage.getItem("digitalAssetExchangeNotifications") || "[]"
      );

      const vendorProducts = allProducts.filter(
        (product) =>
          product.sellerEmail &&
          product.sellerEmail.trim().toLowerCase() ===
            userEmail.trim().toLowerCase()
      );

      const vendorOrders = allOrders.filter(
        (order) => getVendorItems(order).length > 0
      );

      const vendorNotifications = allNotifications
        .filter(
          (notification) =>
            String(notification.recipientEmail || "")
              .trim()
              .toLowerCase() === userEmail.trim().toLowerCase() &&
            notification.recipientRole === "vendor"
        )
        .sort(
          (a, b) =>
            new Date(b.createdAt || 0) -
            new Date(a.createdAt || 0)
        )
        .slice(0, 20);

      setProducts(vendorProducts);
      setOrders(vendorOrders);
      setNotifications(vendorNotifications);
      setError("");
    } catch (err) {
      console.error("Error loading vendor data:", err);
      setError("Unable to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, [userEmail, getVendorItems]);

  // LOGIN CHECK AND EVENT LISTENERS
  useEffect(() => {
    if (
      localStorage.getItem("digitalAssetExchangeLoggedIn") !== "true" ||
      userRole !== "vendor"
    ) {
      navigate("/login");
      return;
    }

    loadData();

    const handleUpdate = () => loadData();

    window.addEventListener(
      "digitalAssetExchangeOrderUpdated",
      handleUpdate
    );

    window.addEventListener(
      "digitalAssetExchangeOrdersUpdated",
      handleUpdate
    );

    window.addEventListener(
      "digitalAssetExchangeNotificationsUpdated",
      handleUpdate
    );

    window.addEventListener("storage", handleUpdate);

    return () => {
      window.removeEventListener(
        "digitalAssetExchangeOrderUpdated",
        handleUpdate
      );

      window.removeEventListener(
        "digitalAssetExchangeOrdersUpdated",
        handleUpdate
      );

      window.removeEventListener(
        "digitalAssetExchangeNotificationsUpdated",
        handleUpdate
      );

      window.removeEventListener("storage", handleUpdate);
    };
  }, [userRole, navigate, loadData]);

  // ESTIMATED DELIVERY DATE
  const setEstimatedDeliveryDate = (orderId, dateValue) => {
    setMessage("");
    setError("");

    if (!dateValue) {
      setError("Please select an estimated delivery date.");
      return;
    }

    try {
      const selectedDate = new Date(`${dateValue}T23:59:59`);
      const today = new Date();

      today.setHours(0, 0, 0, 0);

      if (selectedDate < today) {
        setError("Estimated delivery date cannot be in the past.");
        return;
      }

      const allOrders = JSON.parse(
        localStorage.getItem("digitalAssetExchangeOrders") || "[]"
      );

      let updatedOrder = null;

      const updatedOrders = allOrders.map((order) => {
        if (
          String(order.id || order.orderId) !== String(orderId)
        ) {
          return order;
        }

        if (getVendorItems(order).length === 0) return order;

        updatedOrder = {
          ...order,
          estimatedDeliveryDate: selectedDate.toISOString(),
          vendorEstimatedDeliveryDate: selectedDate.toISOString(),
          vendorEstimatedDeliveryUpdatedAt: new Date().toISOString(),
          vendorEstimatedDeliveryBy: userEmail,
        };

        return updatedOrder;
      });

      if (!updatedOrder) {
        setError("Order not found.");
        return;
      }

      localStorage.setItem(
        "digitalAssetExchangeOrders",
        JSON.stringify(updatedOrders)
      );

      const buyerEmail = String(
        updatedOrder.buyerEmail ||
          updatedOrder.userEmail ||
          updatedOrder.customer?.email ||
          updatedOrder.address?.email ||
          ""
      )
        .trim()
        .toLowerCase();

      if (buyerEmail) {
        const notifications = JSON.parse(
          localStorage.getItem("digitalAssetExchangeNotifications") || "[]"
        );

        notifications.unshift({
          id: "NOTIF" + Date.now() + "_delivery",
          recipientEmail: buyerEmail,
          recipientRole: "vendee",
          type: "delivery_date_updated",
          title: "Estimated Delivery Date Updated",
          message: `Vendor has estimated delivery for order ${orderId} on ${selectedDate.toLocaleDateString("en-IN")}.`,
          orderId,
          estimatedDeliveryDate: selectedDate.toISOString(),
          read: false,
          createdAt: new Date().toISOString(),
        });

        localStorage.setItem(
          "digitalAssetExchangeNotifications",
          JSON.stringify(notifications)
        );

        window.dispatchEvent(
          new Event("digitalAssetExchangeNotificationsUpdated")
        );
      }

      loadData();

      window.dispatchEvent(
        new Event("digitalAssetExchangeOrderUpdated")
      );

      setMessage("Estimated delivery date saved successfully.");
    } catch (err) {
      console.error(err);
      setError("Unable to save estimated delivery date.");
    }
  };

  // UPDATE ORDER STATUS AND GENERATE OTP
  const updateOrderStatus = (orderId, newStatus) => {
    setMessage("");
    setError("");

    if (newStatus === "Delivered") {
      setError(
        "Only the delivery person can complete delivery after OTP verification and proof photo upload."
      );
      return;
    }

    try {
      const allOrders = JSON.parse(
        localStorage.getItem("digitalAssetExchangeOrders") || "[]"
      );

      let updatedOrderFound = false;
      let otpGenerated = false;

      const updatedOrders = allOrders.map((order) => {
        if (
          String(order.id || order.orderId) !== String(orderId)
        ) {
          return order;
        }

        if (getVendorItems(order).length === 0) {
          return order;
        }

        updatedOrderFound = true;

        const updatedOrder = {
          ...order,
          status: newStatus,
          orderStatus: newStatus,
        };

        if (newStatus === "Out for Delivery") {
          const existingOtp = order.deliveryOtp;

          const otpIsValid =
            existingOtp &&
            order.deliveryOtpExpiresAt &&
            new Date(order.deliveryOtpExpiresAt).getTime() > Date.now() &&
            order.deliveryOtpVerified !== true;

          if (!otpIsValid) {
            updatedOrder.deliveryOtp = String(
              Math.floor(100000 + Math.random() * 900000)
            );

            updatedOrder.deliveryOtpExpiresAt = new Date(
              Date.now() + 24 * 60 * 60 * 1000
            ).toISOString();

            updatedOrder.deliveryOtpAttempts = 0;
            updatedOrder.deliveryOtpVerified = false;
            updatedOrder.deliveryProof = null;
            updatedOrder.deliveryStartedAt = new Date().toISOString();

            otpGenerated = true;
          }
        }

        return updatedOrder;
      });

      if (!updatedOrderFound) {
        setError("Order not found.");
        return;
      }

      localStorage.setItem(
        "digitalAssetExchangeOrders",
        JSON.stringify(updatedOrders)
      );

      if (otpGenerated) {
        const currentOrder = updatedOrders.find(
          (order) =>
            String(order.id || order.orderId) === String(orderId)
        );

        const buyerEmail = String(
          currentOrder?.buyerEmail ||
            currentOrder?.userEmail ||
            currentOrder?.customer?.email ||
            currentOrder?.address?.email ||
            ""
        )
          .trim()
          .toLowerCase();

        if (buyerEmail) {
          const notifications = JSON.parse(
            localStorage.getItem("digitalAssetExchangeNotifications") || "[]"
          );

          notifications.unshift({
            id: "NOTIF" + Date.now() + "_otp",
            recipientEmail: buyerEmail,
            recipientRole: "vendee",
            type: "delivery_otp",
            title: "Your Order Is Out for Delivery",
            message: `Your order ${orderId} is out for delivery. Please check My Orders for your delivery OTP and share it with the delivery person when your package arrives.`,
            orderId,
            read: false,
            createdAt: new Date().toISOString(),
          });

          localStorage.setItem(
            "digitalAssetExchangeNotifications",
            JSON.stringify(notifications)
          );
        }

        window.dispatchEvent(
          new Event("digitalAssetExchangeNotificationsUpdated")
        );
      }

      loadData();

      window.dispatchEvent(
        new Event("digitalAssetExchangeOrderUpdated")
      );

      setMessage(
        otpGenerated
          ? `Order ${orderId} is Out for Delivery. OTP generated successfully.`
          : `Order status changed to ${newStatus}.`
      );
    } catch (err) {
      console.error("Error updating order status:", err);
      setError("Unable to update order status.");
    }
  };

  // MARK PRODUCT SOLD / AVAILABLE
  const toggleSoldStatus = (productId) => {
    try {
      const allProducts = JSON.parse(
        localStorage.getItem("digitalAssetExchangeProducts") || "[]"
      );

      const updatedProducts = allProducts.map((product) =>
        String(product.id) === String(productId)
          ? { ...product, soldOut: !product.soldOut }
          : product
      );

      localStorage.setItem(
        "digitalAssetExchangeProducts",
        JSON.stringify(updatedProducts)
      );

      loadData();

      setMessage("Product status updated successfully.");
      setError("");
    } catch (err) {
      console.error(err);
      setError("Unable to update product status.");
    }
  };

  // DELETE PRODUCT
  const deleteProduct = (productId) => {
    if (!window.confirm("Are you sure you want to delete this product?")) {
      return;
    }

    try {
      const allProducts = JSON.parse(
        localStorage.getItem("digitalAssetExchangeProducts") || "[]"
      );

      const updatedProducts = allProducts.filter(
        (product) => String(product.id) !== String(productId)
      );

      localStorage.setItem(
        "digitalAssetExchangeProducts",
        JSON.stringify(updatedProducts)
      );

      loadData();

      setMessage("Product deleted successfully.");
      setError("");
    } catch (err) {
      console.error(err);
      setError("Unable to delete product.");
    }
  };

  // MARK VENDOR NOTIFICATION AS READ
  const markNotificationRead = (notificationId) => {
    try {
      const allNotifications = JSON.parse(
        localStorage.getItem("digitalAssetExchangeNotifications") || "[]"
      );

      const updatedNotifications = allNotifications.map(
        (notification) =>
          notification.id === notificationId
            ? { ...notification, read: true }
            : notification
      );

      localStorage.setItem(
        "digitalAssetExchangeNotifications",
        JSON.stringify(updatedNotifications)
      );

      loadData();
    } catch (err) {
      console.error("Unable to update notification:", err);
    }
  };

  // STATISTICS
  const totalProducts = products.length;

  const availableProducts = products.filter(
    (product) => product.soldOut !== true
  ).length;

  const soldProducts = products.filter(
    (product) => product.soldOut === true
  ).length;

  const totalOrders = orders.length;

  const totalSales = orders.reduce((total, order) => {
    const vendorItems = getVendorItems(order);

    const vendorTotal = vendorItems.reduce(
      (sum, product) =>
        sum +
        Number(product.price || 0) *
          Number(product.quantity || 1),
      0
    );

    return total + vendorTotal;
  }, 0);

  // FILTER ORDERS
  const filteredOrders = orders.filter((order) => {
    const customerName = String(getCustomerName(order));
    const customerEmail = String(getCustomerEmail(order));
    const customerPhone = String(getCustomerPhone(order));

    const orderId = String(order.id || order.orderId || "");

    const status = order.status || order.orderStatus || "Order Placed";

    const searchText = orderSearch.trim().toLowerCase();

    const matchesSearch =
      orderId.toLowerCase().includes(searchText) ||
      customerName.toLowerCase().includes(searchText) ||
      customerEmail.toLowerCase().includes(searchText) ||
      customerPhone.toLowerCase().includes(searchText);

    const matchesFilter =
      orderFilter === "All" || status === orderFilter;

    return (
      getVendorItems(order).length > 0 &&
      matchesSearch &&
      matchesFilter
    );
  });

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-primary" role="status"></div>
        <p className="mt-3">Loading vendor dashboard...</p>
      </div>
    );
  }

  return (
    <div className="container py-5">
      {/* HEADER */}
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">Vendor Dashboard</h2>
          <p className="text-muted mb-0">Welcome, {userName}</p>
        </div>

        <Link to="/sell-product" className="btn btn-primary">
          <i className="bi bi-plus-circle me-2"></i>
          Upload Product
        </Link>
      </div>

      {/* MESSAGES */}
      {message && (
        <div className="alert alert-success" role="alert">
          <i className="bi bi-check-circle me-2"></i>
          {message}
        </div>
      )}

      {error && (
        <div className="alert alert-danger" role="alert">
          <i className="bi bi-exclamation-circle me-2"></i>
          {error}
          <button
            type="button"
            className="btn-close float-end"
            onClick={() => setError("")}
            aria-label="Close"
          ></button>
        </div>
      )}

      {/* STATISTICS */}
      <div className="row g-4 mb-5">
        {[
          {
            title: "Total Products",
            value: totalProducts,
            icon: "bi-box-seam",
            color: "text-primary",
          },
          {
            title: "Available",
            value: availableProducts,
            icon: "bi-check-circle",
            color: "text-success",
          },
          {
            title: "Sold Out",
            value: soldProducts,
            icon: "bi-cart-x",
            color: "text-secondary",
          },
          {
            title: "Total Orders",
            value: totalOrders,
            icon: "bi-receipt",
            color: "text-warning",
          },
        ].map((item) => (
          <div className="col-md-6 col-lg-3" key={item.title}>
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body d-flex justify-content-between">
                <div>
                  <p className="text-muted mb-1">{item.title}</p>
                  <h3 className="fw-bold mb-0">{item.value}</h3>
                </div>

                <div className={`fs-2 ${item.color}`}>
                  <i className={`bi ${item.icon}`}></i>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* SALES */}
      <div className="card border-0 shadow-sm mb-5">
        <div className="card-body p-4 d-flex flex-wrap justify-content-between align-items-center">
          <div>
            <h5 className="fw-bold">Total Sales</h5>
            <p className="text-muted mb-0">
              Revenue generated from your products.
            </p>
          </div>

          <h2 className="fw-bold text-success mb-0">
            ₹{totalSales.toLocaleString("en-IN")}
          </h2>
        </div>
      </div>

      {/* MY PRODUCTS */}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h4 className="fw-bold mb-0">My Products</h4>

        <Link
          to="/my-products"
          className="btn btn-outline-primary btn-sm"
        >
          View All
        </Link>
      </div>

      {products.length === 0 ? (
        <div className="card border-0 shadow-sm mb-5">
          <div className="card-body text-center py-5">
            <i className="bi bi-box-seam display-4 text-muted"></i>
            <h5 className="mt-3">No Products Yet</h5>
            <p className="text-muted">
              Upload your first product to start selling.
            </p>

            <Link to="/sell-product" className="btn btn-primary">
              Upload Product
            </Link>
          </div>
        </div>
      ) : (
        <div className="row g-4 mb-5">
          {products.map((product) => (
            <div className="col-md-6 col-lg-4" key={product.id}>
              <div
                className={`card border-0 shadow-sm h-100 ${
                  product.soldOut ? "opacity-75" : ""
                }`}
              >
                <div
                  className="position-relative"
                  style={{ height: "220px" }}
                >
                  {product.image ? (
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-100 h-100 rounded-top"
                      style={{
                        objectFit: "cover",
                        filter: product.soldOut
                          ? "grayscale(100%)"
                          : "none",
                      }}
                    />
                  ) : (
                    <div className="bg-light w-100 h-100 d-flex align-items-center justify-content-center">
                      <i className="bi bi-image fs-1 text-muted"></i>
                    </div>
                  )}

                  {product.soldOut && (
                    <span className="badge bg-secondary position-absolute top-50 start-50 translate-middle fs-6">
                      SOLD OUT
                    </span>
                  )}
                </div>

                <div className="card-body">
                  <h5 className="fw-bold">{product.name}</h5>

                  <p className="text-muted mb-2">
                    {product.category || "Electronics"}
                  </p>

                  <h5 className="text-primary fw-bold">
                    ₹{Number(product.price || 0).toLocaleString("en-IN")}
                  </h5>

                  <div className="d-grid gap-2 mt-3">
                    <Link
                      to={`/products/${product.id}`}
                      className="btn btn-outline-primary"
                    >
                      <i className="bi bi-eye me-2"></i>
                      View Product
                    </Link>

                    <button
                      type="button"
                      className={
                        product.soldOut
                          ? "btn btn-success"
                          : "btn btn-secondary"
                      }
                      onClick={() => toggleSoldStatus(product.id)}
                    >
                      <i
                        className={`bi ${
                          product.soldOut
                            ? "bi-check-circle"
                            : "bi-cart-x"
                        } me-2`}
                      ></i>

                      {product.soldOut
                        ? "Mark Available"
                        : "Mark Sold Out"}
                    </button>

                    <button
                      type="button"
                      className="btn btn-outline-danger"
                      onClick={() => deleteProduct(product.id)}
                    >
                      <i className="bi bi-trash me-2"></i>
                      Delete Product
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* VENDOR NOTIFICATIONS */}
      <div className="card border-0 shadow-sm mb-5">
        <div className="card-body">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h5 className="fw-bold mb-0">
              <i className="bi bi-bell me-2 text-warning"></i>
              Vendor Notifications
            </h5>

            <span className="badge bg-danger">
              {notifications.filter((n) => !n.read).length} New
            </span>
          </div>

          {notifications.length === 0 ? (
            <p className="text-muted mb-0">
              No notifications yet. You will receive a notification when
              one of your orders is delivered.
            </p>
          ) : (
            notifications.map((notification) => (
              <div
                key={notification.id}
                className={`alert ${
                  notification.read ? "alert-light" : "alert-warning"
                } mb-2`}
              >
                <div className="d-flex justify-content-between align-items-start gap-2">
                  <div className="d-flex align-items-start gap-2">
                    <i
                      className={`bi ${
                        notification.type === "delivery_completed"
                          ? "bi-check-circle-fill text-success"
                          : notification.type === "delivery_assigned"
                          ? "bi-truck text-primary"
                          : "bi-bell-fill text-warning"
                      } fs-5`}
                    ></i>

                    <div>
                      <div className="fw-semibold">
                        {notification.title}
                      </div>

                      <div className="small mt-1">
                        {notification.message}
                      </div>

                      {notification.type === "delivery_assigned" &&
                        notification.deliveryPersonDetails && (
                          <div className="small mt-2 text-primary">
                            <i className="bi bi-person-check me-1"></i>
                            Delivery person details are available in the
                            corresponding order below.
                          </div>
                        )}

                      {notification.type === "delivery_completed" && (
                        <span className="badge bg-success mt-2">
                          Successfully Delivered
                        </span>
                      )}

                      <div className="text-muted small mt-2">
                        {formatDateTime(notification.createdAt)}
                      </div>
                    </div>
                  </div>

                  {!notification.read && (
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-secondary flex-shrink-0"
                      onClick={() =>
                        markNotificationRead(notification.id)
                      }
                    >
                      Mark read
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* VENDOR ORDER MANAGEMENT */}
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <div>
          <h4 className="fw-bold mb-1">Manage Customer Orders</h4>
          <p className="text-muted mb-0">
            View and manage orders containing your products.
          </p>
        </div>

        <Link to="/orders" className="btn btn-outline-dark btn-sm">
          View Orders
        </Link>
      </div>

      {/* SEARCH AND FILTER */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body">
          <div className="row g-3">
            <div className="col-md-7">
              <label className="form-label fw-semibold">
                Search Orders
              </label>

              <input
                type="text"
                className="form-control"
                placeholder="Search by Order ID, customer name, email or phone..."
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
              />
            </div>

            <div className="col-md-5">
              <label className="form-label fw-semibold">
                Filter by Status
              </label>

              <select
                className="form-select"
                value={orderFilter}
                onChange={(e) => setOrderFilter(e.target.value)}
              >
                <option value="All">All Orders</option>
                <option value="Order Placed">Order Placed</option>
                <option value="Confirmed">Confirmed</option>
                <option value="Shipped">Shipped</option>
                <option value="Out for Delivery">Out for Delivery</option>
                <option value="Delivered">Delivered</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* ORDER COUNT */}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <span className="fw-semibold">
          Showing {filteredOrders.length} of {orders.length} orders
        </span>

        <button
          type="button"
          className="btn btn-sm btn-outline-secondary"
          onClick={() => {
            setOrderSearch("");
            setOrderFilter("All");
          }}
        >
          <i className="bi bi-arrow-counterclockwise me-1"></i>
          Reset Filters
        </button>
      </div>

      {/* ORDER CARDS */}
      {filteredOrders.length === 0 ? (
        <div className="card border-0 shadow-sm">
          <div className="card-body text-center py-5">
            <i className="bi bi-receipt display-4 text-muted"></i>

            <h5 className="mt-3">
              {orders.length === 0
                ? "No Orders Yet"
                : "No Matching Orders"}
            </h5>

            <p className="text-muted mb-0">
              {orders.length === 0
                ? "Orders for your products will appear here."
                : "Try another search or select a different status filter."}
            </p>
          </div>
        </div>
      ) : (
        <div className="row g-4">
          {filteredOrders.map((order, index) => {
            const vendorItems = getVendorItems(order);

            const orderAmount = vendorItems.reduce(
              (sum, product) =>
                sum +
                Number(product.price || 0) *
                  Number(product.quantity || 1),
              0
            );

            const currentStatus =
              order.status || order.orderStatus || "Order Placed";

            const paymentMethod =
              order.paymentMethod || order.payment || "Cash on Delivery";

            const isCOD = [
              "COD",
              "Cash on Delivery",
            ].includes(paymentMethod);

            const paymentStatus =
              currentStatus === "Delivered" && isCOD
                ? "Paid"
                : order.paymentStatus ||
                  (isCOD ? "Pending - COD" : "Payment Pending");

            const customerName = getCustomerName(order);
            const customerEmail = getCustomerEmail(order);
            const customerPhone = getCustomerPhone(order);
            const customerAddress = getCustomerAddress(order);

            const orderId = order.id || order.orderId || index + 1;

            const orderDate =
              order.date || formatDate(order.createdAt);

            const estimatedDate =
              order.vendorEstimatedDeliveryDate ||
              order.estimatedDeliveryDate;

            const delivered = currentStatus === "Delivered";

            const deliveryProof = order.deliveryProof;

            // NEW: Delivery person information for this vendor's order
            const deliveryPerson = getDeliveryPersonDetails(order);

            const isDeliveryDetailsExpanded =
              expandedDeliveryOrder === String(orderId);

            return (
              <div className="col-12" key={String(orderId)}>
                <div className="card border-0 shadow-sm">
                  <div className="card-body p-4">
                    {/* ORDER HEADER */}
                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
                      <div>
                        <h5 className="fw-bold mb-1">
                          Order #{orderId}
                        </h5>

                        <small className="text-muted">
                          <i className="bi bi-calendar me-1"></i>
                          Ordered on {orderDate}
                        </small>
                      </div>

                      <span
                        className={`badge fs-6 ${
                          delivered
                            ? "bg-success"
                            : currentStatus === "Cancelled"
                            ? "bg-danger"
                            : currentStatus === "Out for Delivery"
                            ? "bg-primary"
                            : "bg-warning text-dark"
                        }`}
                      >
                        {currentStatus}
                      </span>
                    </div>

                    <hr />

                    {/* CUSTOMER DETAILS */}
                    <h6 className="fw-bold mb-3">
                      <i className="bi bi-person-circle me-2 text-primary"></i>
                      Customer Details
                    </h6>

                    <div className="row g-3 mb-4">
                      <div className="col-md-6">
                        <div className="text-muted small">
                          CUSTOMER NAME
                        </div>
                        <div className="fw-semibold">
                          {customerName}
                        </div>
                      </div>

                      <div className="col-md-6">
                        <div className="text-muted small">
                          EMAIL ADDRESS
                        </div>
                        <div className="fw-semibold">
                          {customerEmail}
                        </div>
                      </div>

                      <div className="col-md-6">
                        <div className="text-muted small">
                          PHONE NUMBER
                        </div>
                        <div className="fw-semibold">
                          {customerPhone}
                        </div>
                      </div>

                      <div className="col-md-6">
                        <div className="text-muted small">
                          DELIVERY ADDRESS
                        </div>
                        <div className="fw-semibold">
                          {customerAddress}
                        </div>
                      </div>
                    </div>

                    {/* NEW: DELIVERY PERSON DETAILS */}
                    <hr />

                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                      <h6 className="fw-bold mb-0">
                        <i className="bi bi-truck me-2 text-primary"></i>
                        Delivery Person Details
                      </h6>

                      {deliveryPerson ? (
                        <span className="badge bg-success">
                          <i className="bi bi-check-circle me-1"></i>
                          Assigned
                        </span>
                      ) : (
                        <span className="badge bg-secondary">
                          Not Assigned
                        </span>
                      )}
                    </div>

                    {deliveryPerson ? (
                      <>
                        <div className="bg-light rounded p-3 mb-4">
                          <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
                            <div className="d-flex align-items-center gap-3">
                              {deliveryPerson.profilePhoto ? (
                                <img
                                  src={deliveryPerson.profilePhoto}
                                  alt={deliveryPerson.name || "Delivery Person"}
                                  className="rounded-circle border"
                                  style={{
                                    width: "75px",
                                    height: "75px",
                                    objectFit: "cover",
                                  }}
                                />
                              ) : (
                                <div
                                  className="rounded-circle bg-secondary text-white d-flex align-items-center justify-content-center"
                                  style={{
                                    width: "75px",
                                    height: "75px",
                                    fontSize: "28px",
                                  }}
                                >
                                  <i className="bi bi-person"></i>
                                </div>
                              )}

                              <div>
                                <h6 className="fw-bold mb-1">
                                  {deliveryPerson.name ||
                                    deliveryPerson.fullName ||
                                    "Delivery Person"}
                                </h6>

                                <div className="text-muted small">
                                  {deliveryPerson.vehicleType ||
                                    "Vehicle details unavailable"}
                                </div>

                                {deliveryPerson.vehicleNumber && (
                                  <div className="small fw-semibold mt-1">
                                    <i className="bi bi-car-front me-1"></i>
                                    {deliveryPerson.vehicleNumber}
                                  </div>
                                )}
                              </div>
                            </div>

                            <button
                              type="button"
                              className="btn btn-outline-primary btn-sm"
                              onClick={() =>
                                setExpandedDeliveryOrder(
                                  isDeliveryDetailsExpanded
                                    ? ""
                                    : String(orderId)
                                )
                              }
                            >
                              <i
                                className={`bi ${
                                  isDeliveryDetailsExpanded
                                    ? "bi-chevron-up"
                                    : "bi-person-lines-fill"
                                } me-2`}
                              ></i>

                              {isDeliveryDetailsExpanded
                                ? "Hide Details"
                                : "View Delivery Person"}
                            </button>
                          </div>

                          {isDeliveryDetailsExpanded && (
                            <div className="mt-3 pt-3 border-top">
                              <h6 className="fw-bold mb-3">
                                Complete Delivery Person Information
                              </h6>

                              <div className="row g-3">
                                <div className="col-md-6">
                                  <div className="text-muted small">
                                    FULL NAME
                                  </div>
                                  <div className="fw-semibold">
                                    {deliveryPerson.name ||
                                      deliveryPerson.fullName ||
                                      "Not available"}
                                  </div>
                                </div>

                                <div className="col-md-6">
                                  <div className="text-muted small">
                                    EMAIL ADDRESS
                                  </div>
                                  <div className="fw-semibold">
                                    {deliveryPerson.email ||
                                      "Not available"}
                                  </div>
                                </div>

                                <div className="col-md-6">
                                  <div className="text-muted small">
                                    PHONE NUMBER
                                  </div>
                                  <div className="fw-semibold">
                                    {deliveryPerson.phone ||
                                      "Not available"}
                                  </div>

                                  {deliveryPerson.phone && (
                                    <a
                                      href={`tel:${deliveryPerson.phone}`}
                                      className="btn btn-sm btn-outline-success mt-2"
                                    >
                                      <i className="bi bi-telephone me-1"></i>
                                      Call Delivery Person
                                    </a>
                                  )}
                                </div>

                                <div className="col-md-6">
                                  <div className="text-muted small">
                                    VEHICLE TYPE
                                  </div>
                                  <div className="fw-semibold">
                                    {deliveryPerson.vehicleType ||
                                      "Not available"}
                                  </div>
                                </div>

                                <div className="col-md-6">
                                  <div className="text-muted small">
                                    VEHICLE NUMBER
                                  </div>
                                  <div className="fw-semibold">
                                    {deliveryPerson.vehicleNumber ||
                                      "Not available"}
                                  </div>
                                </div>

                                <div className="col-md-6">
                                  <div className="text-muted small">
                                    CITY
                                  </div>
                                  <div className="fw-semibold">
                                    {deliveryPerson.city ||
                                      "Not available"}
                                  </div>
                                </div>

                                <div className="col-12">
                                  <div className="text-muted small">
                                    ADDRESS
                                  </div>
                                  <div className="fw-semibold">
                                    {deliveryPerson.address ||
                                      "Not available"}
                                  </div>
                                </div>

                                {deliveryPerson.pincode && (
                                  <div className="col-md-6">
                                    <div className="text-muted small">
                                      PINCODE
                                    </div>
                                    <div className="fw-semibold">
                                      {deliveryPerson.pincode}
                                    </div>
                                  </div>
                                )}

                                {deliveryPerson.assignedAt && (
                                  <div className="col-md-6">
                                    <div className="text-muted small">
                                      ASSIGNED ON
                                    </div>
                                    <div className="fw-semibold">
                                      {formatDateTime(
                                        deliveryPerson.assignedAt
                                      )}
                                    </div>
                                  </div>
                                )}
                              </div>

                              <div className="alert alert-info small mt-3 mb-0">
                                <i className="bi bi-shield-check me-2"></i>
                                These details belong to the delivery person
                                assigned to this order.
                              </div>
                            </div>
                          )}
                        </div>
                      </>
                    ) : (
                      <div className="alert alert-light border mb-4">
                        <i className="bi bi-info-circle me-2 text-muted"></i>
                        A delivery person has not accepted this order yet.
                        Their details will appear here after they accept it.
                      </div>
                    )}

                    <hr />

                    {/* VENDOR PRODUCTS */}
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <h6 className="fw-bold mb-0">
                        <i className="bi bi-box-seam me-2 text-primary"></i>
                        Your Products in This Order
                      </h6>

                      <span className="badge bg-primary">
                        {vendorItems.length} Products
                      </span>
                    </div>

                    <div className="table-responsive mb-3">
                      <table className="table table-bordered align-middle mb-0">
                        <thead className="table-light">
                          <tr>
                            <th>Product</th>
                            <th>Price</th>
                            <th>Quantity</th>
                            <th>Subtotal</th>
                          </tr>
                        </thead>

                        <tbody>
                          {vendorItems.map((product, productIndex) => {
                            const price = Number(product.price || 0);
                            const quantity = Number(product.quantity || 1);
                            const subtotal = price * quantity;

                            return (
                              <tr key={product.id || productIndex}>
                                <td>
                                  <div className="d-flex align-items-center gap-2">
                                    {product.image && (
                                      <img
                                        src={product.image}
                                        alt={product.name || "Product"}
                                        style={{
                                          width: "55px",
                                          height: "55px",
                                          objectFit: "cover",
                                          borderRadius: "6px",
                                        }}
                                      />
                                    )}

                                    <div>
                                      <div className="fw-semibold">
                                        {product.name ||
                                          product.title ||
                                          "Product"}
                                      </div>

                                      <small className="text-muted">
                                        {product.category || ""}
                                      </small>
                                    </div>
                                  </div>
                                </td>

                                <td>
                                  ₹{price.toLocaleString("en-IN")}
                                </td>

                                <td>{quantity}</td>

                                <td className="fw-semibold">
                                  ₹{subtotal.toLocaleString("en-IN")}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* VENDOR TOTAL */}
                    <div className="d-flex justify-content-between align-items-center bg-light rounded p-3 mb-4">
                      <span className="fw-semibold">
                        Total Amount for Your Products
                      </span>

                      <h5 className="fw-bold text-success mb-0">
                        ₹{orderAmount.toLocaleString("en-IN")}
                      </h5>
                    </div>

                    {/* PAYMENT DETAILS */}
                    <div className="row g-3 mb-4">
                      <div className="col-md-6">
                        <div className="text-muted small">
                          PAYMENT METHOD
                        </div>
                        <div className="fw-semibold">
                          {paymentMethod}
                        </div>
                      </div>

                      <div className="col-md-6">
                        <div className="text-muted small">
                          PAYMENT STATUS
                        </div>

                        <span
                          className={`badge ${
                            paymentStatus === "Paid"
                              ? "bg-success"
                              : "bg-warning text-dark"
                          }`}
                        >
                          {paymentStatus}
                        </span>
                      </div>
                    </div>

                    {/* DELIVERY PROOF */}
                    {delivered && (
                      <>
                        <hr />

                        <div className="card border-success mb-4">
                          <div className="card-body p-3">
                            <h6 className="fw-bold text-success mb-3">
                              <i className="bi bi-check-circle-fill me-2"></i>
                              Delivery Completed Successfully
                            </h6>

                            {order.deliveryOtpVerified === true && (
                              <div className="alert alert-success py-2">
                                <i className="bi bi-shield-check me-2"></i>
                                Delivery OTP verified successfully.
                              </div>
                            )}

                            {deliveryProof?.imageData ? (
                              <div className="row g-3 align-items-start">
                                <div className="col-md-5">
                                  <h6 className="fw-semibold mb-2">
                                    Recipient Holding Delivered Package
                                  </h6>

                                  <a
                                    href={deliveryProof.imageData}
                                    target="_blank"
                                    rel="noreferrer"
                                    title="Open delivery photo"
                                  >
                                    <img
                                      src={deliveryProof.imageData}
                                      alt="Recipient holding delivered package"
                                      className="img-fluid rounded border"
                                      style={{
                                        width: "100%",
                                        maxWidth: "350px",
                                        maxHeight: "300px",
                                        objectFit: "contain",
                                        backgroundColor: "#f8f9fa",
                                      }}
                                    />
                                  </a>
                                </div>

                                <div className="col-md-7">
                                  <div className="mb-2">
                                    <div className="text-muted small">
                                      DELIVERY PHOTO
                                    </div>
                                    <div className="fw-semibold">
                                      {deliveryProof.fileName ||
                                        "Delivery proof"}
                                    </div>
                                  </div>

                                  <div className="mb-2">
                                    <div className="text-muted small">
                                      DELIVERED BY
                                    </div>
                                    <div className="fw-semibold">
                                      {order.deliveredBy ||
                                        deliveryProof.uploadedBy ||
                                        "Delivery Person"}
                                    </div>
                                  </div>

                                  <div className="mb-2">
                                    <div className="text-muted small">
                                      DELIVERED ON
                                    </div>
                                    <div className="fw-semibold">
                                      {formatDateTime(
                                        order.deliveredAt ||
                                          deliveryProof.uploadedAt
                                      )}
                                    </div>
                                  </div>

                                  <div className="mb-2">
                                    <div className="text-muted small">
                                      PHOTO UPLOADED ON
                                    </div>
                                    <div className="fw-semibold">
                                      {formatDateTime(
                                        deliveryProof.uploadedAt
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <div className="alert alert-warning mb-0">
                                <i className="bi bi-exclamation-triangle me-2"></i>
                                Delivery photo is not available for this
                                order. The delivery person may not have
                                uploaded the proof photo.
                              </div>
                            )}
                          </div>
                        </div>
                      </>
                    )}

                    <hr />

                    {/* ORDER MANAGEMENT */}
                    <h6 className="fw-bold mb-3">
                      <i className="bi bi-gear me-2 text-primary"></i>
                      Manage This Order
                    </h6>

                    <div className="row g-3">
                      <div className="col-md-6">
                        <label className="form-label fw-semibold">
                          Update Order Status
                        </label>

                        <select
                          className="form-select"
                          value={currentStatus}
                          disabled={
                            currentStatus === "Cancelled" ||
                            currentStatus === "Delivered"
                          }
                          onChange={(e) =>
                            updateOrderStatus(
                              order.id || order.orderId,
                              e.target.value
                            )
                          }
                        >
                          <option value="Order Placed">
                            Order Placed
                          </option>
                          <option value="Confirmed">
                            Confirmed
                          </option>
                          <option value="Shipped">
                            Shipped
                          </option>
                          <option value="Out for Delivery">
                            Out for Delivery
                          </option>
                          <option value="Delivered" disabled>
                            Delivered
                          </option>

                          {currentStatus === "Cancelled" && (
                            <option value="Cancelled">
                              Cancelled
                            </option>
                          )}
                        </select>

                        {currentStatus === "Out for Delivery" &&
                          order.deliveryOtp && (
                            <small className="text-success d-block mt-2">
                              <i className="bi bi-check-circle me-1"></i>
                              Delivery OTP has been generated for the
                              vendee.
                            </small>
                          )}

                        {delivered && (
                          <small className="text-success d-block mt-2">
                            <i className="bi bi-check-circle me-1"></i>
                            Order delivered successfully.
                          </small>
                        )}
                      </div>

                      <div className="col-md-6">
                        <label className="form-label fw-semibold">
                          Estimated Delivery Date
                        </label>

                        <input
                          type="date"
                          className="form-control"
                          min={getDateInputValue(new Date())}
                          value={getDateInputValue(estimatedDate)}
                          disabled={
                            delivered || currentStatus === "Cancelled"
                          }
                          onChange={(e) =>
                            setEstimatedDeliveryDate(
                              order.id || order.orderId,
                              e.target.value
                            )
                          }
                        />

                        {estimatedDate && (
                          <small className="text-success d-block mt-2">
                            <i className="bi bi-calendar-check me-1"></i>
                            Current date: {formatDate(estimatedDate)}
                          </small>
                        )}
                      </div>
                    </div>

                    {/* INVOICE */}
                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-4">
                      <div className="text-muted small">
                        Order ID: #{orderId}
                      </div>

                      <button
                        type="button"
                        className="btn btn-outline-primary"
                        onClick={() =>
                          navigate(
                            `/invoice/${encodeURIComponent(orderId)}`
                          )
                        }
                      >
                        <i className="bi bi-receipt me-2"></i>
                        View Invoice
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default VendorDashboard;