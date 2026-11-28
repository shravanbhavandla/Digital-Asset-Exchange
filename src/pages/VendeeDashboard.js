
import React, {
  useCallback,
  useEffect,
  useState,
} from "react";

import { Link, useNavigate } from "react-router-dom";

const ORDERS_KEY = "digitalAssetExchangeOrders";
const PRODUCTS_KEY = "digitalAssetExchangeProducts";
const WISHLIST_KEY = "digitalAssetExchangeWishlist";
const CART_KEY = "digitalAssetExchangeCart";
const PRODUCT_REVIEWS_KEY = "digitalAssetExchangeProductReviews";
const DELIVERY_RATINGS_KEY = "digitalAssetExchangeDeliveryRatings";

const readArray = (key) => {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
};

const getOrderId = (order) =>
  String(order.id || order.orderId || "");

const getOrderStatus = (order) =>
  String(order.status || order.orderStatus || "Placed");

const getOrderItems = (order) => {
  const items = order.items || order.products || [];
  return Array.isArray(items) ? items : [];
};

const getProductId = (item) =>
  String(item.productId || item.id || item._id || "");

const getProductName = (item) =>
  item.name || item.productName || "Product";

const getBuyerEmail = (order) =>
  String(
    order.buyerEmail ||
      order.userEmail ||
      order.email ||
      order.customer?.email ||
      order.address?.email ||
      ""
  )
    .trim()
    .toLowerCase();

const getDeliveryPerson = (order) =>
  String(
    order.deliveredBy ||
      order.deliveryProof?.uploadedBy ||
      ""
  ).trim();

const getDeliveryPersonName = (order) =>
  String(
    order.deliveryPersonName ||
      order.deliveryProof?.uploadedByName ||
      getDeliveryPerson(order) ||
      "Delivery Partner"
  );

