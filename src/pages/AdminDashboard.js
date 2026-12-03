import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

const USERS_KEY = "digitalAssetExchangeUsers";
const ORDERS_KEY = "digitalAssetExchangeOrders";
const PRODUCTS_KEY = "digitalAssetExchangeProducts";
const DELIVERY_RATINGS_KEY = "digitalAssetExchangeDeliveryRatings";

const SUBSCRIPTION_OPTIONS = [1, 3, 6, 12];

const safeArray = (key) => {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
};

const normalize = (value) => String(value || "").trim().toLowerCase();




const getOrderItems = (order) => {
  const items = order?.items || order?.products || [];
  return Array.isArray(items) ? items : [];
};

const getOrderId = (order) => String(order?.id || order?.orderId || "");

const getOrderStatus = (order) =>
  order?.status || order?.orderStatus || "Order Placed";

const getBuyer = (order) => {
  const address = order?.address || order?.customer || {};

  return {
    name:
      address.fullName ||
      address.name ||
      order?.buyerName ||
      order?.userName ||
      "Vendee",
    email: address.email || order?.buyerEmail || order?.userEmail || "N/A",
    phone: address.phone || order?.phone || "N/A",
  };
};

const getDeliveryEmail = (order) =>
  normalize(
    order?.deliveryPersonEmail ||
      order?.deliveredByEmail ||
      order?.deliveryPerson?.email ||
      order?.deliveryPerson ||
      order?.deliveredBy ||
      order?.assignedDeliveryPersonEmail ||
      order?.assignedToEmail ||
      ""
  );

const getDeliveryName = (order) =>
  order?.deliveryPersonName ||
  order?.deliveredByName ||
  order?.deliveryPerson?.name ||
  (typeof order?.deliveryPerson === "string" ? order.deliveryPerson : "") ||
  order?.assignedDeliveryPersonName ||
  "Delivery Person";

const isDeliveryUser = (user) => {
  const role = normalize(user?.role || user?.userRole || user?.accountType);

  return (
    [
      "delivery",
      "deliveryperson",
      "delivery_person",
      "delivery-person",
      "delivery person",
      "delivery partner",
      "delivery_partner",
      "deliverypartner",
    ].includes(role) ||
    user?.deliveryMode === true ||
    user?.isDeliveryPerson === true ||
    user?.isDeliveryPartner === true
  );
};

const getDeliveryDetails = (user) =>
  user?.deliveryDetails || user?.deliveryPersonDetails || {};

const getDeliveryStatus = (user) => {
  const details = getDeliveryDetails(user);

  return normalize(
    user?.deliveryVerificationStatus ||
      details?.verificationStatus ||
      user?.verificationStatus ||
      "pending"
  );
};

const isDeliveryVerified = (user) =>
  user?.deliveryVerified === true ||
  getDeliveryDetails(user)?.deliveryVerified === true ||
  getDeliveryStatus(user) === "approved";

const isDeliveryPending = (user) =>
  !isDeliveryVerified(user) && getDeliveryStatus(user) !== "rejected";

const getDeliveryProfilePhoto = (user) => {
  const details = getDeliveryDetails(user);

  return (
    details?.profilePhoto ||
    details?.photo ||
    user?.profilePhoto ||
    user?.photo ||
    ""
  );
};

const getDeliveryIdPhoto = (user) => {
  const details = getDeliveryDetails(user);

  return (
    details?.idProofPhoto ||
    details?.idProofImage ||
    details?.identityProofPhoto ||
    user?.idProofPhoto ||
    user?.idProofImage ||
    ""
  );
};

const getVendorDetails = (item, users) => {
  const sellerEmail = item?.sellerEmail || item?.vendorEmail || "";

  const vendor = users.find(
    (user) =>
      user?.email &&
      sellerEmail &&
      normalize(user.email) === normalize(sellerEmail)
  );

  const details = vendor?.vendorDetails || {};

  return {
    name: vendor?.name || item?.seller || item?.sellerName || "Vendor",
    email: vendor?.email || sellerEmail || "N/A",
    phone: vendor?.phone || item?.sellerPhone || "N/A",
    businessName:
      details.businessName ||
      item?.businessName ||
      item?.vendorBusinessName ||
      item?.seller ||
      "Vendor Business",
    businessType: details.businessType || item?.businessType || "N/A",
    gstin: details.gstin || item?.gstin || "N/A",
    businessAddress:
      details.businessAddress ||
      item?.businessAddress ||
      item?.vendorAddress ||
      item?.location ||
      "N/A",
    signature: item?.sellerSignature || vendor?.signature || "",
  };
};

const getUniqueVendors = (order, users) => {
  const map = new Map();

  getOrderItems(order).forEach((item) => {
    const vendor = getVendorDetails(item, users);
    const key = normalize(vendor.email || vendor.businessName);

    if (!map.has(key)) map.set(key, vendor);
  });

  return Array.from(map.values());
};

const getSubscription = (user) => user?.subscription || {};

const isSubscriptionActive = (user) => {
  const subscription = getSubscription(user);

  return (
    subscription.status === "Active" &&
    subscription.endDate &&
    new Date(subscription.endDate).getTime() >= Date.now()
  );
};

const addMonths = (date, months) => {
  const result = new Date(date);
  const originalDay = result.getDate();

  result.setMonth(result.getMonth() + Number(months));

  if (result.getDate() !== originalDay) result.setDate(0);

  return result;
};

const getProductName = (product) =>
  product?.name || product?.title || product?.productName || "Unnamed Product";

<<<<<<< HEAD
=======
const getProductVendorEmail = (product) =>
  product?.sellerEmail || product?.vendorEmail || "";

>>>>>>> 6907e8ae1754f2d54037263948e5e1a94eb0106f
const getProductImage = (product) =>
  product?.image ||
  (Array.isArray(product?.images) ? product.images[0] : "") ||
  "";

const getProductStatus = (product) => {
  if (product?.status) return product.status;
  if (product?.active === false || product?.isActive === false) return "Inactive";
  if (product?.soldOut === true) return "Sold Out";
  return "Active";
};

