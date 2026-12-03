import React, { useMemo } from "react";
import { useSearchParams } from "react-router-dom";

import ProductCard from "../components/ProductCard";
import productsData from "../data/products";

function Products({
  addToCart,
  toggleWishlist,
  isInWishlist,
}) {
  const [searchParams, setSearchParams] =
    useSearchParams();

  const search =
    searchParams.get("search") || "";

  const category =
    searchParams.get("category") || "";

  const minPrice =
    searchParams.get("minPrice") || "";

  const maxPrice =
    searchParams.get("maxPrice") || "";

  const sort =
    searchParams.get("sort") || "latest";

  const allProducts = useMemo(() => {
    const uploaded =
      JSON.parse(
        localStorage.getItem(
          "digitalAssetExchangeProducts"
        )
      ) || [];

    return [...uploaded, ...productsData];
  }, []);

  const filteredProducts = useMemo(() => {
    let result = [...allProducts];

    if (search) {
      const keyword = search.toLowerCase();

      result = result.filter((product) =>
        [
          product.name,
          product.category,
          product.brand,
          product.model,
          product.description,
          product.seller,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(keyword)
      );
    }

    if (category) {
      result = result.filter(
        (product) =>
          product.category?.toLowerCase() ===
          category.toLowerCase()
      );
    }

    if (minPrice) {
      result = result.filter(
        (product) =>
          Number(product.price) >= Number(minPrice)
      );
    }

    if (maxPrice) {
      result = result.filter(
        (product) =>
          Number(product.price) <= Number(maxPrice)
      );
    }

    if (sort === "priceLow") {
      result.sort(
        (a, b) =>
          Number(a.price) - Number(b.price)
      );
    }

    if (sort === "priceHigh") {
      result.sort(
        (a, b) =>
          Number(b.price) - Number(a.price)
      );
    }

    if (sort === "name") {
      result.sort((a, b) =>
        a.name.localeCompare(b.name)
      );
    }

    return result;
  }, [
    allProducts,
    search,
    category,
    minPrice,
    maxPrice,
    sort,
  ]);

  const updateParam = (name, value) => {
    const params = new URLSearchParams(searchParams);

    if (value) {
      params.set(name, value);
    } else {
      params.delete(name);
    }

    setSearchParams(params);
  };

  const clearFilters = () => {
    setSearchParams({});
  };

  return (
    <div className="container py-5">
      <div className="row">
        <div className="col-lg-3">
          <div className="filter-box">
            <h5 className="mb-4">Filters</h5>

            <label className="form-label">
              Search
            </label>

            <input
              className="form-control mb-3"
              value={search}
              onChange={(e) =>
                updateParam(
                  "search",
                  e.target.value
                )
              }
              placeholder="Search..."
            />

            <label className="form-label">
              Category
            </label>

            <select
              className="form-select mb-3"
              value={category}
              onChange={(e) =>
                updateParam(
                  "category",
                  e.target.value
                )
              }
            >
              <option value="">All Categories</option>
              <option value="Mobiles">Mobiles</option>
              <option value="Laptops">Laptops</option>
              <option value="Cameras">Cameras</option>
              <option value="Audio">Audio</option>
              <option value="Gaming">Gaming</option>
              <option value="Accessories">
                Accessories
              </option>
            </select>

            <label className="form-label">
              Minimum Price
            </label>

            <input
              type="number"
              className="form-control mb-3"
              value={minPrice}
              onChange={(e) =>
                updateParam(
                  "minPrice",
                  e.target.value
                )
              }
              placeholder="₹ Minimum"
            />

            <label className="form-label">
              Maximum Price
            </label>

            <input
              type="number"
              className="form-control mb-3"
              value={maxPrice}
              onChange={(e) =>
                updateParam(
                  "maxPrice",
                  e.target.value
                )
              }
              placeholder="₹ Maximum"
            />

            <label className="form-label">
              Sort By
            </label>

            <select
              className="form-select mb-3"
              value={sort}
              onChange={(e) =>
                updateParam(
                  "sort",
                  e.target.value
                )
              }
            >
              <option value="latest">
                Latest
              </option>

              <option value="priceLow">
                Price: Low to High
              </option>

              <option value="priceHigh">
                Price: High to Low
              </option>

              <option value="name">
                Name
              </option>
            </select>

            <button
              className="btn btn-outline-secondary w-100"
              onClick={clearFilters}
            >
              Clear Filters
            </button>
          </div>
        </div>

        <div className="col-lg-9">
          <div className="d-flex justify-content-between align-items-center mb-4">
            <div>
              <h2>Products</h2>
              <p className="text-muted mb-0">
                {filteredProducts.length} products found
              </p>
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="text-center py-5">
              <i className="bi bi-search display-4 text-muted"></i>

              <h4 className="mt-3">
                No products found
              </h4>

              <p className="text-muted">
                Try changing your search or filters.
              </p>
            </div>
          ) : (
            <div className="row g-4">
              {filteredProducts.map((product) => (
                <div
                  className="col-sm-6 col-xl-4"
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
          )}
        </div>
      </div>
    </div>
  );
}

export default Products;