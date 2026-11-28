import React from "react";
import { Link } from "react-router-dom";

function ProductCard({
  product,
  addToCart,
  toggleWishlist,
  isInWishlist,
}) {
  return (
    <div className="card product-card h-100">
      <div className="position-relative">
        <img
          src={
            product.image ||
            product.images?.[0] ||
            "https://via.placeholder.com/600x400"
          }
          className={`card-img-top product-img ${
            product.soldOut ? "sold-product-image" : ""
          }`}
          alt={product.name}
        />

        {product.soldOut && (
          <div className="sold-overlay">
            <span>Sold Out</span>
          </div>
        )}

        <button
          className={`wishlist-button ${
            isInWishlist(product.id)
              ? "text-danger"
              : "text-dark"
          }`}
          onClick={() => toggleWishlist(product)}
        >
          <i
            className={
              isInWishlist(product.id)
                ? "bi bi-heart-fill"
                : "bi bi-heart"
            }
          ></i>
        </button>
      </div>

      <div className="card-body">
        <small className="text-muted">
          {product.category}
        </small>

        <h5 className="card-title mt-1">
          {product.name}
        </h5>

        <p className="mb-2">
          <span className="text-warning">
            ★ {product.rating || 4.5}
          </span>
        </p>

        <div className="mb-2">
          <span className="fw-bold fs-5">
            ₹{Number(product.price).toLocaleString("en-IN")}
          </span>

          {product.oldPrice > product.price && (
            <span className="text-muted text-decoration-line-through ms-2">
              ₹{Number(product.oldPrice).toLocaleString("en-IN")}
            </span>
          )}
        </div>

        <small className="text-muted d-block mb-3">
          Seller: {product.seller || "Seller"}
        </small>

        <div className="d-flex gap-2">
          <Link
            to={`/product/${product.id}`}
            className="btn btn-outline-dark flex-grow-1"
          >
            View
          </Link>

          <button
            className="btn btn-primary"
            disabled={product.soldOut}
            onClick={() => addToCart(product)}
          >
            <i className="bi bi-cart-plus"></i>
          </button>
        </div>
      </div>
    </div>
  );
}

export default ProductCard;