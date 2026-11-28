
import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const ORDERS_KEY = "digitalAssetExchangeOrders";
const NOTIFICATIONS_KEY = "digitalAssetExchangeNotifications";
const DELIVERY_RATINGS_KEY = "digitalAssetExchangeDeliveryRatings";
const USERS_KEY = "digitalAssetExchangeUsers";
const MAX_OTP_ATTEMPTS = 5;

const readArray = (key) => {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
};

const readUsers = () => {
  try {
    const value = JSON.parse(localStorage.getItem(USERS_KEY) || "[]");

    if (Array.isArray(value)) return value;
    if (Array.isArray(value?.users)) return value.users;

    return [];
  } catch {
    return [];
  }
};

/*
=================================================
DELIVERY ACCOUNT VERIFICATION
=================================================
*/

const getDeliveryAccountStatus = (email) => {
  const normalizedEmail = String(email || "")
    .trim()
    .toLowerCase();

  const user = readUsers().find(
    (item) =>
      String(item.email || item.userEmail || "")
        .trim()
        .toLowerCase() === normalizedEmail
  );

  if (!user) {
    return {
      allowed: false,
      message: "Delivery account not found. Please log in again.",
    };
  }

  const details = user.deliveryDetails || {};

  const status = String(
    user.deliveryVerificationStatus ||
      user.deliveryStatus ||
      details.verificationStatus ||
      "pending"
  ).toLowerCase();

  if (
    status === "rejected" ||
    details.verificationStatus === "rejected"
  ) {
    const reason =
      user.deliveryRejectionReason ||
      details.rejectionReason ||
      "";

    return {
      allowed: false,
      message: reason
        ? `Your application was rejected. Reason: ${reason}`
        : "Your delivery application has been rejected. Contact the administrator.",
    };
  }

  const approved =
    status === "approved" &&
    (user.deliveryVerified === true || details.verified === true);

  if (!approved) {
    return {
      allowed: false,
      message:
        "Your delivery partner application is awaiting admin approval. You cannot access delivery tasks until your profile and ID proof are verified.",
    };
  }

  if (
    user.deliveryActive === false ||
    user.isDeliveryActive === false ||
    user.accountActive === false ||
    String(user.accountStatus || "").toLowerCase() === "inactive"
  ) {
    return {
      allowed: false,
      message:
        "Your delivery partner account is currently inactive. Please contact the administrator.",
    };
  }

  return {
    allowed: true,
    message: "",
  };
};

// Read the delivery person's registered profile.
// Never include password, signature or ID proof number in shared details.
const getDeliveryPersonProfile = (email) => {
  const normalizedEmail = String(email || "").trim().toLowerCase();

  const user = readUsers().find(
    (item) =>
      String(item.email || "").trim().toLowerCase() === normalizedEmail
  );

  const details = user?.deliveryDetails || {};

  return {
    id: user?.id || null,
    name: user?.name || details.fullName || "Delivery Person",
    email: user?.email || normalizedEmail,
    phone: user?.phone || details.phone || "",
    profilePhoto: details.profilePhoto || "",
    gender: details.gender || "",
    address: details.address || "",
    city: details.city || "",
    pincode: details.pincode || "",
    vehicleType: details.vehicleType || "",
    vehicleNumber: details.vehicleNumber || "",
  };
};

const getOrderId = (order) => String(order?.id || order?.orderId || "");

const getBuyerEmail = (order) =>
  String(
    order?.buyerEmail ||
      order?.userEmail ||
      order?.customer?.email ||
      order?.address?.email ||
      ""
  ).trim().toLowerCase();

const getVendorEmails = (order) => {
  const items = order?.items || order?.products || [];

  return [
    ...new Set(
      (Array.isArray(items) ? items : [])
        .map((item) =>
          String(item?.sellerEmail || item?.vendorEmail || "")
            .trim()
            .toLowerCase()
        )
        .filter(Boolean)
    ),
  ];
};

const isCodOrder = (order) => {
  const method = String(
    order?.paymentMethod || order?.payment || ""
  ).toLowerCase();

  const choice = String(
    order?.deliveryPaymentChoice || ""
  ).toLowerCase();

  return (
    method === "cod" ||
    method.includes("cash on delivery") ||
    choice === "cash" ||
    choice === "cod"
  );
};

const getOrderAmount = (order) => {
  const values = [
    order?.totalAmount,
    order?.grandTotal,
    order?.total,
    order?.amount,
    order?.totalPrice,
  ];

  for (const value of values) {
    const amount = Number(value);
    if (Number.isFinite(amount) && amount >= 0) return amount;
  }

  return null;
};

const formatCurrency = (amount) =>
  Number(amount).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  });

const getAssignedEmail = (order) =>
  String(
    order?.deliveryPersonEmail ||
      order?.assignedDeliveryPersonEmail ||
      ""
  ).trim().toLowerCase();

const getAssignedName = (order) =>
  String(
    order?.deliveryPersonName ||
      order?.assignedDeliveryPersonName ||
      ""
  ).trim();

const compressImage = (file) =>
  new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith("image/")) {
      reject(new Error("Please select a valid image."));
      return;
    }

    const reader = new FileReader();

    reader.onerror = () =>
      reject(new Error("Unable to read the selected photo."));

    reader.onload = () => {
      const image = new Image();

      image.onerror = () =>
        reject(new Error("Please select a valid image."));

      image.onload = () => {
        const maxSide = 1100;

        const scale = Math.min(
          1,
          maxSide / Math.max(image.width, image.height)
        );

        const canvas = document.createElement("canvas");

        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);

        const context = canvas.getContext("2d");

        if (!context) {
          reject(new Error("Unable to process the selected photo."));
          return;
        }

        context.drawImage(image, 0, 0, canvas.width, canvas.height);

        resolve(canvas.toDataURL("image/jpeg", 0.72));
      };

      image.src = reader.result;
    };

    reader.readAsDataURL(file);
  });

// Read customer GPS coordinates from common order/address field names.
const getDestinationCoordinates = (order) => {
  const address = order?.address || {};
  const customer = order?.customer || {};
  const location = order?.deliveryLocation || order?.shippingLocation || {};

  const latitude =
    order?.deliveryLatitude ??
    order?.deliveryLat ??
    order?.customerLatitude ??
    order?.latitude ??
    address.latitude ??
    address.lat ??
    customer.latitude ??
    customer.lat ??
    location.latitude ??
    location.lat;

  const longitude =
    order?.deliveryLongitude ??
    order?.deliveryLng ??
    order?.deliveryLong ??
    order?.customerLongitude ??
    order?.longitude ??
    address.longitude ??
    address.lng ??
    address.lon ??
    customer.longitude ??
    customer.lng ??
    customer.lon ??
    location.longitude ??
    location.lng ??
    location.lon;

  const lat = Number(latitude);
  const lng = Number(longitude);

  if (
    latitude === undefined ||
    longitude === undefined ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return null;
  }

  return { latitude: lat, longitude: lng };
};

