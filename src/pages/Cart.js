import React from "react";
import {
  Link,
  useNavigate,
} from "react-router-dom";

function Cart({
  cart,
  removeFromCart,
  updateCartQuantity,
}) {
  const navigate = useNavigate();

  const total = cart.reduce(
    (sum, item) =>
      sum +
      Number(item.price) *
        (item.quantity || 1),
    0
  );

  if (cart.length === 0) {
    return (
      <div className="container py-5 text-center">
        <i className="bi bi-cart-x display-3 text-muted"></i>

        <h2 className="mt-3">
          Your cart is empty
        </h2>

        <Link
          to="/products"
          className="btn btn-primary mt-3"
        >
          Browse Products
        </Link>
      </div>
    );
  }

  return (
    <div className="container py-5">
      <h2 className="mb-4">Shopping Cart</h2>

      <div className="row g-4">

        {/* CART ITEMS */}
        <div className="col-lg-8">

          {cart.map((item) => {

            /*
             * Get the available stock.
             *
             * If the product has stock information,
             * use that value.
             *
             * If old products do not have stock,
             * assume 1 unit so existing products
             * continue to work.
             */
            const availableStock =
              Number(item.stock) > 0
                ? Number(item.stock)
                : 1;

            const currentQuantity =
              Number(item.quantity) || 1;

            const maximumReached =
              currentQuantity >=
              availableStock;

            return (
              <div
                className="card mb-3"
                key={item.id}
              >
                <div className="card-body">

                  <div className="row align-items-center">

                    {/* PRODUCT IMAGE */}
                    <div className="col-md-2">
                      <img
                        src={
                          item.image ||
                          item.images?.[0]
                        }
                        alt={item.name}
                        className="img-fluid rounded"
                      />
                    </div>

                    {/* PRODUCT DETAILS */}
                    <div className="col-md-4">

                      <h5>{item.name}</h5>

                      <small className="text-muted">
                        {item.seller}
                      </small>

                      {/* STOCK INFORMATION */}
                      <div className="mt-2">

                        {availableStock === 1 ? (
                          <span className="badge bg-warning text-dark">
                            Only 1 unit available
                          </span>
                        ) : (
                          <span className="badge bg-info text-dark">
                            {availableStock} units available
                          </span>
                        )}

                      </div>

                      {/* MAXIMUM QUANTITY MESSAGE */}
                      {maximumReached && (
                        <small className="text-danger d-block mt-2">
                          Maximum available quantity reached.
                        </small>
                      )}

                    </div>

                    {/* QUANTITY */}
                    <div className="col-md-3">

                      <div className="input-group">

                        {/* MINUS */}
                        <button
                          type="button"
                          className="btn btn-outline-secondary"
                          disabled={
                            currentQuantity <= 1
                          }
                          onClick={() =>
                            updateCartQuantity(
                              item.id,
                              Math.max(
                                1,
                                currentQuantity - 1
                              )
                            )
                          }
                        >
                          -
                        </button>

                        {/* CURRENT QUANTITY */}
                        <input
                          type="text"
                          className="form-control text-center"
                          value={currentQuantity}
                          readOnly
                        />

                        {/* PLUS */}
                        <button
                          type="button"
                          className="btn btn-outline-secondary"
                          disabled={
                            maximumReached
                          }
                          onClick={() => {

                            if (
                              currentQuantity >=
                              availableStock
                            ) {
                              alert(
                                `Only ${availableStock} ${
                                  availableStock === 1
                                    ? "unit is"
                                    : "units are"
                                } available for "${item.name}".`
                              );

                              return;
                            }

                            updateCartQuantity(
                              item.id,
                              currentQuantity + 1
                            );
                          }}
                        >
                          +
                        </button>

                      </div>

                    </div>

                    {/* PRICE */}
                    <div className="col-md-2 text-end">

                      <strong>
                        ₹
                        {(
                          Number(item.price) *
                          currentQuantity
                        ).toLocaleString(
                          "en-IN"
                        )}
                      </strong>

                    </div>

                    {/* REMOVE */}
                    <div className="col-md-1 text-end">

                      <button
                        type="button"
                        className="btn btn-link text-danger"
                        onClick={() =>
                          removeFromCart(item.id)
                        }
                      >
                        <i className="bi bi-trash"></i>
                      </button>

                    </div>

                  </div>

                </div>
              </div>
            );
          })}

        </div>

        {/* ORDER SUMMARY */}
        <div className="col-lg-4">

          <div className="card shadow-sm">

            <div className="card-body">

              <h4>Order Summary</h4>

              <hr />

              <div className="d-flex justify-content-between">

                <span>Total</span>

                <strong>
                  ₹
                  {total.toLocaleString(
                    "en-IN"
                  )}
                </strong>

              </div>

              <button
                type="button"
                className="btn btn-primary w-100 mt-4"
                onClick={() =>
                  navigate("/checkout")
                }
              >
                Proceed to Checkout
              </button>

            </div>

          </div>

        </div>

      </div>

    </div>
  );
}

export default Cart;  