
import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const ORDERS_KEY = "digitalAssetExchangeOrders";
const PRODUCT_REVIEWS_KEY = "digitalAssetExchangeProductReviews";
const DELIVERY_RATINGS_KEY = "digitalAssetExchangeDeliveryRatings";

const TRACKING_STEPS = [
  "Order Placed",
  "Confirmed",
  "Shipped",
  "Out for Delivery",
  "Delivered",
];

const readArray = (key) => {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
};

const getOrderId = (order) =>
  String(order?.id || order?.orderId || "");

const getStatus = (order) => {
  const status = order?.status;
  const orderStatus = order?.orderStatus;

  if (status === "Delivered" || orderStatus === "Delivered") {
    return "Delivered";
  }

  if (
    status === "Out for Delivery" ||
    orderStatus === "Out for Delivery"
  ) {
    return "Out for Delivery";
  }

  return status || orderStatus || "Order Placed";
};

const getItems = (order) =>
  Array.isArray(order?.items)
    ? order.items
    : Array.isArray(order?.products)
    ? order.products
    : [];

const getProductId = (item) =>
  String(
    item?.productId ||
      item?.id ||
      item?._id ||
      item?.product?.id ||
      item?.product?._id ||
      ""
  );

const getProductName = (item) =>
  item?.name || item?.productName || item?.product?.name || "Product";

const formatDate = (value) => {
  if (!value) return "N/A";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

const formatDateTime = (value) => {
  if (!value) return "";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString("en-IN");
};

const money = (value) =>
  Number(value || 0).toLocaleString("en-IN");

const getStatusColor = (status) => {
  const colors = {
    "Order Placed": "primary",
    Confirmed: "info",
    Shipped: "warning",
    "Out for Delivery": "secondary",
    Delivered: "success",
    Cancelled: "danger",
    "Return Requested": "warning",
    "Return Approved": "info",
    "Return Rejected": "danger",
    Returned: "success",
  };

  return colors[status] || "primary";
};

const getStatusIndex = (status) => {
  const index = TRACKING_STEPS.indexOf(status);
  return index < 0 ? 0 : index;
};

const getBuyerEmail = (order) =>
  String(
    order?.buyerEmail ||
      order?.userEmail ||
      order?.email ||
      order?.customer?.email ||
      order?.address?.email ||
      ""
  )
    .trim()
    .toLowerCase();

const compressImage = (file) => {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith("image/")) {
      reject(new Error("Please select a valid image."));
      return;
    }

    const reader = new FileReader();

    reader.onload = (event) => {
      const image = new Image();

      image.onload = () => {
        const canvas = document.createElement("canvas");
        const maxSize = 1000;

        let width = image.width;
        let height = image.height;

        if (width > maxSize || height > maxSize) {
          const ratio = Math.min(maxSize / width, maxSize / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        canvas.width = width;
        canvas.height = height;

        const context = canvas.getContext("2d");

        if (!context) {
          reject(new Error("Unable to process image."));
          return;
        }

        context.drawImage(image, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.65));
      };

      image.onerror = () => reject(new Error("Unable to process image."));
      image.src = event.target.result;
    };

    reader.onerror = () => reject(new Error("Unable to read image."));
    reader.readAsDataURL(file);
  });
};

