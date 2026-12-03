import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import ProductCard from "../components/ProductCard";
import productsData from "../data/products";

function getAllProducts() {
  const uploaded =
    JSON.parse(
      localStorage.getItem(
        "digitalAssetExchangeProducts"
      )
    ) || [];

  return [...uploaded, ...productsData];
}

function Home({
  addToCart,
  toggleWishlist,
  isInWishlist,
}) {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");

  const products = getAllProducts();

  const handleSearch = (e) => {
    e.preventDefault();

    if (search.trim()) {
      navigate(
        `/products?search=${encodeURIComponent(
          search.trim()
        )}`
      );
    } else {
      navigate("/products");
    }
  };

  const categories = [
    {
      name: "Mobiles",
      icon: "bi-phone",
    },
    {
      name: "Laptops",
      icon: "bi-laptop",
    },
    {
      name: "Cameras",
      icon: "bi-camera",
    },
    {
      name: "Audio",
      icon: "bi-headphones",
    },
    {
      name: "Gaming",
      icon: "bi-controller",
    },
    {
      name: "Accessories",
      icon: "bi-keyboard",
    },
  ];

  return (
    <>
      <section className="hero-section">
        <div className="container text-center">
          <h1>Buy & Sell Digital Assets</h1>

          <p>
            Find quality electronics and digital assets
            from trusted sellers.
          </p>

          <form
            className="hero-search mx-auto"
            onSubmit={handleSearch}
          >
            <input
              type="text"
              className="form-control form-control-lg"
              placeholder="Search mobiles, laptops, cameras..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <button className="btn btn-dark btn-lg">
              Search
            </button>
          </form>

          <div className="mt-4">
            <Link
              to="/products"
              className="btn btn-primary btn-lg"
            >
              Explore Products
            </Link>
          </div>
        </div>
      </section>

      <section className="container py-5">
        <div className="text-center mb-4">
          <h2>Categories</h2>
          <p className="text-muted">
            Browse products by category
          </p>
        </div>

        <div className="row g-4">
          {categories.map((category) => (
            <div
              className="col-6 col-md-4 col-lg-2"
              key={category.name}
            >
              <Link
                to={`/products?category=${encodeURIComponent(
                  category.name
                )}`}
                className="text-decoration-none"
              >
                <div className="category-card text-center">
                  <i
                    className={`bi ${category.icon} category-icon`}
                  ></i>

                  <h6>{category.name}</h6>
                </div>
              </Link>
            </div>
          ))}
        </div>
      </section>

      <section className="container pb-5">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <div>
            <h2>Featured Products</h2>
            <p className="text-muted mb-0">
              Explore our latest products
            </p>
          </div>

          <Link
            to="/products"
            className="btn btn-outline-primary"
          >
            View All
          </Link>
        </div>

        <div className="row g-4">
          {products.slice(0, 8).map((product) => (
            <div
              className="col-sm-6 col-lg-3"
              key={product.id}
            >
              <ProductCard
                product={product}
                addToCart={addToCart}
                toggleWishlist={toggleWishlist}
                isInWishlist={isInWishlist}
              />
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

export default Home;