// Haversine distance: approximate straight-line distance, not road distance.
const calculateDistanceKm = (origin, destination) => {
  const toRadians = (degrees) => (degrees * Math.PI) / 180;
  const earthRadiusKm = 6371;

  const dLat = toRadians(destination.latitude - origin.latitude);
  const dLng = toRadians(destination.longitude - origin.longitude);

  const lat1 = toRadians(origin.latitude);
  const lat2 = toRadians(destination.latitude);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) *
      Math.cos(lat2) *
      Math.sin(dLng / 2) ** 2;

  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const formatDistance = (distance) => {
  if (!Number.isFinite(distance)) return "Unavailable";
  if (distance < 1) return `${Math.round(distance * 1000)} m`;
  return `${distance.toFixed(2)} km`;
};

export default function DeliveryDashboard() {
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [otpValues, setOtpValues] = useState({});
  const [deliveryPhotos, setDeliveryPhotos] = useState({});
  const [deliveryPhotoNames, setDeliveryPhotoNames] = useState({});
  const [cashPhotos, setCashPhotos] = useState({});
  const [cashPhotoNames, setCashPhotoNames] = useState({});
  const [cashConfirmed, setCashConfirmed] = useState({});
  const [busyOrder, setBusyOrder] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [myLocation, setMyLocation] = useState(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [periodFilter, setPeriodFilter] = useState("all");

  const [selectedDay, setSelectedDay] = useState(
    new Date().toISOString().slice(0, 10)
  );

  const [selectedMonth, setSelectedMonth] = useState(
    new Date().toISOString().slice(0, 7)
  );

  const [selectedYear, setSelectedYear] = useState(
    String(new Date().getFullYear())
  );

  const [statusFilter, setStatusFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");

  const currentRole =
    localStorage.getItem("digitalAssetExchangeUserRole") || "";

  const currentEmail = String(
    localStorage.getItem("digitalAssetExchangeCurrentUser") || ""
  ).trim().toLowerCase();

  const currentUserName =
    localStorage.getItem("digitalAssetExchangeUserName") ||
    localStorage.getItem("digitalAssetExchangeCurrentUserName") ||
    "Delivery Person";

  const isAdmin = currentRole === "admin";

  const loadOrders = useCallback(() => {
    const allOrders = readArray(ORDERS_KEY);

    const deliveryOrders = allOrders.filter((order) => {
      const status = order.status || order.orderStatus;

      if (!["Out for Delivery", "Delivered"].includes(status)) return false;
      if (isAdmin) return true;

      const assignedEmail = getAssignedEmail(order);

      if (status === "Out for Delivery" && !assignedEmail) return true;

      return assignedEmail === currentEmail;
    });

    deliveryOrders.sort(
      (a, b) =>
        new Date(b.deliveryStartedAt || b.createdAt || 0).getTime() -
        new Date(a.deliveryStartedAt || a.createdAt || 0).getTime()
    );

    setOrders(deliveryOrders);
  }, [currentEmail, isAdmin]);

  /*
  =================================================
  LOGIN AND ADMIN APPROVAL GUARD
  =================================================
  */

  useEffect(() => {
    if (
      localStorage.getItem("digitalAssetExchangeLoggedIn") !== "true" ||
      !["delivery", "admin"].includes(currentRole)
    ) {
      navigate("/login", { replace: true });
      return;
    }

    // Admin can access this dashboard without delivery verification.
    if (currentRole === "delivery") {
      const account = getDeliveryAccountStatus(currentEmail);

      if (!account.allowed) {
        navigate("/login", {
          replace: true,
          state: {
            deliveryVerificationError: account.message,
          },
        });

        return;
      }
    }

    loadOrders();

    const refresh = () => loadOrders();

    const handleVisibilityChange = () => {
      if (!document.hidden) refresh();
    };

    window.addEventListener("storage", refresh);
    window.addEventListener("digitalAssetExchangeOrderUpdated", refresh);
    window.addEventListener("focus", refresh);
    window.addEventListener("pageshow", refresh);

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("digitalAssetExchangeOrderUpdated", refresh);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("pageshow", refresh);

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, [currentRole, currentEmail, loadOrders, navigate]);

  // Ask permission and get the delivery person's current GPS location.
  const getMyLocation = () => {
    setLocationError("");

    if (!navigator.geolocation) {
      setLocationError("Geolocation is not supported by this browser.");
      return;
    }

    setLocationLoading(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setMyLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });

        setLocationLoading(false);
      },
      (geoError) => {
        const descriptions = {
          1: "Location permission was denied. Allow location access in your browser settings.",
          2: "Your current location is unavailable. Please try again.",
          3: "Location request timed out. Please try again.",
        };

        setLocationError(
          descriptions[geoError.code] || "Unable to get your location."
        );

        setLocationLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 60000,
      }
    );
  };

  // Accept order and share delivery person's details with associated vendors.
  const acceptDelivery = (order) => {
    setMessage("");
    setError("");

    if (isAdmin || currentRole !== "delivery") {
      setError("Only delivery persons can accept delivery orders.");
      return;
    }

    const account = getDeliveryAccountStatus(currentEmail);

    if (!account.allowed) {
      setError(account.message);
      return;
    }

    if (!currentEmail) {
      setError("Delivery person email not found. Please log in again.");
      return;
    }

    const orderId = getOrderId(order);

    if (!orderId) {
      setError("Invalid order ID.");
      return;
    }

    if (
      !window.confirm(
        `Do you want to accept delivery for order ${orderId}?`
      )
    ) {
      return;
    }

    setBusyOrder(orderId);

    try {
      const latestOrders = readArray(ORDERS_KEY);

      const selected = latestOrders.find(
        (item) => getOrderId(item) === orderId
      );

      if (!selected) {
        throw new Error("Order not found.");
      }

      const status = selected.status || selected.orderStatus;

      if (status !== "Out for Delivery") {
        throw new Error("This order is no longer available for delivery.");
      }

      if (getAssignedEmail(selected)) {
        throw new Error(
          "Sorry! This order has already been accepted by another delivery person."
        );
      }

      const now = new Date().toISOString();

      const deliveryProfile = getDeliveryPersonProfile(currentEmail);

      if (!deliveryProfile.name || !deliveryProfile.email) {
        throw new Error(
          "Delivery person profile could not be found. Please log in again."
        );
      }

      const updatedOrders = latestOrders.map((item) => {
        if (getOrderId(item) !== orderId) return item;

        return {
          ...item,
          status: "Out for Delivery",
          orderStatus: "Out for Delivery",
          deliveryPersonId: deliveryProfile.id || currentEmail,
          deliveryPersonEmail: currentEmail,
          deliveryPersonName: deliveryProfile.name,
          deliveryPersonDetails: {
            ...deliveryProfile,
            assignedAt: now,
          },
          assignedDeliveryPerson: {
            ...deliveryProfile,
            assignedAt: now,
          },
          deliveryClaimedAt: now,
          deliveryAssignedAt: now,
          deliveryStartedAt: item.deliveryStartedAt || now,
          deliveryAcceptedAt: now,
          ...(myLocation
            ? {
                deliveryPersonLatitude: myLocation.latitude,
                deliveryPersonLongitude: myLocation.longitude,
              }
            : {}),
        };
      });

      localStorage.setItem(
        ORDERS_KEY,
        JSON.stringify(updatedOrders)
      );

      const savedOrders = readArray(ORDERS_KEY);

      const savedOrder = savedOrders.find(
        (item) => getOrderId(item) === orderId
      );

      if (
        !savedOrder ||
        getAssignedEmail(savedOrder) !== currentEmail ||
        (savedOrder.status || savedOrder.orderStatus) !== "Out for Delivery"
      ) {
        throw new Error("Unable to accept this delivery. Please refresh.");
      }

      const notifications = readArray(NOTIFICATIONS_KEY);

      const buyer = getBuyerEmail(savedOrder);
      const vendors = getVendorEmails(savedOrder);

      if (buyer) {
        notifications.unshift({
          id: `NOTIF${Date.now()}_buyer_claimed`,
          recipientEmail: buyer,
          recipientRole: "vendee",
          type: "delivery_assigned",
          title: "Delivery person assigned",
          message: `${deliveryProfile.name} has accepted your order ${orderId}. Your order is now Out for Delivery.`,
          orderId,
          deliveryPersonName: deliveryProfile.name,
          createdAt: now,
          read: false,
        });
      }

      vendors.forEach((email, index) => {
        notifications.unshift({
          id: `NOTIF${Date.now()}_${index}_vendor_claimed`,
          recipientEmail: email,
          recipientRole: "vendor",
          type: "delivery_assigned",
          title: "Delivery person accepted the order",
          message: `${deliveryProfile.name} has accepted delivery for order ${orderId}. You can view the delivery person's details in your order information.`,
          orderId,
          deliveryPersonName: deliveryProfile.name,
          deliveryPersonEmail: deliveryProfile.email,
          deliveryPersonPhone: deliveryProfile.phone,
          deliveryPersonDetails: {
            ...deliveryProfile,
            assignedAt: now,
          },
          createdAt: now,
          read: false,
        });
      });

      localStorage.setItem(
        NOTIFICATIONS_KEY,
        JSON.stringify(notifications)
      );

      window.dispatchEvent(
        new Event("digitalAssetExchangeOrderUpdated")
      );

      window.dispatchEvent(
        new Event("digitalAssetExchangeOrdersUpdated")
      );

      window.dispatchEvent(
        new Event("digitalAssetExchangeNotificationsUpdated")
      );

      setMessage(
        `You accepted order ${orderId}. Your delivery details have been shared with the associated vendor.`
      );

      loadOrders();
    } catch (err) {
      setError(err.message || "Unable to accept this order.");
      loadOrders();
    } finally {
      setBusyOrder("");
    }
  };

  const handlePhoto = async (orderId, file, type) => {
    setMessage("");
    setError("");

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please upload a valid image file.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("Please select an image smaller than 10 MB.");
      return;
    }

    try {
      const dataUrl = await compressImage(file);

      if (type === "delivery") {
        setDeliveryPhotos((prev) => ({
          ...prev,
          [orderId]: dataUrl,
        }));

        setDeliveryPhotoNames((prev) => ({
          ...prev,
          [orderId]: file.name,
        }));
      } else {
        setCashPhotos((prev) => ({
          ...prev,
          [orderId]: dataUrl,
        }));

        setCashPhotoNames((prev) => ({
          ...prev,
          [orderId]: file.name,
        }));
      }
    } catch (err) {
      setError(err.message || "Unable to process photo.");
    }
  };

  const updateOtp = (orderId, value) => {
    setMessage("");
    setError("");

    setOtpValues((prev) => ({
      ...prev,
      [orderId]: value.replace(/\D/g, "").slice(0, 6),
    }));
  };

  const updateCashConfirmation = (orderId, checked) => {
    setMessage("");
    setError("");

    setCashConfirmed((prev) => ({
      ...prev,
      [orderId]: checked,
    }));
  };

  const completeDelivery = (order) => {
    setMessage("");
    setError("");

    const orderId = getOrderId(order);
    const enteredOtp = String(otpValues[orderId] || "").trim();

    if (isAdmin || currentRole !== "delivery") {
      setError("Only the assigned delivery person can complete delivery.");
      return;
    }

    const account = getDeliveryAccountStatus(currentEmail);

    if (!account.allowed) {
      setError(account.message);
      return;
    }

    if (!orderId) {
      setError("Invalid order ID.");
      return;
    }

    if (!/^\d{6}$/.test(enteredOtp)) {
      setError("Enter the correct 6-digit OTP shared by the vendee.");
      return;
    }

    if (!deliveryPhotos[orderId]) {
      setError(
        "Upload the recipient holding the package photo before completing delivery."
      );
      return;
    }

    const codOrder = isCodOrder(order);

    if (codOrder && !cashConfirmed[orderId]) {
      setError("Please confirm that you have collected the COD payment.");
      return;
    }

    if (codOrder && !cashPhotos[orderId]) {
      setError(
        "Please upload the cash collection proof before completing this COD order."
      );
      return;
    }

    if (
      !window.confirm(
        codOrder
          ? "Confirm that the recipient received the package, the OTP is correct, and the COD cash has been collected?"
          : "Confirm that the recipient received the package and consented to the delivery proof photo?"
      )
    ) {
      return;
    }

    setBusyOrder(orderId);

    try {
      const allOrders = readArray(ORDERS_KEY);

      const selected = allOrders.find(
        (item) => getOrderId(item) === orderId
      );

      if (!selected) {
        throw new Error("Order not found.");
      }

      if (
        (selected.status || selected.orderStatus) !== "Out for Delivery"
      ) {
        throw new Error("This order is no longer awaiting delivery.");
      }

      if (getAssignedEmail(selected) !== currentEmail) {
        throw new Error("This order is not assigned to your account.");
      }

      if (selected.deliveryOtpVerified === true) {
        throw new Error("This OTP has already been verified.");
      }

      const storedOtp = String(selected.deliveryOtp ?? "").trim();

      if (!/^\d{6}$/.test(storedOtp)) {
        throw new Error(
          "A valid 6-digit delivery OTP was not found. Ask the vendor to restart delivery."
        );
      }

      const expiryTime = new Date(
        selected.deliveryOtpExpiresAt || 0
      ).getTime();

      if (!expiryTime || expiryTime <= Date.now()) {
        throw new Error(
          "The OTP has expired. Ask the vendor to restart the delivery process."
        );
      }

      const attempts = Number(selected.deliveryOtpAttempts || 0);

      if (attempts >= MAX_OTP_ATTEMPTS) {
        throw new Error(
          "This OTP has reached the maximum number of attempts. Ask the vendor to restart delivery."
        );
      }

      if (enteredOtp !== storedOtp) {
        const updatedOrders = allOrders.map((item) =>
          getOrderId(item) === orderId
            ? {
                ...item,
                deliveryOtpAttempts:
                  Number(item.deliveryOtpAttempts || 0) + 1,
              }
            : item
        );

        localStorage.setItem(
          ORDERS_KEY,
          JSON.stringify(updatedOrders)
        );

        window.dispatchEvent(
          new Event("digitalAssetExchangeOrderUpdated")
        );

        throw new Error(
          `Incorrect OTP. ${Math.max(
            0,
            MAX_OTP_ATTEMPTS - attempts - 1
          )} attempts remaining.`
        );
      }

      const now = new Date().toISOString();

      const deliveryProof = {
        imageData: deliveryPhotos[orderId],
        fileName: deliveryPhotoNames[orderId] || "delivery-proof.jpg",
        uploadedAt: now,
        uploadedBy: currentUserName,
        recipientConsent: true,
      };

      const updatedOrders = allOrders.map((item) => {
        if (getOrderId(item) !== orderId) return item;

        const updated = {
          ...item,
          status: "Delivered",
          orderStatus: "Delivered",
          deliveryOtpVerified: true,
          deliveryOtpVerifiedAt: now,
          deliveryProof,
          deliveredAt: now,
          deliveredBy: currentUserName,
        };

        if (isCodOrder(item)) {
          if (!cashConfirmed[orderId] || !cashPhotos[orderId]) {
            throw new Error(
              "COD cash confirmation and proof are required."
            );
          }

          updated.cashCollectionConfirmed = true;
          updated.cashCollectedAt = now;
          updated.cashCollectedBy = currentUserName;

          updated.cashCollectionProof = {
            imageData: cashPhotos[orderId],
            fileName:
              cashPhotoNames[orderId] || "cash-collection-proof.jpg",
            uploadedAt: now,
            uploadedBy: currentUserName,
            confirmed: true,
          };

          updated.paymentStatus = "Paid";
          updated.paymentPaidAt = now;
        }

        return updated;
      });

      localStorage.setItem(
        ORDERS_KEY,
        JSON.stringify(updatedOrders)
      );

      const savedOrders = readArray(ORDERS_KEY);

      const savedOrder = savedOrders.find(
        (item) => getOrderId(item) === orderId
      );

      if (
        !savedOrder ||
        (savedOrder.status || savedOrder.orderStatus) !== "Delivered" ||
        savedOrder.deliveryOtpVerified !== true ||
        getAssignedEmail(savedOrder) !== currentEmail
      ) {
        throw new Error(
          "Unable to confirm delivery. Please refresh and try again."
        );
      }

      if (
        isCodOrder(savedOrder) &&
        (savedOrder.paymentStatus !== "Paid" ||
          savedOrder.cashCollectionConfirmed !== true)
      ) {
        throw new Error("COD payment confirmation could not be saved.");
      }

      const vendors = getVendorEmails(selected);
      const buyer = getBuyerEmail(selected);
      const notifications = readArray(NOTIFICATIONS_KEY);

      vendors.forEach((email, index) => {
        notifications.unshift({
          id: `NOTIF${Date.now()}_${index}_delivered`,
          recipientEmail: email,
          recipientRole: "vendor",
          type: "delivery_completed",
          title: "Order delivered successfully",
          message: `Order ${orderId} has been delivered after OTP verification and delivery proof upload.`,
          orderId,
          deliveredAt: now,
          read: false,
          createdAt: now,
        });
      });

      if (buyer) {
        notifications.unshift({
          id: `NOTIF${Date.now()}_buyer_delivered`,
          recipientEmail: buyer,
          recipientRole: "vendee",
          type: "delivery_completed",
          title: "Your package has been delivered",
          message: codOrder
            ? `Order ${orderId} was delivered successfully. Your COD payment was collected.`
            : `Order ${orderId} was delivered successfully.`,
          orderId,
          deliveredAt: now,
          read: false,
          createdAt: now,
        });
      }

      localStorage.setItem(
        NOTIFICATIONS_KEY,
        JSON.stringify(notifications)
      );

      window.dispatchEvent(
        new Event("digitalAssetExchangeOrderUpdated")
      );

      window.dispatchEvent(
        new Event("digitalAssetExchangeNotificationsUpdated")
      );

      setMessage(
        codOrder
          ? `Order ${orderId} delivered successfully. COD payment collected and confirmed.`
          : `Order ${orderId} delivered successfully after OTP verification.`
      );

      setOtpValues((prev) => ({
        ...prev,
        [orderId]: "",
      }));

      setDeliveryPhotos((prev) => ({
        ...prev,
        [orderId]: "",
      }));

      setDeliveryPhotoNames((prev) => ({
        ...prev,
        [orderId]: "",
      }));

      setCashPhotos((prev) => ({
        ...prev,
        [orderId]: "",
      }));

      setCashPhotoNames((prev) => ({
        ...prev,
        [orderId]: "",
      }));

      setCashConfirmed((prev) => ({
        ...prev,
        [orderId]: false,
      }));

      loadOrders();
    } catch (err) {
      setError(err.message || "Unable to complete delivery.");
    } finally {
      setBusyOrder("");
    }
  };

  const getDistanceForOrder = (order) => {
    if (!myLocation) return null;

    const destination = getDestinationCoordinates(order);

    if (!destination) return null;

    return calculateDistanceKm(myLocation, destination);
  };

  const isDeliveredByMe = (order) =>
    (order.status || order.orderStatus) === "Delivered" &&
    (isAdmin || getAssignedEmail(order) === currentEmail);

  const deliveredOrders = orders.filter(isDeliveredByMe);

  const getDeliveredDate = (order) => {
    const raw =
      order.deliveredAt ||
      order.deliveryCompletedAt ||
      order.updatedAt;

    const date = raw ? new Date(raw) : null;

    return date && !Number.isNaN(date.getTime()) ? date : null;
  };

  const matchesPeriod = (order) => {
    const date = getDeliveredDate(order);

    if (!date) return false;

    const localDate = `${date.getFullYear()}-${String(
      date.getMonth() + 1
    ).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

    if (periodFilter === "day") return localDate === selectedDay;

    if (periodFilter === "month") {
      return localDate.slice(0, 7) === selectedMonth;
    }

    if (periodFilter === "year") {
      return String(date.getFullYear()) === selectedYear;
    }

    return true;
  };

  const periodDeliveredOrders = deliveredOrders.filter(matchesPeriod);

  const ratingRecords = readArray(DELIVERY_RATINGS_KEY);

  const getRatingValue = (record) =>
    Number(
      record?.deliveryRating ??
        record?.rating ??
        record?.stars ??
        record?.value
    );

  const myRatings = ratingRecords
    .filter((record) => {
      const email = String(
        record?.deliveryPersonEmail ||
          record?.deliveryEmail ||
          record?.riderEmail ||
          ""
      ).trim().toLowerCase();

      return isAdmin || !email || email === currentEmail;
    })
    .map(getRatingValue)
    .filter(
      (rating) =>
        Number.isFinite(rating) &&
        rating >= 1 &&
        rating <= 5
    );

  const embeddedRatings = deliveredOrders
    .map((order) =>
      Number(
        order.deliveryRating ??
          order.deliveryReview?.rating ??
          order.riderRating
      )
    )
    .filter(
      (rating) =>
        Number.isFinite(rating) &&
        rating >= 1 &&
        rating <= 5
    );

  const allRatings = myRatings.length
    ? myRatings
    : embeddedRatings;

  const averageRating = allRatings.length
    ? (
        allRatings.reduce((sum, rating) => sum + rating, 0) /
        allRatings.length
      ).toFixed(1)
    : null;

  const visibleOrders = orders.filter((order) => {
    const delivered =
      (order.status || order.orderStatus) === "Delivered";

    if (
      statusFilter === "available" &&
      (delivered || getAssignedEmail(order))
    ) {
      return false;
    }

    if (
      statusFilter === "assigned" &&
      (delivered || getAssignedEmail(order) !== currentEmail)
    ) {
      return false;
    }

    if (statusFilter === "delivered" && !delivered) {
      return false;
    }

    const search = searchTerm.trim().toLowerCase();

    if (
      search &&
      ![
        getOrderId(order),
        getBuyerEmail(order),
        order?.buyerName,
        order?.address?.fullName,
        order?.address?.name,
      ].some((value) =>
        String(value || "").toLowerCase().includes(search)
      )
    ) {
      return false;
    }

    return true;
  });

  return (
    <main className="delivery-dashboard container-fluid py-4 px-3 px-lg-4">
      <style>{`
        .delivery-dashboard { min-height:100vh; background:#f4f7fb; color:#172033; }
        .delivery-dashboard .delivery-hero { background:linear-gradient(120deg,#10243e,#183c60 65%,#237b72); color:#fff; border-radius:24px; padding:28px; box-shadow:0 12px 32px rgba(18,42,70,.16); }
        .delivery-dashboard .delivery-hero p,.delivery-dashboard .delivery-hero small { color:rgba(255,255,255,.75)!important; }
        .delivery-dashboard .delivery-stat { border:1px solid #e4eaf2; background:#fff; border-radius:18px; padding:18px 20px; height:100%; box-shadow:0 4px 16px rgba(20,40,70,.04); }
        .delivery-dashboard .delivery-stat .stat-icon { width:44px;height:44px;border-radius:13px;background:#e9f5f1;color:#14866b;display:grid;place-items:center;font-size:1.2rem; }
        .delivery-dashboard .card { border:1px solid #e4eaf2!important; box-shadow:0 6px 22px rgba(20,40,70,.06)!important; overflow:hidden; }
        .delivery-dashboard .card-body { padding:24px!important; }
        .delivery-dashboard .btn-success { background:#13866b;border-color:#13866b; }
        .delivery-dashboard .btn-success:hover { background:#0f725b;border-color:#0f725b; }
        .delivery-dashboard .alert { border-radius:14px; }
        .delivery-dashboard .delivery-section-label { font-size:.78rem;text-transform:uppercase;letter-spacing:.12em;color:#718096;font-weight:700; }
        @media(max-width:576px){.delivery-dashboard .delivery-hero{padding:20px}.delivery-dashboard .card-body{padding:18px!important}}
      `}</style>

      <div className="delivery-hero d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h2 className="fw-bold mb-0">Delivery Dashboard</h2>
        </div>

        <div className="d-flex gap-2 flex-wrap">
          {!isAdmin && (
            <button
              className="btn btn-outline-primary"
              onClick={getMyLocation}
              disabled={locationLoading}
            >
              {locationLoading ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" />
                  Getting location...
                </>
              ) : (
                <>
                  <i className="bi bi-geo-alt me-2" />
                  {myLocation
                    ? "Update My Location"
                    : "Get My Location"}
                </>
              )}
            </button>
          )}

          <button
            className="btn btn-outline-secondary"
            onClick={() => {
              setMessage("");
              setError("");
              loadOrders();
            }}
          >
            <i className="bi bi-arrow-clockwise me-2" />
            Refresh
          </button>
        </div>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-6 col-xl-3">
          <div className="delivery-stat">
            <div className="stat-icon mb-3">
              <i className="bi bi-truck" />
            </div>
            <div className="text-muted small">Available to claim</div>
            <h3 className="fw-bold mb-0">
              {orders.filter(
                (o) =>
                  (o.status || o.orderStatus) === "Out for Delivery" &&
                  !getAssignedEmail(o)
              ).length}
            </h3>
          </div>
        </div>

        <div className="col-6 col-xl-3">
          <div className="delivery-stat">
            <div className="stat-icon mb-3">
              <i className="bi bi-person-check" />
            </div>
            <div className="text-muted small">Assigned to me</div>
            <h3 className="fw-bold mb-0">
              {orders.filter(
                (o) =>
                  (o.status || o.orderStatus) !== "Delivered" &&
                  getAssignedEmail(o) === currentEmail
              ).length}
            </h3>
          </div>
        </div>

        <div className="col-6 col-xl-3">
          <div className="delivery-stat">
            <div className="stat-icon mb-3">
              <i className="bi bi-check2-circle" />
            </div>
            <div className="text-muted small">
              Products delivered ({periodFilter === "all" ? "All time" : periodFilter})
            </div>
            <h3 className="fw-bold mb-0">
              {periodDeliveredOrders.reduce(
                (total, order) =>
                  total +
                  (Array.isArray(order.items || order.products)
                    ? (order.items || order.products).reduce(
                        (sum, item) =>
                          sum + Math.max(1, Number(item.quantity) || 1),
                        0
                      )
                    : 1),
                0
              )}
            </h3>
            <small className="text-muted">
              {periodDeliveredOrders.length} orders
            </small>
          </div>
        </div>

        <div className="col-6 col-xl-3">
          <div className="delivery-stat">
            <div className="stat-icon mb-3">
              <i className="bi bi-star-fill" />
            </div>
            <div className="text-muted small">Delivery rating</div>
            <h3 className="fw-bold mb-0">
              {averageRating ? `${averageRating} / 5` : "No ratings yet"}
            </h3>
            <small className="text-muted">
              {allRatings.length} rating(s)
            </small>
          </div>
        </div>
      </div>

      <section className="delivery-stat mb-4">
        <div className="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-3">
          <div>
            <h5 className="fw-bold mb-1">Delivery performance</h5>
            <small className="text-muted">
              Filter completed deliveries by day, month or year.
            </small>
          </div>

          <div className="d-flex flex-wrap gap-2 align-items-end">
            <div>
              <label className="form-label small mb-1">Period</label>
              <select
                className="form-select"
                value={periodFilter}
                onChange={(e) => setPeriodFilter(e.target.value)}
              >
                <option value="all">All time</option>
                <option value="day">Daily</option>
                <option value="month">Monthly</option>
                <option value="year">Yearly</option>
              </select>
            </div>

            {periodFilter === "day" && (
              <div>
                <label className="form-label small mb-1">Date</label>
                <input
                  type="date"
                  className="form-control"
                  value={selectedDay}
                  onChange={(e) => setSelectedDay(e.target.value)}
                />
              </div>
            )}

            {periodFilter === "month" && (
              <div>
                <label className="form-label small mb-1">Month</label>
                <input
                  type="month"
                  className="form-control"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                />
              </div>
            )}

            {periodFilter === "year" && (
              <div>
                <label className="form-label small mb-1">Year</label>
                <input
                  type="number"
                  min="2000"
                  max="2100"
                  className="form-control"
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                />
              </div>
            )}
          </div>
        </div>

        <div className="row g-3">
          <div className="col-6 col-md-3">
            <div className="bg-light rounded-3 p-3">
              <small className="text-muted">Orders delivered</small>
              <h4 className="fw-bold mb-0">
                {periodDeliveredOrders.length}
              </h4>
            </div>
          </div>

          <div className="col-6 col-md-3">
            <div className="bg-light rounded-3 p-3">
              <small className="text-muted">Products delivered</small>
              <h4 className="fw-bold mb-0">
                {periodDeliveredOrders.reduce(
                  (total, order) =>
                    total +
                    (Array.isArray(order.items || order.products)
                      ? (order.items || order.products).reduce(
                          (sum, item) =>
                            sum + Math.max(1, Number(item.quantity) || 1),
                          0
                        )
                      : 1),
                  0
                )}
              </h4>
            </div>
          </div>

          <div className="col-6 col-md-3">
            <div className="bg-light rounded-3 p-3">
              <small className="text-muted">COD orders</small>
              <h4 className="fw-bold mb-0">
                {periodDeliveredOrders.filter(isCodOrder).length}
              </h4>
            </div>
          </div>

          <div className="col-6 col-md-3">
            <div className="bg-light rounded-3 p-3">
              <small className="text-muted">Online paid orders</small>
              <h4 className="fw-bold mb-0">
                {periodDeliveredOrders.filter(
                  (order) => !isCodOrder(order)
                ).length}
              </h4>
            </div>
          </div>
        </div>
      </section>

      <section className="delivery-stat mb-4">
        <div className="row g-3 align-items-end">
          <div className="col-12 col-md-6">
            <label className="form-label small">Search orders</label>
            <input
              className="form-control"
              placeholder="Search by order ID, customer or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="col-12 col-md-4">
            <label className="form-label small">Delivery status</label>
            <select
              className="form-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All orders</option>
              <option value="available">Available to claim</option>
              <option value="assigned">Assigned to me</option>
              <option value="delivered">Delivered</option>
            </select>
          </div>

          <div className="col-12 col-md-2">
            <button
              className="btn btn-outline-secondary w-100"
              onClick={() => {
                setSearchTerm("");
                setStatusFilter("all");
              }}
            >
              Clear filters
            </button>
          </div>
        </div>
      </section>

      <div className="delivery-section-label mb-3">
        Delivery tasks ({visibleOrders.length})
      </div>

      {myLocation && (
        <div className="alert alert-info small">
          <i className="bi bi-geo-alt-fill me-2" />
          Your current location is available. Distances below are approximate
          straight-line distances, not road distances.
        </div>
      )}

      {locationError && (
        <div className="alert alert-warning small">
          {locationError}
        </div>
      )}

      {message && (
        <div className="alert alert-success" role="alert">
          <i className="bi bi-check-circle-fill me-2" />
          {message}
        </div>
      )}

      {error && (
        <div className="alert alert-danger" role="alert">
          <i className="bi bi-exclamation-circle-fill me-2" />
          {error}
        </div>
      )}

      {visibleOrders.length === 0 ? (
        <div className="text-center border rounded-4 p-5">
          <i className="bi bi-truck display-4 text-muted" />
          <h5 className="mt-3">No delivery orders available</h5>
          <p className="text-muted mb-0">
            Orders marked Out for Delivery will appear here.
          </p>
        </div>
      ) : (
        <div className="row g-4">
          {visibleOrders.map((order, index) => {
            const orderId = getOrderId(order);

            const delivered =
              (order.status || order.orderStatus) === "Delivered";

            const codOrder = isCodOrder(order);
            const assignedEmail = getAssignedEmail(order);
            const assignedName = getAssignedName(order);
            const isUnclaimed = !delivered && !assignedEmail;
            const isMyOrder = assignedEmail === currentEmail;

            const buyer = order.address || order.customer || {};
            const amount = getOrderAmount(order);
            const attempts = Number(order.deliveryOtpAttempts || 0);

            const remainingAttempts = Math.max(
              0,
              MAX_OTP_ATTEMPTS - attempts
            );

            const distance = getDistanceForOrder(order);
            const destination = getDestinationCoordinates(order);

            return (
              <div className="col-12" key={orderId || index}>
                <section className="card border-0 shadow-sm rounded-4">
                  <div className="card-body p-4">
                    <div className="d-flex flex-wrap justify-content-between gap-2 mb-3">
                      <div>
                        <h5 className="fw-bold mb-1">
                          Order #{orderId}
                        </h5>

                        <div className="text-muted small">
                          Recipient:{" "}
                          {buyer.fullName ||
                            buyer.name ||
                            order.buyerName ||
                            "Vendee"}
                        </div>

                        {buyer.phone && (
                          <div className="text-muted small mt-1">
                            <i className="bi bi-telephone me-2" />
                            {buyer.phone}
                          </div>
                        )}

                        {buyer.address && (
                          <div className="text-muted small mt-1">
                            <i className="bi bi-geo-alt me-2" />
                            {buyer.address}
                          </div>
                        )}

                        {(buyer.city || buyer.state || buyer.pincode) && (
                          <div className="text-muted small mt-1">
                            {[buyer.city, buyer.state, buyer.pincode]
                              .filter(Boolean)
                              .join(", ")}
                          </div>
                        )}
                      </div>

                      <div className="text-end">
                        <span
                          className={`badge ${
                            delivered
                              ? "bg-success"
                              : isUnclaimed
                              ? "bg-info text-dark"
                              : "bg-warning text-dark"
                          }`}
                        >
                          {delivered
                            ? "Delivered"
                            : isUnclaimed
                            ? "Available for Acceptance"
                            : "Out for Delivery"}
                        </span>

                        {amount !== null && (
                          <div className="fw-bold mt-2">
                            {formatCurrency(amount)}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Approximate distance */}
                    <div className="border rounded-3 p-3 mb-3 bg-light">
                      <div className="d-flex align-items-center gap-2">
                        <i className="bi bi-signpost-2 fs-4 text-primary" />

                        <div>
                          <div className="small text-muted">
                            Distance to customer
                          </div>

                          <strong>
                            {!myLocation
                              ? "Get your location to calculate"
                              : destination
                              ? formatDistance(distance)
                              : "Customer GPS coordinates unavailable"}
                          </strong>
                        </div>
                      </div>

                      {myLocation && destination && (
                        <small className="text-muted d-block mt-1">
                          Approximate straight-line distance. Actual road
                          distance may be longer.
                        </small>
                      )}

                      {myLocation && !destination && (
                        <small className="text-muted d-block mt-1">
                          This order needs customer latitude and longitude
                          saved in its address/location details.
                        </small>
                      )}
                    </div>

                    {!isUnclaimed && assignedEmail && (
                      <div className="alert alert-info py-2">
                        <i className="bi bi-person-check-fill me-2" />
                        <strong>Delivery person:</strong>{" "}
                        {assignedName || assignedEmail}

                        {delivered && order.deliveredBy && (
                          <div className="small mt-1">
                            Delivered by: {order.deliveredBy}
                          </div>
                        )}
                      </div>
                    )}

                    {isUnclaimed && !isAdmin && (
                      <div className="border rounded-3 p-3 mb-3 bg-light">
                        <div className="fw-semibold mb-2">
                          <i className="bi bi-truck me-2" />
                          This order is available for delivery.
                        </div>

                        <p className="text-muted small mb-3">
                          Accept this order to become its assigned delivery
                          person. Once accepted, other delivery persons cannot
                          take it.
                        </p>

                        <button
                          className="btn btn-primary"
                          disabled={busyOrder === orderId}
                          onClick={() => acceptDelivery(order)}
                        >
                          {busyOrder === orderId ? (
                            <>
                              <span className="spinner-border spinner-border-sm me-2" />
                              Accepting...
                            </>
                          ) : (
                            <>
                              <i className="bi bi-check-circle me-2" />
                              Accept Delivery
                            </>
                          )}
                        </button>
                      </div>
                    )}

                    <div className="border rounded-3 p-3 mb-3">
                      <div className="d-flex flex-wrap justify-content-between gap-2">
                        <div>
                          <div className="small text-muted">
                            Payment method
                          </div>

                          <strong>
                            {codOrder
                              ? "Cash on Delivery"
                              : order.paymentMethod ||
                                order.payment ||
                                "Online Payment"}
                          </strong>
                        </div>

                        <div>
                          <div className="small text-muted">
                            Payment status
                          </div>

                          <strong
                            className={
                              order.paymentStatus === "Paid"
                                ? "text-success"
                                : "text-warning"
                            }
                          >
                            {order.paymentStatus || "Pending"}
                          </strong>
                        </div>
                      </div>
                    </div>

                    {delivered ? (
                      <div className="alert alert-success mb-0">
                        <h6 className="fw-bold">
                          <i className="bi bi-check-circle-fill me-2" />
                          Delivery completed
                        </h6>

                        <p className="mb-2">
                          Delivered on{" "}
                          {order.deliveredAt
                            ? new Date(order.deliveredAt).toLocaleString("en-IN")
                            : "recorded"}
                        </p>

                        <div className="small mb-3">
                          OTP verification:{" "}
                          <strong>
                            {order.deliveryOtpVerified
                              ? "Verified"
                              : "Not recorded"}
                          </strong>
                        </div>

                        {order.deliveryProof?.imageData && (
                          <div className="mb-3">
                            <div className="fw-semibold small mb-2">
                              Delivery proof
                            </div>

                            <img
                              src={order.deliveryProof.imageData}
                              alt="Delivery proof"
                              style={{
                                maxWidth: 220,
                                maxHeight: 180,
                                objectFit: "contain",
                              }}
                              className="rounded border"
                            />
                          </div>
                        )}

                        {codOrder && (
                          <div className="border rounded-3 p-3 mt-3">
                            <div className="fw-semibold mb-2">
                              <i className="bi bi-cash-coin me-2" />
                              COD collection details
                            </div>

                            <div className="small mb-2">
                              Collection status:{" "}
                              <strong className="text-success">
                                {order.cashCollectionConfirmed
                                  ? "Cash collected"
                                  : "Not confirmed"}
                              </strong>
                            </div>

                            {order.cashCollectedAt && (
                              <div className="small mb-2">
                                Collected on:{" "}
                                {new Date(order.cashCollectedAt).toLocaleString("en-IN")}
                              </div>
                            )}

                            {order.cashCollectionProof?.imageData && (
                              <div className="mt-2">
                                <div className="small fw-semibold mb-2">
                                  Cash collection proof
                                </div>

                                <img
                                  src={order.cashCollectionProof.imageData}
                                  alt="Cash collection proof"
                                  style={{
                                    maxWidth: 220,
                                    maxHeight: 180,
                                    objectFit: "contain",
                                  }}
                                  className="rounded border"
                                />
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ) : isMyOrder ? (
                      <>
                        <div className="alert alert-success py-2">
                          <i className="bi bi-person-check-fill me-2" />
                          This delivery is assigned to your account.
                        </div>

                        <div className="row g-3">
                          <div className="col-md-5">
                            <label className="form-label fw-semibold">
                              <i className="bi bi-shield-lock me-2" />
                              6-digit delivery OTP
                            </label>

                            <input
                              className="form-control"
                              type="text"
                              inputMode="numeric"
                              autoComplete="one-time-code"
                              maxLength={6}
                              placeholder="Enter vendee OTP"
                              value={otpValues[orderId] || ""}
                              onChange={(e) =>
                                updateOtp(orderId, e.target.value)
                              }
                            />

                            <small className="text-muted">
                              Ask the recipient for the OTP.
                            </small>

                            <div className="small mt-2">
                              Attempts remaining:{" "}
                              <strong
                                className={
                                  remainingAttempts <= 2
                                    ? "text-danger"
                                    : "text-success"
                                }
                              >
                                {remainingAttempts} / {MAX_OTP_ATTEMPTS}
                              </strong>
                            </div>
                          </div>

                          <div className="col-md-7">
                            <label className="form-label fw-semibold">
                              <i className="bi bi-camera me-2" />
                              Recipient holding package photo
                            </label>

                            <input
                              className="form-control"
                              type="file"
                              accept="image/*"
                              capture="environment"
                              onChange={(e) => {
                                handlePhoto(
                                  orderId,
                                  e.target.files?.[0],
                                  "delivery"
                                );

                                e.target.value = "";
                              }}
                            />

                            {deliveryPhotoNames[orderId] && (
                              <small className="text-success d-block mt-1">
                                Selected: {deliveryPhotoNames[orderId]}
                              </small>
                            )}

                            {deliveryPhotos[orderId] && (
                              <img
                                src={deliveryPhotos[orderId]}
                                alt="Selected delivery proof preview"
                                className="mt-2 rounded border"
                                style={{
                                  maxWidth: 160,
                                  maxHeight: 120,
                                  objectFit: "cover",
                                }}
                              />
                            )}
                          </div>
                        </div>

                        {codOrder && (
                          <div className="border rounded-4 p-3 mt-4">
                            <h6 className="fw-bold mb-2">
                              <i className="bi bi-cash-coin me-2" />
                              Cash on Delivery Collection
                            </h6>

                            <p className="text-muted small">
                              Collect the order amount from the recipient
                              before confirming the COD payment.
                            </p>

                            {amount !== null && (
                              <div className="mb-3">
                                <span className="text-muted small">
                                  Amount to collect
                                </span>

                                <h5 className="fw-bold mb-0">
                                  {formatCurrency(amount)}
                                </h5>
                              </div>
                            )}

                            <div className="form-check mb-3">
                              <input
                                className="form-check-input"
                                type="checkbox"
                                id={`cash-${orderId}`}
                                checked={!!cashConfirmed[orderId]}
                                onChange={(e) =>
                                  updateCashConfirmation(
                                    orderId,
                                    e.target.checked
                                  )
                                }
                              />

                              <label
                                className="form-check-label fw-semibold"
                                htmlFor={`cash-${orderId}`}
                              >
                                I have collected the COD payment from the
                                recipient.
                              </label>
                            </div>

                            <label className="form-label fw-semibold">
                              Cash collection proof photo
                            </label>

                            <input
                              className="form-control"
                              type="file"
                              accept="image/*"
                              capture="environment"
                              onChange={(e) => {
                                handlePhoto(
                                  orderId,
                                  e.target.files?.[0],
                                  "cash"
                                );

                                e.target.value = "";
                              }}
                            />

                            {cashPhotoNames[orderId] && (
                              <small className="text-success d-block mt-1">
                                Selected: {cashPhotoNames[orderId]}
                              </small>
                            )}

                            {cashPhotos[orderId] && (
                              <img
                                src={cashPhotos[orderId]}
                                alt="Cash collection proof preview"
                                className="mt-2 rounded border"
                                style={{
                                  maxWidth: 160,
                                  maxHeight: 120,
                                  objectFit: "cover",
                                }}
                              />
                            )}

                            <small className="text-muted d-block mt-2">
                              Upload suitable collection evidence. Avoid
                              capturing unnecessary personal information.
                            </small>
                          </div>
                        )}

                        {!codOrder && (
                          <div className="alert alert-info mt-3 mb-0 small">
                            <i className="bi bi-info-circle me-2" />
                            This order uses online payment. Delivery completion
                            will not change its payment status.
                          </div>
                        )}

                        <div className="d-flex justify-content-end mt-4">
                          <button
                            className="btn btn-success px-4"
                            disabled={
                              busyOrder === orderId ||
                              remainingAttempts <= 0
                            }
                            onClick={() => completeDelivery(order)}
                          >
                            {busyOrder === orderId ? (
                              <>
                                <span
                                  className="spinner-border spinner-border-sm me-2"
                                  role="status"
                                  aria-hidden="true"
                                />
                                Processing...
                              </>
                            ) : (
                              <>
                                <i className="bi bi-check-circle me-2" />
                                Verify OTP & Complete Delivery
                              </>
                            )}
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="alert alert-secondary mb-0">
                        {isAdmin
                          ? "Admin can view this order but cannot accept or complete delivery."
                          : "This order is assigned to another delivery person."}
                      </div>
                    )}
                  </div>
                </section>
              </div>
            );
          })}
        </div>
      )}

      <div className="alert alert-warning mt-4 small">
        <strong>Demo limitation:</strong> This version uses browser localStorage.
        It supports the workflow in the same browser storage, but it cannot
        guarantee exclusive claiming between different devices or browsers.
        For multiple delivery-person accounts across devices, use a shared
        backend with an atomic order-claim operation. OTP verification, payment
        confirmation and proof storage should also be secured on the backend.
        Obtain recipient consent before taking or uploading their photo.
      </div>
    </main>
  );
}
