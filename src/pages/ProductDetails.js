
import React, { useEffect, useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
} from "react-router-dom";

import productsData from "../data/products";

const REVIEWS_KEY = "digitalAssetExchangeProductReviews";

const readReviews = () => {
  try {
    const data = JSON.parse(
      localStorage.getItem(REVIEWS_KEY) || "[]"
    );

    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
};

function ProductDetails({
  addToCart,
  toggleWishlist,
  isInWishlist,
}) {
  const { id } = useParams();
  const navigate = useNavigate();

  const [reviews, setReviews] = useState([]);

  useEffect(() => {
    const loadReviews = () => {
      setReviews(
        readReviews().filter(
          (review) =>
            String(review.productId) === String(id)
        )
      );
    };

    loadReviews();

    window.addEventListener(
      "digitalAssetExchangeProductReviewUpdated",
      loadReviews
    );

    window.addEventListener("storage", loadReviews);

    return () => {
      window.removeEventListener(
        "digitalAssetExchangeProductReviewUpdated",
        loadReviews
      );

      window.removeEventListener("storage", loadReviews);
    };
  }, [id]);

  let uploaded = [];

  try {
    const saved = JSON.parse(
      localStorage.getItem(
        "digitalAssetExchangeProducts"
      ) || "[]"
    );

    uploaded = Array.isArray(saved) ? saved : [];
  } catch {
    uploaded = [];
  }

  const products = [
    ...uploaded,
    ...productsData,
  ];

  const product = products.find(
    (item) => String(item.id) === String(id)
  );

  if (!product) {
    return (
      <div className="container py-5 text-center">
        <h2>Product not found</h2>

        <Link
          to="/products"
          className="btn btn-primary mt-3"
        >
          Back to Products
        </Link>
      </div>
    );
  }

  const images =
    product.images?.length > 0
      ? product.images
      : [product.image];

  const loggedIn =
    localStorage.getItem(
      "digitalAssetExchangeLoggedIn"
    ) === "true";

  const role =
    localStorage.getItem(
      "digitalAssetExchangeUserRole"
    ) || "";

  const averageRating =
    reviews.length > 0
      ? reviews.reduce(
          (total, review) =>
            total + Number(review.rating || 0),
          0
        ) / reviews.length
      : Number(product.rating || 0);

  const formatRating = (rating) =>
    Number(rating).toFixed(1);

  const handleChatWithVendor = () => {
    if (!loggedIn) {
      navigate("/login");
      return;
    }

    if (role !== "vendee") {
      alert(
        "Only Vendees can start a chat with a Vendor."
      );
      return;
    }

    const vendorEmail =
      product.vendorEmail ||
      product.sellerEmail ||
      product.vendor ||
      "";

    if (!vendorEmail) {
      alert(
        "Vendor contact information is not available for this product."
      );
      return;
    }

    navigate("/chat", {
      state: {
        product,
        productId: product.id,
        productName: product.name,
        vendorEmail,
      },
    });
  };

  return (
    <div className="container py-5">
      <div className="row g-5">

        {/* PRODUCT IMAGES */}

        <div className="col-lg-6">
          <img
            src={images[0]}
            alt={product.name}
            className="product-detail-image rounded shadow-sm"
          />

          {images.length > 1 && (
            <div className="row g-2 mt-2">
              {images.map((image, index) => (
                <div
                  className="col-3"
                  key={index}
                >
                  <img
                    src={image}
                    alt={`${product.name} ${index + 1}`}
                    className="img-fluid rounded border"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* PRODUCT INFORMATION */}

        <div className="col-lg-6">
          <span className="badge bg-secondary mb-2">
            {product.category}
          </span>

          <h1>{product.name}</h1>

          {/* CUSTOMER RATING */}

          <div className="mb-3">
            <span className="text-warning fs-5">
              ★ {formatRating(averageRating || 0)}
            </span>

            <span className="text-muted ms-2">
              ({reviews.length} customer{" "}
              {reviews.length === 1 ? "review" : "reviews"})
            </span>
          </div>

          <div className="mb-3">
            <span className="display-6 fw-bold">
              ₹
              {Number(
                product.price
              ).toLocaleString("en-IN")}
            </span>

            {product.oldPrice > product.price && (
              <span className="text-muted text-decoration-line-through ms-3">
                ₹
                {Number(
                  product.oldPrice
                ).toLocaleString("en-IN")}
              </span>
            )}
          </div>

          <p className="text-muted">
            {product.description}
          </p>

          {/* PRODUCT DETAILS */}

          <div className="border rounded p-3 mb-4">
            <p className="mb-2">
              <strong>Brand:</strong>{" "}
              {product.brand || "N/A"}
            </p>

            <p className="mb-2">
              <strong>Model:</strong>{" "}
              {product.model || "N/A"}
            </p>

            <p className="mb-2">
              <strong>Purchase Year:</strong>{" "}
              {product.year || "N/A"}
            </p>

            <p className="mb-2">
              <strong>Warranty:</strong>{" "}
              {product.warranty ? "Yes" : "No"}
            </p>

            <p className="mb-0">
              <strong>Seller:</strong>{" "}
              {product.seller || "Seller"}
            </p>
          </div>

          {/* ACTIONS */}

          {product.soldOut ? (
            <div className="alert alert-secondary">
              This product is sold out.
            </div>
          ) : (
            <>
              <div className="d-flex gap-2">
                <button
                  className="btn btn-primary btn-lg"
                  onClick={() => addToCart(product)}
                >
                  <i className="bi bi-cart-plus me-2" />
                  Add to Cart
                </button>

                <button
                  className={`btn btn-lg ${
                    isInWishlist(product.id)
                      ? "btn-danger"
                      : "btn-outline-danger"
                  }`}
                  onClick={() => toggleWishlist(product)}
                >
                  <i
                    className={
                      isInWishlist(product.id)
                        ? "bi bi-heart-fill"
                        : "bi bi-heart"
                    }
                  />
                </button>
              </div>

              {/* CHAT BUTTON */}

              {role === "vendee" && (
                <button
                  type="button"
                  className="btn btn-outline-primary btn-lg w-100 mt-3"
                  onClick={handleChatWithVendor}
                >
                  <i className="bi bi-chat-dots me-2" />
                  Chat with Vendor
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* CUSTOMER REVIEWS */}

      <section className="mt-5">
        <div className="border-top pt-4">
          <h3 className="fw-bold mb-3">
            Customer Reviews
          </h3>

          <div className="card border-0 shadow-sm mb-4">
            <div className="card-body">
              <div className="row align-items-center">
                <div className="col-md-4 text-center">
                  <h1 className="display-4 fw-bold text-warning mb-0">
                    {formatRating(averageRating || 0)}
                  </h1>

                  <div className="text-warning fs-4">
                    {"★".repeat(
                      Math.round(averageRating || 0)
                    )}
                    {"☆".repeat(
                      5 - Math.round(averageRating || 0)
                    )}
                  </div>

                  <p className="text-muted mb-0">
                    Based on {reviews.length} reviews
                  </p>
                </div>

                <div className="col-md-8 mt-3 mt-md-0">
                  <p className="mb-0 text-muted">
                    Customer feedback helps other buyers
                    make better purchasing decisions.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {reviews.length === 0 ? (
            <div className="text-center border rounded-4 p-5">
              <i className="bi bi-chat-square-text display-4 text-muted" />

              <h5 className="mt-3">
                No Reviews Yet
              </h5>

              <p className="text-muted mb-0">
                Be the first customer to review this product
                after receiving it.
              </p>
            </div>
          ) : (
            <div className="d-flex flex-column gap-3">
              {[...reviews]
                .sort(
                  (a, b) =>
                    new Date(b.createdAt || 0) -
                    new Date(a.createdAt || 0)
                )
                .map((review) => (
                  <div
                    className="card border-0 shadow-sm"
                    key={review.id}
                  >
                    <div className="card-body p-4">
                      <div className="d-flex flex-wrap justify-content-between gap-2">
                        <div>
                          <h6 className="fw-bold mb-1">
                            {review.reviewerName || "Customer"}
                          </h6>

                          <div className="text-warning">
                            {"★".repeat(
                              Number(review.rating || 0)
                            )}
                            {"☆".repeat(
                              5 - Number(review.rating || 0)
                            )}
                          </div>
                        </div>

                        <small className="text-muted">
                          {review.createdAt
                            ? new Date(
                                review.createdAt
                              ).toLocaleDateString("en-IN")
                            : ""}
                        </small>
                      </div>

                      <p className="mt-3 mb-0">
                        {review.review}
                      </p>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default ProductDetails;