function VendeeDashboard() {
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);

  const [deliveryRatings, setDeliveryRatings] = useState({});
  const [productRatings, setProductRatings] = useState({});
  const [productReviewTexts, setProductReviewTexts] = useState({});
  const [submitting, setSubmitting] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const userEmail = (
    localStorage.getItem("digitalAssetExchangeCurrentUser") || ""
  )
    .trim()
    .toLowerCase();

  const userName =
    localStorage.getItem("digitalAssetExchangeUserName") || "Vendee";

  const userRole =
    localStorage.getItem("digitalAssetExchangeUserRole") || "";

  const loadData = useCallback(() => {
    try {
      const allProducts = readArray(PRODUCTS_KEY);
      const allOrders = readArray(ORDERS_KEY);
      const savedWishlist = readArray(WISHLIST_KEY);
      const savedCart = readArray(CART_KEY);

      const availableProducts = allProducts.filter(
        (product) => product.soldOut !== true
      );

      const userOrders = allOrders
        .filter((order) => getBuyerEmail(order) === userEmail)
        .sort(
          (a, b) =>
            new Date(b.createdAt || b.date || 0) -
            new Date(a.createdAt || a.date || 0)
        );

      setProducts(availableProducts);
      setOrders(userOrders);
      setWishlist(savedWishlist);
      setCart(savedCart);

    } catch (err) {
      console.error("Error loading vendee data:", err);
    } finally {
      setLoading(false);
    }
  }, [userEmail]);

  useEffect(() => {
    if (
      localStorage.getItem("digitalAssetExchangeLoggedIn") !== "true" ||
      userRole !== "vendee"
    ) {
      navigate("/login");
      return;
    }

    loadData();

    const refresh = () => loadData();

    window.addEventListener("storage", refresh);
    window.addEventListener("digitalAssetExchangeOrderUpdated", refresh);
    window.addEventListener("digitalAssetExchangeProductUpdated", refresh);

    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener(
        "digitalAssetExchangeOrderUpdated",
        refresh
      );
      window.removeEventListener(
        "digitalAssetExchangeProductUpdated",
        refresh
      );
    };
  }, [userRole, navigate, loadData]);

  const productReviews = readArray(PRODUCT_REVIEWS_KEY);
  const savedDeliveryRatings = readArray(DELIVERY_RATINGS_KEY);

  const hasDeliveryRating = (orderId) =>
    savedDeliveryRatings.some(
      (rating) =>
        String(rating.orderId) === String(orderId) &&
        String(rating.reviewerEmail).toLowerCase() === userEmail
    );

  const hasProductReview = (orderId, productId) =>
    productReviews.some(
      (review) =>
        String(review.orderId) === String(orderId) &&
        String(review.productId) === String(productId) &&
        String(review.reviewerEmail).toLowerCase() === userEmail
    );

  const updateDeliveryRating = (orderId, rating) => {
    setDeliveryRatings((prev) => ({
      ...prev,
      [orderId]: rating,
    }));
  };

  const updateProductRating = (key, rating) => {
    setProductRatings((prev) => ({
      ...prev,
      [key]: rating,
    }));
  };

  const updateProductReviewText = (key, value) => {
    setProductReviewTexts((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const submitDeliveryRating = (order) => {
    setMessage("");
    setError("");

    const orderId = getOrderId(order);
    const rating = Number(deliveryRatings[orderId] || 0);

    if (getOrderStatus(order) !== "Delivered") {
      setError("You can rate the delivery partner only after delivery.");
      return;
    }

    if (!rating || rating < 1 || rating > 5) {
      setError("Please select a delivery rating.");
      return;
    }

    if (hasDeliveryRating(orderId)) {
      setError("You have already rated the delivery partner for this order.");
      return;
    }

    const deliveryPerson = getDeliveryPerson(order);

    const newRating = {
      id: `DR${Date.now()}`,
      orderId,
      reviewerEmail: userEmail,
      reviewerName: userName,
      deliveryPerson,
      deliveryPersonName: getDeliveryPersonName(order),
      rating,
      createdAt: new Date().toISOString(),
    };

    const latestRatings = readArray(DELIVERY_RATINGS_KEY);

    latestRatings.push(newRating);

    localStorage.setItem(
      DELIVERY_RATINGS_KEY,
      JSON.stringify(latestRatings)
    );

    setDeliveryRatings((prev) => ({
      ...prev,
      [orderId]: "",
    }));

    setMessage("Thank you! Your delivery partner rating has been submitted.");
    window.dispatchEvent(new Event("digitalAssetExchangeDeliveryRatingUpdated"));
  };

  const submitProductReview = (order, item) => {
    setMessage("");
    setError("");

    const orderId = getOrderId(order);
    const productId = getProductId(item);
    const key = `${orderId}_${productId}`;

    const rating = Number(productRatings[key] || 0);
    const reviewText = String(
      productReviewTexts[key] || ""
    ).trim();

    if (getOrderStatus(order) !== "Delivered") {
      setError("You can review a product only after delivery.");
      return;
    }

    if (!productId) {
      setError("Unable to identify this product.");
      return;
    }

    if (!rating || rating < 1 || rating > 5) {
      setError(`Please select a rating for ${getProductName(item)}.`);
      return;
    }

    if (reviewText.length < 5) {
      setError("Please write a review with at least 5 characters.");
      return;
    }

    if (hasProductReview(orderId, productId)) {
      setError("You have already reviewed this product in this order.");
      return;
    }

    const newReview = {
      id: `PR${Date.now()}`,
      orderId,
      productId,
      productName: getProductName(item),
      reviewerEmail: userEmail,
      reviewerName: userName,
      rating,
      review: reviewText,
      createdAt: new Date().toISOString(),
    };

    const latestReviews = readArray(PRODUCT_REVIEWS_KEY);

    latestReviews.push(newReview);

    localStorage.setItem(
      PRODUCT_REVIEWS_KEY,
      JSON.stringify(latestReviews)
    );

    setProductRatings((prev) => ({
      ...prev,
      [key]: "",
    }));

    setProductReviewTexts((prev) => ({
      ...prev,
      [key]: "",
    }));

    setMessage(`Your review for ${getProductName(item)} has been submitted.`);

    window.dispatchEvent(new Event("digitalAssetExchangeProductReviewUpdated"));
  };

  const totalProducts = products.length;
  const totalOrders = orders.length;
  const wishlistCount = wishlist.length;
  const cartCount = cart.length;

  const totalSpent = orders.reduce((total, order) => {
    if (order.total !== undefined) {
      return total + Number(order.total || 0);
    }

    const items = getOrderItems(order);

    const orderTotal = items.reduce(
      (sum, item) =>
        sum +
        Number(item.price || 0) *
          Number(item.quantity || 1),
      0
    );

    return total + orderTotal;
  }, 0);

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-primary" role="status" />
        <p className="mt-3">Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="container py-5">
      {/* HEADER */}
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
        <div>
          <h2 className="fw-bold mb-1">Vendee Dashboard</h2>
          <p className="text-muted mb-0">Welcome, {userName}</p>
        </div>

        <Link to="/products" className="btn btn-primary">
          <i className="bi bi-shop me-2" />
          Browse Products
        </Link>
      </div>

      {message && (
        <div className="alert alert-success alert-dismissible fade show">
          {message}
          <button
            type="button"
            className="btn-close"
            onClick={() => setMessage("")}
          />
        </div>
      )}

      {error && (
        <div className="alert alert-danger alert-dismissible fade show">
          {error}
          <button
            type="button"
            className="btn-close"
            onClick={() => setError("")}
          />
        </div>
      )}

      {/* STATISTICS */}
      <div className="row g-4 mb-5">
        {[
          {
            label: "Available Products",
            value: totalProducts,
            icon: "bi-shop",
            color: "text-primary",
          },
          {
            label: "My Orders",
            value: totalOrders,
            icon: "bi-bag-check",
            color: "text-success",
          },
          {
            label: "Wishlist",
            value: wishlistCount,
            icon: "bi-heart",
            color: "text-danger",
          },
          {
            label: "Cart Items",
            value: cartCount,
            icon: "bi-cart",
            color: "text-warning",
          },
        ].map((item) => (
          <div className="col-md-6 col-lg-3" key={item.label}>
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body">
                <div className="d-flex justify-content-between">
                  <div>
                    <p className="text-muted mb-1">{item.label}</p>
                    <h3 className="fw-bold mb-0">{item.value}</h3>
                  </div>
                  <div className={`fs-2 ${item.color}`}>
                    <i className={`bi ${item.icon}`} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* TOTAL SPENDING */}
      <div className="card border-0 shadow-sm mb-5">
        <div className="card-body p-4">
          <div className="row align-items-center">
            <div className="col-md-8">
              <h5 className="fw-bold">Total Spending</h5>
              <p className="text-muted mb-0">
                Total amount spent on your orders.
              </p>
            </div>
            <div className="col-md-4 text-md-end mt-3 mt-md-0">
              <h2 className="fw-bold text-primary mb-0">
                ₹{totalSpent.toLocaleString("en-IN")}
              </h2>
            </div>
          </div>
        </div>
      </div>

      {/* QUICK ACTIONS */}
      <div className="mb-5">
        <h4 className="fw-bold mb-3">Quick Actions</h4>

        <div className="row g-3">
          {[
            {
              to: "/products",
              icon: "bi-search",
              color: "text-primary",
              label: "Browse Products",
            },
            {
              to: "/wishlist",
              icon: "bi-heart",
              color: "text-danger",
              label: "My Wishlist",
            },
            {
              to: "/cart",
              icon: "bi-cart",
              color: "text-warning",
              label: "My Cart",
            },
            {
              to: "/orders",
              icon: "bi-box-seam",
              color: "text-success",
              label: "My Orders",
            },
          ].map((action) => (
            <div className="col-md-3" key={action.to}>
              <Link to={action.to} className="text-decoration-none">
                <div className="card border-0 shadow-sm text-center h-100">
                  <div className="card-body py-4">
                    <i className={`bi ${action.icon} fs-2 ${action.color}`} />
                    <h6 className="mt-3 mb-0">{action.label}</h6>
                  </div>
                </div>
              </Link>
            </div>
          ))}
        </div>
      </div>

      {/* AVAILABLE PRODUCTS */}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h4 className="fw-bold mb-0">Products You May Like</h4>
        <Link to="/products" className="btn btn-outline-primary btn-sm">
          View All
        </Link>
      </div>

      {products.length === 0 ? (
        <div className="card border-0 shadow-sm mb-5">
          <div className="card-body text-center py-5">
            <i className="bi bi-box display-4 text-muted" />
            <h5 className="mt-3">No Products Available</h5>
            <p className="text-muted">
              There are currently no products available for purchase.
            </p>
          </div>
        </div>
      ) : (
        <div className="row g-4 mb-5">
          {products.slice(0, 8).map((product) => (
            <div className="col-md-6 col-lg-3" key={product.id}>
              <div className="card border-0 shadow-sm h-100">
                <div style={{ height: "200px" }}>
                  {product.image ? (
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-100 h-100 rounded-top"
                      style={{ objectFit: "cover" }}
                    />
                  ) : (
                    <div className="bg-light w-100 h-100 d-flex align-items-center justify-content-center rounded-top">
                      <i className="bi bi-image fs-1 text-muted" />
                    </div>
                  )}
                </div>

                <div className="card-body">
                  <h6 className="fw-bold">{product.name}</h6>
                  <p className="small text-muted mb-2">
                    {product.category || "Electronics"}
                  </p>
                  <h5 className="text-primary fw-bold">
                    ₹{Number(product.price || 0).toLocaleString("en-IN")}
                  </h5>

                  <Link
                    to={`/products/${product.id}`}
                    className="btn btn-primary btn-sm w-100 mt-2"
                  >
                    <i className="bi bi-eye me-2" />
                    View Product
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* RECENT ORDERS */}
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h4 className="fw-bold mb-0">Recent Orders</h4>
        <Link to="/orders" className="btn btn-outline-dark btn-sm">
          View All Orders
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="card border-0 shadow-sm">
          <div className="card-body text-center py-5">
            <i className="bi bi-bag display-5 text-muted" />
            <h5 className="mt-3">No Orders Yet</h5>
            <p className="text-muted mb-0">
              Your purchased products will appear here.
            </p>
          </div>
        </div>
      ) : (
        <div className="d-flex flex-column gap-4">
          {orders.slice(0, 10).map((order, index) => {
            const orderId = getOrderId(order) || String(index + 1);
            const status = getOrderStatus(order);
            const delivered = status === "Delivered";
            const items = getOrderItems(order);

            let amount = Number(order.total || 0);

            if (!amount) {
              amount = items.reduce(
                (sum, item) =>
                  sum +
                  Number(item.price || 0) *
                    Number(item.quantity || 1),
                0
              );
            }

            const alreadyRatedDelivery = hasDeliveryRating(orderId);
            const deliveryPerson = getDeliveryPerson(order);

            return (
              <section
                className="card border-0 shadow-sm"
                key={orderId}
              >
                <div className="card-body p-4">
                  <div className="d-flex flex-wrap justify-content-between gap-3 mb-3">
                    <div>
                      <h5 className="fw-bold mb-1">
                        Order #{orderId}
                      </h5>
                      <small className="text-muted">
                        {order.date ||
                          (order.createdAt
                            ? new Date(order.createdAt).toLocaleDateString("en-IN")
                            : "Date unavailable")}
                      </small>
                    </div>

                    <div className="text-md-end">
                      <span
                        className={`badge ${
                          delivered
                            ? "bg-success"
                            : status === "Out for Delivery"
                            ? "bg-warning text-dark"
                            : "bg-primary"
                        }`}
                      >
                        {status}
                      </span>
                      <h5 className="fw-bold mt-2 mb-0">
                        ₹{amount.toLocaleString("en-IN")}
                      </h5>
                    </div>
                  </div>

                  <div className="row g-2 small text-muted mb-3">
                    <div className="col-md-6">
                      Payment:{" "}
                      {order.paymentMethod || order.payment || "N/A"}
                    </div>
                    <div className="col-md-6">
                      Payment status: {order.paymentStatus || "N/A"}
                    </div>
                  </div>

                  {/* ORDER PRODUCTS */}
                  {items.length > 0 && (
                    <div className="border rounded-3 p-3 mb-3">
                      <h6 className="fw-bold mb-3">Ordered Products</h6>

                      {items.map((item, itemIndex) => {
                        const productId = getProductId(item);
                        const reviewKey = `${orderId}_${productId}`;
                        const reviewed = hasProductReview(
                          orderId,
                          productId
                        );

                        return (
                          <div
                            className="border-bottom pb-3 mb-3"
                            key={`${productId}_${itemIndex}`}
                          >
                            <div className="d-flex flex-wrap justify-content-between gap-2">
                              <div>
                                <strong>{getProductName(item)}</strong>
                                <div className="small text-muted">
                                  Quantity: {item.quantity || 1}
                                  {" · "}
                                  ₹{Number(item.price || 0).toLocaleString("en-IN")}
                                </div>
                              </div>

                              {productId && (
                                <Link
                                  to={`/products/${productId}`}
                                  className="btn btn-outline-primary btn-sm align-self-start"
                                >
                                  View Product
                                </Link>
                              )}
                            </div>

                            {delivered && (
                              <div className="mt-3">
                                {reviewed ? (
                                  <div className="text-success small">
                                    <i className="bi bi-check-circle-fill me-2" />
                                    You have reviewed this product.
                                  </div>
                                ) : (
                                  <div className="bg-light rounded-3 p-3">
                                    <h6 className="fw-semibold">
                                      Review this product
                                    </h6>

                                    <div className="d-flex gap-1 mb-2">
                                      {[1, 2, 3, 4, 5].map((star) => (
                                        <button
                                          key={star}
                                          type="button"
                                          className="btn p-0 border-0"
                                          aria-label={`Rate ${star} stars`}
                                          onClick={() =>
                                            updateProductRating(
                                              reviewKey,
                                              star
                                            )
                                          }
                                        >
                                          <i
                                            className={`bi ${
                                              star <=
                                              Number(productRatings[reviewKey] || 0)
                                                ? "bi-star-fill text-warning"
                                                : "bi-star text-secondary"
                                            } fs-4`}
                                          />
                                        </button>
                                      ))}
                                    </div>

                                    <textarea
                                      className="form-control mb-2"
                                      rows="2"
                                      placeholder="Write your product review..."
                                      value={
                                        productReviewTexts[reviewKey] || ""
                                      }
                                      onChange={(e) =>
                                        updateProductReviewText(
                                          reviewKey,
                                          e.target.value
                                        )
                                      }
                                    />

                                    <button
                                      type="button"
                                      className="btn btn-primary btn-sm"
                                      disabled={submitting === reviewKey}
                                      onClick={() => {
                                        setSubmitting(reviewKey);
                                        try {
                                          submitProductReview(order, item);
                                        } finally {
                                          setSubmitting("");
                                        }
                                      }}
                                    >
                                      Submit Review
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* DELIVERY PARTNER RATING */}
                  {delivered && (
                    <div className="border rounded-3 p-3">
                      <h6 className="fw-bold mb-2">
                        <i className="bi bi-truck me-2" />
                        Delivery Partner Feedback
                      </h6>

                      <p className="small text-muted mb-2">
                        Delivery partner:{" "}
                        {getDeliveryPersonName(order)}
                      </p>

                      {alreadyRatedDelivery ? (
                        <div className="text-success small">
                          <i className="bi bi-check-circle-fill me-2" />
                          You have already rated this delivery partner.
                        </div>
                      ) : (
                        <>
                          <p className="small text-muted">
                            How was your delivery experience?
                          </p>

                          <div className="d-flex gap-1 mb-3">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                type="button"
                                className="btn p-0 border-0"
                                aria-label={`Rate delivery ${star} stars`}
                                onClick={() =>
                                  updateDeliveryRating(orderId, star)
                                }
                              >
                                <i
                                  className={`bi ${
                                    star <=
                                    Number(deliveryRatings[orderId] || 0)
                                      ? "bi-star-fill text-warning"
                                      : "bi-star text-secondary"
                                  } fs-4`}
                                />
                              </button>
                            ))}
                          </div>

                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            onClick={() => submitDeliveryRating(order)}
                          >
                            Submit Delivery Rating
                          </button>
                        </>
                      )}

                      {!deliveryPerson && (
                        <p className="small text-muted mt-2 mb-0">
                          Note: The delivery partner's account identifier
                          was not included in this order record.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <div className="alert alert-info mt-4 small">
        Ratings and reviews are stored in this browser's localStorage for
        this demo. A production application should save them through a
        backend and verify that the customer actually purchased and
        received the product.
      </div>
    </div>
  );
}

export default VendeeDashboard;
