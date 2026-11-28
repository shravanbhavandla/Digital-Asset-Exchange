import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const MyProducts = () => {
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const currentUser =
    localStorage.getItem("digitalAssetExchangeCurrentUser") || "";

  const userRole =
    localStorage.getItem("digitalAssetExchangeUserRole") || "";

  const vendorVerified =
    localStorage.getItem("digitalAssetExchangeVendorVerified") === "true";

  const loadProducts = useCallback(() => {
    try {
      const allProducts =
        JSON.parse(
          localStorage.getItem("digitalAssetExchangeProducts")
        ) || [];

      const myProducts = allProducts.filter(
        (product) => product.sellerEmail === currentUser
      );

      setProducts(myProducts);
    } catch (error) {
      console.error("Error loading products:", error);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    loadProducts();

    const handleStorageChange = () => {
      loadProducts();
    };

    window.addEventListener("storage", handleStorageChange);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
    };
  }, [loadProducts]);

  const handleDelete = (productId) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this product?"
    );

    if (!confirmDelete) {
      return;
    }

    try {
      const allProducts =
        JSON.parse(
          localStorage.getItem("digitalAssetExchangeProducts")
        ) || [];

      const updatedProducts = allProducts.filter(
        (product) => product.id !== productId
      );

      localStorage.setItem(
        "digitalAssetExchangeProducts",
        JSON.stringify(updatedProducts)
      );

      setProducts(
        updatedProducts.filter(
          (product) => product.sellerEmail === currentUser
        )
      );

      alert("Product deleted successfully.");
    } catch (error) {
      console.error("Error deleting product:", error);
      alert("Unable to delete product.");
    }
  };

  const handleSoldOut = (productId) => {
    const confirmSold = window.confirm(
      "Do you want to mark this product as sold out?"
    );

    if (!confirmSold) {
      return;
    }

    try {
      const allProducts =
        JSON.parse(
          localStorage.getItem("digitalAssetExchangeProducts")
        ) || [];

      const updatedProducts = allProducts.map((product) => {
        if (product.id === productId) {
          return {
            ...product,
            soldOut: true,
          };
        }

        return product;
      });

      localStorage.setItem(
        "digitalAssetExchangeProducts",
        JSON.stringify(updatedProducts)
      );

      setProducts(
        updatedProducts.filter(
          (product) => product.sellerEmail === currentUser
        )
      );

      alert("Product marked as sold out.");
    } catch (error) {
      console.error("Error updating product:", error);
      alert("Unable to update product.");
    }
  };

  const handleAvailable = (productId) => {
    try {
      const allProducts =
        JSON.parse(
          localStorage.getItem("digitalAssetExchangeProducts")
        ) || [];

      const updatedProducts = allProducts.map((product) => {
        if (product.id === productId) {
          return {
            ...product,
            soldOut: false,
          };
        }

        return product;
      });

      localStorage.setItem(
        "digitalAssetExchangeProducts",
        JSON.stringify(updatedProducts)
      );

      setProducts(
        updatedProducts.filter(
          (product) => product.sellerEmail === currentUser
        )
      );

      alert("Product is available again.");
    } catch (error) {
      console.error("Error updating product:", error);
      alert("Unable to update product.");
    }
  };

  if (!localStorage.getItem("digitalAssetExchangeLoggedIn")) {
    return (
      <div className="container py-5">
        <div className="alert alert-warning text-center">
          <h4>Please login first</h4>

          <button
            className="btn btn-primary mt-2"
            onClick={() => navigate("/login")}
          >
            Login
          </button>
        </div>
      </div>
    );
  }

  if (userRole !== "vendor") {
    return (
      <div className="container py-5">
        <div className="alert alert-danger text-center">
          <h4>Vendor Access Only</h4>
          <p className="mb-3">
            Only vendors can view their uploaded products.
          </p>

          <button
            className="btn btn-primary"
            onClick={() => navigate("/products")}
          >
            Browse Products
          </button>
        </div>
      </div>
    );
  }

  if (!vendorVerified) {
    return (
      <div className="container py-5">
        <div className="alert alert-warning text-center">
          <h4>Vendor Verification Required</h4>

          <p>
            Your vendor account must be verified before managing
            products.
          </p>

          <button
            className="btn btn-primary"
            onClick={() => navigate("/")}
          >
            Go Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-5">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">My Products</h2>

          <p className="text-muted mb-0">
            Manage the products you have uploaded.
          </p>
        </div>

        <button
          className="btn btn-primary"
          onClick={() => navigate("/sell-product")}
        >
          <i className="bi bi-plus-lg me-2"></i>
          Add Product
        </button>
      </div>

      {loading ? (
        <div className="text-center py-5">
          <div
            className="spinner-border text-primary"
            role="status"
          ></div>

          <p className="mt-3 text-muted">
            Loading products...
          </p>
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-5">
          <div className="card border-0 shadow-sm p-5">
            <i
              className="bi bi-box-seam text-muted"
              style={{ fontSize: "60px" }}
            ></i>

            <h4 className="mt-3">
              No Products Uploaded
            </h4>

            <p className="text-muted">
              You haven't uploaded any products yet.
            </p>

            <div>
              <button
                className="btn btn-primary"
                onClick={() => navigate("/sell-product")}
              >
                Upload Your First Product
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="row g-4">
          {products.map((product) => (
            <div
              className="col-lg-4 col-md-6"
              key={product.id}
            >
              <div
                className={`card h-100 border-0 shadow-sm product-card ${
                  product.soldOut ? "opacity-75" : ""
                }`}
              >
                <div className="position-relative">
                  <img
                    src={
                      product.image ||
                      (product.images && product.images[0]) ||
                      "https://via.placeholder.com/500x350?text=No+Image"
                    }
                    alt={product.name}
                    className="card-img-top product-img"
                  />

                  {product.soldOut && (
                    <div
                      className="position-absolute top-50 start-50 translate-middle"
                      style={{
                        background: "rgba(0,0,0,0.75)",
                        color: "#fff",
                        padding: "10px 20px",
                        borderRadius: "8px",
                        fontWeight: "bold",
                      }}
                    >
                      SOLD OUT
                    </div>
                  )}
                </div>

                <div className="card-body">
                  <div className="d-flex justify-content-between align-items-start">
                    <h5 className="card-title fw-bold">
                      {product.name}
                    </h5>

                    {product.soldOut ? (
                      <span className="badge bg-secondary">
                        Sold Out
                      </span>
                    ) : (
                      <span className="badge bg-success">
                        Available
                      </span>
                    )}
                  </div>

                  <p className="text-muted mb-2">
                    {product.category}
                  </p>

                  {product.brand && (
                    <p className="mb-1">
                      <strong>Brand:</strong>{" "}
                      {product.brand}
                    </p>
                  )}

                  {product.year && (
                    <p className="mb-1">
                      <strong>Year:</strong>{" "}
                      {product.year}
                    </p>
                  )}

                  <div className="mt-3">
                    <span className="fs-4 fw-bold text-primary">
                      ₹{Number(product.price || 0).toLocaleString("en-IN")}
                    </span>

                    {product.oldPrice > 0 && (
                      <span className="text-muted text-decoration-line-through ms-2">
                        ₹
                        {Number(
                          product.oldPrice
                        ).toLocaleString("en-IN")}
                      </span>
                    )}
                  </div>
                </div>

                <div className="card-footer bg-white border-0 pb-3">
                  <div className="d-grid gap-2">
                    {!product.soldOut ? (
                      <button
                        className="btn btn-warning"
                        onClick={() =>
                          handleSoldOut(product.id)
                        }
                      >
                        <i className="bi bi-check-circle me-2"></i>
                        Mark Sold Out
                      </button>
                    ) : (
                      <button
                        className="btn btn-success"
                        onClick={() =>
                          handleAvailable(product.id)
                        }
                      >
                        <i className="bi bi-arrow-repeat me-2"></i>
                        Mark Available
                      </button>
                    )}

                    <button
                      className="btn btn-outline-danger"
                      onClick={() =>
                        handleDelete(product.id)
                      }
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
    </div>
  );
};

export default MyProducts;