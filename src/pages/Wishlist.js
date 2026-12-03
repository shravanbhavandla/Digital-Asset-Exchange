import React from "react";
import { Link } from "react-router-dom";

function Wishlist({
  wishlist,
  addToCart,
  toggleWishlist,
}) {
  return (
    <div className="container py-5">
      <h2 className="mb-4">My Wishlist</h2>

      {wishlist.length === 0 ? (
        <div className="text-center py-5">
          <i className="bi bi-heart display-3 text-muted"></i>

          <h4 className="mt-3">
            Your wishlist is empty
          </h4>

          <Link
            to="/products"
            className="btn btn-primary mt-3"
          >
            Browse Products
          </Link>
        </div>
      ) : (
        <div className="row g-4">
          {wishlist.map((product) => (
            <div
              className="col-md-6 col-lg-4"
              key={product.id}
            >
              <div className="card h-100">
                <img
                  src={
                    product.image ||
                    product.images?.[0]
                  }
                  className="card-img-top product-img"
                  alt={product.name}
                />

                <div className="card-body">
                  <h5>{product.name}</h5>

                  <p>
                    ₹
                    {Number(
                      product.price
                    ).toLocaleString("en-IN")}
                  </p>

                  <div className="d-flex gap-2">
                    <button
                      className="btn btn-primary flex-grow-1"
                      disabled={product.soldOut}
                      onClick={() =>
                        addToCart(product)
                      }
                    >
                      Add to Cart
                    </button>

                    <button
                      className="btn btn-outline-danger"
                      onClick={() =>
                        toggleWishlist(product)
                      }
                    >
                      <i className="bi bi-heart-fill"></i>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Wishlist;