function AdminDashboard() {
  const navigate = useNavigate();

  const [users, setUsers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [deliveryRatings, setDeliveryRatings] = useState([]);

  const [activeTab, setActiveTab] = useState("overview");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [deliveryStatusFilter, setDeliveryStatusFilter] = useState("all");
  const [verificationFilter, setVerificationFilter] = useState("pending");
  const [productStatusFilter, setProductStatusFilter] = useState("all");
  const [productCategoryFilter, setProductCategoryFilter] = useState("all");

  const [subscriptionMonths, setSubscriptionMonths] = useState({});
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedDeliveryPerson, setSelectedDeliveryPerson] = useState(null);
  const [selectedVerificationPerson, setSelectedVerificationPerson] =
    useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);

  const [adminProfile, setAdminProfile] = useState({
    name: "",
    email: "",
    phone: "",
    photo: "",
  });

  const [profileForm, setProfileForm] = useState({
    name: "",
    email: "",
    phone: "",
  });

  const [profilePhotoPreview, setProfilePhotoPreview] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [productForm, setProductForm] = useState({
    name: "",
    category: "",
    price: "",
    oldPrice: "",
    year: "",
    warranty: false,
    description: "",
    stock: "",
    status: "Active",
  });

  const loadData = useCallback(() => {
    setUsers(safeArray(USERS_KEY));
    setOrders(safeArray(ORDERS_KEY));
    setProducts(safeArray(PRODUCTS_KEY));
    setDeliveryRatings(safeArray(DELIVERY_RATINGS_KEY));
    setLoading(false);
  }, []);

  const loadAdminProfile = useCallback(() => {
    let currentUser = {};

    try {
      currentUser = JSON.parse(
        localStorage.getItem("digitalAssetExchangeCurrentUser") || "{}"
      );
    } catch {
      currentUser = {};
    }

    const email =
      currentUser.email ||
      localStorage.getItem("digitalAssetExchangeUserEmail") ||
      "";

    const storedUser = safeArray(USERS_KEY).find(
      (user) => normalize(user.email) === normalize(email)
    );

    const name =
      currentUser.name ||
      storedUser?.name ||
      localStorage.getItem("digitalAssetExchangeUserName") ||
      "Administrator";

    const phone = currentUser.phone || storedUser?.phone || "";

    const role = "admin";
    const photoKey = `digitalAssetExchangeProfilePhoto_${encodeURIComponent(
      normalize(email)
    )}_${encodeURIComponent(role)}`;

    const photo =
      localStorage.getItem(photoKey) ||
      currentUser.profilePhoto ||
      storedUser?.profilePhoto ||
      "";

    const profile = { name, email, phone, photo };

    setAdminProfile(profile);
    setProfileForm({ name, email, phone });
    setProfilePhotoPreview(photo);
  }, []);

  useEffect(() => {
    const loggedIn =
      localStorage.getItem("digitalAssetExchangeLoggedIn") === "true";

    const role = normalize(
      localStorage.getItem("digitalAssetExchangeUserRole")
    );

    if (!loggedIn || role !== "admin") {
      navigate("/admin-login");
      return;
    }

    loadData();
    loadAdminProfile();

    const handleUpdate = () => {
      loadData();
      loadAdminProfile();
    };

    const events = [
      "storage",
      "digitalAssetExchangeOrderUpdated",
      "digitalAssetExchangeOrdersUpdated",
      "digitalAssetExchangeUsersUpdated",
      "digitalAssetExchangeDeliveryRatingUpdated",
      "digitalAssetExchangeProductsUpdated",
      "digitalAssetExchangeProfilePhotoUpdated",
    ];

    events.forEach((event) =>
      window.addEventListener(event, handleUpdate)
    );

    return () => {
      events.forEach((event) =>
        window.removeEventListener(event, handleUpdate)
      );
    };
  }, [loadData, loadAdminProfile, navigate]);

  const vendees = useMemo(
    () => users.filter((user) => normalize(user.role) === "vendee"),
    [users]
  );

  const vendors = useMemo(
    () => users.filter((user) => normalize(user.role) === "vendor"),
    [users]
  );

  const deliveryPersons = useMemo(
    () => users.filter(isDeliveryUser),
    [users]
  );

  const pendingDeliveryPersons = useMemo(
    () => deliveryPersons.filter(isDeliveryPending),
    [deliveryPersons]
  );

  const approvedDeliveryPersons = useMemo(
    () => deliveryPersons.filter(isDeliveryVerified),
    [deliveryPersons]
  );

  const rejectedDeliveryPersons = useMemo(
    () =>
      deliveryPersons.filter(
        (person) => getDeliveryStatus(person) === "rejected"
      ),
    [deliveryPersons]
  );

  const pendingVendors = useMemo(
    () =>
      vendors.filter(
        (vendor) =>
          vendor.vendorStatus === "pending" ||
          (vendor.vendorVerified !== true &&
            vendor.vendorStatus !== "rejected")
      ),
    [vendors]
  );

  const filteredUsers = useMemo(() => {
    const query = normalize(search);
    if (!query) return users;

    return users.filter((user) => {
      const businessName = user.vendorDetails?.businessName || "";

      return (
        normalize(user.name).includes(query) ||
        normalize(user.email).includes(query) ||
        normalize(user.phone).includes(query) ||
        normalize(businessName).includes(query)
      );
    });
  }, [users, search]);

  const filteredOrders = useMemo(() => {
    const query = normalize(search);
    if (!query) return orders;

    return orders.filter((order) => {
      const buyer = getBuyer(order);
      const vendorsForOrder = getUniqueVendors(order, users);

      return (
        normalize(getOrderId(order)).includes(query) ||
        normalize(buyer.name).includes(query) ||
        normalize(buyer.email).includes(query) ||
        vendorsForOrder.some((vendor) =>
          normalize(`${vendor.businessName} ${vendor.email}`).includes(query)
        )
      );
    });
  }, [orders, users, search]);

  const filteredProducts = useMemo(() => {
    const query = normalize(search);

    return products.filter((product) => {
      const vendor = getVendorDetails(product, users);
      const status = getProductStatus(product);

      const matchesSearch =
        !query ||
        normalize(getProductName(product)).includes(query) ||
        normalize(product.category).includes(query) ||
        normalize(vendor.name).includes(query) ||
        normalize(vendor.email).includes(query);

      const matchesStatus =
        productStatusFilter === "all" ||
        normalize(status) === normalize(productStatusFilter);

      const matchesCategory =
        productCategoryFilter === "all" ||
        normalize(product.category) === normalize(productCategoryFilter);

      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [products, users, search, productStatusFilter, productCategoryFilter]);

  const productCategories = useMemo(
    () => [...new Set(products.map((product) => product.category).filter(Boolean))],
    [products]
  );

  const getOrdersForDeliveryPerson = useCallback(
    (person) => {
      const email = normalize(person.email);
      const id = String(person.id || "");

      return orders.filter((order) => {
        const assignedEmail = getDeliveryEmail(order);
        const assignedId = String(
          order?.deliveryPersonId ||
            order?.assignedDeliveryPersonId ||
            order?.assignedTo ||
            ""
        );

        return (
          (email && assignedEmail === email) ||
          (id && assignedId === id)
        );
      });
    },
    [orders]
  );

  const getRatingsForDeliveryPerson = useCallback(
    (person) => {
      const email = normalize(person.email);
      const id = String(person.id || "");

      return deliveryRatings.filter((rating) => {
        const ratingEmail = normalize(
          rating.deliveryPersonEmail || rating.deliveryPerson
        );

        const ratingId = String(
          rating.deliveryPersonId || rating.deliveryId || ""
        );

        return (
          (email && ratingEmail === email) ||
          (id && ratingId === id)
        );
      });
    },
    [deliveryRatings]
  );

  const deliveryStats = useMemo(() => {
    let assigned = 0;
    let delivered = 0;
    let pending = 0;
    let outForDelivery = 0;

    deliveryPersons.forEach((person) => {
      const personOrders = getOrdersForDeliveryPerson(person);
      assigned += personOrders.length;

      personOrders.forEach((order) => {
        const status = getOrderStatus(order);

        if (status === "Delivered") delivered++;
        else if (status === "Out for Delivery") outForDelivery++;
        else if (status !== "Cancelled") pending++;
      });
    });

    return { assigned, delivered, pending, outForDelivery };
  }, [deliveryPersons, getOrdersForDeliveryPerson]);

  const filteredDeliveryPersons = useMemo(() => {
    const query = normalize(search);

    return deliveryPersons.filter((person) => {
      const personOrders = getOrdersForDeliveryPerson(person);

      const isActive =
        person.accountStatus !== "Inactive" &&
        person.status !== "Inactive" &&
        person.isActive !== false;

      const matchesSearch =
        !query ||
        normalize(person.name).includes(query) ||
        normalize(person.email).includes(query) ||
        normalize(person.phone).includes(query) ||
        personOrders.some((order) =>
          normalize(getOrderId(order)).includes(query)
        );

      const matchesStatus =
        deliveryStatusFilter === "all" ||
        (deliveryStatusFilter === "active" && isActive) ||
        (deliveryStatusFilter === "inactive" && !isActive);

      return matchesSearch && matchesStatus;
    });
  }, [
    deliveryPersons,
    search,
    deliveryStatusFilter,
    getOrdersForDeliveryPerson,
  ]);

  const filteredVerificationPersons = useMemo(() => {
    const query = normalize(search);

    return deliveryPersons.filter((person) => {
      const details = getDeliveryDetails(person);
      const status = getDeliveryStatus(person);

      const matchesSearch =
        !query ||
        normalize(person.name || details.fullName).includes(query) ||
        normalize(person.email || details.email).includes(query) ||
        normalize(person.phone || details.phone).includes(query);

      const matchesStatus =
        verificationFilter === "all" ||
        (verificationFilter === "pending" && isDeliveryPending(person)) ||
        (verificationFilter === "approved" && isDeliveryVerified(person)) ||
        (verificationFilter === "rejected" && status === "rejected");

      return matchesSearch && matchesStatus;
    });
  }, [deliveryPersons, search, verificationFilter]);

  const activeDeliveryCount = deliveryPersons.filter(
    (person) =>
      person.accountStatus !== "Inactive" &&
      person.status !== "Inactive" &&
      person.isActive !== false
  ).length;

  const saveUsers = (updatedUsers) => {
    setUsers(updatedUsers);
    localStorage.setItem(USERS_KEY, JSON.stringify(updatedUsers));
    window.dispatchEvent(new Event("digitalAssetExchangeUsersUpdated"));
  };

<<<<<<< HEAD
=======
  const saveOrders = (updatedOrders) => {
    setOrders(updatedOrders);
    localStorage.setItem(ORDERS_KEY, JSON.stringify(updatedOrders));
    window.dispatchEvent(new Event("digitalAssetExchangeOrderUpdated"));
  };

>>>>>>> 6907e8ae1754f2d54037263948e5e1a94eb0106f
  const saveProducts = (updatedProducts) => {
    setProducts(updatedProducts);
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify(updatedProducts));
    window.dispatchEvent(new Event("digitalAssetExchangeProductsUpdated"));
    window.dispatchEvent(new Event("storage"));
  };

  const approveVendor = (userId) => {
    const updatedUsers = users.map((user) =>
      String(user.id) === String(userId)
        ? { ...user, vendorVerified: true, vendorStatus: "approved" }
        : user
    );

    saveUsers(updatedUsers);
    alert("Vendor approved successfully.");
  };

  const rejectVendor = (userId) => {
    const reason = window.prompt("Enter the reason for rejecting this vendor:");
    if (reason === null) return;

    if (!reason.trim()) {
      alert("Rejection reason is required.");
      return;
    }

    const updatedUsers = users.map((user) =>
      String(user.id) === String(userId)
        ? {
            ...user,
            vendorVerified: false,
            vendorStatus: "rejected",
            vendorRejectionReason: reason.trim(),
            vendorRejectedAt: new Date().toISOString(),
          }
        : user
    );

    saveUsers(updatedUsers);
    alert("Vendor rejected successfully.");
  };

  const approveDeliveryPerson = (userId) => {
    const person = users.find((user) => String(user.id) === String(userId));
    if (!person) return;

    if (
      !window.confirm(
        `Are you sure you want to approve ${person.name || person.email}?`
      )
    ) {
      return;
    }

    const now = new Date().toISOString();

    const updatedUsers = users.map((user) => {
      if (String(user.id) !== String(userId)) return user;

      const details = getDeliveryDetails(user);

      return {
        ...user,
        deliveryVerified: true,
        deliveryVerificationStatus: "approved",
        deliveryVerifiedAt: now,
        deliveryVerifiedBy: "admin",
        deliveryRejectionReason: "",
        deliveryDetails: {
          ...details,
          verificationStatus: "approved",
          deliveryVerified: true,
          verifiedAt: now,
        },
      };
    });

    saveUsers(updatedUsers);
    setSelectedVerificationPerson(null);
    alert("Delivery person approved successfully.");
  };

  const rejectDeliveryPerson = (userId) => {
    const person = users.find((user) => String(user.id) === String(userId));
    if (!person) return;

    const reason = window.prompt(
      "Enter the reason for rejecting this delivery person:"
    );

    if (reason === null) return;

    if (!reason.trim()) {
      alert("Please enter a rejection reason.");
      return;
    }

    const now = new Date().toISOString();

    const updatedUsers = users.map((user) => {
      if (String(user.id) !== String(userId)) return user;

      const details = getDeliveryDetails(user);

      return {
        ...user,
        deliveryVerified: false,
        deliveryVerificationStatus: "rejected",
        deliveryRejectionReason: reason.trim(),
        deliveryRejectedAt: now,
        deliveryRejectedBy: "admin",
        deliveryDetails: {
          ...details,
          verificationStatus: "rejected",
          deliveryVerified: false,
          rejectionReason: reason.trim(),
          rejectedAt: now,
        },
      };
    });

    saveUsers(updatedUsers);
    setSelectedVerificationPerson(null);
    alert("Delivery person registration rejected.");
  };

  const setSubscriptionDuration = (userId, months) => {
    setSubscriptionMonths((prev) => ({
      ...prev,
      [userId]: Number(months),
    }));
  };

  const activateSubscription = (userId) => {
    const months = Number(subscriptionMonths[userId] || 0);

    if (!SUBSCRIPTION_OPTIONS.includes(months)) {
      alert("Please choose a subscription duration.");
      return;
    }

    const start = new Date();
    const end = addMonths(start, months);

    const updatedUsers = users.map((user) =>
      String(user.id) === String(userId)
        ? {
            ...user,
            subscription: {
              months,
              startDate: start.toISOString(),
              endDate: end.toISOString(),
              status: "Active",
              updatedBy: "admin",
              updatedAt: new Date().toISOString(),
            },
          }
        : user
    );

    saveUsers(updatedUsers);
    alert(`${months}-month subscription activated successfully.`);
  };

  const deactivateSubscription = (userId) => {
    const updatedUsers = users.map((user) =>
      String(user.id) === String(userId)
        ? {
            ...user,
            subscription: {
              ...(user.subscription || {}),
              status: "Inactive",
            },
          }
        : user
    );

    saveUsers(updatedUsers);
  };

  const toggleDeliveryAccount = (person) => {
    if (!isDeliveryVerified(person)) {
      alert("Approve the delivery registration before activating this account.");
      return;
    }

    const currentlyActive =
      person.accountStatus !== "Inactive" &&
      person.status !== "Inactive" &&
      person.isActive !== false;

    const nextStatus = currentlyActive ? "Inactive" : "Active";

    if (
      !window.confirm(
        `Are you sure you want to mark ${person.name || person.email} as ${nextStatus}?`
      )
    ) {
      return;
    }

    const updatedUsers = users.map((user) =>
      String(user.id) === String(person.id)
        ? {
            ...user,
            accountStatus: nextStatus,
            isActive: !currentlyActive,
            deliveryStatusUpdatedAt: new Date().toISOString(),
            deliveryStatusUpdatedBy: "admin",
          }
        : user
    );

    saveUsers(updatedUsers);
  };

  const deleteUser = (userId) => {
    const user = users.find((item) => String(item.id) === String(userId));
    if (!user) return;

    if (
      !window.confirm(
        `Are you sure you want to delete ${user.name || user.email}?`
      )
    ) {
      return;
    }

    saveUsers(
      users.filter((item) => String(item.id) !== String(userId))
    );

    setSelectedDeliveryPerson(null);
    setSelectedVerificationPerson(null);
    alert("Account deleted successfully.");
  };

  // PRODUCT MANAGEMENT

  const openProductEditor = (product) => {
    setSelectedProduct(product);

    setProductForm({
      name: getProductName(product),
      category: product.category || "",
      price: product.price ?? "",
      oldPrice: product.oldPrice ?? "",
      year: product.year ?? "",
      warranty: Boolean(product.warranty),
      description: product.description || "",
      stock:
        product.stock ??
        product.quantity ??
        product.inventory ??
        "",
      status: getProductStatus(product),
    });
  };

  const closeProductEditor = () => {
    setSelectedProduct(null);
    setProductForm({
      name: "",
      category: "",
      price: "",
      oldPrice: "",
      year: "",
      warranty: false,
      description: "",
      stock: "",
      status: "Active",
    });
  };

  const updateProduct = (event) => {
    event.preventDefault();

    if (!selectedProduct) return;

    if (!productForm.name.trim() || !productForm.category.trim()) {
      alert("Product name and category are required.");
      return;
    }

    if (productForm.price === "" || Number(productForm.price) < 0) {
      alert("Please enter a valid product price.");
      return;
    }

    const updatedProducts = products.map((product) => {
      if (String(product.id) !== String(selectedProduct.id)) return product;

      const updatedProduct = {
        ...product,
        name: productForm.name.trim(),
        title: productForm.name.trim(),
        category: productForm.category.trim(),
        price: Number(productForm.price),
        oldPrice:
          productForm.oldPrice === "" ? 0 : Number(productForm.oldPrice),
        year: productForm.year === "" ? product.year : Number(productForm.year),
        warranty: productForm.warranty,
        description: productForm.description,
        updatedAt: new Date().toISOString(),
        updatedBy: "admin",
      };

      if (
        product.stock !== undefined ||
        product.quantity !== undefined ||
        product.inventory !== undefined ||
        productForm.stock !== ""
      ) {
        updatedProduct.stock =
          productForm.stock === "" ? 0 : Number(productForm.stock);

        if (product.quantity !== undefined) {
          updatedProduct.quantity = updatedProduct.stock;
        }

        if (product.inventory !== undefined) {
          updatedProduct.inventory = updatedProduct.stock;
        }
      }

      if (productForm.status === "Inactive") {
        updatedProduct.status = "Inactive";
        updatedProduct.active = false;
        updatedProduct.isActive = false;
        updatedProduct.soldOut = false;
      } else if (productForm.status === "Sold Out") {
        updatedProduct.status = "Sold Out";
        updatedProduct.soldOut = true;
        updatedProduct.active = true;
        updatedProduct.isActive = true;
      } else {
        updatedProduct.status = "Active";
        updatedProduct.active = true;
        updatedProduct.isActive = true;
        updatedProduct.soldOut = false;
      }

      return updatedProduct;
    });

    saveProducts(updatedProducts);
    closeProductEditor();
    alert("Product updated successfully.");
  };

  const deleteProduct = (product) => {
    if (
      !window.confirm(
        `Are you sure you want to delete "${getProductName(product)}"? This action cannot be undone.`
      )
    ) {
      return;
    }

    saveProducts(
      products.filter(
        (item) => String(item.id) !== String(product.id)
      )
    );

    if (selectedProduct?.id === product.id) closeProductEditor();

    alert("Product deleted successfully.");
  };

  const changeProductStatus = (product, status) => {
    const updatedProducts = products.map((item) => {
      if (String(item.id) !== String(product.id)) return item;

      return {
        ...item,
        status,
        active: status !== "Inactive",
        isActive: status !== "Inactive",
        soldOut: status === "Sold Out",
        updatedAt: new Date().toISOString(),
        updatedBy: "admin",
      };
    });

    saveProducts(updatedProducts);
  };

  // ADMIN PROFILE

  const handleProfilePhoto = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select an image file.");
      return;
    }

    if (file.size > 3 * 1024 * 1024) {
      alert("Profile photo must be smaller than 3 MB.");
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setProfilePhotoPreview(String(reader.result || ""));
    };

    reader.readAsDataURL(file);
  };

  const saveAdminProfile = (event) => {
    event.preventDefault();

    if (!profileForm.name.trim() || !profileForm.email.trim()) {
      alert("Name and email are required.");
      return;
    }

    const oldEmail = adminProfile.email;
    const newEmail = profileForm.email.trim();

    const updatedProfile = {
      ...adminProfile,
      name: profileForm.name.trim(),
      email: newEmail,
      phone: profileForm.phone.trim(),
      photo: profilePhotoPreview,
    };

    const currentUser = {
      name: updatedProfile.name,
      email: updatedProfile.email,
      phone: updatedProfile.phone,
      profilePhoto: updatedProfile.photo,
      role: "admin",
    };

    localStorage.setItem(
      "digitalAssetExchangeCurrentUser",
      JSON.stringify(currentUser)
    );

    localStorage.setItem(
      "digitalAssetExchangeUserName",
      updatedProfile.name
    );

    const oldPhotoKey = `digitalAssetExchangeProfilePhoto_${encodeURIComponent(
      normalize(oldEmail)
    )}_admin`;

    const newPhotoKey = `digitalAssetExchangeProfilePhoto_${encodeURIComponent(
      normalize(newEmail)
    )}_admin`;

    if (updatedProfile.photo) {
      localStorage.setItem(newPhotoKey, updatedProfile.photo);
    }

    if (oldPhotoKey !== newPhotoKey) {
      localStorage.removeItem(oldPhotoKey);
    }

    const updatedUsers = users.map((user) =>
      normalize(user.email) === normalize(oldEmail)
        ? {
            ...user,
            name: updatedProfile.name,
            email: updatedProfile.email,
            phone: updatedProfile.phone,
            profilePhoto: updatedProfile.photo,
          }
        : user
    );

    saveUsers(updatedUsers);
    setAdminProfile(updatedProfile);

    window.dispatchEvent(new Event("digitalAssetExchangeProfilePhotoUpdated"));

    alert("Admin profile updated successfully.");
  };

  const changeAdminPassword = (event) => {
    event.preventDefault();

    if (!currentPassword || !newPassword || !confirmPassword) {
      alert("Please complete all password fields.");
      return;
    }

    if (newPassword.length < 6) {
      alert("New password must contain at least 6 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      alert("New password and confirm password do not match.");
      return;
    }

    let currentUser = {};

    try {
      currentUser = JSON.parse(
        localStorage.getItem("digitalAssetExchangeCurrentUser") || "{}"
      );
    } catch {
      currentUser = {};
    }

    const adminRecord = users.find(
      (user) => normalize(user.email) === normalize(adminProfile.email)
    );

    const storedPassword =
      adminRecord?.password ||
      currentUser.password ||
      localStorage.getItem("digitalAssetExchangeAdminPassword");

    if (storedPassword && storedPassword !== currentPassword) {
      alert("Current password is incorrect.");
      return;
    }

    const updatedUsers = users.map((user) =>
      normalize(user.email) === normalize(adminProfile.email)
        ? { ...user, password: newPassword }
        : user
    );

    if (adminRecord) saveUsers(updatedUsers);

    currentUser.password = newPassword;

    localStorage.setItem(
      "digitalAssetExchangeCurrentUser",
      JSON.stringify(currentUser)
    );

    localStorage.setItem("digitalAssetExchangeAdminPassword", newPassword);

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");

    alert("Password updated successfully.");
  };

  const logout = () => {
    if (!window.confirm("Are you sure you want to logout?")) return;

    localStorage.removeItem("digitalAssetExchangeLoggedIn");
    localStorage.removeItem("digitalAssetExchangeUserRole");
    localStorage.removeItem("digitalAssetExchangeUserName");
    localStorage.removeItem("digitalAssetExchangeCurrentUser");
    localStorage.removeItem("digitalAssetExchangeVendorVerified");

    window.dispatchEvent(new Event("digitalAssetExchangeLogout"));
    navigate("/admin-login");
  };

  const formatDate = (date) => {
    if (!date) return "N/A";

    const parsed = new Date(date);

    return Number.isNaN(parsed.getTime())
      ? String(date)
      : parsed.toLocaleDateString("en-IN");
  };

  const formatDateTime = (date) => {
    if (!date) return "N/A";

    const parsed = new Date(date);

    return Number.isNaN(parsed.getTime())
      ? String(date)
      : parsed.toLocaleString("en-IN");
  };

  const formatCurrency = (value) =>
    Number(value || 0).toLocaleString("en-IN");

  const renderSignature = (signature, name = "", label = "Signature") => {
    const value =
      typeof signature === "string" ? signature.trim() : "";

    if (!value) {
      return <span className="text-muted">Signature unavailable</span>;
    }

    const isImage =
      value.startsWith("data:image/") ||
      value.startsWith("https://") ||
      value.startsWith("http://") ||
      value.startsWith("blob:");

    if (isImage) {
      return (
        <div>
          <img
            src={value}
            alt={`${label} - ${name || "User"}`}
            style={{
              display: "block",
              width: "180px",
              maxWidth: "100%",
              height: "75px",
              objectFit: "contain",
              background: "#fff",
              border: "1px solid #dee2e6",
              borderRadius: "6px",
              padding: "6px",
            }}
          />
          <small className="text-muted">{label}</small>
        </div>
      );
    }

    return (
      <div>
        <div
          style={{
            fontFamily: "cursive",
            fontSize: "22px",
            fontStyle: "italic",
          }}
        >
          {value}
        </div>
        <small className="text-muted">{label}</small>
      </div>
    );
  };

  const pageTitles = {
    overview: "Dashboard Overview",
    products: "Product Management",
    vendees: "Vendee Management",
    vendors: "Vendor Management",
    delivery: "Delivery Management",
    verification: "Delivery Verification",
    orders: "Order Management",
    subscriptions: "Subscriptions",
    profile: "My Admin Profile",
  };

  const navigationItems = [
    { id: "overview", label: "Overview", icon: "speedometer2" },
    { id: "products", label: "Products", icon: "box-seam" },
    { id: "vendees", label: "Vendees", icon: "people" },
    { id: "vendors", label: "Vendors", icon: "shop" },
    { id: "delivery", label: "Delivery Persons", icon: "truck" },
    {
      id: "verification",
      label: "Delivery Verification",
      icon: "person-check",
      badge: pendingDeliveryPersons.length,
    },
    { id: "orders", label: "Orders", icon: "cart-check" },
    { id: "subscriptions", label: "Subscriptions", icon: "calendar-check" },
  ];

  const changeTab = (tab) => {
    setActiveTab(tab);
    setSidebarOpen(false);
    setSearch("");
  };

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-primary" role="status"></div>
        <p className="mt-3">Loading admin dashboard...</p>
      </div>
    );
  }

  return (
    <div className="admin-shell">
      <style>{`
        .admin-shell {
          min-height: 100vh;
          display: flex;
          background: #f4f6fb;
          color: #1e293b;
          font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        }

        .admin-sidebar {
          width: 260px;
          min-width: 260px;
          min-height: 100vh;
          height: 100vh;
          position: fixed;
          top: 0;
          left: 0;
          z-index: 1050;
          display: flex;
          flex-direction: column;
          background: #111827;
          color: #cbd5e1;
          transition: transform .25s ease;
        }

        .admin-brand {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 25px 22px;
          border-bottom: 1px solid rgba(255,255,255,.08);
        }

        .admin-brand-icon {
          width: 42px;
          height: 42px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 12px;
          color: #fff;
          background: linear-gradient(135deg, #2563eb, #06b6d4);
          font-size: 21px;
        }

        .admin-brand-name {
          color: #fff;
          font-size: 17px;
          font-weight: 800;
          margin: 0;
        }

        .admin-brand-caption {
          color: #94a3b8;
          font-size: 11px;
          margin: 2px 0 0;
        }

        .admin-sidebar-label {
          padding: 22px 22px 10px;
          color: #64748b;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.4px;
          text-transform: uppercase;
        }

        .admin-sidebar-nav {
          padding: 0 12px;
          display: flex;
          flex-direction: column;
          gap: 5px;
          overflow-y: auto;
        }

        .admin-nav-item {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 13px;
          border: 0;
          border-radius: 9px;
          padding: 12px 14px;
          color: #aebbd0;
          background: transparent;
          text-align: left;
          font-size: 13px;
          font-weight: 600;
        }

        .admin-nav-item:hover {
          color: #fff;
          background: rgba(255,255,255,.08);
        }

        .admin-nav-item.active {
          color: #fff;
          background: #2563eb;
        }

        .admin-nav-item i {
          width: 19px;
          font-size: 17px;
          text-align: center;
        }

        .admin-nav-badge {
          margin-left: auto;
          min-width: 21px;
          height: 21px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 0 6px;
          border-radius: 20px;
          background: #ef4444;
          color: white;
          font-size: 11px;
          font-weight: 800;
        }

        .admin-sidebar-bottom {
          margin-top: auto;
          padding: 16px 12px 22px;
          border-top: 1px solid rgba(255,255,255,.08);
        }

        .admin-sidebar-bottom button {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 12px;
          border: 0;
          border-radius: 9px;
          padding: 12px 14px;
          color: #aebbd0;
          background: transparent;
          font-size: 13px;
          font-weight: 600;
          text-align: left;
        }

        .admin-sidebar-bottom button:hover {
          color: #fff;
          background: rgba(255,255,255,.08);
        }

        .admin-sidebar-bottom .admin-logout {
          color: #fca5a5;
        }

        .admin-main {
          width: calc(100% - 260px);
          min-height: 100vh;
          margin-left: 260px;
        }

        .admin-topbar {
          min-height: 82px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          padding: 15px 30px;
          background: #fff;
          border-bottom: 1px solid #e8edf4;
          position: sticky;
          top: 0;
          z-index: 100;
        }

        .admin-topbar-left {
          display: flex;
          align-items: center;
          gap: 14px;
          min-width: 180px;
        }

        .admin-page-title {
          margin: 0;
          color: #172033;
          font-size: 21px;
          font-weight: 800;
        }

        .admin-page-subtitle {
          margin: 4px 0 0;
          color: #8792a5;
          font-size: 12px;
        }

        .admin-topbar-search {
          width: min(420px, 42%);
          position: relative;
        }

        .admin-topbar-search i {
          position: absolute;
          top: 50%;
          left: 14px;
          transform: translateY(-50%);
          color: #94a3b8;
        }

        .admin-topbar-search input {
          width: 100%;
          height: 42px;
          padding: 8px 14px 8px 40px;
          border: 1px solid #e2e8f0;
          border-radius: 9px;
          outline: none;
          background: #f8fafc;
          font-size: 13px;
        }

        .admin-profile-button {
          display: flex;
          align-items: center;
          gap: 10px;
          border: 0;
          background: transparent;
          text-align: left;
          border-radius: 10px;
          padding: 5px 8px;
        }

        .admin-profile-button:hover {
          background: #f1f5f9;
        }

        .admin-profile-avatar {
          width: 42px;
          height: 42px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          color: #1d4ed8;
          background: #dbeafe;
          font-size: 17px;
          overflow: hidden;
          flex-shrink: 0;
        }

        .admin-profile-avatar img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .admin-profile-name {
          color: #1e293b;
          font-size: 12px;
          font-weight: 800;
        }

        .admin-profile-role {
          color: #94a3b8;
          font-size: 11px;
        }

        .admin-content {
          padding: 28px 30px 40px;
        }

        .admin-mobile-menu {
          display: none;
          width: 39px;
          height: 39px;
          border: 1px solid #e2e8f0;
          border-radius: 9px;
          background: #fff;
          color: #334155;
          font-size: 19px;
        }

        .admin-sidebar-overlay {
          display: none;
        }

        .admin-shell .card {
          border: 1px solid #e9edf4 !important;
          border-radius: 13px !important;
          box-shadow: 0 3px 14px rgba(15,23,42,.035) !important;
        }

        .admin-shell .card-body {
          padding: 22px;
        }

        .admin-shell .table {
          font-size: 13px;
          margin-bottom: 0;
        }

        .admin-shell .table th {
          padding: 13px 12px;
          color: #475569;
          background: #f8fafc;
          font-size: 11px;
          font-weight: 800;
          text-transform: uppercase;
          white-space: nowrap;
        }

        .admin-shell .table td {
          padding: 13px 12px;
          color: #334155;
        }

        .admin-shell .table > :not(caption) > * > * {
          border-color: #edf0f5;
        }

        .admin-shell .form-control,
        .admin-shell .form-select {
          border-color: #e2e8f0;
          border-radius: 8px;
          font-size: 13px;
        }

        .admin-shell .btn {
          border-radius: 8px;
          font-size: 12px;
          font-weight: 600;
        }

        .admin-stat-card {
          position: relative;
          overflow: hidden;
        }

        .admin-stat-icon {
          width: 44px;
          height: 44px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 12px;
          font-size: 20px;
        }

        .admin-section-heading {
          color: #172033;
          font-size: 16px;
          font-weight: 800;
        }

        .admin-product-image {
          width: 55px;
          height: 55px;
          object-fit: contain;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
        }

        .admin-profile-large {
          width: 115px;
          height: 115px;
          border-radius: 50%;
          background: #dbeafe;
          color: #2563eb;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          font-size: 45px;
          border: 4px solid #fff;
          box-shadow: 0 0 0 1px #dbeafe;
        }

        .admin-profile-large img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        @media (max-width: 991px) {
          .admin-sidebar {
            transform: translateX(-100%);
            box-shadow: 12px 0 35px rgba(0,0,0,.15);
          }

          .admin-sidebar.show {
            transform: translateX(0);
          }

          .admin-sidebar-overlay {
            display: block;
            position: fixed;
            inset: 0;
            z-index: 1040;
            background: rgba(15,23,42,.55);
          }

          .admin-main {
            width: 100%;
            margin-left: 0;
          }

          .admin-mobile-menu {
            display: inline-flex;
            align-items: center;
            justify-content: center;
          }

          .admin-content {
            padding: 22px 18px 35px;
          }

          .admin-topbar {
            padding: 13px 18px;
          }
        }

        @media (max-width: 575px) {
          .admin-topbar {
            flex-wrap: wrap;
            gap: 12px;
          }

          .admin-topbar-left {
            flex: 1;
          }

          .admin-topbar-search {
            width: 100%;
            order: 3;
          }

          .admin-profile-info {
            display: none;
          }

          .admin-page-title {
            font-size: 17px;
          }

          .admin-content {
            padding: 16px 12px 28px;
          }

          .admin-shell .card-body {
            padding: 16px;
          }
        }
      `}</style>

      {sidebarOpen && (
        <div
          className="admin-sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <aside className={`admin-sidebar ${sidebarOpen ? "show" : ""}`}>
        <div className="admin-brand">
          <div className="admin-brand-icon">
            <i className="bi bi-grid-1x2-fill"></i>
          </div>
          <div>
            <p className="admin-brand-name">Digital Exchange</p>
            <p className="admin-brand-caption">Administration Panel</p>
          </div>
        </div>

        <div className="admin-sidebar-label">Workspace</div>

        <nav className="admin-sidebar-nav">
          {navigationItems.map((item) => (
            <button
              type="button"
              key={item.id}
              className={`admin-nav-item ${
                activeTab === item.id ? "active" : ""
              }`}
              onClick={() => changeTab(item.id)}
            >
              <i className={`bi bi-${item.icon}`}></i>
              <span>{item.label}</span>

              {item.badge > 0 && (
                <span className="admin-nav-badge">{item.badge}</span>
              )}

              {item.id === "delivery" && (
                <span className="admin-nav-badge">
                  {deliveryPersons.length}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="admin-sidebar-label">Account</div>

        <div className="admin-sidebar-bottom">
          <button
            type="button"
            onClick={() => changeTab("profile")}
            style={{
              color: activeTab === "profile" ? "#fff" : undefined,
              background:
                activeTab === "profile" ? "rgba(37,99,235,.35)" : undefined,
            }}
          >
            <i className="bi bi-person-circle"></i>
            My Profile
          </button>

          <button type="button" onClick={() => navigate("/invoices")}>
            <i className="bi bi-receipt"></i>
            View All Invoices
          </button>

          <button type="button" className="admin-logout" onClick={logout}>
            <i className="bi bi-box-arrow-right"></i>
            Logout
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              type="button"
              className="admin-mobile-menu"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <i className="bi bi-list"></i>
            </button>

            <div>
              <h1 className="admin-page-title">
                {pageTitles[activeTab] || "Admin Dashboard"}
              </h1>
              <p className="admin-page-subtitle">
                Welcome back. Here's what's happening in your marketplace.
              </p>
            </div>
          </div>

          {activeTab !== "profile" && (
            <div className="admin-topbar-search">
              <i className="bi bi-search"></i>
              <input
                type="text"
                placeholder={`Search ${activeTab}...`}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          )}

          <button
            type="button"
            className="admin-profile-button"
            onClick={() => changeTab("profile")}
            title="Open admin profile"
          >
            <div className="admin-profile-avatar">
              {adminProfile.photo ? (
                <img src={adminProfile.photo} alt="Admin profile" />
              ) : (
                <i className="bi bi-person-fill"></i>
              )}
            </div>
            <div className="admin-profile-info">
              <div className="admin-profile-name">
                {adminProfile.name || "Administrator"}
              </div>
              <div className="admin-profile-role">Super Admin</div>
            </div>
            <i className="bi bi-chevron-down text-muted small"></i>
          </button>
        </header>

        <div className="admin-content">
          {pendingDeliveryPersons.length > 0 && activeTab !== "profile" && (
            <div className="alert alert-warning d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">
              <div>
                <i className="bi bi-bell-fill me-2"></i>
                <strong>
                  {pendingDeliveryPersons.length} delivery registration(s)
                </strong>{" "}
                waiting for admin verification.
              </div>

              <button
                className="btn btn-sm btn-dark"
                onClick={() => {
                  setSearch("");
                  setVerificationFilter("pending");
                  changeTab("verification");
                }}
              >
                Review Registrations
              </button>
            </div>
          )}

          {/* OVERVIEW */}
          {activeTab === "overview" && (
            <div>
              <div className="row g-3 mb-4">
                {[
                  {
                    label: "Total Vendees",
                    value: vendees.length,
                    icon: "people",
                    color: "primary",
                    bg: "#dbeafe",
                  },
                  {
                    label: "Total Vendors",
                    value: vendors.length,
                    icon: "shop",
                    color: "success",
                    bg: "#dcfce7",
                  },
                  {
                    label: "Pending Vendors",
                    value: pendingVendors.length,
                    icon: "hourglass-split",
                    color: "warning",
                    bg: "#fef3c7",
                  },
                  {
                    label: "Total Products",
                    value: products.length,
                    icon: "box-seam",
                    color: "info",
                    bg: "#cffafe",
                  },
                  {
                    label: "Total Orders",
                    value: orders.length,
                    icon: "cart-check",
                    color: "primary",
                    bg: "#dbeafe",
                  },
                  {
                    label: "Delivery Persons",
                    value: deliveryPersons.length,
                    icon: "truck",
                    color: "success",
                    bg: "#dcfce7",
                  },
                  {
                    label: "Active Delivery Persons",
                    value: activeDeliveryCount,
                    icon: "person-check",
                    color: "success",
                    bg: "#dcfce7",
                  },
                  {
                    label: "Pending Verification",
                    value: pendingDeliveryPersons.length,
                    icon: "person-exclamation",
                    color: "danger",
                    bg: "#fee2e2",
                  },
                ].map((item) => (
                  <div className="col-sm-6 col-xl-3" key={item.label}>
                    <div className="card admin-stat-card h-100">
                      <div className="card-body">
                        <div className="d-flex justify-content-between align-items-center gap-2">
                          <div>
                            <small className="text-muted">{item.label}</small>
                            <h3 className="fw-bold mb-0 mt-2">
                              {item.value}
                            </h3>
                          </div>
                          <div
                            className="admin-stat-icon"
                            style={{
                              color: `var(--bs-${item.color})`,
                              background: item.bg,
                            }}
                          >
                            <i className={`bi bi-${item.icon}`}></i>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="row g-3 mb-4">
                <div className="col-lg-6">
                  <div className="card h-100">
                    <div className="card-body">
                      <h5 className="admin-section-heading">
                        <i className="bi bi-shop-window me-2 text-primary"></i>
                        Marketplace Summary
                      </h5>
                      <hr />

                      {[
                        ["Products", products.length],
                        ["Vendees", vendees.length],
                        ["Vendors", vendors.length],
                        ["Delivery Persons", deliveryPersons.length],
                        ["Orders", orders.length],
                      ].map(([label, value]) => (
                        <div
                          className="d-flex justify-content-between py-2"
                          key={label}
                        >
                          <span className="text-muted">{label}</span>
                          <strong>{value}</strong>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="col-lg-6">
                  <div className="card h-100">
                    <div className="card-body">
                      <h5 className="admin-section-heading">
                        <i className="bi bi-truck me-2 text-success"></i>
                        Delivery Summary
                      </h5>
                      <hr />

                      {[
                        ["Assigned Orders", deliveryStats.assigned],
                        ["Delivered Orders", deliveryStats.delivered],
                        ["Pending Orders", deliveryStats.pending],
                        ["Out for Delivery", deliveryStats.outForDelivery],
                      ].map(([label, value]) => (
                        <div
                          className="d-flex justify-content-between py-2"
                          key={label}
                        >
                          <span className="text-muted">{label}</span>
                          <strong>{value}</strong>
                        </div>
                      ))}

                      <button
                        className="btn btn-primary btn-sm mt-3"
                        onClick={() => changeTab("delivery")}
                      >
                        Manage Delivery Persons
                      </button>

                      <button
                        className="btn btn-outline-warning btn-sm mt-3 ms-2"
                        onClick={() => {
                          setVerificationFilter("pending");
                          changeTab("verification");
                        }}
                      >
                        Verify ({pendingDeliveryPersons.length})
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="card-body">
                  <h5 className="admin-section-heading">
                    <i className="bi bi-lightning-charge me-2 text-warning"></i>
                    Quick Actions
                  </h5>
                  <hr />

                  <div className="d-flex flex-wrap gap-2">
                    <button
                      className="btn btn-primary"
                      onClick={() => changeTab("products")}
                    >
                      <i className="bi bi-box-seam me-1"></i> Manage Products
                    </button>
                    <button
                      className="btn btn-success"
                      onClick={() => changeTab("vendors")}
                    >
                      <i className="bi bi-shop me-1"></i> Manage Vendors
                    </button>
                    <button
                      className="btn btn-info text-white"
                      onClick={() => changeTab("delivery")}
                    >
                      <i className="bi bi-truck me-1"></i> Delivery Persons
                    </button>
                    <button
                      className="btn btn-warning"
                      onClick={() => changeTab("subscriptions")}
                    >
                      <i className="bi bi-calendar-check me-1"></i> Subscriptions
                    </button>
                    <button
                      className="btn btn-dark"
                      onClick={() => navigate("/invoices")}
                    >
                      <i className="bi bi-receipt me-1"></i> View Invoices
                    </button>
                    <button
                      className="btn btn-outline-danger"
                      onClick={() => {
                        setVerificationFilter("pending");
                        changeTab("verification");
                      }}
                    >
                      <i className="bi bi-shield-check me-1"></i> Delivery Verification
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PRODUCTS */}
          {activeTab === "products" && (
            <div className="card">
              <div className="card-body">
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                  <div>
                    <h5 className="admin-section-heading mb-1">
                      Vendor Product Management
                    </h5>
                    <p className="text-muted mb-0">
                      View, edit, activate, deactivate and remove marketplace products.
                    </p>
                  </div>
                  <span className="badge bg-primary fs-6">
                    {products.length} Products
                  </span>
                </div>

                <div className="row g-2 mb-3">
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">
                      Search products
                    </label>
                    <input
                      className="form-control"
                      placeholder="Product, vendor, category..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>

                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">
                      Filter by category
                    </label>
                    <select
                      className="form-select"
                      value={productCategoryFilter}
                      onChange={(e) =>
                        setProductCategoryFilter(e.target.value)
                      }
                    >
                      <option value="all">All Categories</option>
                      {productCategories.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">
                      Filter by status
                    </label>
                    <select
                      className="form-select"
                      value={productStatusFilter}
                      onChange={(e) => setProductStatusFilter(e.target.value)}
                    >
                      <option value="all">All Products</option>
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                      <option value="Sold Out">Sold Out</option>
                    </select>
                  </div>
                </div>

                <div className="row g-3 mb-3">
                  <div className="col-sm-4">
                    <div className="border rounded-3 p-3">
                      <small className="text-muted">Total Products</small>
                      <h4 className="fw-bold mb-0">{products.length}</h4>
                    </div>
                  </div>
                  <div className="col-sm-4">
                    <div className="border rounded-3 p-3">
                      <small className="text-muted">Active Products</small>
                      <h4 className="fw-bold text-success mb-0">
                        {products.filter((p) => getProductStatus(p) === "Active").length}
                      </h4>
                    </div>
                  </div>
                  <div className="col-sm-4">
                    <div className="border rounded-3 p-3">
                      <small className="text-muted">Inactive / Sold Out</small>
                      <h4 className="fw-bold text-warning mb-0">
                        {products.filter((p) => getProductStatus(p) !== "Active").length}
                      </h4>
                    </div>
                  </div>
                </div>

                <div className="table-responsive">
                  <table className="table table-hover align-middle">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Vendor</th>
                        <th>Category</th>
                        <th>Price</th>
                        <th>Stock</th>
                        <th>Status</th>
                        <th>Uploaded</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProducts.map((product, index) => {
                        const vendor = getVendorDetails(product, users);
                        const status = getProductStatus(product);
                        const stock =
                          product.stock ??
                          product.quantity ??
                          product.inventory ??
                          "N/A";

                        return (
                          <tr key={product.id || index}>
                            <td>
                              <div className="d-flex align-items-center gap-2">
                                {getProductImage(product) ? (
                                  <img
                                    className="admin-product-image"
                                    src={getProductImage(product)}
                                    alt={getProductName(product)}
                                  />
                                ) : (
                                  <div className="admin-product-image d-flex align-items-center justify-content-center">
                                    <i className="bi bi-image text-muted fs-4"></i>
                                  </div>
                                )}
                                <div>
                                  <strong>{getProductName(product)}</strong>
                                  <div className="small text-muted">
                                    ID: {product.id || "N/A"}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td>
                              <strong>{vendor.businessName}</strong>
                              <div className="small text-muted">{vendor.email}</div>
                            </td>
                            <td>{product.category || "N/A"}</td>
                            <td className="fw-semibold">
                              ₹{formatCurrency(product.price)}
                            </td>
                            <td>{stock}</td>
                            <td>
                              <span
                                className={`badge ${
                                  status === "Active"
                                    ? "bg-success"
                                    : status === "Sold Out"
                                    ? "bg-warning text-dark"
                                    : "bg-secondary"
                                }`}
                              >
                                {status}
                              </span>
                            </td>
                            <td>{formatDate(product.createdAt)}</td>
                            <td>
                              <div className="d-flex flex-wrap gap-1">
                                <button
                                  className="btn btn-sm btn-outline-primary"
                                  onClick={() => openProductEditor(product)}
                                  title="Edit product"
                                >
                                  <i className="bi bi-pencil"></i>
                                </button>

                                <button
                                  className="btn btn-sm btn-outline-success"
                                  onClick={() =>
                                    changeProductStatus(product, "Active")
                                  }
                                  title="Activate product"
                                >
                                  <i className="bi bi-check-circle"></i>
                                </button>

                                <button
                                  className="btn btn-sm btn-outline-warning"
                                  onClick={() =>
                                    changeProductStatus(product, "Inactive")
                                  }
                                  title="Deactivate product"
                                >
                                  <i className="bi bi-pause-circle"></i>
                                </button>

                                <button
                                  className="btn btn-sm btn-outline-secondary"
                                  onClick={() =>
                                    changeProductStatus(product, "Sold Out")
                                  }
                                  title="Mark sold out"
                                >
                                  <i className="bi bi-bag-x"></i>
                                </button>

                                <button
                                  className="btn btn-sm btn-outline-danger"
                                  onClick={() => deleteProduct(product)}
                                  title="Delete product"
                                >
                                  <i className="bi bi-trash"></i>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}

                      {filteredProducts.length === 0 && (
                        <tr>
                          <td colSpan="8" className="text-center text-muted py-4">
                            No products found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* VENDEES */}
          {activeTab === "vendees" && (
            <div className="card">
              <div className="card-body">
                <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
                  <div>
                    <h5 className="admin-section-heading mb-1">
                      Vendee Management
                    </h5>
                    <p className="text-muted mb-0">
                      Manage registered vendee accounts and signatures.
                    </p>
                  </div>
                  <span className="badge bg-primary fs-6">
                    {vendees.length} Vendees
                  </span>
                </div>

                <div className="table-responsive">
                  <table className="table table-hover align-middle">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Phone</th>
                        <th>Signature</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers
                        .filter((user) => normalize(user.role) === "vendee")
                        .map((user) => (
                          <tr key={user.id || user.email}>
                            <td><strong>{user.name || "N/A"}</strong></td>
                            <td>{user.email || "N/A"}</td>
                            <td>{user.phone || "N/A"}</td>
                            <td>
                              {renderSignature(
                                user.signature,
                                user.name,
                                "Vendee Signature"
                              )}
                            </td>
                            <td>
                              <div className="d-flex gap-2 flex-wrap">
                                <button
                                  className="btn btn-sm btn-outline-primary"
                                  onClick={() =>
                                    navigate(
                                      `/invoices?buyer=${encodeURIComponent(user.email || "")}`
                                    )
                                  }
                                >
                                  Invoices
                                </button>
                                <button
                                  className="btn btn-sm btn-outline-danger"
                                  onClick={() => deleteUser(user.id)}
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}

                      {filteredUsers.filter(
                        (user) => normalize(user.role) === "vendee"
                      ).length === 0 && (
                        <tr>
                          <td colSpan="5" className="text-center text-muted py-4">
                            No vendees found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* VENDORS */}
          {activeTab === "vendors" && (
            <div className="card">
              <div className="card-body">
                <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
                  <div>
                    <h5 className="admin-section-heading mb-1">
                      Vendor Management
                    </h5>
                    <p className="text-muted mb-0">
                      Approve vendors, manage subscriptions and signatures.
                    </p>
                  </div>
                  <span className="badge bg-success fs-6">
                    {vendors.length} Vendors
                  </span>
                </div>

                <div className="table-responsive">
                  <table className="table table-hover align-middle">
                    <thead>
                      <tr>
                        <th>Vendor</th>
                        <th>Business</th>
                        <th>Email</th>
                        <th>Status</th>
                        <th>Signature</th>
                        <th>Subscription</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers
                        .filter((user) => normalize(user.role) === "vendor")
                        .map((vendor) => {
                          const subscription = getSubscription(vendor);
                          const active = isSubscriptionActive(vendor);

                          return (
                            <tr key={vendor.id || vendor.email}>
                              <td>
                                <strong>{vendor.name || "N/A"}</strong>
                                <div className="small text-muted">
                                  {vendor.phone || "N/A"}
                                </div>
                              </td>
                              <td>
                                <strong>
                                  {vendor.vendorDetails?.businessName || "N/A"}
                                </strong>
                                <div className="small text-muted">
                                  {vendor.vendorDetails?.businessAddress || "N/A"}
                                </div>
                              </td>
                              <td>{vendor.email || "N/A"}</td>
                              <td>
                                <span
                                  className={`badge ${
                                    vendor.vendorStatus === "approved"
                                      ? "bg-success"
                                      : vendor.vendorStatus === "rejected"
                                      ? "bg-danger"
                                      : "bg-warning text-dark"
                                  }`}
                                >
                                  {vendor.vendorStatus || "Pending"}
                                </span>
                              </td>
                              <td>
                                {renderSignature(
                                  vendor.signature,
                                  vendor.name,
                                  "Vendor Signature"
                                )}
                              </td>
                              <td>
                                {active ? (
                                  <span className="badge bg-success">
                                    {subscription.months} Months Active
                                  </span>
                                ) : (
                                  <span className="badge bg-secondary">
                                    Inactive
                                  </span>
                                )}
                                {subscription.endDate && (
                                  <div className="small text-muted mt-1">
                                    Until {formatDate(subscription.endDate)}
                                  </div>
                                )}
                              </td>
                              <td>
                                <div className="d-flex flex-wrap gap-2">
                                  {vendor.vendorStatus !== "approved" && (
                                    <button
                                      className="btn btn-sm btn-success"
                                      onClick={() => approveVendor(vendor.id)}
                                    >
                                      Approve
                                    </button>
                                  )}
                                  {vendor.vendorStatus !== "rejected" && (
                                    <button
                                      className="btn btn-sm btn-outline-danger"
                                      onClick={() => rejectVendor(vendor.id)}
                                    >
                                      Reject
                                    </button>
                                  )}
                                  <button
                                    className="btn btn-sm btn-outline-primary"
                                    onClick={() =>
                                      navigate(
                                        `/invoices?vendor=${encodeURIComponent(vendor.email || "")}`
                                      )
                                    }
                                  >
                                    Invoices
                                  </button>
                                  <button
                                    className="btn btn-sm btn-danger"
                                    onClick={() => deleteUser(vendor.id)}
                                  >
                                    Delete
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}

                      {filteredUsers.filter(
                        (user) => normalize(user.role) === "vendor"
                      ).length === 0 && (
                        <tr>
                          <td colSpan="7" className="text-center text-muted py-4">
                            No vendors found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* DELIVERY VERIFICATION */}
          {activeTab === "verification" && (
            <div className="card">
              <div className="card-body">
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">
                  <div>
                    <h5 className="admin-section-heading mb-1">
                      <i className="bi bi-shield-check me-2 text-primary"></i>
                      Delivery Person Verification
                    </h5>
                    <p className="text-muted mb-0">
                      Review registration details and identity documents.
                    </p>
                  </div>
                  <span className="badge bg-danger fs-6">
                    {pendingDeliveryPersons.length} Pending
                  </span>
                </div>

                <div className="row g-3 mb-4">
                  {[
                    ["Pending Verification", pendingDeliveryPersons.length, "warning"],
                    ["Approved", approvedDeliveryPersons.length, "success"],
                    ["Rejected", rejectedDeliveryPersons.length, "danger"],
                  ].map(([label, value, color]) => (
                    <div className="col-md-4" key={label}>
                      <div className="border rounded-3 p-3 h-100">
                        <small className="text-muted">{label}</small>
                        <h3 className={`fw-bold text-${color} mb-0`}>
                          {value}
                        </h3>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="row g-2 mb-3">
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold">
                      Search delivery person
                    </label>
                    <input
                      className="form-control"
                      placeholder="Search by name, email or phone..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold">
                      Verification status
                    </label>
                    <select
                      className="form-select"
                      value={verificationFilter}
                      onChange={(e) => setVerificationFilter(e.target.value)}
                    >
                      <option value="pending">Pending Verification</option>
                      <option value="approved">Approved</option>
                      <option value="rejected">Rejected</option>
                      <option value="all">All Delivery Persons</option>
                    </select>
                  </div>
                </div>

                <div className="table-responsive">
                  <table className="table table-hover align-middle">
                    <thead>
                      <tr>
                        <th>Profile</th>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Phone</th>
                        <th>Status</th>
                        <th>Registered</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredVerificationPersons.map((person) => {
                        const details = getDeliveryDetails(person);
                        const status = getDeliveryStatus(person);

                        return (
                          <tr key={person.id || person.email}>
                            <td>
                              {getDeliveryProfilePhoto(person) ? (
                                <img
                                  src={getDeliveryProfilePhoto(person)}
                                  alt="Delivery person"
                                  className="rounded-circle border"
                                  style={{
                                    width: "48px",
                                    height: "48px",
                                    objectFit: "cover",
                                  }}
                                />
                              ) : (
                                <i className="bi bi-person-circle fs-2 text-muted"></i>
                              )}
                            </td>
                            <td>
                              <strong>
                                {person.name || details.fullName || "N/A"}
                              </strong>
                            </td>
                            <td>{person.email || details.email || "N/A"}</td>
                            <td>{person.phone || details.phone || "N/A"}</td>
                            <td>
                              <span
                                className={`badge ${
                                  isDeliveryVerified(person)
                                    ? "bg-success"
                                    : status === "rejected"
                                    ? "bg-danger"
                                    : "bg-warning text-dark"
                                }`}
                              >
                                {isDeliveryVerified(person)
                                  ? "APPROVED"
                                  : status === "rejected"
                                  ? "REJECTED"
                                  : "PENDING"}
                              </span>
                            </td>
                            <td>
                              {formatDateTime(
                                details.profileCreatedAt ||
                                  person.createdAt ||
                                  person.registeredAt
                              )}
                            </td>
                            <td>
                              <button
                                className="btn btn-sm btn-primary"
                                onClick={() =>
                                  setSelectedVerificationPerson(person)
                                }
                              >
                                <i className="bi bi-eye me-1"></i>
                                View & Verify
                              </button>
                            </td>
                          </tr>
                        );
                      })}

                      {filteredVerificationPersons.length === 0 && (
                        <tr>
                          <td colSpan="7" className="text-center text-muted py-4">
                            No delivery registrations found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* DELIVERY PERSONS */}
          {activeTab === "delivery" && (
            <div className="card">
              <div className="card-body">
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-3">
                  <div>
                    <h5 className="admin-section-heading mb-1">
                      Delivery Persons Management
                    </h5>
                    <p className="text-muted mb-0">
                      View delivery accounts, assigned orders, performance and feedback.
                    </p>
                  </div>
                  <span className="badge bg-primary fs-6">
                    {filteredDeliveryPersons.length} Delivery Persons
                  </span>
                </div>

                <div className="row g-2 mb-3">
                  <div className="col-md-5">
                    <label className="form-label small fw-semibold">
                      Filter by account status
                    </label>
                    <select
                      className="form-select"
                      value={deliveryStatusFilter}
                      onChange={(e) => setDeliveryStatusFilter(e.target.value)}
                    >
                      <option value="all">All Accounts</option>
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                  <div className="col-md-7">
                    <label className="form-label small fw-semibold">
                      Search delivery persons
                    </label>
                    <input
                      className="form-control"
                      placeholder="Search by name, email or phone..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>
                </div>

                <div className="table-responsive">
                  <table className="table table-hover align-middle">
                    <thead>
                      <tr>
                        <th>Delivery Person</th>
                        <th>Contact</th>
                        <th>Verification</th>
                        <th>Account Status</th>
                        <th>Assigned Orders</th>
                        <th>Delivered</th>
                        <th>Pending</th>
                        <th>Rating</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredDeliveryPersons.map((person) => {
                        const personOrders = getOrdersForDeliveryPerson(person);
                        const personRatings = getRatingsForDeliveryPerson(person);

                        const delivered = personOrders.filter(
                          (order) => getOrderStatus(order) === "Delivered"
                        ).length;

                        const pending = personOrders.filter(
                          (order) =>
                            getOrderStatus(order) !== "Delivered" &&
                            getOrderStatus(order) !== "Cancelled"
                        ).length;

                        const averageRating =
                          personRatings.length > 0
                            ? (
                                personRatings.reduce(
                                  (sum, rating) =>
                                    sum + Number(rating.rating || 0),
                                  0
                                ) / personRatings.length
                              ).toFixed(1)
                            : "N/A";

                        const isActive =
                          person.accountStatus !== "Inactive" &&
                          person.status !== "Inactive" &&
                          person.isActive !== false;

                        return (
                          <tr key={person.id || person.email}>
                            <td>
                              <strong>{person.name || "N/A"}</strong>
                              <div className="small text-muted">
                                ID: {person.id || "N/A"}
                              </div>
                            </td>
                            <td>
                              <div>{person.email || "N/A"}</div>
                              <small className="text-muted">
                                {person.phone || "N/A"}
                              </small>
                            </td>
                            <td>
                              <span
                                className={`badge ${
                                  isDeliveryVerified(person)
                                    ? "bg-success"
                                    : getDeliveryStatus(person) === "rejected"
                                    ? "bg-danger"
                                    : "bg-warning text-dark"
                                }`}
                              >
                                {isDeliveryVerified(person)
                                  ? "Approved"
                                  : getDeliveryStatus(person) === "rejected"
                                  ? "Rejected"
                                  : "Pending"}
                              </span>
                            </td>
                            <td>
                              <span
                                className={`badge ${
                                  isActive ? "bg-success" : "bg-secondary"
                                }`}
                              >
                                {isActive ? "Active" : "Inactive"}
                              </span>
                            </td>
                            <td>{personOrders.length}</td>
                            <td className="text-success fw-semibold">
                              {delivered}
                            </td>
                            <td className="text-warning fw-semibold">
                              {pending}
                            </td>
                            <td>
                              <strong>
                                {averageRating !== "N/A" ? "★ " : ""}
                                {averageRating}
                              </strong>
                              <div className="small text-muted">
                                {personRatings.length} review(s)
                              </div>
                            </td>
                            <td>
                              <div className="d-flex flex-wrap gap-2">
                                <button
                                  className="btn btn-sm btn-primary"
                                  onClick={() =>
                                    setSelectedDeliveryPerson(person)
                                  }
                                >
                                  View
                                </button>

                                {!isDeliveryVerified(person) && (
                                  <button
                                    className="btn btn-sm btn-outline-primary"
                                    onClick={() => {
                                      setSelectedVerificationPerson(person);
                                      setActiveTab("verification");
                                    }}
                                  >
                                    Verify
                                  </button>
                                )}

                                <button
                                  className={`btn btn-sm ${
                                    isActive
                                      ? "btn-outline-warning"
                                      : "btn-outline-success"
                                  }`}
                                  onClick={() => toggleDeliveryAccount(person)}
                                >
                                  {isActive ? "Deactivate" : "Activate"}
                                </button>

                                <button
                                  className="btn btn-sm btn-outline-danger"
                                  onClick={() => deleteUser(person.id)}
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}

                      {filteredDeliveryPersons.length === 0 && (
                        <tr>
                          <td colSpan="9" className="text-center text-muted py-4">
                            No delivery persons found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ORDERS */}
          {activeTab === "orders" && (
            <div className="card">
              <div className="card-body">
                <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
                  <div>
                    <h5 className="admin-section-heading">Vendee Orders</h5>
                    <p className="text-muted mb-0">
                      View orders, vendee details, vendor details and invoices.
                    </p>
                  </div>
                  <span className="badge bg-primary fs-6">
                    {filteredOrders.length} Orders
                  </span>
                </div>

                <div className="table-responsive">
                  <table className="table table-hover align-middle">
                    <thead>
                      <tr>
                        <th>Order</th>
                        <th>Vendee</th>
                        <th>Vendor</th>
                        <th>Delivery Person</th>
                        <th>Status</th>
                        <th>Total</th>
                        <th>Date</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredOrders.map((order) => {
                        const buyer = getBuyer(order);
                        const orderVendors = getUniqueVendors(order, users);

                        return (
                          <tr key={getOrderId(order)}>
                            <td>
                              <strong>#{getOrderId(order) || "N/A"}</strong>
                            </td>
                            <td>
                              <strong>{buyer.name}</strong>
                              <div className="small text-muted">
                                {buyer.email}
                              </div>
                            </td>
                            <td>
                              {orderVendors.length === 0
                                ? "N/A"
                                : orderVendors.map((vendor, index) => (
                                    <div key={index} className="mb-1">
                                      <strong>{vendor.businessName}</strong>
                                      <div className="small text-muted">
                                        {vendor.email}
                                      </div>
                                    </div>
                                  ))}
                            </td>
                            <td>
                              <strong>{getDeliveryName(order)}</strong>
                              <div className="small text-muted">
                                {getDeliveryEmail(order) || "Not assigned"}
                              </div>
                            </td>
                            <td>
                              <span className="badge bg-primary">
                                {getOrderStatus(order)}
                              </span>
                            </td>
                            <td>
                              ₹{formatCurrency(order.total || order.subtotal || 0)}
                            </td>
                            <td>{order.date || formatDate(order.createdAt)}</td>
                            <td>
                              <div className="d-flex flex-wrap gap-2">
                                <button
                                  className="btn btn-sm btn-primary"
                                  onClick={() => setSelectedOrder(order)}
                                >
                                  View
                                </button>
                                <button
                                  className="btn btn-sm btn-outline-dark"
                                  onClick={() =>
                                    navigate(
                                      `/invoice/${encodeURIComponent(
                                        getOrderId(order)
                                      )}?party=vendee`
                                    )
                                  }
                                >
                                  Invoice
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}

                      {filteredOrders.length === 0 && (
                        <tr>
                          <td colSpan="8" className="text-center text-muted py-4">
                            No orders found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* SUBSCRIPTIONS */}
          {activeTab === "subscriptions" && (
            <div className="card">
              <div className="card-body">
                <h5 className="admin-section-heading mb-1">
                  Vendor Account Subscriptions
                </h5>
                <p className="text-muted">
                  Subscriptions are managed by the admin for vendor accounts.
                </p>

                <div className="table-responsive">
                  <table className="table table-hover align-middle">
                    <thead>
                      <tr>
                        <th>Vendor</th>
                        <th>Current Status</th>
                        <th>Choose Months</th>
                        <th>Expiry</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {vendors.map((user) => {
                        const subscription = getSubscription(user);
                        const active = isSubscriptionActive(user);

                        return (
                          <tr key={user.id || user.email}>
                            <td>
                              <strong>{user.name}</strong>
                              <div className="small text-muted">
                                {user.email}
                              </div>
                              <div className="small">
                                {user.vendorDetails?.businessName || ""}
                              </div>
                            </td>
                            <td>
                              <span
                                className={`badge ${
                                  active ? "bg-success" : "bg-secondary"
                                }`}
                              >
                                {active ? "Active" : "Inactive"}
                              </span>
                              {subscription.months > 0 && (
                                <div className="small text-muted mt-1">
                                  {subscription.months} month(s)
                                </div>
                              )}
                            </td>
                            <td>
                              <select
                                className="form-select form-select-sm"
                                value={
                                  subscriptionMonths[user.id] ||
                                  subscription.months ||
                                  ""
                                }
                                onChange={(e) =>
                                  setSubscriptionDuration(
                                    user.id,
                                    e.target.value
                                  )
                                }
                              >
                                <option value="">Choose duration</option>
                                {SUBSCRIPTION_OPTIONS.map((months) => (
                                  <option key={months} value={months}>
                                    {months} Month{months > 1 ? "s" : ""}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td>
                              {subscription.endDate
                                ? formatDate(subscription.endDate)
                                : "Not activated"}
                            </td>
                            <td>
                              <div className="d-flex flex-wrap gap-2">
                                <button
                                  className="btn btn-primary btn-sm"
                                  onClick={() => activateSubscription(user.id)}
                                >
                                  Activate / Renew
                                </button>
                                {active && (
                                  <button
                                    className="btn btn-outline-danger btn-sm"
                                    onClick={() =>
                                      deactivateSubscription(user.id)
                                    }
                                  >
                                    Deactivate
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}

                      {vendors.length === 0 && (
                        <tr>
                          <td colSpan="5" className="text-center text-muted py-4">
                            No vendors found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ADMIN PROFILE */}
          {activeTab === "profile" && (
            <div>
              <div className="row g-4">
                <div className="col-lg-4">
                  <div className="card h-100">
                    <div className="card-body text-center">
                      <div className="admin-profile-large mx-auto mb-3">
                        {profilePhotoPreview ? (
                          <img src={profilePhotoPreview} alt="Admin profile" />
                        ) : (
                          <i className="bi bi-person-fill"></i>
                        )}
                      </div>

                      <h5 className="fw-bold mb-1">
                        {profileForm.name || "Administrator"}
                      </h5>
                      <p className="text-muted mb-2">Super Admin</p>
                      <p className="small text-muted text-break">
                        {profileForm.email || "Admin email"}
                      </p>

                      <button
                        className="btn btn-outline-primary btn-sm mt-2"
                        onClick={() =>
                          document.getElementById("adminProfilePhotoInput").click()
                        }
                      >
                        <i className="bi bi-camera me-1"></i>
                        Change Profile Photo
                      </button>

                      <input
                        id="adminProfilePhotoInput"
                        type="file"
                        accept="image/*"
                        className="d-none"
                        onChange={handleProfilePhoto}
                      />

                      <hr />

                      <div className="text-start small">
                        <div className="d-flex justify-content-between py-2">
                          <span className="text-muted">Account role</span>
                          <strong>Administrator</strong>
                        </div>
                        <div className="d-flex justify-content-between py-2">
                          <span className="text-muted">Managed products</span>
                          <strong>{products.length}</strong>
                        </div>
                        <div className="d-flex justify-content-between py-2">
                          <span className="text-muted">Managed users</span>
                          <strong>{users.length}</strong>
                        </div>
                      </div>

                      <button
                        className="btn btn-outline-danger w-100 mt-3"
                        onClick={logout}
                      >
                        <i className="bi bi-box-arrow-right me-2"></i>
                        Logout
                      </button>
                    </div>
                  </div>
                </div>

                <div className="col-lg-8">
                  <div className="card mb-4">
                    <div className="card-body">
                      <h5 className="admin-section-heading mb-1">
                        <i className="bi bi-person-gear me-2 text-primary"></i>
                        Personal Information
                      </h5>
                      <p className="text-muted small">
                        Update your administrator account details.
                      </p>

                      <form onSubmit={saveAdminProfile}>
                        <div className="row g-3">
                          <div className="col-md-6">
                            <label className="form-label fw-semibold small">
                              Full Name
                            </label>
                            <input
                              className="form-control"
                              value={profileForm.name}
                              onChange={(e) =>
                                setProfileForm((prev) => ({
                                  ...prev,
                                  name: e.target.value,
                                }))
                              }
                              required
                            />
                          </div>

                          <div className="col-md-6">
                            <label className="form-label fw-semibold small">
                              Email Address
                            </label>
                            <input
                              type="email"
                              className="form-control"
                              value={profileForm.email}
                              onChange={(e) =>
                                setProfileForm((prev) => ({
                                  ...prev,
                                  email: e.target.value,
                                }))
                              }
                              required
                            />
                          </div>

                          <div className="col-md-6">
                            <label className="form-label fw-semibold small">
                              Phone Number
                            </label>
                            <input
                              className="form-control"
                              value={profileForm.phone}
                              onChange={(e) =>
                                setProfileForm((prev) => ({
                                  ...prev,
                                  phone: e.target.value,
                                }))
                              }
                              placeholder="Enter phone number"
                            />
                          </div>

                          <div className="col-md-6">
                            <label className="form-label fw-semibold small">
                              Account Role
                            </label>
                            <input
                              className="form-control"
                              value="Super Admin"
                              disabled
                            />
                          </div>
                        </div>

                        <button className="btn btn-primary mt-4" type="submit">
                          <i className="bi bi-check-circle me-2"></i>
                          Save Profile
                        </button>
                      </form>
                    </div>
                  </div>

                  <div className="card">
                    <div className="card-body">
                      <h5 className="admin-section-heading mb-1">
                        <i className="bi bi-shield-lock me-2 text-primary"></i>
                        Change Password
                      </h5>
                      <p className="text-muted small">
                        Update your administrator login password.
                      </p>

                      <form onSubmit={changeAdminPassword}>
                        <div className="row g-3">
                          <div className="col-12">
                            <label className="form-label fw-semibold small">
                              Current Password
                            </label>
                            <input
                              type="password"
                              className="form-control"
                              value={currentPassword}
                              onChange={(e) =>
                                setCurrentPassword(e.target.value)
                              }
                              required
                            />
                          </div>

                          <div className="col-md-6">
                            <label className="form-label fw-semibold small">
                              New Password
                            </label>
                            <input
                              type="password"
                              className="form-control"
                              value={newPassword}
                              onChange={(e) => setNewPassword(e.target.value)}
                              minLength="6"
                              required
                            />
                          </div>

                          <div className="col-md-6">
                            <label className="form-label fw-semibold small">
                              Confirm New Password
                            </label>
                            <input
                              type="password"
                              className="form-control"
                              value={confirmPassword}
                              onChange={(e) =>
                                setConfirmPassword(e.target.value)
                              }
                              minLength="6"
                              required
                            />
                          </div>
                        </div>

                        <button className="btn btn-dark mt-4" type="submit">
                          <i className="bi bi-key me-2"></i>
                          Update Password
                        </button>
                      </form>

                      <div className="alert alert-info small mt-4 mb-0">
                        <i className="bi bi-info-circle me-2"></i>
                        This frontend-only project stores account information in
                        browser localStorage. For a real application, password
                        changes must be handled securely by a backend with
                        password hashing and authentication.
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* PRODUCT EDIT MODAL */}
      {selectedProduct && (
        <div
          className="modal d-block"
          tabIndex="-1"
          style={{ background: "rgba(0,0,0,.6)", zIndex: 1070 }}
        >
          <div className="modal-dialog modal-lg modal-dialog-scrollable">
            <div className="modal-content">
              <form onSubmit={updateProduct}>
                <div className="modal-header">
                  <div>
                    <h5 className="modal-title fw-bold">Edit Product</h5>
                    <small className="text-muted">
                      Update vendor product information.
                    </small>
                  </div>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={closeProductEditor}
                  ></button>
                </div>

                <div className="modal-body">
                  <div className="row g-3">
                    <div className="col-12">
                      {getProductImage(selectedProduct) && (
                        <div className="text-center mb-3">
                          <img
                            src={getProductImage(selectedProduct)}
                            alt={getProductName(selectedProduct)}
                            style={{
                              width: "150px",
                              height: "130px",
                              objectFit: "contain",
                              border: "1px solid #e2e8f0",
                              borderRadius: "10px",
                              padding: "8px",
                            }}
                          />
                        </div>
                      )}
                    </div>

                    <div className="col-md-6">
                      <label className="form-label fw-semibold small">
                        Product Name
                      </label>
                      <input
                        className="form-control"
                        value={productForm.name}
                        onChange={(e) =>
                          setProductForm((prev) => ({
                            ...prev,
                            name: e.target.value,
                          }))
                        }
                        required
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label fw-semibold small">
                        Category
                      </label>
                      <input
                        className="form-control"
                        value={productForm.category}
                        onChange={(e) =>
                          setProductForm((prev) => ({
                            ...prev,
                            category: e.target.value,
                          }))
                        }
                        required
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label fw-semibold small">
                        Selling Price (₹)
                      </label>
                      <input
                        type="number"
                        min="0"
                        className="form-control"
                        value={productForm.price}
                        onChange={(e) =>
                          setProductForm((prev) => ({
                            ...prev,
                            price: e.target.value,
                          }))
                        }
                        required
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label fw-semibold small">
                        Old Price (₹)
                      </label>
                      <input
                        type="number"
                        min="0"
                        className="form-control"
                        value={productForm.oldPrice}
                        onChange={(e) =>
                          setProductForm((prev) => ({
                            ...prev,
                            oldPrice: e.target.value,
                          }))
                        }
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label fw-semibold small">
                        Product Year
                      </label>
                      <input
                        type="number"
                        className="form-control"
                        value={productForm.year}
                        onChange={(e) =>
                          setProductForm((prev) => ({
                            ...prev,
                            year: e.target.value,
                          }))
                        }
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label fw-semibold small">
                        Stock / Quantity
                      </label>
                      <input
                        type="number"
                        min="0"
                        className="form-control"
                        value={productForm.stock}
                        onChange={(e) =>
                          setProductForm((prev) => ({
                            ...prev,
                            stock: e.target.value,
                          }))
                        }
                        placeholder="Enter available stock"
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label fw-semibold small">
                        Warranty
                      </label>
                      <select
                        className="form-select"
                        value={productForm.warranty ? "Yes" : "No"}
                        onChange={(e) =>
                          setProductForm((prev) => ({
                            ...prev,
                            warranty: e.target.value === "Yes",
                          }))
                        }
                      >
                        <option value="Yes">Yes</option>
                        <option value="No">No</option>
                      </select>
                    </div>

                    <div className="col-md-6">
                      <label className="form-label fw-semibold small">
                        Product Status
                      </label>
                      <select
                        className="form-select"
                        value={productForm.status}
                        onChange={(e) =>
                          setProductForm((prev) => ({
                            ...prev,
                            status: e.target.value,
                          }))
                        }
                      >
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                        <option value="Sold Out">Sold Out</option>
                      </select>
                    </div>

                    <div className="col-12">
                      <label className="form-label fw-semibold small">
                        Description
                      </label>
                      <textarea
                        className="form-control"
                        rows="4"
                        value={productForm.description}
                        onChange={(e) =>
                          setProductForm((prev) => ({
                            ...prev,
                            description: e.target.value,
                          }))
                        }
                      />
                    </div>

                    <div className="col-12">
                      <div className="border rounded-3 p-3 bg-light">
                        <small className="text-muted d-block">
                          Vendor Information
                        </small>
                        <strong>
                          {getVendorDetails(selectedProduct, users).businessName}
                        </strong>
                        <div className="small text-muted">
                          {getVendorDetails(selectedProduct, users).name}
                        </div>
                        <div className="small text-muted">
                          {getVendorDetails(selectedProduct, users).email}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={closeProductEditor}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    <i className="bi bi-check-circle me-1"></i>
                    Save Product Changes
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ORDER DETAILS MODAL */}
      {selectedOrder && (
        <div
          className="modal d-block"
          tabIndex="-1"
          style={{ background: "rgba(0,0,0,.55)", zIndex: 1060 }}
        >
          <div className="modal-dialog modal-xl modal-dialog-scrollable">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">
                  Order Details #{getOrderId(selectedOrder)}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setSelectedOrder(null)}
                ></button>
              </div>

              <div className="modal-body">
                <div className="row g-4">
                  <div className="col-md-6">
                    <h6 className="fw-bold">Vendee</h6>
                    <p className="mb-1">{getBuyer(selectedOrder).name}</p>
                    <p className="mb-1 text-muted">
                      {getBuyer(selectedOrder).email}
                    </p>
                    <p className="mb-0 text-muted">
                      {getBuyer(selectedOrder).phone}
                    </p>
                  </div>

                  <div className="col-md-6">
                    <h6 className="fw-bold">Order</h6>
                    <p className="mb-1">
                      Status: {getOrderStatus(selectedOrder)}
                    </p>
                    <p className="mb-1">
                      Total: ₹
                      {formatCurrency(
                        selectedOrder.total || selectedOrder.subtotal || 0
                      )}
                    </p>
                    <p className="mb-0">
                      Delivery Person: {getDeliveryName(selectedOrder)}
                    </p>
                    <p className="mb-0">
                      Delivery Email:{" "}
                      {getDeliveryEmail(selectedOrder) || "Not assigned"}
                    </p>
                  </div>
                </div>

                <hr />
                <h6 className="fw-bold">Ordered Products</h6>

                <div className="table-responsive">
                  <table className="table table-bordered align-middle">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Quantity</th>
                        <th>Price</th>
                      </tr>
                    </thead>
                    <tbody>
                      {getOrderItems(selectedOrder).map((item, index) => (
                        <tr key={item.id || index}>
                          <td>{getProductName(item)}</td>
                          <td>{item.quantity || item.qty || 1}</td>
                          <td>
                            ₹{formatCurrency(item.price || item.total || 0)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <hr />
                <h6 className="fw-bold">Vendor Details</h6>

                {getUniqueVendors(selectedOrder, users).map(
                  (vendor, index) => (
                    <div className="border rounded p-3 mb-3" key={index}>
                      <div className="row">
                        <div className="col-md-6">
                          <strong>{vendor.businessName}</strong>
                          <div>{vendor.name}</div>
                          <div>{vendor.email}</div>
                          <div>{vendor.phone}</div>
                        </div>
                        <div className="col-md-6">
                          <div>{vendor.businessAddress}</div>
                          <div>GSTIN: {vendor.gstin}</div>
                          <div className="mt-2">
                            {renderSignature(
                              vendor.signature,
                              vendor.name,
                              "Vendor Signature"
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                )}
              </div>

              <div className="modal-footer">
                <button
                  className="btn btn-outline-secondary"
                  onClick={() => setSelectedOrder(null)}
                >
                  Close
                </button>
                <button
                  className="btn btn-primary"
                  onClick={() => {
                    const id = getOrderId(selectedOrder);
                    setSelectedOrder(null);
                    navigate(
                      `/invoice/${encodeURIComponent(id)}?party=vendee`
                    );
                  }}
                >
                  <i className="bi bi-receipt me-2"></i>
                  Open Vendee Invoice
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DELIVERY PERSON DETAILS MODAL */}
      {selectedDeliveryPerson && (
        <div
          className="modal d-block"
          tabIndex="-1"
          style={{ background: "rgba(0,0,0,.6)", zIndex: 1060 }}
        >
          <div className="modal-dialog modal-xl modal-dialog-scrollable">
            <div className="modal-content">
              {(() => {
                const person = selectedDeliveryPerson;
                const personOrders = getOrdersForDeliveryPerson(person);
                const personRatings = getRatingsForDeliveryPerson(person);
                const details = getDeliveryDetails(person);

                const averageRating =
                  personRatings.length > 0
                    ? (
                        personRatings.reduce(
                          (sum, item) => sum + Number(item.rating || 0),
                          0
                        ) / personRatings.length
                      ).toFixed(1)
                    : "N/A";

                const delivered = personOrders.filter(
                  (order) => getOrderStatus(order) === "Delivered"
                ).length;

                const pending = personOrders.filter(
                  (order) =>
                    getOrderStatus(order) !== "Delivered" &&
                    getOrderStatus(order) !== "Cancelled"
                ).length;

                return (
                  <>
                    <div className="modal-header">
                      <div>
                        <h5 className="modal-title fw-bold">
                          Delivery Person Details
                        </h5>
                        <small className="text-muted">
                          {person.name || person.email}
                        </small>
                      </div>
                      <button
                        type="button"
                        className="btn-close"
                        onClick={() => setSelectedDeliveryPerson(null)}
                      ></button>
                    </div>

                    <div className="modal-body">
                      <div className="row g-3 mb-4">
                        <div className="col-md-6">
                          <div className="border rounded p-3 h-100">
                            <h6 className="fw-bold mb-3">
                              Personal Information
                            </h6>
                            <p>
                              <strong>Name:</strong>{" "}
                              {person.name || details.fullName || "N/A"}
                            </p>
                            <p>
                              <strong>Email:</strong>{" "}
                              {person.email || details.email || "N/A"}
                            </p>
                            <p>
                              <strong>Phone:</strong>{" "}
                              {person.phone || details.phone || "N/A"}
                            </p>
                            <p>
                              <strong>Address:</strong>{" "}
                              {details.address || person.address || "N/A"}
                            </p>
                            <p>
                              <strong>Account ID:</strong> {person.id || "N/A"}
                            </p>
                            <p>
                              <strong>Verification:</strong>{" "}
                              {isDeliveryVerified(person) ? "Approved" : getDeliveryStatus(person)}
                            </p>
                          </div>
                        </div>

                        <div className="col-md-6">
                          <div className="border rounded p-3 h-100">
                            <h6 className="fw-bold mb-3">
                              Delivery Performance
                            </h6>
                            <p>
                              Total Assigned Orders:{" "}
                              <strong>{personOrders.length}</strong>
                            </p>
                            <p>
                              Delivered Orders:{" "}
                              <strong className="text-success">{delivered}</strong>
                            </p>
                            <p>
                              Pending Orders:{" "}
                              <strong className="text-warning">{pending}</strong>
                            </p>
                            <p>
                              Customer Rating:{" "}
                              <strong>{averageRating}</strong>
                            </p>
                            <p className="mb-0">
                              Total Reviews:{" "}
                              <strong>{personRatings.length}</strong>
                            </p>
                          </div>
                        </div>
                      </div>

                      <h6 className="fw-bold">Assigned Orders</h6>
                      <div className="table-responsive mb-4">
                        <table className="table table-bordered align-middle">
                          <thead>
                            <tr>
                              <th>Order ID</th>
                              <th>Customer</th>
                              <th>Status</th>
                              <th>Total</th>
                              <th>Date</th>
                            </tr>
                          </thead>
                          <tbody>
                            {personOrders.map((order) => (
                              <tr key={getOrderId(order)}>
                                <td>#{getOrderId(order)}</td>
                                <td>{getBuyer(order).name}</td>
                                <td>{getOrderStatus(order)}</td>
                                <td>
                                  ₹{formatCurrency(order.total || order.subtotal || 0)}
                                </td>
                                <td>
                                  {formatDate(order.date || order.createdAt)}
                                </td>
                              </tr>
                            ))}
                            {personOrders.length === 0 && (
                              <tr>
                                <td colSpan="5" className="text-center text-muted">
                                  No orders linked to this delivery account.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>

                      <h6 className="fw-bold">Customer Ratings and Reviews</h6>
                      {personRatings.length === 0 ? (
                        <div className="alert alert-light border">
                          No customer reviews have been submitted yet.
                        </div>
                      ) : (
                        <div className="row g-3">
                          {personRatings.map((rating, index) => (
                            <div className="col-md-6" key={rating.id || index}>
                              <div className="border rounded p-3 h-100">
                                <strong>
                                  {rating.reviewerName ||
                                    rating.reviewerEmail ||
                                    "Customer"}
                                </strong>
                                <div className="text-warning fw-bold">
                                  {"★".repeat(
                                    Math.min(
                                      5,
                                      Math.max(0, Number(rating.rating || 0))
                                    )
                                  )}{" "}
                                  {rating.rating || 0}/5
                                </div>
                                <p className="mb-2 mt-2">
                                  {rating.review ||
                                    rating.comment ||
                                    "No written review provided."}
                                </p>
                                <small className="text-muted">
                                  Order: #{rating.orderId || "N/A"}
                                </small>
                                <br />
                                <small className="text-muted">
                                  {formatDateTime(rating.createdAt)}
                                </small>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="modal-footer">
                      <button
                        className="btn btn-outline-danger me-auto"
                        onClick={() => deleteUser(person.id)}
                      >
                        Delete Account
                      </button>
                      <button
                        className="btn btn-secondary"
                        onClick={() => setSelectedDeliveryPerson(null)}
                      >
                        Close
                      </button>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* DELIVERY VERIFICATION DETAILS MODAL */}
      {selectedVerificationPerson && (
        <div
          className="modal d-block"
          tabIndex="-1"
          style={{ background: "rgba(0,0,0,.65)", zIndex: 1080 }}
        >
          <div className="modal-dialog modal-xl modal-dialog-scrollable">
            <div className="modal-content">
              {(() => {
                const person = selectedVerificationPerson;
                const details = getDeliveryDetails(person);
                const profilePhoto = getDeliveryProfilePhoto(person);
                const idPhoto = getDeliveryIdPhoto(person);
                const status = getDeliveryStatus(person);

                const fullName = details.fullName || person.name || "N/A";
                const email = details.email || person.email || "N/A";
                const phone = details.phone || person.phone || "N/A";

                const isApproved = isDeliveryVerified(person);
                const isRejected = status === "rejected";

                return (
                  <>
                    <div className="modal-header">
                      <div>
                        <h5 className="modal-title fw-bold">
                          Delivery Registration Verification
                        </h5>
                        <small className="text-muted">
                          Review the submitted information before making a decision.
                        </small>
                      </div>
                      <button
                        type="button"
                        className="btn-close"
                        onClick={() =>
                          setSelectedVerificationPerson(null)
                        }
                      ></button>
                    </div>

                    <div className="modal-body">
                      <div
                        className={`alert ${
                          isApproved
                            ? "alert-success"
                            : isRejected
                            ? "alert-danger"
                            : "alert-warning"
                        }`}
                      >
                        <strong>Verification Status: </strong>
                        {isApproved
                          ? "Approved"
                          : isRejected
                          ? "Rejected"
                          : "Pending Verification"}

                        {isRejected && person.deliveryRejectionReason && (
                          <div className="mt-2">
                            <strong>Rejection Reason:</strong>{" "}
                            {person.deliveryRejectionReason}
                          </div>
                        )}
                      </div>

                      <div className="alert alert-info">
                        Compare the profile photo with the submitted identity
                        document and check that the details are consistent.
                        This is a manual admin review.
                      </div>

                      <div className="row g-4 mb-4">
                        <div className="col-md-6">
                          <div className="border rounded p-3 h-100">
                            <h6 className="fw-bold mb-3">Profile Photo</h6>
                            {profilePhoto ? (
                              <img
                                src={profilePhoto}
                                alt="Delivery person profile"
                                className="img-fluid rounded border"
                                style={{
                                  width: "100%",
                                  height: "280px",
                                  objectFit: "contain",
                                  background: "#f8f9fa",
                                }}
                              />
                            ) : (
                              <div className="alert alert-warning mb-0">
                                Profile photo not uploaded.
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="col-md-6">
                          <div className="border rounded p-3 h-100">
                            <h6 className="fw-bold mb-3">
                              Identity Proof Photo
                            </h6>
                            {idPhoto ? (
                              <img
                                src={idPhoto}
                                alt="Identity proof document"
                                className="img-fluid rounded border"
                                style={{
                                  width: "100%",
                                  height: "280px",
                                  objectFit: "contain",
                                  background: "#f8f9fa",
                                }}
                              />
                            ) : (
                              <div className="alert alert-warning mb-0">
                                ID proof photo not uploaded.
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="border rounded p-3 mb-3">
                        <h6 className="fw-bold mb-3">Personal Details</h6>
                        <div className="row g-3">
                          {[
                            ["Full Name", fullName],
                            ["Email", email],
                            ["Phone", phone],
                            ["Gender", details.gender || person.gender || "N/A"],
                            [
                              "Address",
                              details.address || person.address || person.deliveryAddress || "N/A",
                            ],
                            ["City", details.city || person.city || "N/A"],
                            ["Pincode", details.pincode || person.pincode || "N/A"],
                            ["Account ID", person.id || "N/A"],
                          ].map(([label, value]) => (
                            <div className="col-md-6" key={label}>
                              <small className="text-muted">{label.toUpperCase()}</small>
                              <div className="fw-semibold text-break">{value}</div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="border rounded p-3 mb-3">
                        <h6 className="fw-bold mb-3">
                          Identity Proof Details
                        </h6>
                        <div className="row g-3">
                          <div className="col-md-6">
                            <small className="text-muted">PROOF TYPE</small>
                            <div className="fw-semibold">
                              {details.idProofType || person.idProofType || "N/A"}
                            </div>
                          </div>
                          <div className="col-md-6">
                            <small className="text-muted">DOCUMENT NUMBER</small>
                            <div className="fw-semibold">
                              {details.idProofNumber || person.idProofNumber || "N/A"}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="border rounded p-3 mb-3">
                        <h6 className="fw-bold mb-3">Vehicle Details</h6>
                        <div className="row g-3">
                          {[
                            ["Vehicle Type", details.vehicleType || person.vehicleType || "N/A"],
                            ["Vehicle Number", details.vehicleNumber || person.vehicleNumber || "N/A"],
                            ["Availability", details.availability || person.availability || "N/A"],
                            [
                              "Registration Date",
                              formatDateTime(
                                details.profileCreatedAt ||
                                  person.createdAt ||
                                  person.registeredAt
                              ),
                            ],
                          ].map(([label, value]) => (
                            <div className="col-md-6" key={label}>
                              <small className="text-muted">{label.toUpperCase()}</small>
                              <div className="fw-semibold">{value}</div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {person.signature && (
                        <div className="border rounded p-3 mb-3">
                          <h6 className="fw-bold mb-3">Signature</h6>
                          {renderSignature(
                            person.signature,
                            fullName,
                            "Delivery Person Signature"
                          )}
                        </div>
                      )}
                    </div>

                    <div className="modal-footer d-flex flex-wrap">
                      <button
                        className="btn btn-outline-secondary me-auto"
                        onClick={() =>
                          setSelectedVerificationPerson(null)
                        }
                      >
                        Close
                      </button>

                      {!isApproved && (
                        <button
                          className="btn btn-danger"
                          onClick={() =>
                            rejectDeliveryPerson(person.id)
                          }
                        >
                          <i className="bi bi-x-circle me-1"></i>
                          Reject Registration
                        </button>
                      )}

                      {!isApproved && (
                        <button
                          className="btn btn-success"
                          onClick={() =>
                            approveDeliveryPerson(person.id)
                          }
                        >
                          <i className="bi bi-check-circle me-1"></i>
                          Approve Registration
                        </button>
                      )}
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminDashboard;