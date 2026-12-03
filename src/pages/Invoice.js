import React, { useEffect, useMemo, useState } from "react";

import {
  Link,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";

/*
  INVOICE PAGE

  -------------------------------------------------------

  Vendee:
    - sees purchase invoices for their own orders
    - invoice contains vendor business details + signature

  Vendor:
    - sees sales invoices containing only their products
    - invoice contains vendee details

  Admin:
    - sees every order
    - can open a Vendee Invoice
    - can open a separate Vendor Invoice for every vendor
    - can print/save either invoice as PDF
*/

const Invoice = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { orderId } = useParams();

  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const role =
    localStorage.getItem("digitalAssetExchangeUserRole") || "";

  const currentUser =
    localStorage.getItem("digitalAssetExchangeCurrentUser") || "";

  const userName =
    localStorage.getItem("digitalAssetExchangeUserName") || "";

  const searchParams = new URLSearchParams(location.search);

  const party = searchParams.get("party") || "";

  const requestedVendorEmail =
    searchParams.get("vendorEmail") || "";

  const normalize = (value) =>
    String(value || "").trim().toLowerCase();

  const safeArray = (key) => {
    try {
      const value = JSON.parse(
        localStorage.getItem(key)
      );

      return Array.isArray(value) ? value : [];
    } catch {
      return [];
    }
  };

  const getItems = (order) => {
    const items =
      order?.items ||
      order?.products ||
      [];

    return Array.isArray(items) ? items : [];
  };

  const getBuyer = (order) => {
    const address =
      order?.address ||
      order?.customer ||
      {};

    return {
      name:
        address.fullName ||
        address.name ||
        order?.buyerName ||
        order?.userName ||
        "Vendee",

      email:
        address.email ||
        order?.buyerEmail ||
        order?.userEmail ||
        "N/A",

      phone:
        address.phone ||
        order?.phone ||
        "N/A",

      address:
        address.address ||
        "N/A",

      city:
        address.city ||
        "",

      state:
        address.state ||
        "",

      pincode:
        address.pincode ||
        "N/A",
    };
  };

  const getVendorEmail = (item) => {
    return (
      item?.sellerEmail ||
      item?.vendorEmail ||
      item?.vendor?.email ||
      ""
    );
  };

  const findVendor = (item) => {
    const email = normalize(
      getVendorEmail(item)
    );

    const sellerName = normalize(
      item?.sellerName ||
        item?.seller ||
        item?.vendorName
    );

    const vendor = users.find((user) => {
      if (user?.role !== "vendor") {
        return false;
      }

      const userEmail = normalize(
        user.email
      );

      const name = normalize(
        user.name
      );

      const details =
        user?.vendorDetails || {};

      const businessName =
        normalize(details.businessName);

      return (
        (email &&
          userEmail === email) ||
        (sellerName &&
          name === sellerName) ||
        (sellerName &&
          businessName === sellerName)
      );
    });

    const details =
      vendor?.vendorDetails || {};

    return {
      name:
        vendor?.name ||
        item?.sellerName ||
        item?.seller ||
        item?.vendorName ||
        "Vendor",

      email:
        vendor?.email ||
        email ||
        "N/A",

      phone:
        vendor?.phone ||
        item?.sellerPhone ||
        item?.vendorPhone ||
        "N/A",

      businessName:
        details.businessName ||
        item?.businessName ||
        item?.vendorBusinessName ||
        item?.seller ||
        "Vendor Business",

      businessType:
        details.businessType ||
        item?.businessType ||
        "Vendor",

      gstin:
        details.gstin ||
        item?.gstin ||
        item?.vendorGstin ||
        item?.sellerGstin ||
        "N/A",

      businessAddress:
        details.businessAddress ||
        item?.businessAddress ||
        item?.vendorAddress ||
        item?.location ||
        "N/A",

      signature:
        item?.sellerSignature ||
        vendor?.signature ||
        "",
    };
  };

  const getVendorKey = (item) => {
    const vendor = findVendor(item);

    return (
      normalize(vendor.email) ||
      normalize(vendor.businessName)
    );
  };

  const getUniqueVendors = (items) => {
    const map = new Map();

    items.forEach((item) => {
      const vendor = findVendor(item);

      const key =
        getVendorKey(item) ||
        `vendor-${map.size}`;

      if (!map.has(key)) {
        map.set(key, vendor);
      }
    });

    return Array.from(map.values());
  };

  const getItemsForVendor = (
    order,
    vendorEmail
  ) => {
    const items = getItems(order);

    const wantedEmail =
      normalize(vendorEmail);

    const wantedName =
      normalize(userName);

    return items.filter((item) => {
      const itemEmail =
        normalize(
          getVendorEmail(item)
        );

      const itemSeller =
        normalize(
          item?.sellerName ||
            item?.seller ||
            item?.vendorName
        );

      if (
        wantedEmail &&
        itemEmail === wantedEmail
      ) {
        return true;
      }

      if (
        wantedName &&
        itemSeller === wantedName
      ) {
        return true;
      }

      const vendor =
        findVendor(item);

      return (
        wantedEmail &&
        normalize(vendor.email) ===
          wantedEmail
      );
    });
  };

  useEffect(() => {
    const loggedIn =
      localStorage.getItem(
        "digitalAssetExchangeLoggedIn"
      ) === "true";

    if (
      !loggedIn ||
      ![
        "vendee",
        "vendor",
        "admin",
      ].includes(role)
    ) {
      navigate("/login");
      return;
    }

    const loadData = () => {
      setOrders(
        safeArray(
          "digitalAssetExchangeOrders"
        )
      );

      setUsers(
        safeArray(
          "digitalAssetExchangeUsers"
        )
      );

      setLoading(false);
    };

    loadData();

    const handleUpdate = () =>
      loadData();

    window.addEventListener(
      "storage",
      handleUpdate
    );

    window.addEventListener(
      "digitalAssetExchangeOrderUpdated",
      handleUpdate
    );

    window.addEventListener(
      "digitalAssetExchangeOrdersUpdated",
      handleUpdate
    );

    window.addEventListener(
      "digitalAssetExchangeUsersUpdated",
      handleUpdate
    );

    return () => {
      window.removeEventListener(
        "storage",
        handleUpdate
      );

      window.removeEventListener(
        "digitalAssetExchangeOrderUpdated",
        handleUpdate
      );

      window.removeEventListener(
        "digitalAssetExchangeOrdersUpdated",
        handleUpdate
      );

      window.removeEventListener(
        "digitalAssetExchangeUsersUpdated",
        handleUpdate
      );
    };
  }, [navigate, role]);

  const visibleOrders = (() => {
    const email =
      normalize(currentUser);

    const result =
      orders.filter((order) => {
        if (role === "admin") {
          return true;
        }

        if (role === "vendee") {
          const buyer =
            getBuyer(order);

          return (
            normalize(buyer.email) ===
            email
          );
        }

        if (role === "vendor") {
          return (
            getItemsForVendor(
              order,
              currentUser
            ).length > 0
          );
        }

        return false;
      });

    return [...result].sort(
      (a, b) =>
        new Date(
          b.createdAt || 0
        ).getTime() -
        new Date(
          a.createdAt || 0
        ).getTime()
    );
  })();

  const selectedOrder = useMemo(() => {
    if (!orderId) {
      return null;
    }

    return (
      visibleOrders.find(
        (order) =>
          String(
            order.id ||
              order.orderId
          ) === String(orderId)
      ) || null
    );
  }, [
    visibleOrders,
    orderId,
  ]);

  const getInvoiceItems = (
    order
  ) => {
    const items =
      getItems(order);

    if (role === "vendor") {
      return getItemsForVendor(
        order,
        currentUser
      );
    }

    if (
      role === "admin" &&
      party === "vendor"
    ) {
      return getItemsForVendor(
        order,
        requestedVendorEmail
      );
    }

    return items;
  };

  const getPrice = (item) =>
    Number(
      item?.price ||
        item?.amount ||
        item?.productPrice ||
        0
    );

  const getQuantity = (item) =>
    Number(
      item?.quantity || 1
    );

  const getSubtotal = (
    order,
    items,
    isVendorInvoice
  ) => {
    if (
      !isVendorInvoice &&
      order?.subtotal !== undefined
    ) {
      return Number(
        order.subtotal || 0
      );
    }

    return items.reduce(
      (sum, item) =>
        sum +
        getPrice(item) *
          getQuantity(item),
      0
    );
  };

  const getPaymentStatus = (
    order
  ) => {
    const status =
      order?.status ||
      order?.orderStatus ||
      "Order Placed";

    const method = normalize(
      order?.paymentMethod ||
        order?.payment
    );

    if (
      status === "Delivered" &&
      method.includes(
        "cash on delivery"
      )
    ) {
      return "Paid";
    }

    return (
      order?.paymentStatus ||
      "Payment Pending"
    );
  };

  const money = (value) =>
    Number(
      value || 0
    ).toLocaleString("en-IN");

  const printInvoice = () => {
    window.print();
  };
    if (loading) {
    return (
      <div className="container py-5">
        <div
          className="d-flex align-items-center justify-content-center"
          style={{ minHeight: "60vh" }}
        >
          <div className="text-center">
            <div
              className="spinner-border text-dark mb-3"
              role="status"
            >
              <span className="visually-hidden">
                Loading...
              </span>
            </div>

            <div className="fw-semibold">
              Loading invoices...
            </div>
          </div>
        </div>
      </div>
    );
  }

  /*
    -------------------------------------------------------
    SINGLE INVOICE
    -------------------------------------------------------
  */

  if (orderId && selectedOrder) {
    const invoiceItems =
      getInvoiceItems(
        selectedOrder
      );

    const isVendorInvoice =
      role === "vendor" ||
      (
        role === "admin" &&
        party === "vendor"
      );

    const buyer =
      getBuyer(selectedOrder);

    const vendors =
      getUniqueVendors(
        invoiceItems
      );

    const vendor =
      isVendorInvoice
        ? (
            vendors.find(
              (item) =>
                normalize(
                  item.email
                ) ===
                normalize(
                  requestedVendorEmail
                )
            ) ||
            vendors[0] ||
            findVendor(
              invoiceItems[0] || {}
            )
          )
        : null;

    const invoiceSubtotal =
      getSubtotal(
        selectedOrder,
        invoiceItems,
        isVendorInvoice
      );

    const tax =
      Number(
        selectedOrder.tax ||
          selectedOrder.gst ||
          0
      );

    const shipping =
      Number(
        selectedOrder.shipping ||
          selectedOrder.deliveryCharge ||
          0
      );

    const invoiceTotal =
      isVendorInvoice
        ? invoiceSubtotal
        : Number(
            selectedOrder.total ??
              invoiceSubtotal +
                tax +
                shipping
          );

    const invoiceNumber =
      `INV-${String(
        selectedOrder.id ||
          selectedOrder.orderId ||
          ""
      ).slice(-8)}`;

    const invoiceDate =
      selectedOrder.createdAt ||
      selectedOrder.date ||
      new Date().toISOString();

    return (
      <div className="invoice-single-page">

        {/* =================================================
            TOOLBAR
        ================================================= */}

        <div className="invoice-toolbar no-print">

          <button
            type="button"
            className="invoice-toolbar-btn"
            onClick={() =>
              navigate("/invoice")
            }
          >
            <i className="bi bi-arrow-left"></i>
            <span>All Invoices</span>
          </button>

          <div className="invoice-toolbar-actions">

            <button
              type="button"
              className="invoice-toolbar-btn"
              onClick={printInvoice}
            >
              <i className="bi bi-printer"></i>
              <span>Print / Save PDF</span>
            </button>

          </div>

        </div>


        {/* =================================================
            INVOICE PAPER
        ================================================= */}

        <div className="invoice-paper">

          {/* ===============================================
              INVOICE HEADER
          =============================================== */}

          <div className="invoice-paper-header">

            <div className="invoice-brand">

              <div className="invoice-brand-mark">
                <i className="bi bi-receipt"></i>
              </div>

              <div>

                <div className="invoice-brand-title">
                  Digital Asset Exchange
                </div>

                <div className="invoice-brand-subtitle">
                  Digital Marketplace
                </div>

              </div>

            </div>


            <div className="invoice-heading-right">

              <div className="invoice-heading-label">
                INVOICE
              </div>

              <div className="invoice-number">
                {invoiceNumber}
              </div>

              <div className="invoice-date">
                Date:{" "}
                {new Date(
                  invoiceDate
                ).toLocaleDateString(
                  "en-IN"
                )}
              </div>

            </div>

          </div>


          {/* ===============================================
              INVOICE TYPE
          =============================================== */}

          <div className="invoice-type-banner">

            <div className="invoice-type-left">

              <div className="invoice-type-icon">
                <i
                  className={
                    isVendorInvoice
                      ? "bi bi-shop"
                      : "bi bi-person-check"
                  }
                ></i>
              </div>

              <div>

                <div className="invoice-type-title">
                  {isVendorInvoice
                    ? "Vendor Invoice"
                    : "Vendee Invoice"}
                </div>

                <div className="invoice-type-description">
                  {isVendorInvoice
                    ? "Sales invoice for products supplied by the vendor."
                    : "Purchase invoice for the vendee's order."}
                </div>

              </div>

            </div>

            <div className="invoice-paid-badge">
              <span className="invoice-paid-dot"></span>
              {getPaymentStatus(
                selectedOrder
              )}
            </div>

          </div>


          {/* ===============================================
              CUSTOMER / VENDOR INFORMATION
          =============================================== */}

          <div className="invoice-parties">

            <div className="invoice-party-box">

              <div className="invoice-party-label">
                {isVendorInvoice
                  ? "BILL TO"
                  : "VENDEE"}
              </div>

              <div className="invoice-party-name">
                {buyer.name ||
                  "Vendee"}
              </div>

              <div className="invoice-party-line">
                <i className="bi bi-envelope"></i>
                {buyer.email ||
                  "N/A"}
              </div>

              {buyer.phone &&
                buyer.phone !==
                  "N/A" && (
                  <div className="invoice-party-line">
                    <i className="bi bi-telephone"></i>
                    {buyer.phone}
                  </div>
                )}

              {(buyer.address ||
                buyer.city ||
                buyer.state) && (
                <div className="invoice-party-line">
                  <i className="bi bi-geo-alt"></i>

                  <span>
                    {buyer.address !==
                      "N/A"
                      ? buyer.address
                      : ""}

                    {buyer.city
                      ? `, ${buyer.city}`
                      : ""}

                    {buyer.state
                      ? `, ${buyer.state}`
                      : ""}

                    {buyer.pincode &&
                    buyer.pincode !==
                      "N/A"
                      ? ` - ${buyer.pincode}`
                      : ""}
                  </span>
                </div>
              )}

            </div>


            <div className="invoice-party-box">

              <div className="invoice-party-label">
                {isVendorInvoice
                  ? "FROM VENDOR"
                  : "VENDOR DETAILS"}
              </div>

              {isVendorInvoice &&
              vendor ? (
                <>
                  <div className="invoice-party-name">
                    {vendor.businessName ||
                      vendor.name ||
                      "Vendor Business"}
                  </div>

                  <div className="invoice-party-line">
                    <i className="bi bi-person"></i>
                    {vendor.name ||
                      "Vendor"}
                  </div>

                  <div className="invoice-party-line">
                    <i className="bi bi-envelope"></i>
                    {vendor.email ||
                      "N/A"}
                  </div>

                  {vendor.phone &&
                    vendor.phone !==
                      "N/A" && (
                    <div className="invoice-party-line">
                      <i className="bi bi-telephone"></i>
                      {vendor.phone}
                    </div>
                  )}

                  {vendor.gstin &&
                    vendor.gstin !==
                      "N/A" && (
                    <div className="invoice-party-line">
                      <i className="bi bi-building"></i>
                      GSTIN:{" "}
                      {vendor.gstin}
                    </div>
                  )}

                  <div className="invoice-party-line">
                    <i className="bi bi-geo-alt"></i>
                    {vendor.businessAddress ||
                      "N/A"}
                  </div>
                </>
              ) : (
                <>
                  {vendors.map(
                    (
                      item,
                      index
                    ) => (
                      <div
                        className="invoice-vendor-summary"
                        key={
                          item.email ||
                          item.businessName ||
                          index
                        }
                      >

                        <div className="invoice-vendor-summary-name">
                          {item.businessName ||
                            item.name ||
                            "Vendor Business"}
                        </div>

                        <div className="invoice-party-line">
                          <i className="bi bi-person"></i>
                          {item.name ||
                            "Vendor"}
                        </div>

                        <div className="invoice-party-line">
                          <i className="bi bi-envelope"></i>
                          {item.email ||
                            "N/A"}
                        </div>

                        {item.gstin &&
                          item.gstin !==
                            "N/A" && (
                          <div className="invoice-party-line">
                            <i className="bi bi-building"></i>
                            GSTIN:{" "}
                            {item.gstin}
                          </div>
                        )}

                      </div>
                    )
                  )}

                  {vendors.length ===
                    0 && (
                    <div className="invoice-party-line">
                      Vendor information unavailable
                    </div>
                  )}
                </>
              )}

            </div>

          </div>


          {/* ===============================================
              ORDER INFORMATION
          =============================================== */}

          <div className="invoice-order-summary">

            <div className="invoice-summary-item">

              <span className="invoice-summary-label">
                Order ID
              </span>

              <strong>
                #
                {selectedOrder.id ||
                  selectedOrder.orderId ||
                  "N/A"}
              </strong>

            </div>


            <div className="invoice-summary-item">

              <span className="invoice-summary-label">
                Order Date
              </span>

              <strong>
                {new Date(
                  invoiceDate
                ).toLocaleDateString(
                  "en-IN"
                )}
              </strong>

            </div>


            <div className="invoice-summary-item">

              <span className="invoice-summary-label">
                Payment Method
              </span>

              <strong>
                {selectedOrder.paymentMethod ||
                  selectedOrder.payment ||
                  "N/A"}
              </strong>

            </div>


            <div className="invoice-summary-item">

              <span className="invoice-summary-label">
                Status
              </span>

              <strong>
                {selectedOrder.status ||
                  selectedOrder.orderStatus ||
                  "Order Placed"}
              </strong>

            </div>

          </div>


          {/* ===============================================
              ITEMS TABLE
          =============================================== */}

          <div className="invoice-items-section">

            <div className="invoice-section-title">
              Order Items
            </div>

            <div className="invoice-table-wrap">

              <table className="invoice-items-table">

                <thead>

                  <tr>

                    <th>
                      #
                    </th>

                    <th>
                      Product
                    </th>

                    <th>
                      Vendor
                    </th>

                    <th className="text-center">
                      Qty
                    </th>

                    <th className="text-end">
                      Price
                    </th>

                    <th className="text-end">
                      Amount
                    </th>

                  </tr>

                </thead>

                <tbody>

                  {invoiceItems.map(
                    (
                      item,
                      index
                    ) => {

                      const qty =
                        getQuantity(
                          item
                        );

                      const price =
                        getPrice(
                          item
                        );

                      const lineTotal =
                        qty * price;

                      const itemVendor =
                        findVendor(
                          item
                        );

                      return (
                        <tr
                          key={
                            item.id ||
                            item.productId ||
                            `${index}-${item.name || "item"}`
                          }
                        >

                          <td>
                            {index + 1}
                          </td>

                          <td>

                            <div className="invoice-product-name">
                              {item.name ||
                                item.productName ||
                                item.title ||
                                "Digital Asset"}
                            </div>

                            {(item.description ||
                              item.category) && (
                              <div className="invoice-product-description">
                                {item.category ||
                                  item.description}
                              </div>
                            )}

                          </td>

                          <td>

                            <div className="invoice-table-vendor">
                              {itemVendor.businessName ||
                                itemVendor.name ||
                                "Vendor"}
                            </div>

                            {itemVendor.email &&
                              itemVendor.email !==
                                "N/A" && (
                              <div className="invoice-table-vendor-email">
                                {itemVendor.email}
                              </div>
                            )}

                          </td>

                          <td className="text-center">
                            {qty}
                          </td>

                          <td className="text-end">
                            ₹{money(price)}
                          </td>

                          <td className="text-end invoice-line-total">
                            ₹{money(
                              lineTotal
                            )}
                          </td>

                        </tr>
                      );
                    }
                  )}

                </tbody>

              </table>

            </div>

          </div>


          {/* ===============================================
              TOTALS
          =============================================== */}

          <div className="invoice-bottom">

            <div className="invoice-notes">

              <div className="invoice-section-title">
                Notes
              </div>

              <p>
                Thank you for using
                Digital Asset
                Exchange.
              </p>

              <p>
                This invoice is
                generated electronically
                and does not require a
                physical stamp.
              </p>

            </div>


            <div className="invoice-totals">

              <div className="invoice-total-row">

                <span>
                  Subtotal
                </span>

                <strong>
                  ₹{money(
                    invoiceSubtotal
                  )}
                </strong>

              </div>


              {!isVendorInvoice &&
                tax > 0 && (
                  <div className="invoice-total-row">

                    <span>
                      Tax / GST
                    </span>

                    <strong>
                      ₹{money(tax)}
                    </strong>

                  </div>
                )}


              {!isVendorInvoice &&
                shipping > 0 && (
                  <div className="invoice-total-row">

                    <span>
                      Shipping
                    </span>

                    <strong>
                      ₹{money(
                        shipping
                      )}
                    </strong>

                  </div>
                )}


              <div className="invoice-total-divider"></div>


              <div className="invoice-grand-total">

                <span>
                  Total
                </span>

                <strong>
                  ₹{money(
                    invoiceTotal
                  )}
                </strong>

              </div>

            </div>

          </div>


          {/* ===============================================
              SIGNATURE
          =============================================== */}

          <div className="invoice-signature-section">

            <div>

              <div className="invoice-signature-title">
                Authorized Signature
              </div>

              <div className="invoice-signature-line"></div>

              <div className="invoice-signature-caption">
                Digital Asset Exchange
              </div>

            </div>


            {isVendorInvoice &&
              vendor?.signature && (
                <div className="invoice-vendor-signature">

                  <div className="invoice-signature-title">
                    Vendor Signature
                  </div>

                  <img
                    src={
                      vendor.signature
                    }
                    alt="Vendor signature"
                    className="invoice-signature-image"
                  />

                  <div className="invoice-signature-caption">
                    {vendor.businessName ||
                      vendor.name ||
                      "Vendor"}
                  </div>

                </div>
              )}

          </div>


          {/* ===============================================
              FOOTER
          =============================================== */}

          <div className="invoice-paper-footer">

            <span>
              Digital Asset Exchange
            </span>

            <span>
              Thank you for your business.
            </span>

          </div>

        </div>


        {/* =================================================
            SINGLE INVOICE CSS
        ================================================= */}

        <style>{`

          .invoice-single-page {
            min-height: 100vh;
            padding: 30px 20px 60px;
            background:
              linear-gradient(
                180deg,
                #f5f7fa 0%,
                #eef1f5 100%
              );
          }

          .invoice-toolbar {
            width: min(1100px, 100%);
            margin: 0 auto 18px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
          }

          .invoice-toolbar-actions {
            display: flex;
            gap: 10px;
          }

          .invoice-toolbar-btn {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            padding: 9px 14px;
            border: 1px solid #d5dbe3;
            border-radius: 9px;
            background: #ffffff;
            color: #212529;
            font-size: 13px;
            font-weight: 700;
            cursor: pointer;
            transition: all .2s ease;
          }

          .invoice-toolbar-btn:hover {
            border-color: #212529;
            transform: translateY(-1px);
            box-shadow:
              0 5px 15px
              rgba(0, 0, 0, .08);
          }

          .invoice-paper {
            width: min(1100px, 100%);
            margin: 0 auto;
            background: #ffffff;
            border-radius: 14px;
            box-shadow:
              0 15px 45px
              rgba(15, 23, 42, .10);
            overflow: hidden;
          }

          .invoice-paper-header {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 30px;
            padding: 34px 40px;
            border-bottom: 1px solid #e9edf2;
          }

          .invoice-brand {
            display: flex;
            align-items: center;
            gap: 13px;
          }

          .invoice-brand-mark {
            width: 48px;
            height: 48px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 12px;
            background: #212529;
            color: #ffffff;
            font-size: 21px;
          }

          .invoice-brand-title {
            color: #111827;
            font-size: 18px;
            font-weight: 800;
          }

          .invoice-brand-subtitle {
            margin-top: 3px;
            color: #7a8491;
            font-size: 11px;
          }

          .invoice-heading-right {
            text-align: right;
          }

          .invoice-heading-label {
            color: #8b95a3;
            font-size: 11px;
            font-weight: 800;
            letter-spacing: 2px;
          }

          .invoice-number {
            margin-top: 4px;
            color: #111827;
            font-size: 21px;
            font-weight: 800;
          }

          .invoice-date {
            margin-top: 5px;
            color: #6b7280;
            font-size: 11px;
          }

          .invoice-type-banner {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 20px;
            margin: 26px 40px 0;
            padding: 16px 18px;
            border: 1px solid #e4e9ef;
            border-radius: 11px;
            background: #fafbfc;
          }

          .invoice-type-left {
            display: flex;
            align-items: center;
            gap: 12px;
          }

          .invoice-type-icon {
            width: 38px;
            height: 38px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 9px;
            background: #212529;
            color: #ffffff;
          }

          .invoice-type-title {
            color: #212529;
            font-size: 14px;
            font-weight: 800;
          }

          .invoice-type-description {
            margin-top: 3px;
            color: #7a8491;
            font-size: 11px;
          }

          .invoice-paid-badge {
            display: inline-flex;
            align-items: center;
            gap: 7px;
            padding: 6px 10px;
            border-radius: 999px;
            background: #edf8f1;
            color: #198754;
            font-size: 10px;
            font-weight: 800;
          }

          .invoice-paid-dot {
            width: 6px;
            height: 6px;
            border-radius: 50%;
            background: #198754;
          }

          .invoice-parties {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 18px;
            padding: 22px 40px 0;
          }

          .invoice-party-box {
            min-width: 0;
            padding: 17px;
            border: 1px solid #e6eaf0;
            border-radius: 10px;
            background: #ffffff;
          }

          .invoice-party-label {
            margin-bottom: 9px;
            color: #8a94a3;
            font-size: 9px;
            font-weight: 800;
            letter-spacing: 1px;
          }

          .invoice-party-name {
            margin-bottom: 7px;
            color: #212529;
            font-size: 14px;
            font-weight: 800;
            overflow-wrap: anywhere;
          }

          .invoice-party-line {
            display: flex;
            align-items: flex-start;
            gap: 7px;
            margin-top: 5px;
            color: #68717d;
            font-size: 11px;
            line-height: 1.45;
            overflow-wrap: anywhere;
          }

          .invoice-party-line i {
            flex: 0 0 13px;
            margin-top: 2px;
            color: #8b95a3;
          }

          .invoice-vendor-summary {
            padding-bottom: 10px;
            margin-bottom: 10px;
            border-bottom: 1px solid #edf0f3;
          }

          .invoice-vendor-summary:last-child {
            padding-bottom: 0;
            margin-bottom: 0;
            border-bottom: 0;
          }

          .invoice-vendor-summary-name {
            color: #212529;
            font-size: 12px;
            font-weight: 800;
          }

          .invoice-order-summary {
            display: grid;
            grid-template-columns:
              repeat(4, 1fr);
            margin: 22px 40px 0;
            border: 1px solid #e6eaf0;
            border-radius: 10px;
            overflow: hidden;
          }

          .invoice-summary-item {
            padding: 13px 15px;
            border-right: 1px solid #e6eaf0;
          }

          .invoice-summary-item:last-child {
            border-right: 0;
          }

          .invoice-summary-label {
            display: block;
            margin-bottom: 5px;
            color: #8a94a3;
            font-size: 9px;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: .5px;
          }

          .invoice-summary-item strong {
            color: #343a40;
            font-size: 11px;
            overflow-wrap: anywhere;
          }

          .invoice-items-section {
            padding: 28px 40px 0;
          }

          .invoice-section-title {
            margin-bottom: 11px;
            color: #212529;
            font-size: 13px;
            font-weight: 800;
          }

          .invoice-table-wrap {
            overflow-x: auto;
            border: 1px solid #e3e7ec;
            border-radius: 10px;
          }

          .invoice-items-table {
            width: 100%;
            border-collapse: collapse;
            min-width: 700px;
          }

          .invoice-items-table th {
            padding: 11px 12px;
            border-bottom: 1px solid #dfe4ea;
            background: #f8f9fb;
            color: #737d89;
            font-size: 9px;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: .4px;
          }

          .invoice-items-table td {
            padding: 13px 12px;
            border-bottom: 1px solid #edf0f3;
            color: #4b5563;
            font-size: 11px;
            vertical-align: top;
          }

          .invoice-items-table tbody tr:last-child td {
            border-bottom: 0;
          }

          .invoice-product-name {
            color: #212529;
            font-size: 11px;
            font-weight: 750;
          }

          .invoice-product-description {
            margin-top: 3px;
            color: #8a94a3;
            font-size: 9px;
          }

          .invoice-table-vendor {
            color: #343a40;
            font-weight: 700;
          }

          .invoice-table-vendor-email {
            margin-top: 2px;
            color: #8a94a3;
            font-size: 9px;
          }

          .invoice-line-total {
            color: #212529 !important;
            font-weight: 800;
          }

          .invoice-bottom {
            display: grid;
            grid-template-columns: 1fr 310px;
            gap: 40px;
            padding: 30px 40px;
          }

          .invoice-notes p {
            max-width: 430px;
            margin: 5px 0;
            color: #7a8491;
            font-size: 10px;
            line-height: 1.6;
          }

          .invoice-totals {
            padding: 16px;
            border: 1px solid #e4e8ed;
            border-radius: 10px;
            background: #fafbfc;
          }

          .invoice-total-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 15px;
            padding: 6px 0;
            color: #68717d;
            font-size: 11px;
          }

          .invoice-total-row strong {
            color: #343a40;
          }

          .invoice-total-divider {
            height: 1px;
            margin: 7px 0;
            background: #dfe4ea;
          }

          .invoice-grand-total {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 15px;
            color: #212529;
            font-size: 13px;
            font-weight: 800;
          }

          .invoice-grand-total strong {
            color: #0d6efd;
            font-size: 18px;
          }

          .invoice-signature-section {
            display: flex;
            align-items: flex-end;
            justify-content: space-between;
            gap: 40px;
            padding: 10px 40px 30px;
          }

          .invoice-vendor-signature {
            min-width: 190px;
          }

          .invoice-signature-title {
            margin-bottom: 9px;
            color: #6c757d;
            font-size: 9px;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: .6px;
          }

          .invoice-signature-line {
            width: 180px;
            height: 35px;
            border-bottom: 1px solid #adb5bd;
          }

          .invoice-signature-image {
            display: block;
            width: 160px;
            max-height: 55px;
            object-fit: contain;
            object-position: left bottom;
            margin-bottom: 4px;
          }

          .invoice-signature-caption {
            margin-top: 6px;
            color: #8a94a3;
            font-size: 9px;
          }

          .invoice-paper-footer {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 20px;
            padding: 14px 40px;
            border-top: 1px solid #e8ebef;
            background: #fafbfc;
            color: #8a94a3;
            font-size: 9px;
          }

          @media (max-width: 767px) {

            .invoice-single-page {
              padding: 15px 10px 30px;
            }

            .invoice-toolbar {
              flex-direction: column;
              align-items: stretch;
            }

            .invoice-toolbar-actions {
              width: 100%;
            }

            .invoice-toolbar-btn {
              justify-content: center;
              flex: 1;
            }

            .invoice-paper-header {
              padding: 24px 20px;
              flex-direction: column;
            }

            .invoice-heading-right {
              text-align: left;
            }

            .invoice-type-banner {
              margin-left: 20px;
              margin-right: 20px;
              align-items: flex-start;
              flex-direction: column;
            }

            .invoice-parties {
              grid-template-columns: 1fr;
              padding-left: 20px;
              padding-right: 20px;
            }

            .invoice-order-summary {
              grid-template-columns: 1fr 1fr;
              margin-left: 20px;
              margin-right: 20px;
            }

            .invoice-summary-item {
              border-right: 1px solid #e6eaf0;
              border-bottom: 1px solid #e6eaf0;
            }

            .invoice-summary-item:nth-child(2n) {
              border-right: 0;
            }

            .invoice-summary-item:nth-last-child(-n + 2) {
              border-bottom: 0;
            }

            .invoice-items-section {
              padding-left: 20px;
              padding-right: 20px;
            }

            .invoice-bottom {
              grid-template-columns: 1fr;
              padding-left: 20px;
              padding-right: 20px;
              gap: 20px;
            }

            .invoice-signature-section {
              padding-left: 20px;
              padding-right: 20px;
              flex-direction: column;
              align-items: flex-start;
            }

            .invoice-paper-footer {
              padding-left: 20px;
              padding-right: 20px;
              flex-direction: column;
              align-items: flex-start;
            }

          }

          /* PRINT / SAVE PDF: compact, single-page A4 invoice */
          @media print {
            @page { size: A4 portrait; margin: 8mm; }

            html, body {
              margin: 0 !important;
              padding: 0 !important;
              width: 100% !important;
              background: #fff !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }

            /* Print ONLY the single-invoice area; hide site navbar/footer and all other UI */
            body * { visibility: hidden !important; }
            .invoice-single-page, .invoice-single-page * { visibility: visible !important; }
            .invoice-single-page {
              position: absolute !important;
              top: 0 !important;
              left: 0 !important;
              width: 100% !important;
              min-height: 0 !important;
              padding: 0 !important;
              margin: 0 !important;
              background: #fff !important;
            }
            .invoice-toolbar, .no-print { display: none !important; }
            .invoice-paper {
              width: 100% !important;
              max-width: none !important;
              margin: 0 !important;
              border: 0 !important;
              border-radius: 0 !important;
              box-shadow: none !important;
              overflow: visible !important;
              zoom: 0.78 !important;
            }
            .invoice-paper-header { padding: 14px 18px !important; gap: 12px !important; }
            .invoice-brand-mark { width: 36px !important; height: 36px !important; }
            .invoice-brand-title { font-size: 15px !important; }
            .invoice-number { font-size: 17px !important; }
            .invoice-type-banner { margin: 12px 18px 0 !important; padding: 10px 12px !important; gap: 10px !important; }
            .invoice-type-icon { width: 30px !important; height: 30px !important; }
            .invoice-parties { gap: 10px !important; padding: 12px 18px 0 !important; }
            .invoice-party-box { padding: 10px !important; }
            .invoice-party-label { margin-bottom: 5px !important; }
            .invoice-party-name { margin-bottom: 4px !important; font-size: 12px !important; }
            .invoice-party-line { margin-top: 3px !important; font-size: 9px !important; line-height: 1.25 !important; }
            .invoice-order-summary { margin: 12px 18px 0 !important; }
            .invoice-summary-item { padding: 8px 10px !important; }
            .invoice-summary-label { margin-bottom: 3px !important; font-size: 8px !important; }
            .invoice-summary-item strong { font-size: 9px !important; }
            .invoice-items-section { padding: 14px 18px 0 !important; }
            .invoice-section-title { margin-bottom: 6px !important; font-size: 11px !important; }
            .invoice-table-wrap { overflow: visible !important; }
            .invoice-items-table { width: 100% !important; min-width: 0 !important; table-layout: fixed !important; }
            .invoice-items-table th { padding: 6px 5px !important; font-size: 8px !important; }
            .invoice-items-table td { padding: 6px 5px !important; font-size: 9px !important; overflow-wrap: anywhere !important; }
            .invoice-product-name { font-size: 9px !important; }
            .invoice-product-description, .invoice-table-vendor-email { font-size: 7px !important; }
            .invoice-bottom { grid-template-columns: 1fr 245px !important; gap: 15px !important; padding: 14px 18px !important; }
            .invoice-notes p { font-size: 8px !important; line-height: 1.3 !important; }
            .invoice-totals { padding: 10px !important; }
            .invoice-total-row { padding: 4px 0 !important; font-size: 9px !important; }
            .invoice-grand-total { font-size: 11px !important; }
            .invoice-grand-total strong { font-size: 14px !important; }
            .invoice-signature-section { gap: 18px !important; padding: 4px 18px 12px !important; }
            .invoice-signature-title { margin-bottom: 5px !important; font-size: 8px !important; }
            .invoice-signature-line { width: 140px !important; height: 24px !important; }
            .invoice-signature-image { width: 120px !important; max-height: 40px !important; }
            .invoice-signature-caption { margin-top: 3px !important; font-size: 7px !important; }
            /* Hide invoice footer only in print/PDF; keep it visible on webpage */
            .invoice-paper-footer { display: none !important; }
            .invoice-paper, .invoice-paper * { break-inside: avoid !important; page-break-inside: avoid !important; }
          }


        `}</style>

      </div>
    );
  }
    /*
    -------------------------------------------------------
    INVOICE LIST
    -------------------------------------------------------
  */

  return (
    <div className="container py-5 invoice-list-page">

      {/* =================================================
          PAGE HEADER
      ================================================= */}

      <div className="invoice-list-header">

        <div className="invoice-list-heading">

          <div className="invoice-list-icon">
            <i className="bi bi-receipt"></i>
          </div>

          <div>

            <h2 className="invoice-list-title">

              {role === "admin"
                ? "All Vendee & Vendor Invoices"
                : role === "vendor"
                ? "Vendor Sales Invoices"
                : "My Purchase Invoices"}

            </h2>

            <p className="invoice-list-subtitle">

              {role === "admin"
                ? "Manage purchase invoices and separate vendor invoices for every order."
                : role === "vendor"
                ? "Invoices for products sold by your vendor account."
                : "Invoices for your purchases, including vendor business details and signature."}

            </p>

          </div>

        </div>


        {role === "admin" ? (

          <button
            type="button"
            className="invoice-dashboard-btn"
            onClick={() =>
              navigate("/admin-dashboard")
            }
          >

            <i className="bi bi-speedometer2"></i>

            <span>
              Admin Dashboard
            </span>

            <i className="bi bi-arrow-right"></i>

          </button>

        ) : (

          <Link
            to="/"
            className="invoice-dashboard-btn"
          >

            <i className="bi bi-house"></i>

            <span>
              Home
            </span>

            <i className="bi bi-arrow-right"></i>

          </Link>

        )}

      </div>


      {/* =================================================
          EMPTY STATE
      ================================================= */}

      {visibleOrders.length === 0 ? (

        <div className="invoice-empty-state">

          <div className="invoice-empty-icon">

            <i className="bi bi-receipt"></i>

          </div>

          <h4>
            No Invoices Available
          </h4>

          <p>

            {role === "admin"
              ? "There are no orders stored in the application yet."
              : "Invoices will appear here after your order is created."}

          </p>

          <Link
            to="/products"
            className="invoice-empty-btn"
          >

            <i className="bi bi-shop me-2"></i>

            Continue Shopping

          </Link>

        </div>

      ) : (

        <div className="invoice-record-list">

          {visibleOrders.map(
            (order) => {

              const id =
                order.id ||
                order.orderId;

              const allItems =
                getItems(order);

              const buyer =
                getBuyer(order);

              const vendors =
                getUniqueVendors(
                  allItems
                );

              const vendorItems =
                role === "vendor"
                  ? getItemsForVendor(
                      order,
                      currentUser
                    )
                  : allItems;

              const amount =
                role === "vendor"
                  ? getSubtotal(
                      order,
                      vendorItems,
                      true
                    )
                  : Number(
                      order.total ??
                        order.subtotal ??
                        0
                    );

              const orderDate =
                order.date ||
                (
                  order.createdAt
                    ? new Date(
                        order.createdAt
                      ).toLocaleDateString(
                        "en-IN"
                      )
                    : "N/A"
                );

              const orderStatus =
                order.status ||
                order.orderStatus ||
                "Order Placed";

              const paymentMethod =
                order.paymentMethod ||
                order.payment ||
                "N/A";


              return (

                <div
                  className="invoice-record-card"
                  key={
                    id ||
                    Math.random()
                  }
                >

                  {/* =====================================
                      ORDER HEADER
                  ===================================== */}

                  <div className="invoice-record-top">

                    <div className="invoice-order-info">

                      <div className="invoice-small-label">
                        ORDER
                      </div>

                      <div className="invoice-order-number">

                        #
                        {id ||
                          "N/A"}

                      </div>

                      <div className="invoice-order-date">

                        <i className="bi bi-calendar3 me-1"></i>

                        {orderDate}

                      </div>

                    </div>


                    <div className="invoice-status-wrapper">

                      <span className="invoice-status-badge">

                        <span className="invoice-status-dot"></span>

                        {orderStatus}

                      </span>

                    </div>


                    <div className="invoice-amount-wrapper">

                      <div className="invoice-small-label">

                        {role === "vendor"
                          ? "YOUR SALES"
                          : "ORDER TOTAL"}

                      </div>

                      <div className="invoice-amount">

                        ₹
                        {money(
                          amount
                        )}

                      </div>

                    </div>

                  </div>


                  {/* =====================================
                      DETAILS
                  ===================================== */}

                  <div className="invoice-record-details">


                    {/* Vendee */}
                    <div className="invoice-detail-column">

                      <div className="invoice-detail-heading">

                        <span className="invoice-detail-heading-icon">

                          <i className="bi bi-person"></i>

                        </span>

                        Vendee

                      </div>


                      <div className="invoice-detail-name">

                        {buyer.name ||
                          "Vendee"}

                      </div>


                      <div className="invoice-detail-text">

                        <i className="bi bi-envelope me-1"></i>

                        {buyer.email ||
                          "N/A"}

                      </div>


                      {buyer.phone &&
                        buyer.phone !==
                          "N/A" && (

                        <div className="invoice-detail-text">

                          <i className="bi bi-telephone me-1"></i>

                          {buyer.phone}

                        </div>

                      )}

                    </div>


                    {/* Vendors */}
                    <div className="invoice-detail-column">

                      <div className="invoice-detail-heading">

                        <span className="invoice-detail-heading-icon vendor-icon">

                          <i className="bi bi-shop"></i>

                        </span>

                        Vendor
                        {vendors.length !==
                        1
                          ? "s"
                          : ""}

                      </div>


                      {vendors.length ===
                      0 ? (

                        <div className="invoice-detail-unavailable">

                          Vendor details unavailable

                        </div>

                      ) : (

                        <div className="invoice-vendor-list">

                          {vendors.map(
                            (
                              vendor,
                              index
                            ) => (

                              <div
                                className="invoice-vendor-row"
                                key={`${vendor.email || vendor.businessName || "vendor"}-${index}`}
                              >

                                <div className="invoice-vendor-name">

                                  {vendor.businessName ||
                                    vendor.name ||
                                    "Vendor Business"}

                                </div>

                                <div className="invoice-vendor-email">

                                  {vendor.email ||
                                    "N/A"}

                                </div>

                              </div>

                            )
                          )}

                        </div>

                      )}

                    </div>


                    {/* Payment */}
                    <div className="invoice-detail-column">

                      <div className="invoice-detail-heading">

                        <span className="invoice-detail-heading-icon payment-icon">

                          <i className="bi bi-credit-card"></i>

                        </span>

                        Payment

                      </div>


                      <div className="invoice-detail-name">

                        {paymentMethod}

                      </div>


                      <div className="invoice-detail-text">

                        <span className="invoice-payment-status">

                          {getPaymentStatus(
                            order
                          )}

                        </span>

                      </div>


                      {order.transactionId && (

                        <div className="invoice-detail-text">

                          <span className="invoice-transaction">

                            Transaction:
                            {" "}
                            {order.transactionId}

                          </span>

                        </div>

                      )}

                    </div>

                  </div>


                  {/* =====================================
                      ACTIONS
                  ===================================== */}

                  <div className="invoice-record-actions">


                    <div className="invoice-action-description">

                      <div className="invoice-action-title">

                        <i className="bi bi-file-earmark-text"></i>

                        {role === "admin"
                          ? "Invoice Documents"
                          : "Invoice Details"}

                      </div>


                      <div className="invoice-action-subtitle">

                        {role === "admin"
                          ? "Open the customer invoice or individual vendor invoice."
                          : "View the complete invoice for this order."}

                      </div>

                    </div>


                    <div className="invoice-action-buttons">


                      {role === "admin" ? (

                        <>

                          {/* Vendee Invoice */}

                          <button
                            type="button"
                            className="invoice-action-btn invoice-action-primary"
                            onClick={() =>
                              navigate(
                                `/invoice/${encodeURIComponent(
                                  id
                                )}?party=vendee`
                              )
                            }
                          >

                            <span className="invoice-action-btn-icon">

                              <i className="bi bi-person-check"></i>

                            </span>


                            <span className="invoice-action-btn-text">

                              <strong>
                                Vendee Invoice
                              </strong>

                              <small>
                                Purchase invoice
                              </small>

                            </span>


                            <i className="bi bi-arrow-right invoice-action-arrow"></i>

                          </button>


                          {/* Vendor Invoice */}

                          {vendors.length ===
                          0 ? (

                            <button
                              type="button"
                              className="invoice-action-btn invoice-action-disabled"
                              disabled
                            >

                              <span className="invoice-action-btn-icon">

                                <i className="bi bi-shop"></i>

                              </span>


                              <span className="invoice-action-btn-text">

                                <strong>
                                  Vendor Invoice
                                </strong>

                                <small>
                                  Unavailable
                                </small>

                              </span>

                            </button>

                          ) : (

                            vendors.map(
                              (
                                vendor,
                                index
                              ) => (

                                <button
                                  type="button"
                                  key={`${vendor.email || vendor.businessName || "vendor"}-invoice-${index}`}
                                  className="invoice-action-btn invoice-action-vendor"
                                  onClick={() =>
                                    navigate(
                                      `/invoice/${encodeURIComponent(
                                        id
                                      )}?party=vendor&vendorEmail=${encodeURIComponent(
                                        vendor.email ||
                                          ""
                                      )}`
                                    )
                                  }
                                >

                                  <span className="invoice-action-btn-icon">

                                    <i className="bi bi-shop"></i>

                                  </span>


                                  <span className="invoice-action-btn-text">

                                    <strong>

                                      Vendor Invoice
                                      {vendors.length >
                                      1
                                        ? ` ${index + 1}`
                                        : ""}

                                    </strong>

                                    <small>

                                      {vendor.businessName ||
                                        vendor.name ||
                                        "Vendor"}

                                    </small>

                                  </span>


                                  <i className="bi bi-arrow-right invoice-action-arrow"></i>

                                </button>

                              )
                            )

                          )}

                        </>

                      ) : (

                        <button
                          type="button"
                          className="invoice-action-btn invoice-action-primary"
                          onClick={() =>
                            navigate(
                              `/invoice/${encodeURIComponent(
                                id
                              )}`
                            )
                          }
                        >

                          <span className="invoice-action-btn-icon">

                            <i className="bi bi-file-earmark-text"></i>

                          </span>


                          <span className="invoice-action-btn-text">

                            <strong>
                              View Invoice
                            </strong>

                            <small>
                              Open complete invoice
                            </small>

                          </span>


                          <i className="bi bi-arrow-right invoice-action-arrow"></i>

                        </button>

                      )}

                    </div>

                  </div>

                </div>

              );

            }
          )}

        </div>

      )}


      {/* =================================================
          INVOICE LIST STYLES
      ================================================= */}

      <style>{`

        .invoice-list-page {
          max-width: 1280px;
          color: #212529;
        }


        /* ================================================
           HEADER
        ================================================ */

        .invoice-list-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 24px;
          margin-bottom: 28px;
        }


        .invoice-list-heading {
          display: flex;
          align-items: center;
          gap: 16px;
          min-width: 0;
        }


        .invoice-list-icon {
          width: 54px;
          height: 54px;
          flex: 0 0 54px;

          display: flex;
          align-items: center;
          justify-content: center;

          border-radius: 15px;

          background: #212529;
          color: #ffffff;

          font-size: 23px;

          box-shadow:
            0 6px 18px
            rgba(0, 0, 0, .10);
        }


        .invoice-list-title {
          margin: 0 0 5px;

          color: #111827;

          font-size: 30px;
          line-height: 1.15;

          font-weight: 800;
        }


        .invoice-list-subtitle {
          margin: 0;

          color: #6b7280;

          font-size: 14px;
        }


        /* ================================================
           DASHBOARD BUTTON
        ================================================ */

        .invoice-dashboard-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;

          gap: 9px;

          min-width: 190px;

          padding: 11px 16px;

          border: 1px solid #cfd6df;
          border-radius: 10px;

          background: #ffffff;
          color: #212529;

          text-decoration: none;

          font-size: 13px;
          font-weight: 700;

          white-space: nowrap;

          transition:
            all .2s ease;
        }


        .invoice-dashboard-btn:hover {
          color: #212529;

          border-color: #212529;

          transform:
            translateY(-1px);

          box-shadow:
            0 6px 18px
            rgba(0, 0, 0, .08);
        }


        .invoice-dashboard-btn i:last-child {
          transition:
            transform .2s ease;
        }


        .invoice-dashboard-btn:hover
        i:last-child {
          transform:
            translateX(3px);
        }


        /* ================================================
           EMPTY STATE
        ================================================ */

        .invoice-empty-state {
          padding: 65px 25px;

          border: 1px solid #e4e7eb;
          border-radius: 16px;

          background: #ffffff;

          text-align: center;

          box-shadow:
            0 5px 20px
            rgba(0, 0, 0, .05);
        }


        .invoice-empty-icon {
          width: 72px;
          height: 72px;

          margin: 0 auto;

          display: flex;
          align-items: center;
          justify-content: center;

          border-radius: 20px;

          background: #f3f4f6;
          color: #6b7280;

          font-size: 31px;
        }


        .invoice-empty-state h4 {
          margin-top: 18px;
          margin-bottom: 8px;

          color: #212529;

          font-weight: 800;
        }


        .invoice-empty-state p {
          margin-bottom: 22px;

          color: #6b7280;
        }


        .invoice-empty-btn {
          display: inline-flex;
          align-items: center;

          padding: 11px 18px;

          border-radius: 9px;

          background: #212529;
          color: #ffffff;

          text-decoration: none;

          font-size: 13px;
          font-weight: 700;
        }


        .invoice-empty-btn:hover {
          color: #ffffff;
          background: #111827;
        }


        /* ================================================
           RECORD LIST
        ================================================ */

        .invoice-record-list {
          display: flex;
          flex-direction: column;

          gap: 18px;

          width: 100%;
        }


        /* ================================================
           RECORD CARD
        ================================================ */

        .invoice-record-card {
          width: 100%;

          height: auto !important;
          min-height: 0 !important;

          overflow: hidden;

          border: 1px solid #e0e5eb;
          border-radius: 16px;

          background: #ffffff;

          box-shadow:
            0 5px 18px
            rgba(0, 0, 0, .055);

          transition:
            transform .2s ease,
            box-shadow .2s ease,
            border-color .2s ease;
        }


        .invoice-record-card:hover {
          transform:
            translateY(-2px);

          border-color:
            #cfd5dd;

          box-shadow:
            0 10px 28px
            rgba(0, 0, 0, .08);
        }


        /* ================================================
           CARD TOP
        ================================================ */

        .invoice-record-top {
          display: grid;

          grid-template-columns:
            minmax(180px, 1.2fr)
            auto
            minmax(160px, .7fr);

          align-items: center;

          gap: 20px;

          padding: 20px 22px;

          background: #fafbfc;

          border-bottom:
            1px solid #e7eaee;
        }


        .invoice-small-label {
          margin-bottom: 4px;

          color: #8a94a3;

          font-size: 10px;

          font-weight: 800;

          letter-spacing: .8px;

          text-transform: uppercase;
        }


        .invoice-order-number {
          color: #111827;

          font-size: 17px;

          font-weight: 800;

          line-height: 1.25;

          overflow-wrap: anywhere;
        }


        .invoice-order-date {
          margin-top: 6px;

          color: #6b7280;

          font-size: 12px;
        }


        .invoice-status-wrapper {
          display: flex;

          justify-content: center;
        }


        .invoice-status-badge {
          display: inline-flex;

          align-items: center;

          gap: 7px;

          padding: 7px 11px;

          border:
            1px solid #dbe3ec;

          border-radius: 999px;

          background: #ffffff;

          color: #495057;

          font-size: 11px;

          font-weight: 700;

          white-space: nowrap;
        }


        .invoice-status-dot {
          width: 7px;
          height: 7px;

          border-radius: 50%;

          background: #0d6efd;
        }


        .invoice-amount-wrapper {
          text-align: right;
        }


        .invoice-amount {
          color: #0d6efd;

          font-size: 22px;

          line-height: 1.1;

          font-weight: 800;
        }


        /* ================================================
           DETAILS
        ================================================ */

        .invoice-record-details {
          display: grid;

          grid-template-columns:
            minmax(0, 1fr)
            minmax(0, 1.2fr)
            minmax(0, .85fr);
        }


        .invoice-detail-column {
          min-width: 0;

          padding: 18px 22px;
        }


        .invoice-detail-column
        + .invoice-detail-column {
          border-left:
            1px solid #edf0f3;
        }


        .invoice-detail-heading {
          display: flex;

          align-items: center;

          gap: 8px;

          margin-bottom: 10px;

          color: #6b7280;

          font-size: 11px;

          font-weight: 800;

          letter-spacing: .5px;

          text-transform: uppercase;
        }


        .invoice-detail-heading-icon {
          width: 28px;
          height: 28px;

          display: inline-flex;

          align-items: center;
          justify-content: center;

          flex: 0 0 28px;

          border-radius: 8px;

          background: #eef5ff;

          color: #0d6efd;

          font-size: 13px;
        }


        .invoice-detail-heading-icon.vendor-icon {
          background: #f1f8f3;
          color: #198754;
        }


        .invoice-detail-heading-icon.payment-icon {
          background: #fff7e6;
          color: #b77900;
        }


        .invoice-detail-name {
          margin-bottom: 5px;

          color: #212529;

          font-size: 14px;

          font-weight: 750;

          overflow-wrap: anywhere;
        }


        .invoice-detail-text {
          margin-top: 4px;

          color: #6b7280;

          font-size: 12px;

          overflow-wrap: anywhere;
        }


        .invoice-detail-text i {
          color: #8a94a3;
        }


        .invoice-detail-unavailable {
          color: #8a94a3;

          font-size: 12px;
        }


        /* ================================================
           VENDOR LIST
        ================================================ */

        .invoice-vendor-list {
          display: flex;

          flex-direction: column;

          gap: 8px;

          max-height: 125px;

          overflow-y: auto;

          padding-right: 4px;
        }


        .invoice-vendor-row {
          padding: 8px 10px;

          border:
            1px solid #e7eaee;

          border-radius: 8px;

          background: #fafbfc;
        }


        .invoice-vendor-name {
          color: #212529;

          font-size: 12px;

          font-weight: 750;

          overflow-wrap: anywhere;
        }


        .invoice-vendor-email {
          margin-top: 2px;

          color: #6b7280;

          font-size: 11px;

          overflow-wrap: anywhere;
        }


        /* ================================================
           PAYMENT
        ================================================ */

        .invoice-payment-status {
          display: inline-flex;

          padding: 4px 8px;

          border-radius: 6px;

          background: #f1f8f3;

          color: #198754;

          font-size: 11px;

          font-weight: 700;
        }


        .invoice-transaction {
          color: #8a94a3;

          font-size: 10px;
        }


        /* ================================================
           ACTION AREA
        ================================================ */

        .invoice-record-actions {
          display: flex;

          align-items: center;

          justify-content: space-between;

          gap: 20px;

          padding: 15px 22px;

          border-top:
            1px solid #e7eaee;

          background: #fcfcfd;
        }


        .invoice-action-description {
          min-width: 0;
        }


        .invoice-action-title {
          display: flex;

          align-items: center;

          gap: 7px;

          color: #343a40;

          font-size: 12px;

          font-weight: 800;
        }


        .invoice-action-title i {
          color: #0d6efd;
        }


        .invoice-action-subtitle {
          margin-top: 3px;

          color: #8a94a3;

          font-size: 11px;
        }


        .invoice-action-buttons {
          display: flex;

          flex-wrap: wrap;

          justify-content: flex-end;

          gap: 8px;

          min-width: 0;
        }


        /* ================================================
           ACTION BUTTONS
        ================================================ */

        .invoice-action-btn {
          display: inline-flex;

          align-items: center;

          gap: 9px;

          min-width: 175px;

          padding: 8px 10px;

          border:
            1px solid #d7dde5;

          border-radius: 9px;

          background: #ffffff;

          color: #212529;

          text-align: left;

          transition:
            all .18s ease;
        }


        .invoice-action-btn:hover:not(:disabled) {
          transform:
            translateY(-1px);

          box-shadow:
            0 5px 14px
            rgba(0, 0, 0, .07);
        }


        .invoice-action-btn-icon {
          width: 31px;
          height: 31px;

          display: flex;

          align-items: center;
          justify-content: center;

          flex: 0 0 31px;

          border-radius: 7px;

          background: #f0f4f8;

          color: #495057;

          font-size: 13px;
        }


        .invoice-action-btn-text {
          display: flex;

          flex-direction: column;

          min-width: 0;

          flex: 1;
        }


        .invoice-action-btn-text strong {
          color: #212529;

          font-size: 11px;

          line-height: 1.25;

          overflow-wrap: anywhere;
        }


        .invoice-action-btn-text small {
          margin-top: 2px;

          color: #8a94a3;

          font-size: 9px;

          line-height: 1.25;

          overflow-wrap: anywhere;
        }


        .invoice-action-arrow {
          color: #8a94a3;

          font-size: 12px;

          transition:
            transform .18s ease;
        }


        .invoice-action-btn:hover:not(:disabled)
        .invoice-action-arrow {
          transform:
            translateX(3px);

          color: #212529;
        }


        /* Primary */

        .invoice-action-primary {
          border-color: #0d6efd;

          background: #0d6efd;

          color: #ffffff;
        }


        .invoice-action-primary
        .invoice-action-btn-icon {
          background:
            rgba(255,255,255,.16);

          color: #ffffff;
        }


        .invoice-action-primary
        .invoice-action-btn-text
        strong,

        .invoice-action-primary
        .invoice-action-arrow {
          color: #ffffff;
        }


        .invoice-action-primary
        .invoice-action-btn-text
        small {
          color:
            rgba(255,255,255,.78);
        }


        .invoice-action-primary:hover:not(:disabled) {
          background: #0b5ed7;

          border-color: #0b5ed7;

          color: #ffffff;
        }


        /* Vendor */

        .invoice-action-vendor {
          border-color: #cfe3d6;

          background: #ffffff;
        }


        .invoice-action-vendor
        .invoice-action-btn-icon {
          background: #eef8f1;

          color: #198754;
        }


        .invoice-action-vendor:hover:not(:disabled) {
          border-color: #198754;
        }


        /* Disabled */

        .invoice-action-disabled {
          opacity: .65;

          cursor: not-allowed;
        }

      `}</style>

    </div>
  );
};

export default Invoice;