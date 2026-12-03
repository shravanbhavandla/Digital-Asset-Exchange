import React from "react";
import { Link } from "react-router-dom";

function Footer() {
  return (
    <footer className="bg-dark text-white mt-5">
      <div className="container py-5">
        <div className="row">
          <div className="col-md-5">
            <h4>Digital Asset Exchange</h4>
            <p className="text-light opacity-75">
              A marketplace for buying and selling digital
              and electronic assets.
            </p>
          </div>

          <div className="col-md-3">
            <h6>Quick Links</h6>

            <ul className="list-unstyled">
              <li>
                <Link
                  to="/"
                  className="text-white text-decoration-none"
                >
                  Home
                </Link>
              </li>

              <li>
                <Link
                  to="/products"
                  className="text-white text-decoration-none"
                >
                  Products
                </Link>
              </li>

              <li>
                <Link
                  to="/orders"
                  className="text-white text-decoration-none"
                >
                  My Orders
                </Link>
              </li>
            </ul>
          </div>

          <div className="col-md-4">
            <h6>Contact</h6>
            <p className="mb-1">Email: support@example.com</p>
            <p>Phone: +91 9908993578</p>
          </div>
        </div>

        <hr />

        <p className="text-center mb-0">
          © {new Date().getFullYear()} Digital Asset Exchange
        </p>
      </div>
    </footer>
  );
}

export default Footer;