export default function Orders() {
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedOrders, setExpandedOrders] = useState({});

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showReturnModal, setShowReturnModal] = useState(false);

  const [cancelReason, setCancelReason] = useState("");
  const [customCancelReason, setCustomCancelReason] = useState("");

  const [returnReason, setReturnReason] = useState("");
  const [customReturnReason, setCustomReturnReason] = useState("");

  const [productRatings, setProductRatings] = useState({});
  const [productReviewTexts, setProductReviewTexts] = useState({});
  const [deliveryRatings, setDeliveryRatings] = useState({});
  const [deliveryReviewTexts, setDeliveryReviewTexts] = useState({});
  const [messages, setMessages] = useState({});

  const [paymentChoices, setPaymentChoices] = useState({});
  const [paymentScreenshots, setPaymentScreenshots] = useState({});
  const [transactionReferences, setTransactionReferences] = useState({});
  const [paymentUploading, setPaymentUploading] = useState({});

  const currentUser = (
    localStorage.getItem("digitalAssetExchangeCurrentUser") || ""
  )
    .trim()
    .toLowerCase();

  const currentUserName =
    localStorage.getItem("digitalAssetExchangeCurrentUserName") ||
    currentUser.split("@")[0] ||
    "Customer";

  const isLoggedIn =
    localStorage.getItem("digitalAssetExchangeLoggedIn") === "true";

  const loadOrders = useCallback(() => {
    try {
      const allOrders = readArray(ORDERS_KEY);

      const myOrders = allOrders.filter(
        (order) => getBuyerEmail(order) === currentUser
      );

      myOrders.sort(
        (a, b) =>
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime()
      );

      setOrders(myOrders);
    } catch (error) {
      console.error("Error loading orders:", error);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    loadOrders();

    const update = () => {
      loadOrders();
    };

    window.addEventListener("storage", update);
    window.addEventListener("digitalAssetExchangeOrderUpdated", update);

    return () => {
      window.removeEventListener("storage", update);
      window.removeEventListener(
        "digitalAssetExchangeOrderUpdated",
        update
      );
    };
  }, [loadOrders]);

  const toggleOrder = (id) => {
    setExpandedOrders((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const canCancelOrder = (order) =>
    ["Order Placed", "Confirmed", "Shipped"].includes(getStatus(order));

  const canReturnOrder = (order) =>
    getStatus(order) === "Delivered" &&
    order.returnRequested !== true &&
    !["Approved", "Rejected", "Returned"].includes(order.returnStatus);

  const saveOrders = (updatedOrders) => {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(updatedOrders));

    window.dispatchEvent(
      new Event("digitalAssetExchangeOrderUpdated")
    );

    loadOrders();
  };

  const isCodOrder = (order) => {
    const method = String(order.paymentMethod || "").toLowerCase();

    return (
      method === "cod" ||
      method.includes("cash on delivery")
    );
  };

  const isPaymentPending = (order) => {
    const paymentStatus = String(order.paymentStatus || "").toLowerCase();

    return (
      paymentStatus === "pending - cod" ||
      paymentStatus === "pending" ||
      paymentStatus === "cash collection pending"
    );
  };

  const selectDeliveryPayment = (orderId, method) => {
    setPaymentChoices((prev) => ({
      ...prev,
      [orderId]: method,
    }));
  };

  const handlePaymentScreenshot = async (orderId, file) => {
    if (!file) return;

    try {
      setPaymentUploading((prev) => ({
        ...prev,
        [orderId]: true,
      }));

      const imageData = await compressImage(file);

      setPaymentScreenshots((prev) => ({
        ...prev,
        [orderId]: {
          imageData,
          fileName: file.name,
        },
      }));
    } catch (error) {
      alert(error.message || "Unable to upload payment screenshot.");
    } finally {
      setPaymentUploading((prev) => ({
        ...prev,
        [orderId]: false,
      }));
    }
  };

  const saveDeliveryPaymentChoice = (order) => {
    const orderId = getOrderId(order);
    const choice = paymentChoices[orderId];

    if (!choice) {
      alert("Please select Cash or Online Payment.");
      return;
    }

    const screenshot = paymentScreenshots[orderId];

    const transactionReference = (
      transactionReferences[orderId] || ""
    ).trim();

    if (
      choice === "online" &&
      (!screenshot?.imageData || !transactionReference)
    ) {
      alert(
        !screenshot?.imageData
          ? "Please upload your online payment screenshot."
          : "Please enter your transaction reference."
      );
      return;
    }

    try {
      const allOrders = readArray(ORDERS_KEY);
      let found = false;
      let eligible = false;

      const updatedOrders = allOrders.map((item) => {
        if (getOrderId(item) !== orderId) return item;

        found = true;

        if (
          getStatus(item) !== "Out for Delivery" ||
          !isCodOrder(item) ||
          !isPaymentPending(item)
        ) {
          return item;
        }

        eligible = true;

        if (choice === "cash") {
          return {
            ...item,
            deliveryPaymentChoice: "Cash",
            paymentMethod: "Cash on Delivery",
            paymentStatus: "Pending - COD",
            paymentChoiceUpdatedAt: new Date().toISOString(),
            onlinePaymentProof: null,
            transactionId: "",
            paymentVerificationStatus: "Not Required",
          };
        }

        return {
          ...item,
          deliveryPaymentChoice: "Online",
          paymentMethod: "Online Payment - UPI",
          paymentStatus: "Pending Verification",
          transactionId: transactionReference,
          onlinePaymentProof: {
            imageData: screenshot.imageData,
            fileName: screenshot.fileName,
            uploadedAt: new Date().toISOString(),
            uploadedBy: currentUser,
          },
          paymentVerificationStatus: "Pending",
          paymentChoiceUpdatedAt: new Date().toISOString(),
        };
      });

      if (!found || !eligible) {
        alert("This order is no longer eligible for payment changes.");
        loadOrders();
        return;
      }

      saveOrders(updatedOrders);

      setPaymentChoices((prev) => ({
        ...prev,
        [orderId]: "",
      }));

      alert(
        choice === "cash"
          ? "Cash payment selected. The delivery person can upload cash collection proof."
          : "Online payment proof submitted successfully. Payment is awaiting verification."
      );
    } catch (error) {
      console.error("Payment update error:", error);
      alert("Unable to update payment information.");
    }
  };

  const openCancelModal = (order) => {
    if (!canCancelOrder(order)) {
      alert("This order can no longer be cancelled.");
      return;
    }

    setSelectedOrder(order);
    setCancelReason("");
    setCustomCancelReason("");
    setShowCancelModal(true);
  };

  const closeCancelModal = () => {
    setShowCancelModal(false);
    setSelectedOrder(null);
    setCancelReason("");
    setCustomCancelReason("");
  };

  const handleCancelOrder = () => {
    if (!selectedOrder) return;

    let reason = cancelReason;

    if (reason === "Other") {
      reason = customCancelReason.trim();
    }

    if (!reason) {
      alert("Please select or enter a cancellation reason.");
      return;
    }

    try {
      const allOrders = readArray(ORDERS_KEY);
      let found = false;
      let allowed = false;

      const updatedOrders = allOrders.map((order) => {
        if (getOrderId(order) !== getOrderId(selectedOrder)) {
          return order;
        }

        found = true;

        if (!canCancelOrder(order)) return order;

        allowed = true;

        return {
          ...order,
          status: "Cancelled",
          orderStatus: "Cancelled",
          cancelled: true,
          cancelReason: reason,
          cancelledAt: new Date().toISOString(),
          returnRequested: false,
          returnStatus: "Not Applicable",
          refundStatus:
            order.paymentStatus === "Paid"
              ? "Pending Refund"
              : "Not Applicable",
        };
      });

      if (!found || !allowed) {
        alert("This order can no longer be cancelled.");
        closeCancelModal();
        loadOrders();
        return;
      }

      saveOrders(updatedOrders);
      closeCancelModal();

      alert("Your order has been cancelled successfully.");
    } catch (error) {
      console.error("Error cancelling order:", error);
      alert("Unable to cancel the order. Please try again.");
    }
  };

  const openReturnModal = (order) => {
    if (!canReturnOrder(order)) {
      alert("This order is not eligible for return.");
      return;
    }

    setSelectedOrder(order);
    setReturnReason("");
    setCustomReturnReason("");
    setShowReturnModal(true);
  };

  const closeReturnModal = () => {
    setShowReturnModal(false);
    setSelectedOrder(null);
    setReturnReason("");
    setCustomReturnReason("");
  };

  const handleReturnOrder = () => {
    if (!selectedOrder) return;

    let reason = returnReason;

    if (reason === "Other") {
      reason = customReturnReason.trim();
    }

    if (!reason) {
      alert("Please select or enter a return reason.");
      return;
    }

    try {
      const allOrders = readArray(ORDERS_KEY);
      let found = false;
      let eligible = false;

      const updatedOrders = allOrders.map((order) => {
        if (getOrderId(order) !== getOrderId(selectedOrder)) {
          return order;
        }

        found = true;

        if (
          getStatus(order) !== "Delivered" ||
          order.returnRequested === true ||
          ["Approved", "Rejected", "Returned"].includes(order.returnStatus)
        ) {
          return order;
        }

        eligible = true;

        return {
          ...order,
          status: "Return Requested",
          orderStatus: "Return Requested",
          returnRequested: true,
          returnReason: reason,
          returnStatus: "Pending",
          returnRequestedAt: new Date().toISOString(),
          refundStatus:
            order.paymentStatus === "Paid"
              ? "Pending Return Review"
              : "Not Applicable",
        };
      });

      if (!found || !eligible) {
        alert("This order is not eligible for return.");
        closeReturnModal();
        loadOrders();
        return;
      }

      saveOrders(updatedOrders);
      closeReturnModal();

      alert("Your return request has been submitted successfully.");
    } catch (error) {
      console.error("Error requesting return:", error);
      alert("Unable to submit your return request.");
    }
  };

  const hasProductReview = (order, item) => {
    const reviews = readArray(PRODUCT_REVIEWS_KEY);
    const orderId = getOrderId(order);
    const productId = getProductId(item);

    return reviews.some(
      (review) =>
        String(review.orderId) === orderId &&
        String(review.productId) === productId &&
        String(review.reviewerEmail || "").toLowerCase() === currentUser
    );
  };

  const hasDeliveryRating = (order) => {
    const ratings = readArray(DELIVERY_RATINGS_KEY);
    const orderId = getOrderId(order);

    return ratings.some(
      (rating) =>
        String(rating.orderId) === orderId &&
        String(rating.reviewerEmail || "").toLowerCase() === currentUser
    );
  };

  const submitProductReview = (order, item) => {
    if (getStatus(order) !== "Delivered") {
      alert("You can review a product only after delivery.");
      return;
    }

    const orderId = getOrderId(order);
    const productId = getProductId(item);
    const productName = getProductName(item);
    const key = `${orderId}_${productId}`;

    const rating = Number(productRatings[key] || 0);
    const reviewText = (productReviewTexts[key] || "").trim();

    if (!productId) {
      alert("Product ID is missing. Please contact support.");
      return;
    }

    if (rating < 1 || rating > 5) {
      alert("Please select a star rating.");
      return;
    }

    if (reviewText.length < 5) {
      alert("Please enter at least 5 characters.");
      return;
    }

    try {
      const reviews = readArray(PRODUCT_REVIEWS_KEY);

      const alreadyReviewed = reviews.some(
        (review) =>
          String(review.orderId) === orderId &&
          String(review.productId) === productId &&
          String(review.reviewerEmail || "").toLowerCase() === currentUser
      );

      if (alreadyReviewed) {
        setMessages((prev) => ({
          ...prev,
          [key]: "Already reviewed.",
        }));
        return;
      }

      const newReview = {
        id: `review_${Date.now()}`,
        orderId,
        productId,
        productName,
        reviewerEmail: currentUser,
        reviewerName: currentUserName,
        rating,
        review: reviewText,
        createdAt: new Date().toISOString(),
      };

      localStorage.setItem(
        PRODUCT_REVIEWS_KEY,
        JSON.stringify([...reviews, newReview])
      );

      setMessages((prev) => ({
        ...prev,
        [key]: "Review submitted successfully!",
      }));

      setProductRatings((prev) => ({
        ...prev,
        [key]: 0,
      }));

      setProductReviewTexts((prev) => ({
        ...prev,
        [key]: "",
      }));

      window.dispatchEvent(
        new Event("digitalAssetExchangeProductReviewUpdated")
      );
    } catch (error) {
      console.error("Error saving product review:", error);
      alert("Unable to save your review.");
    }
  };

  // Submit delivery person's star rating and written review.
  const submitDeliveryRating = (order) => {
    if (getStatus(order) !== "Delivered") {
      alert("You can rate the delivery person only after delivery.");
      return;
    }

    const orderId = getOrderId(order);
    const rating = Number(deliveryRatings[orderId] || 0);
    const reviewText = (deliveryReviewTexts[orderId] || "").trim();

    if (rating < 1 || rating > 5) {
      alert("Please select a star rating.");
      return;
    }

    if (reviewText.length < 5) {
      alert("Please enter at least 5 characters in your review.");
      return;
    }

    if (reviewText.length > 500) {
      alert("Your review cannot exceed 500 characters.");
      return;
    }

    try {
      const ratings = readArray(DELIVERY_RATINGS_KEY);

      const alreadyRated = ratings.some(
        (entry) =>
          String(entry.orderId) === orderId &&
          String(entry.reviewerEmail || "").toLowerCase() === currentUser
      );

      if (alreadyRated) {
        setMessages((prev) => ({
          ...prev,
          [`delivery_${orderId}`]: "You have already rated this delivery.",
        }));
        return;
      }

      const deliveryPersonName =
        order.deliveryPersonName ||
        order.deliveredByName ||
        order.deliveryPerson?.name ||
        order.deliveryPerson ||
        "Delivery Partner";

      const deliveryPersonEmail =
        order.deliveryPersonEmail ||
        order.deliveredByEmail ||
        order.deliveryPerson?.email ||
        order.deliveredBy ||
        "";

      const newRating = {
        id: `delivery_rating_${Date.now()}`,
        orderId,
        reviewerEmail: currentUser,
        reviewerName: currentUserName,
        deliveryPerson: deliveryPersonEmail,
        deliveryPersonEmail,
        deliveryPersonName,
        rating,
        review: reviewText,
        createdAt: new Date().toISOString(),
      };

      localStorage.setItem(
        DELIVERY_RATINGS_KEY,
        JSON.stringify([...ratings, newRating])
      );

      setMessages((prev) => ({
        ...prev,
        [`delivery_${orderId}`]:
          "Thank you! Your delivery review was submitted successfully.",
      }));

      setDeliveryRatings((prev) => ({
        ...prev,
        [orderId]: 0,
      }));

      setDeliveryReviewTexts((prev) => ({
        ...prev,
        [orderId]: "",
      }));

      window.dispatchEvent(
        new Event("digitalAssetExchangeDeliveryRatingUpdated")
      );
    } catch (error) {
      console.error("Error saving delivery rating:", error);
      alert("Unable to save your delivery review.");
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="container py-4">
        <div className="compact-empty">
          <i className="bi bi-person-lock"></i>
          <h5>Please login first</h5>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => navigate("/login")}
          >
            Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-4 compact-orders">
      <div className="orders-heading">
        <div>
          <h3 className="fw-bold mb-1">My Orders</h3>
          <p className="text-muted small mb-0">
            Manage and track your purchases
          </p>
        </div>

        <div className="order-count">
          <i className="bi bi-bag-check me-2"></i>
          {orders.length} Orders
        </div>
      </div>

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status"></div>
          <p className="text-muted small mt-2">Loading orders...</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="compact-empty">
          <i className="bi bi-bag-x"></i>
          <h5>No orders yet</h5>
          <p className="text-muted small">
            Your purchases will appear here.
          </p>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => navigate("/products")}
          >
            Start Shopping
          </button>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map((order) => {
            const orderId = getOrderId(order);
            const status = getStatus(order);
            const items = getItems(order);
            const expanded = !!expandedOrders[orderId];
            const statusIndex = getStatusIndex(status);
            const isCancelled = status === "Cancelled";
            const isDelivered = status === "Delivered";

            const cashProof = order.cashCollectionProof;
            const onlineProof = order.onlinePaymentProof;

            return (
              <article className="compact-order-card" key={orderId}>
                <div className="compact-order-header">
                  <div className="order-main-info">
                    <div className="order-icon">
                      <i className="bi bi-box-seam"></i>
                    </div>

                    <div className="order-heading-text">
                      <div className="d-flex align-items-center flex-wrap gap-2">
                        <strong>#{orderId || "N/A"}</strong>
                        <span
                          className={`badge text-bg-${getStatusColor(status)}`}
                        >
                          {status}
                        </span>
                      </div>

                      <small className="text-muted">
                        {formatDate(order.date || order.createdAt)}
                        {order.time ? ` · ${order.time}` : ""}
                        {" · "}
                        {items.length} item(s)
                      </small>
                    </div>
                  </div>

                  <div className="order-price">
                    <strong>₹{money(order.total)}</strong>
                    <small className="text-muted">Order total</small>
                  </div>
                </div>

                <div className="compact-products">
                  {items.map((item, index) => {
                    const productId = getProductId(item);
                    const productName = getProductName(item);
                    const reviewKey = `${orderId}_${productId}`;
                    const reviewed = hasProductReview(order, item);

                    const image =
                      item.image ||
                      (Array.isArray(item.images) ? item.images[0] : "") ||
                      item.product?.image ||
                      "https://via.placeholder.com/80x70?text=Product";

                    const quantity = Number(item.quantity || 1);
                    const lineTotal = Number(item.price || 0) * quantity;

                    return (
                      <div
                        className="compact-product-row"
                        key={`${productId || productName}_${index}`}
                      >
                        <img
                          src={image}
                          alt={productName}
                          className="compact-product-image"
                          onError={(e) => {
                            e.currentTarget.src =
                              "https://via.placeholder.com/80x70?text=Product";
                          }}
                        />

                        <div className="compact-product-info">
                          <strong>{productName}</strong>
                          <small className="text-muted">Qty: {quantity}</small>
                        </div>

                        <div className="compact-product-price">
                          ₹{money(lineTotal)}
                        </div>

                        {isDelivered && (
                          <div className="compact-review">
                            {reviewed ? (
                              <span className="text-success small">
                                <i className="bi bi-check-circle-fill me-1"></i>
                                Reviewed
                              </span>
                            ) : (
                              <button
                                className="btn btn-outline-primary btn-sm"
                                onClick={() => toggleOrder(orderId)}
                              >
                                <i className="bi bi-star me-1"></i>
                                Review
                              </button>
                            )}
                          </div>
                        )}

                        {isDelivered && expanded && !reviewed && (
                          <div className="product-review-form">
                            <div className="small fw-semibold mb-2">
                              Rate {productName}
                            </div>

                            <div className="star-row">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                  type="button"
                                  key={star}
                                  className="star-button"
                                  style={{
                                    color:
                                      star <= (productRatings[reviewKey] || 0)
                                        ? "#f5a623"
                                        : "#c5cbd1",
                                  }}
                                  onClick={() =>
                                    setProductRatings((prev) => ({
                                      ...prev,
                                      [reviewKey]: star,
                                    }))
                                  }
                                >
                                  ★
                                </button>
                              ))}
                            </div>

                            <textarea
                              className="form-control form-control-sm mt-2"
                              rows="2"
                              maxLength={500}
                              placeholder="Write your review..."
                              value={productReviewTexts[reviewKey] || ""}
                              onChange={(e) =>
                                setProductReviewTexts((prev) => ({
                                  ...prev,
                                  [reviewKey]: e.target.value,
                                }))
                              }
                            />

                            <button
                              className="btn btn-primary btn-sm mt-2"
                              onClick={() => submitProductReview(order, item)}
                            >
                              Submit Review
                            </button>

                            {messages[reviewKey] && (
                              <small className="d-block text-success mt-2">
                                {messages[reviewKey]}
                              </small>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {order.vendorEstimatedDeliveryDate && (
                  <div className="estimated-delivery">
                    <i className="bi bi-truck me-2"></i>
                    Estimated delivery:{" "}
                    <strong>
                      {formatDate(order.vendorEstimatedDeliveryDate)}
                    </strong>
                  </div>
                )}

                {!isCancelled && (
                  <div className="compact-tracking">
                    {TRACKING_STEPS.map((step, index) => (
                      <div className="compact-track-step" key={step}>
                        <div
                          className={`compact-track-dot ${
                            index <= statusIndex ? "done" : ""
                          }`}
                        >
                          {index < statusIndex ? (
                            <i className="bi bi-check"></i>
                          ) : (
                            index + 1
                          )}
                        </div>

                        <small
                          className={
                            index <= statusIndex
                              ? "track-active"
                              : "text-muted"
                          }
                        >
                          {step === "Out for Delivery"
                            ? "Out for delivery"
                            : step}
                        </small>
                      </div>
                    ))}
                  </div>
                )}

                {status === "Out for Delivery" &&
                  order.deliveryOtp &&
                  order.deliveryOtpVerified !== true && (
                    <div className="compact-otp">
                      <div>
                        <i className="bi bi-shield-lock me-2"></i>
                        <strong>Delivery OTP</strong>
                        <small className="d-block text-muted">
                          Share only when your package arrives.
                        </small>
                      </div>

                      <strong className="otp-number">
                        {String(order.deliveryOtp).split("").join(" ")}
                      </strong>
                    </div>
                  )}

                {status === "Out for Delivery" && !order.deliveryOtp && (
                  <div className="small text-warning py-2 px-3">
                    <i className="bi bi-exclamation-circle me-1"></i>
                    Delivery OTP has not been generated yet.
                  </div>
                )}

                {status === "Out for Delivery" &&
                  isCodOrder(order) &&
                  isPaymentPending(order) && (
                    <div className="delivery-payment-box">
                      <h6 className="fw-bold mb-2">
                        <i className="bi bi-wallet2 me-2"></i>
                        Choose Delivery Payment Method
                      </h6>

                      <p className="small text-muted mb-3">
                        Pay cash when the delivery person arrives or switch
                        to online payment.
                      </p>

                      <div className="d-flex gap-3 flex-wrap mb-3">
                        <label className="payment-choice">
                          <input
                            type="radio"
                            name={`payment_${orderId}`}
                            checked={paymentChoices[orderId] === "cash"}
                            onChange={() =>
                              selectDeliveryPayment(orderId, "cash")
                            }
                          />
                          <span>
                            <i className="bi bi-cash me-1"></i>
                            Cash
                          </span>
                        </label>

                        <label className="payment-choice">
                          <input
                            type="radio"
                            name={`payment_${orderId}`}
                            checked={paymentChoices[orderId] === "online"}
                            onChange={() =>
                              selectDeliveryPayment(orderId, "online")
                            }
                          />
                          <span>
                            <i className="bi bi-phone me-1"></i>
                            Online Payment
                          </span>
                        </label>
                      </div>

                      {paymentChoices[orderId] === "online" && (
                        <div className="online-payment-upload">
                          <label className="form-label small fw-semibold">
                            Upload Payment Screenshot
                          </label>

                          <input
                            type="file"
                            className="form-control form-control-sm"
                            accept="image/*"
                            onChange={(e) =>
                              handlePaymentScreenshot(
                                orderId,
                                e.target.files?.[0]
                              )
                            }
                          />

                          {paymentScreenshots[orderId]?.imageData && (
                            <div className="mt-2">
                              <img
                                src={paymentScreenshots[orderId].imageData}
                                alt="Payment screenshot preview"
                                className="payment-proof-preview"
                              />
                            </div>
                          )}

                          <label className="form-label small fw-semibold mt-3">
                            Transaction Reference / UPI Transaction ID
                          </label>

                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="Enter transaction reference"
                            value={transactionReferences[orderId] || ""}
                            onChange={(e) =>
                              setTransactionReferences((prev) => ({
                                ...prev,
                                [orderId]: e.target.value,
                              }))
                            }
                          />
                        </div>
                      )}

                      <button
                        className="btn btn-primary btn-sm mt-3"
                        disabled={!!paymentUploading[orderId]}
                        onClick={() => saveDeliveryPaymentChoice(order)}
                      >
                        {paymentUploading[orderId]
                          ? "Uploading..."
                          : "Confirm Payment Choice"}
                      </button>
                    </div>
                  )}

                {order.deliveryPaymentChoice === "Online" &&
                  onlineProof?.imageData && (
                    <div className="payment-submitted-box">
                      <strong>
                        <i className="bi bi-clock-history me-2"></i>
                        Online payment proof submitted
                      </strong>

                      <p className="small mb-1">
                        Transaction: {order.transactionId || "N/A"}
                      </p>

                      <p className="small mb-2">
                        Status:{" "}
                        <strong className="text-warning">
                          {order.paymentStatus || "Pending Verification"}
                        </strong>
                      </p>

                      <img
                        src={onlineProof.imageData}
                        alt="Submitted online payment proof"
                        className="payment-proof-preview"
                      />

                      {onlineProof.uploadedAt && (
                        <small className="d-block text-muted mt-2">
                          Uploaded: {formatDateTime(onlineProof.uploadedAt)}
                        </small>
                      )}
                    </div>
                  )}

                {cashProof?.imageData && (
                  <div className="payment-submitted-box">
                    <strong>
                      <i className="bi bi-cash-coin me-2"></i>
                      Cash Collection Proof
                    </strong>

                    <p className="small text-muted mb-2">
                      Cash collection photo uploaded by the delivery person.
                    </p>

                    <img
                      src={cashProof.imageData}
                      alt="Cash collection proof"
                      className="payment-proof-preview"
                    />

                    {cashProof.uploadedAt && (
                      <small className="d-block text-muted mt-2">
                        Uploaded: {formatDateTime(cashProof.uploadedAt)}
                      </small>
                    )}

                    {cashProof.uploadedBy && (
                      <small className="d-block text-muted">
                        Uploaded by: {cashProof.uploadedBy}
                      </small>
                    )}
                  </div>
                )}

                {isCancelled && (
                  <div className="compact-notice danger-notice">
                    <strong>
                      <i className="bi bi-x-circle me-1"></i>
                      Order Cancelled
                    </strong>

                    <small>
                      {order.cancelReason
                        ? `Reason: ${order.cancelReason}`
                        : ""}
                      {order.refundStatus
                        ? ` · Refund: ${order.refundStatus}`
                        : ""}
                    </small>

                    {order.cancelledAt && (
                      <small>
                        Cancelled: {formatDateTime(order.cancelledAt)}
                      </small>
                    )}
                  </div>
                )}

                {(status === "Return Requested" ||
                  order.returnRequested === true) && (
                  <div className="compact-notice warning-notice">
                    <strong>
                      <i className="bi bi-arrow-return-left me-1"></i>
                      Return: {order.returnStatus || "Pending"}
                    </strong>

                    <small>
                      {order.returnReason
                        ? `Reason: ${order.returnReason}`
                        : ""}
                    </small>

                    {order.refundStatus && (
                      <small>Refund: {order.refundStatus}</small>
                    )}
                  </div>
                )}

                {isDelivered && (
                  <div className="compact-notice success-notice">
                    <strong>
                      <i className="bi bi-check-circle-fill me-1"></i>
                      Delivered successfully
                    </strong>

                    <small>
                      {order.deliveredAt
                        ? `Delivered on ${formatDateTime(order.deliveredAt)}`
                        : "Your package was marked as delivered."}
                    </small>
                  </div>
                )}

                {expanded && (
                  <div className="expanded-order-details">
                    <div className="details-grid">
                      <div className="detail-box">
                        <h6>
                          <i className="bi bi-geo-alt me-2"></i>
                          Delivery Address
                        </h6>

                        {order.address ? (
                          <>
                            <p>
                              {order.address.fullName || order.address.name}
                            </p>
                            <p>{order.address.address}</p>
                            <p>
                              {order.address.city}, {order.address.state}
                            </p>
                            <p>PIN: {order.address.pincode}</p>
                            <p>Phone: {order.address.phone}</p>
                          </>
                        ) : order.customer ? (
                          <>
                            <p>{order.customer.name}</p>
                            <p>{order.customer.address}</p>
                            <p>
                              {order.customer.city}, {order.customer.state}
                            </p>
                            <p>PIN: {order.customer.pincode}</p>
                            <p>Phone: {order.customer.phone}</p>
                          </>
                        ) : (
                          <p className="text-muted">
                            Address information unavailable.
                          </p>
                        )}
                      </div>

                      <div className="detail-box">
                        <h6>
                          <i className="bi bi-credit-card me-2"></i>
                          Payment Information
                        </h6>

                        <p>
                          Method: {order.paymentMethod || "Cash on Delivery"}
                        </p>

                        <p>
                          Status:{" "}
                          <strong
                            className={
                              order.paymentStatus === "Paid"
                                ? "text-success"
                                : "text-warning"
                            }
                          >
                            {order.paymentStatus || "Pending"}
                          </strong>
                        </p>

                        {order.transactionId && (
                          <p>Transaction: {order.transactionId}</p>
                        )}

                        {order.trackingNumber && (
                          <p>Tracking No: {order.trackingNumber}</p>
                        )}
                      </div>
                    </div>

                    {isDelivered && (
                      <div className="delivery-rating-box">
                        <div>
                          <strong>
                            <i className="bi bi-truck me-2"></i>
                            Rate your delivery experience
                          </strong>

                          <small className="d-block text-muted">
                            How was your delivery partner?
                          </small>
                        </div>

                        {hasDeliveryRating(order) ? (
                          <span className="text-success small">
                            <i className="bi bi-check-circle-fill me-1"></i>
                            Already rated
                          </span>
                        ) : (
                          <div className="delivery-rating-controls">
                            <div>
                              <div className="small fw-semibold mb-1">
                                Select your rating
                              </div>

                              <div className="star-row">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <button
                                    type="button"
                                    key={star}
                                    className="star-button"
                                    style={{
                                      color:
                                        star <= (deliveryRatings[orderId] || 0)
                                          ? "#f5a623"
                                          : "#c5cbd1",
                                    }}
                                    onClick={() =>
                                      setDeliveryRatings((prev) => ({
                                        ...prev,
                                        [orderId]: star,
                                      }))
                                    }
                                  >
                                    ★
                                  </button>
                                ))}
                              </div>
                            </div>

                            <textarea
                              className="form-control form-control-sm"
                              rows="3"
                              maxLength={500}
                              placeholder="Write about your delivery experience..."
                              value={deliveryReviewTexts[orderId] || ""}
                              onChange={(e) =>
                                setDeliveryReviewTexts((prev) => ({
                                  ...prev,
                                  [orderId]: e.target.value,
                                }))
                              }
                            />

                            <small className="text-muted">
                              Minimum 5 characters. Maximum 500 characters.
                            </small>

                            <button
                              className="btn btn-primary btn-sm"
                              onClick={() => submitDeliveryRating(order)}
                            >
                              <i className="bi bi-send me-1"></i>
                              Submit Review
                            </button>
                          </div>
                        )}

                        {messages[`delivery_${orderId}`] && (
                          <small className="text-success d-block mt-2">
                            {messages[`delivery_${orderId}`]}
                          </small>
                        )}
                      </div>
                    )}

                    {order.returnRequestedAt && (
                      <div className="small text-muted mt-2">
                        Return requested:{" "}
                        {formatDateTime(order.returnRequestedAt)}
                      </div>
                    )}
                  </div>
                )}

                <div className="compact-order-footer">
                  <button
                    className="btn btn-light btn-sm"
                    onClick={() => toggleOrder(orderId)}
                  >
                    {expanded ? (
                      <>
                        <i className="bi bi-chevron-up me-1"></i>
                        Less details
                      </>
                    ) : (
                      <>
                        <i className="bi bi-chevron-down me-1"></i>
                        More details
                      </>
                    )}
                  </button>

                  <div className="d-flex gap-2 flex-wrap">
                    {canCancelOrder(order) && (
                      <button
                        className="btn btn-outline-danger btn-sm"
                        onClick={() => openCancelModal(order)}
                      >
                        Cancel
                      </button>
                    )}

                    {canReturnOrder(order) && (
                      <button
                        className="btn btn-outline-warning btn-sm"
                        onClick={() => openReturnModal(order)}
                      >
                        Return
                      </button>
                    )}

                    {order.returnStatus === "Pending" && (
                      <button className="btn btn-warning btn-sm" disabled>
                        Return Pending
                      </button>
                    )}

                    {order.returnStatus === "Approved" && (
                      <button className="btn btn-info btn-sm" disabled>
                        Return Approved
                      </button>
                    )}

                    {order.returnStatus === "Rejected" && (
                      <button className="btn btn-danger btn-sm" disabled>
                        Return Rejected
                      </button>
                    )}

                    {order.returnStatus === "Returned" && (
                      <button className="btn btn-success btn-sm" disabled>
                        Returned
                      </button>
                    )}

                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() =>
                        navigate(
                          `/invoice/${encodeURIComponent(
                            order.id || order.orderId || ""
                          )}`
                        )
                      }
                    >
                      <i className="bi bi-receipt me-1"></i>
                      Invoice
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {showCancelModal && selectedOrder && (
        <div className="compact-modal-backdrop">
          <div className="compact-modal">
            <div className="compact-modal-header">
              <h5>Cancel Order</h5>

              <button
                className="btn-close"
                onClick={closeCancelModal}
              ></button>
            </div>

            <div className="compact-modal-body">
              <div className="alert alert-danger small py-2">
                Are you sure you want to cancel this order?
              </div>

              <label className="form-label small fw-semibold">
                Cancellation Reason
              </label>

              <select
                className="form-select form-select-sm"
                value={cancelReason}
                onChange={(e) => {
                  setCancelReason(e.target.value);

                  if (e.target.value !== "Other") {
                    setCustomCancelReason("");
                  }
                }}
              >
                <option value="">Select a reason</option>
                <option value="Changed my mind">Changed my mind</option>
                <option value="Ordered by mistake">Ordered by mistake</option>
                <option value="Found another product">
                  Found another product
                </option>
                <option value="Delivery taking too long">
                  Delivery taking too long
                </option>
                <option value="Other">Other</option>
              </select>

              {cancelReason === "Other" && (
                <textarea
                  className="form-control form-control-sm mt-3"
                  rows="3"
                  maxLength={250}
                  placeholder="Enter your reason..."
                  value={customCancelReason}
                  onChange={(e) => setCustomCancelReason(e.target.value)}
                />
              )}
            </div>

            <div className="compact-modal-footer">
              <button
                className="btn btn-light btn-sm"
                onClick={closeCancelModal}
              >
                Keep Order
              </button>

              <button
                className="btn btn-danger btn-sm"
                onClick={handleCancelOrder}
              >
                Confirm Cancellation
              </button>
            </div>
          </div>
        </div>
      )}

      {showReturnModal && selectedOrder && (
        <div className="compact-modal-backdrop">
          <div className="compact-modal">
            <div className="compact-modal-header">
              <h5>Request Return</h5>

              <button
                className="btn-close"
                onClick={closeReturnModal}
              ></button>
            </div>

            <div className="compact-modal-body">
              <div className="alert alert-warning small py-2">
                Please tell us why you want to return this product.
              </div>

              <label className="form-label small fw-semibold">
                Return Reason
              </label>

              <select
                className="form-select form-select-sm"
                value={returnReason}
                onChange={(e) => {
                  setReturnReason(e.target.value);

                  if (e.target.value !== "Other") {
                    setCustomReturnReason("");
                  }
                }}
              >
                <option value="">Select a reason</option>
                <option value="Product not as described">
                  Product not as described
                </option>
                <option value="Product is damaged">Product is damaged</option>
                <option value="Product is not working">
                  Product is not working
                </option>
                <option value="Wrong product received">
                  Wrong product received
                </option>
                <option value="Missing accessories">Missing accessories</option>
                <option value="Not satisfied with the product">
                  Not satisfied with the product
                </option>
                <option value="Other">Other</option>
              </select>

              {returnReason === "Other" && (
                <textarea
                  className="form-control form-control-sm mt-3"
                  rows="3"
                  maxLength={250}
                  placeholder="Explain your reason..."
                  value={customReturnReason}
                  onChange={(e) => setCustomReturnReason(e.target.value)}
                />
              )}

              <p className="small text-muted mt-3 mb-0">
                Your request will be reviewed before the refund is processed.
              </p>
            </div>

            <div className="compact-modal-footer">
              <button
                className="btn btn-light btn-sm"
                onClick={closeReturnModal}
              >
                Go Back
              </button>

              <button
                className="btn btn-warning btn-sm"
                onClick={handleReturnOrder}
              >
                Submit Return
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .compact-orders {
          max-width: 1100px;
          min-height: 65vh;
        }

        .orders-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
          gap: 12px;
        }

        .order-count {
          padding: 8px 13px;
          border-radius: 20px;
          background: #eef4ff;
          color: #2563eb;
          font-size: 13px;
          font-weight: 600;
          white-space: nowrap;
        }

        .orders-list {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .compact-order-card {
          background: #fff;
          border: 1px solid #e9edf2;
          border-radius: 12px;
          overflow: hidden;
          box-shadow: 0 2px 8px rgba(0,0,0,.035);
          transition: box-shadow .2s ease;
        }

        .compact-order-card:hover {
          box-shadow: 0 5px 16px rgba(0,0,0,.07);
        }

        .compact-order-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          padding: 13px 16px;
          background: #fafbfc;
          border-bottom: 1px solid #edf0f3;
        }

        .order-main-info {
          display: flex;
          align-items: center;
          gap: 11px;
          min-width: 0;
        }

        .order-icon {
          width: 38px;
          height: 38px;
          border-radius: 10px;
          background: #eaf1ff;
          color: #2563eb;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 18px;
          flex-shrink: 0;
        }

        .order-heading-text {
          min-width: 0;
        }

        .order-heading-text strong {
          font-size: 14px;
          overflow-wrap: anywhere;
        }

        .order-heading-text small {
          display: block;
          font-size: 11px;
          margin-top: 3px;
        }

        .order-heading-text .badge {
          font-size: 10px;
          font-weight: 600;
        }

        .order-price {
          text-align: right;
          display: flex;
          flex-direction: column;
          flex-shrink: 0;
        }

        .order-price strong {
          font-size: 16px;
        }

        .order-price small {
          font-size: 10px;
        }

        .compact-products {
          padding: 0 16px;
        }

        .compact-product-row {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
          padding: 11px 0;
          border-bottom: 1px solid #f0f1f3;
        }

        .compact-product-row:last-child {
          border-bottom: none;
        }

        .compact-product-image {
          width: 54px;
          height: 48px;
          object-fit: cover;
          border-radius: 7px;
          background: #f5f6f8;
          flex-shrink: 0;
        }

        .compact-product-info {
          display: flex;
          flex-direction: column;
          flex: 1;
          min-width: 90px;
        }

        .compact-product-info strong {
          font-size: 13px;
          font-weight: 600;
        }

        .compact-product-info small {
          font-size: 11px;
          margin-top: 3px;
        }

        .compact-product-price {
          font-size: 13px;
          font-weight: 700;
          white-space: nowrap;
        }

        .compact-review {
          margin-left: 5px;
        }

        .compact-review .btn {
          font-size: 11px;
          padding: 4px 8px;
        }

        .product-review-form {
          flex-basis: 100%;
          background: #f8faff;
          border: 1px solid #e5ecfa;
          border-radius: 8px;
          padding: 11px;
          margin-top: 4px;
        }

        .star-row {
          display: flex;
          align-items: center;
          gap: 5px;
        }

        .star-button {
          background: none;
          border: none;
          padding: 0 2px;
          font-size: 23px;
          cursor: pointer;
          line-height: 1;
        }

        .estimated-delivery {
          margin: 0 16px;
          padding: 8px 10px;
          background: #f1f7ff;
          color: #3266a8;
          border-radius: 6px;
          font-size: 11px;
        }

        .compact-tracking {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 3px;
          padding: 15px 16px 11px;
          overflow-x: auto;
        }

        .compact-track-step {
          flex: 1;
          min-width: 65px;
          display: flex;
          align-items: center;
          flex-direction: column;
          text-align: center;
          position: relative;
        }

        .compact-track-step:not(:last-child)::after {
          content: "";
          height: 2px;
          background: #e3e7ed;
          position: absolute;
          width: 100%;
          left: 50%;
          top: 13px;
          z-index: 0;
        }

        .compact-track-dot {
          width: 27px;
          height: 27px;
          border-radius: 50%;
          background: #e9edf2;
          color: #7a8490;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 10px;
          font-weight: 700;
          z-index: 1;
          margin-bottom: 5px;
        }

        .compact-track-dot.done {
          background: #198754;
          color: #fff;
        }

        .compact-track-step small {
          font-size: 9px;
          white-space: nowrap;
        }

        .track-active {
          color: #198754;
          font-weight: 700;
        }

        .compact-otp {
          margin: 0 16px 10px;
          padding: 10px 12px;
          border-radius: 8px;
          background: #edf6ff;
          border: 1px solid #d6eaff;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
        }

        .compact-otp > div {
          font-size: 12px;
        }

        .compact-otp small {
          font-size: 10px;
        }

        .otp-number {
          font-size: 20px;
          letter-spacing: 4px;
          color: #1769aa;
          white-space: nowrap;
        }

        .delivery-payment-box,
        .payment-submitted-box {
          margin: 0 16px 12px;
          padding: 13px;
          border: 1px solid #dce8f8;
          background: #f5f9ff;
          border-radius: 9px;
        }

        .delivery-payment-box h6,
        .payment-submitted-box strong {
          font-size: 13px;
        }

        .payment-choice {
          display: flex;
          align-items: center;
          gap: 7px;
          padding: 9px 12px;
          border: 1px solid #dce3ed;
          background: #fff;
          border-radius: 7px;
          cursor: pointer;
          font-size: 12px;
        }

        .payment-choice input {
          accent-color: #2563eb;
        }

        .payment-choice span {
          font-weight: 600;
        }

        .online-payment-upload {
          padding: 12px;
          background: #fff;
          border: 1px solid #e5eaf0;
          border-radius: 8px;
        }

        .payment-proof-preview {
          display: block;
          width: 100%;
          max-width: 240px;
          max-height: 220px;
          object-fit: contain;
          border: 1px solid #e1e5eb;
          border-radius: 8px;
          background: #fff;
        }

        .payment-submitted-box p {
          margin-top: 7px;
        }

        .compact-notice {
          margin: 0 16px 10px;
          padding: 9px 11px;
          border-radius: 7px;
          display: flex;
          flex-direction: column;
          gap: 3px;
          font-size: 12px;
        }

        .compact-notice small {
          font-size: 10px;
        }

        .success-notice {
          background: #eaf7ef;
          color: #176c3a;
        }

        .danger-notice {
          background: #fff0f0;
          color: #b02a37;
        }

        .warning-notice {
          background: #fff8e6;
          color: #856404;
        }

        .compact-order-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          padding: 10px 16px;
          background: #fafbfc;
          border-top: 1px solid #edf0f3;
        }

        .compact-order-footer .btn {
          font-size: 11px;
        }

        .expanded-order-details {
          padding: 13px 16px;
          border-top: 1px solid #edf0f3;
          background: #fff;
        }

        .details-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 10px;
        }

        .detail-box {
          padding: 11px;
          border-radius: 8px;
          background: #f7f8fa;
          min-width: 0;
        }

        .detail-box h6 {
          font-size: 12px;
          font-weight: 700;
          margin-bottom: 8px;
        }

        .detail-box p {
          font-size: 11px;
          margin-bottom: 4px;
          overflow-wrap: anywhere;
        }

        .delivery-rating-box {
          margin-top: 11px;
          padding: 11px;
          background: #f7f8fa;
          border-radius: 8px;
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
        }

        .delivery-rating-box strong {
          font-size: 12px;
        }

        .delivery-rating-box small {
          font-size: 10px;
        }

        .delivery-rating-controls {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 10px;
          width: 100%;
          max-width: 420px;
        }

        .delivery-rating-controls textarea {
          width: 100%;
          resize: vertical;
          min-height: 75px;
          font-size: 12px;
        }

        .delivery-rating-controls .btn {
          align-self: flex-start;
        }

        .compact-empty {
          background: #fff;
          border: 1px solid #edf0f3;
          border-radius: 12px;
          padding: 35px 15px;
          text-align: center;
        }

        .compact-empty > i {
          display: block;
          font-size: 42px;
          color: #9ba5b1;
          margin-bottom: 10px;
        }

        .compact-modal-backdrop {
          position: fixed;
          inset: 0;
          z-index: 2000;
          background: rgba(0,0,0,.5);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 15px;
        }

        .compact-modal {
          width: 100%;
          max-width: 440px;
          background: #fff;
          border-radius: 12px;
          overflow: hidden;
          box-shadow: 0 12px 35px rgba(0,0,0,.18);
        }

        .compact-modal-header {
          padding: 13px 16px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid #edf0f3;
        }

        .compact-modal-header h5 {
          font-size: 16px;
          font-weight: 700;
          margin: 0;
        }

        .compact-modal-body {
          padding: 15px 16px;
        }

        .compact-modal-footer {
          padding: 11px 16px;
          display: flex;
          justify-content: flex-end;
          gap: 8px;
          border-top: 1px solid #edf0f3;
        }

        @media (max-width: 576px) {
          .compact-orders {
            padding-left: 10px;
            padding-right: 10px;
          }

          .orders-heading h3 {
            font-size: 21px;
          }

          .compact-order-header {
            padding: 11px;
          }

          .compact-products {
            padding: 0 11px;
          }

          .compact-product-row {
            gap: 8px;
          }

          .compact-product-image {
            width: 45px;
            height: 43px;
          }

          .compact-product-info strong {
            font-size: 12px;
          }

          .compact-product-price {
            font-size: 12px;
          }

          .compact-tracking {
            padding-left: 8px;
            padding-right: 8px;
          }

          .compact-order-footer {
            padding: 9px 10px;
            flex-wrap: wrap;
          }

          .compact-order-footer > div {
            justify-content: flex-end;
          }

          .details-grid {
            grid-template-columns: 1fr;
          }

          .compact-otp,
          .compact-notice,
          .delivery-payment-box,
          .payment-submitted-box {
            margin-left: 10px;
            margin-right: 10px;
          }

          .delivery-rating-box {
            align-items: flex-start;
            flex-direction: column;
          }
        }
      `}</style>
    </div>
  );
}
