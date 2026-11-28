import React, {
  useEffect,
  useRef,
  useState,
} from "react";

import { Link } from "react-router-dom";

import Cropper from "react-easy-crop";

function Profile() {
  // =====================================================
  // CURRENT LOGIN SESSION
  // =====================================================

  const currentEmail =
    localStorage.getItem(
      "digitalAssetExchangeCurrentUser"
    ) || "";

  const currentRole =
    localStorage.getItem(
      "digitalAssetExchangeUserRole"
    ) || "";

  const currentName =
    localStorage.getItem(
      "digitalAssetExchangeUserName"
    ) || "";

  // =====================================================
  // NORMALIZED ACCOUNT INFORMATION
  // =====================================================

  const normalizedEmail =
    currentEmail.trim().toLowerCase();

  const normalizedRole =
    currentRole.trim().toLowerCase();

  // =====================================================
  // UNIQUE PROFILE PHOTO KEY
  //
  // EMAIL + ROLE
  //
  // ADMIN  = separate photo
  // VENDOR = separate photo
  // VENDEE = separate photo
  // =====================================================

  const profilePhotoKey =
    normalizedEmail &&
    normalizedRole
      ? `digitalAssetExchangeProfilePhoto_${encodeURIComponent(
          normalizedEmail
        )}_${encodeURIComponent(
          normalizedRole
        )}`
      : "";

  // =====================================================
  // PROFILE PHOTO
  // =====================================================

  const [profilePhoto, setProfilePhoto] =
    useState(() => {
      if (!profilePhotoKey) {
        return "";
      }

      return (
        localStorage.getItem(
          profilePhotoKey
        ) || ""
      );
    });

  // =====================================================
  // CROPPER STATES
  // =====================================================

  const [crop, setCrop] = useState({
    x: 0,
    y: 0,
  });

  const [zoom, setZoom] = useState(1);

  const [
    croppedAreaPixels,
    setCroppedAreaPixels,
  ] = useState(null);

  // IMPORTANT:
  // useRef keeps the latest crop value immediately.
  // This prevents the Confirm Crop button from
  // seeing an old/null state value.

  const croppedAreaPixelsRef =
    useRef(null);

  const [cropImage, setCropImage] =
    useState("");

  const [showCropModal, setShowCropModal] =
    useState(false);

  // =====================================================
  // LOAD PROFILE PHOTO
  // =====================================================

  useEffect(() => {
    const loadProfilePhoto = () => {
      if (!profilePhotoKey) {
        setProfilePhoto("");
        return;
      }

      const savedPhoto =
        localStorage.getItem(
          profilePhotoKey
        ) || "";

      setProfilePhoto(savedPhoto);
    };

    loadProfilePhoto();

    window.addEventListener(
      "digitalAssetExchangeProfilePhotoUpdated",
      loadProfilePhoto
    );

    window.addEventListener(
      "digitalAssetExchangeLogin",
      loadProfilePhoto
    );

    return () => {
      window.removeEventListener(
        "digitalAssetExchangeProfilePhotoUpdated",
        loadProfilePhoto
      );

      window.removeEventListener(
        "digitalAssetExchangeLogin",
        loadProfilePhoto
      );
    };
  }, [profilePhotoKey]);

  // =====================================================
  // SELECT PROFILE PHOTO
  // =====================================================

  const handleProfilePhotoChange = (
    event
  ) => {
    const file =
      event.target.files?.[0];

    if (!file) {
      return;
    }

    if (!profilePhotoKey) {
      alert(
        "Unable to identify the current account."
      );

      event.target.value = "";

      return;
    }

    // IMAGE VALIDATION
    if (!file.type.startsWith("image/")) {
      alert(
        "Please select a valid image file."
      );

      event.target.value = "";

      return;
    }

    // SIZE VALIDATION
    if (
      file.size >
      2 * 1024 * 1024
    ) {
      alert(
        "Profile photo must be smaller than 2 MB."
      );

      event.target.value = "";

      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      // IMPORTANT:
      // DO NOT SAVE PHOTO HERE.
      //
      // Only open cropper.

      setCropImage(
        reader.result
      );

      setCrop({
        x: 0,
        y: 0,
      });

      setZoom(1);

      setCroppedAreaPixels(null);

      croppedAreaPixelsRef.current =
        null;

      setShowCropModal(true);
    };

    reader.onerror = () => {
      alert(
        "Unable to read the selected image."
      );
    };

    reader.readAsDataURL(file);

    // Reset input so same photo can
    // be selected again if required.
    event.target.value = "";
  };

  // =====================================================
  // CROP COMPLETE
  // =====================================================

  const onCropComplete = (
    croppedArea,
    croppedAreaPixelsValue
  ) => {
    if (!croppedAreaPixelsValue) {
      return;
    }

    // Save in state
    setCroppedAreaPixels(
      croppedAreaPixelsValue
    );

    // Save immediately in ref
    croppedAreaPixelsRef.current =
      croppedAreaPixelsValue;
  };

  // =====================================================
  // CREATE CROPPED IMAGE
  // =====================================================

  const createCroppedImage = (
    imageSrc,
    pixelCrop
  ) => {
    return new Promise(
      (resolve, reject) => {
        const image =
          new Image();

        image.onload = () => {
          const canvas =
            document.createElement(
              "canvas"
            );

          const size = 500;

          canvas.width = size;
          canvas.height = size;

          const ctx =
            canvas.getContext("2d");

          if (!ctx) {
            reject(
              new Error(
                "Unable to create canvas context."
              )
            );

            return;
          }

          // White background
          ctx.fillStyle =
            "#ffffff";

          ctx.fillRect(
            0,
            0,
            size,
            size
          );

          // Draw cropped image
          ctx.drawImage(
            image,
            pixelCrop.x,
            pixelCrop.y,
            pixelCrop.width,
            pixelCrop.height,
            0,
            0,
            size,
            size
          );

          // Convert to JPEG
          const croppedImage =
            canvas.toDataURL(
              "image/jpeg",
              0.9
            );

          resolve(
            croppedImage
          );
        };

        image.onerror = () => {
          reject(
            new Error(
              "Unable to load image."
            )
          );
        };

        image.src = imageSrc;
      }
    );
  };

  // =====================================================
  // CONFIRM CROP
  // =====================================================

  const handleCropConfirm =
    async () => {
      // IMPORTANT:
      // Read latest crop from REF first.
      // This avoids React state timing problem.

      const finalCrop =
        croppedAreaPixelsRef.current ||
        croppedAreaPixels;

      if (
        !cropImage ||
        !finalCrop ||
        !profilePhotoKey
      ) {
        alert(
          "Please adjust the photo before confirming."
        );

        return;
      }

      try {
        const croppedImage =
          await createCroppedImage(
            cropImage,
            finalCrop
          );

        // =================================================
        // SAVE ONLY TO CURRENT ACCOUNT
        // =================================================

        localStorage.setItem(
          profilePhotoKey,
          croppedImage
        );

        // Update current profile
        setProfilePhoto(
          croppedImage
        );

        // Close cropper
        setShowCropModal(false);

        // Clear temporary values
        setCropImage("");

        setCroppedAreaPixels(null);

        croppedAreaPixelsRef.current =
          null;

        setCrop({
          x: 0,
          y: 0,
        });

        setZoom(1);

        // Notify Navbar
        window.dispatchEvent(
          new Event(
            "digitalAssetExchangeProfilePhotoUpdated"
          )
        );
      } catch (error) {
        console.error(
          "Unable to crop profile photo:",
          error
        );

        alert(
          "Unable to crop the selected image. Please try again."
        );
      }
    };

  // =====================================================
  // CANCEL CROP
  // =====================================================

  const handleCropCancel = () => {
    setShowCropModal(false);

    setCropImage("");

    setCroppedAreaPixels(null);

    croppedAreaPixelsRef.current =
      null;

    setCrop({
      x: 0,
      y: 0,
    });

    setZoom(1);
  };

  // =====================================================
  // REMOVE PROFILE PHOTO
  // =====================================================

  const removeProfilePhoto = () => {
    if (!profilePhotoKey) {
      return;
    }

    const confirmed =
      window.confirm(
        "Are you sure you want to remove your profile photo?"
      );

    if (!confirmed) {
      return;
    }

    localStorage.removeItem(
      profilePhotoKey
    );

    setProfilePhoto("");

    window.dispatchEvent(
      new Event(
        "digitalAssetExchangeProfilePhotoUpdated"
      )
    );
  };

  // =====================================================
  // GET ALL REGISTERED USERS
  // =====================================================

  let users = [];

  try {
    users =
      JSON.parse(
        localStorage.getItem(
          "digitalAssetExchangeUsers"
        )
      ) || [];

    if (!Array.isArray(users)) {
      users = [];
    }
  } catch (error) {
    console.error(
      "Unable to read registered users:",
      error
    );

    users = [];
  }

  // =====================================================
  // FIND CURRENT USER
  // =====================================================

  const user = users.find(
    (item) =>
      String(item.email || "")
        .trim()
        .toLowerCase() ===
      String(currentEmail || "")
        .trim()
        .toLowerCase()
  );

  // =====================================================
  // IMPORTANT ROLE LOGIC
  //
  // CURRENT LOGIN ROLE HAS FIRST PRIORITY.
  //
  // This prevents Admin from becoming Vendee
  // when the same email exists in users array.
  // =====================================================

  const role =
    currentRole ||
    user?.role ||
    "user";

  // =====================================================
  // BASIC INFORMATION
  // =====================================================

  const name =
    role === "admin"
      ? currentName || "Admin"
      : user?.name ||
        currentName ||
        "User";

  const email =
    currentEmail ||
    user?.email ||
    "Not available";

  const phone =
    role === "admin"
      ? "Administrator Account"
      : user?.phone ||
        "Not provided";

  // =====================================================
  // VENDOR INFORMATION
  // =====================================================

  const vendorDetails =
    role === "vendor"
      ? user?.vendorDetails ||
        null
      : null;

  const businessName =
    vendorDetails?.businessName ||
    "Not provided";

  const businessType =
    vendorDetails?.businessType ||
    "Not provided";

  const gstin =
    vendorDetails?.gstin ||
    "Not provided";

  const businessAddress =
    vendorDetails?.businessAddress ||
    "Not provided";

  const idNumber =
    vendorDetails?.idNumber ||
    "Not provided";

  // =====================================================
  // VENDOR SUBSCRIPTION
  // =====================================================

  const subscription =
    role === "vendor"
      ? user?.subscription ||
        null
      : null;

  // =====================================================
  // ROLE NAME
  // =====================================================

  const getRoleName = () => {
    if (role === "admin") {
      return "Administrator";
    }

    if (role === "vendor") {
      return "Vendor";
    }

    if (role === "vendee") {
      return "Vendee";
    }

    return role;
  };

  // =====================================================
  // ROLE BADGE
  // =====================================================

  const getRoleBadge = () => {
    if (role === "admin") {
      return "bg-danger";
    }

    if (role === "vendor") {
      return "bg-success";
    }

    if (role === "vendee") {
      return "bg-primary";
    }

    return "bg-secondary";
  };

  // =====================================================
  // ACCOUNT STATUS
  // =====================================================

  const getAccountStatus = () => {
    if (role === "admin") {
      return "Active";
    }

    if (role === "vendor") {
      return user?.vendorVerified === true
        ? "Verified"
        : "Pending Verification";
    }

    if (role === "vendee") {
      return "Active";
    }

    return "Active";
  };

  // =====================================================
  // DATE FORMAT
  // =====================================================

  const formatDate = (date) => {
    if (!date) {
      return "Not available";
    }

    try {
      return new Date(
        date
      ).toLocaleDateString(
        "en-IN",
        {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }
      );
    } catch (error) {
      return "Not available";
    }
  };

  // =====================================================
  // PROFILE PAGE
  // =====================================================

  return (
    <div className="container py-5">

      {/* =================================================
          CROP MODAL
      ================================================= */}

      {showCropModal &&
        cropImage && (
          <div
            className="position-fixed top-0 start-0 w-100 h-100"
            style={{
              backgroundColor:
                "rgba(0,0,0,0.75)",
              zIndex: 9999,
              display: "flex",
              alignItems: "center",
              justifyContent:
                "center",
              padding: "20px",
            }}
          >

            <div
              className="bg-white rounded shadow-lg"
              style={{
                width: "100%",
                maxWidth: "650px",
                overflow:
                  "hidden",
              }}
            >

              {/* MODAL HEADER */}

              <div
                className="d-flex justify-content-between align-items-center p-3 border-bottom"
              >

                <div>

                  <h5 className="mb-1">

                    <i className="bi bi-crop me-2 text-primary"></i>

                    Crop Profile Photo

                  </h5>

                  <small className="text-muted">

                    Move and zoom the image until you
                    are satisfied.

                  </small>

                </div>

                <button
                  type="button"
                  className="btn-close"
                  onClick={
                    handleCropCancel
                  }
                  aria-label="Close"
                ></button>

              </div>

              {/* CROP AREA */}

              <div
                style={{
                  position:
                    "relative",
                  width: "100%",
                  height: "400px",
                  background:
                    "#222",
                }}
              >

                <Cropper
                  image={cropImage}
                  crop={crop}
                  zoom={zoom}
                  aspect={1}
                  cropShape="round"
                  showGrid={true}
                  onCropChange={
                    setCrop
                  }
                  onZoomChange={
                    setZoom
                  }
                  onCropComplete={
                    onCropComplete
                  }
                  restrictPosition={
                    false
                  }
                />

              </div>

              {/* ZOOM */}

              <div className="px-4 pt-3">

                <div className="d-flex align-items-center gap-3">

                  <i className="bi bi-zoom-out text-muted"></i>

                  <input
                    type="range"
                    min="1"
                    max="3"
                    step="0.1"
                    value={zoom}
                    onChange={(e) =>
                      setZoom(
                        Number(
                          e.target.value
                        )
                      )
                    }
                    className="form-range"
                  />

                  <i className="bi bi-zoom-in text-muted"></i>

                </div>

                <div className="text-center">

                  <small className="text-muted">

                    Zoom:{" "}
                    {zoom.toFixed(
                      1
                    )}
                    x

                  </small>

                </div>

              </div>

              {/* BUTTONS */}

              <div
                className="d-flex justify-content-end gap-2 p-3 border-top mt-3"
              >

                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={
                    handleCropCancel
                  }
                >

                  <i className="bi bi-x-circle me-1"></i>

                  Cancel

                </button>

                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={
                    handleCropConfirm
                  }
                >

                  <i className="bi bi-check-circle me-1"></i>

                  Confirm Crop

                </button>

              </div>

            </div>

          </div>
        )}

      {/* =================================================
          PROFILE CONTENT
      ================================================= */}

      <div className="row justify-content-center">

        <div className="col-lg-9">

          <div className="card shadow-sm border-0">

            <div className="card-body p-4">

              {/* =================================================
                  PROFILE HEADER
              ================================================= */}

              <div className="text-center mb-4">

                {/* PROFILE PHOTO */}

                <div
                  className="position-relative d-inline-block"
                  style={{
                    marginBottom:
                      "10px",
                  }}
                >

                  {profilePhoto ? (

                    <img
                      src={profilePhoto}
                      alt="Profile"
                      style={{
                        width:
                          "120px",
                        height:
                          "120px",
                        objectFit:
                          "cover",
                        borderRadius:
                          "50%",
                        border:
                          "4px solid #0d6efd",
                        boxShadow:
                          "0 4px 12px rgba(0,0,0,0.15)",
                      }}
                    />

                  ) : (

                    <div
                      className="d-flex align-items-center justify-content-center bg-light"
                      style={{
                        width:
                          "120px",
                        height:
                          "120px",
                        borderRadius:
                          "50%",
                        border:
                          "4px solid #0d6efd",
                      }}
                    >

                      <i
                        className="bi bi-person-fill text-primary"
                        style={{
                          fontSize:
                            "65px",
                        }}
                      ></i>

                    </div>

                  )}

                </div>

                {/* PHOTO BUTTONS */}

                <div className="mt-2">

                  <label
                    htmlFor="profilePhotoInput"
                    className="btn btn-sm btn-outline-primary me-2"
                    style={{
                      cursor:
                        "pointer",
                    }}
                  >

                    <i className="bi bi-camera me-1"></i>

                    {profilePhoto
                      ? "Change Photo"
                      : "Add Photo"}

                  </label>

                  <input
                    id="profilePhotoInput"
                    type="file"
                    accept="image/*"
                    onChange={
                      handleProfilePhotoChange
                    }
                    style={{
                      display:
                        "none",
                    }}
                  />

                  {profilePhoto && (

                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger"
                      onClick={
                        removeProfilePhoto
                      }
                    >

                      <i className="bi bi-trash me-1"></i>

                      Remove

                    </button>

                  )}

                </div>

                <small className="text-muted d-block mt-2">

                  JPG, PNG, WEBP • Maximum 2 MB

                </small>

                <h2 className="mt-3 mb-2">
                  {name}
                </h2>

                <span
                  className={`badge ${getRoleBadge()} px-3 py-2`}
                >
                  {getRoleName()}
                </span>

                <div className="mt-2">

                  {getAccountStatus() ===
                    "Active" ||
                  getAccountStatus() ===
                    "Verified" ? (

                    <span className="text-success small">

                      <i className="bi bi-check-circle-fill me-1"></i>

                      {getAccountStatus()}

                    </span>

                  ) : (

                    <span className="text-warning small">

                      <i className="bi bi-clock-fill me-1"></i>

                      {getAccountStatus()}

                    </span>

                  )}

                </div>

              </div>

              {/* =================================================
                  PERSONAL INFORMATION
              ================================================= */}

              <div className="border rounded p-4 mb-4">

                <h5 className="mb-4">

                  <i className="bi bi-person-vcard me-2 text-primary"></i>

                  Personal Information

                </h5>

                <div className="row">

                  <div className="col-md-6 mb-4">

                    <small className="text-muted">
                      Full Name
                    </small>

                    <div className="fw-semibold mt-1">
                      {name}
                    </div>

                  </div>

                  <div className="col-md-6 mb-4">

                    <small className="text-muted">
                      Email Address
                    </small>

                    <div className="fw-semibold mt-1">
                      {email}
                    </div>

                  </div>

                  <div className="col-md-6 mb-4">

                    <small className="text-muted">
                      Phone Number
                    </small>

                    <div className="fw-semibold mt-1">
                      {phone}
                    </div>

                  </div>

                  <div className="col-md-6 mb-4">

                    <small className="text-muted">
                      Account Type
                    </small>

                    <div className="fw-semibold mt-1">
                      {getRoleName()}
                    </div>

                  </div>

                  <div className="col-md-6 mb-4">

                    <small className="text-muted">
                      User ID
                    </small>

                    <div className="fw-semibold mt-1">

                      {role ===
                      "admin"
                        ? "ADM-001"
                        : user?.id ||
                          "Not available"}

                    </div>

                  </div>

                  <div className="col-md-6 mb-4">

                    <small className="text-muted">
                      Account Status
                    </small>

                    <div className="mt-1">

                      <span
                        className={
                          getAccountStatus() ===
                            "Active" ||
                          getAccountStatus() ===
                            "Verified"
                            ? "badge bg-success"
                            : "badge bg-warning text-dark"
                        }
                      >

                        {getAccountStatus()}

                      </span>

                    </div>

                  </div>

                </div>

              </div>

              {/* =================================================
                  ADMIN PROFILE
              ================================================= */}

              {role ===
                "admin" && (
                <>

                  <div className="border rounded p-4 mb-4">

                    <h5 className="mb-4">

                      <i className="bi bi-shield-lock me-2 text-danger"></i>

                      Administrator Information

                    </h5>

                    <div className="row">

                      <div className="col-md-6 mb-4">

                        <small className="text-muted">
                          Admin ID
                        </small>

                        <div className="fw-semibold mt-1">
                          ADM-001
                        </div>

                      </div>

                      <div className="col-md-6 mb-4">

                        <small className="text-muted">
                          Access Level
                        </small>

                        <div className="fw-semibold mt-1">
                          Full Administrator
                        </div>

                      </div>

                      <div className="col-md-6 mb-4">

                        <small className="text-muted">
                          Admin Email
                        </small>

                        <div className="fw-semibold mt-1">
                          {email}
                        </div>

                      </div>

                      <div className="col-md-6 mb-4">

                        <small className="text-muted">
                          Account Status
                        </small>

                        <div className="mt-1">

                          <span className="badge bg-success">
                            Active
                          </span>

                        </div>

                      </div>

                    </div>

                    <div>

                      <small className="text-muted">
                        Administrator Permissions
                      </small>

                      <div className="mt-2">

                        <span className="badge bg-primary me-2 mb-2">

                          <i className="bi bi-people me-1"></i>
                          Users

                        </span>

                        <span className="badge bg-primary me-2 mb-2">

                          <i className="bi bi-shop me-1"></i>
                          Vendors

                        </span>

                        <span className="badge bg-primary me-2 mb-2">

                          <i className="bi bi-box-seam me-1"></i>
                          Products

                        </span>

                        <span className="badge bg-primary me-2 mb-2">

                          <i className="bi bi-cart me-1"></i>
                          Orders

                        </span>

                        <span className="badge bg-primary me-2 mb-2">

                          <i className="bi bi-bar-chart me-1"></i>
                          Reports

                        </span>

                      </div>

                    </div>

                  </div>

                  <div className="row g-3 mb-4">

                    <div className="col-md-6">

                      <Link
                        to="/admin-dashboard"
                        className="btn btn-danger w-100"
                      >

                        <i className="bi bi-speedometer2 me-2"></i>

                        Admin Dashboard

                      </Link>

                    </div>

                    <div className="col-md-6">

                      <Link
                        to="/"
                        className="btn btn-outline-dark w-100"
                      >

                        <i className="bi bi-house me-2"></i>

                        Back to Home

                      </Link>

                    </div>

                  </div>

                </>
              )}

              {/* =================================================
                  VENDEE PROFILE
              ================================================= */}

              {role ===
                "vendee" && (
                <>

                  <div className="border rounded p-4 mb-4">

                    <h5 className="mb-4">

                      <i className="bi bi-person me-2 text-primary"></i>

                      Vendee Account

                    </h5>

                    <div className="row">

                      <div className="col-md-4 mb-3">

                        <div className="text-center">

                          <i className="bi bi-cart-check text-primary fs-1"></i>

                          <h6 className="mt-2">
                            My Orders
                          </h6>

                          <small className="text-muted">
                            View your orders and track deliveries.
                          </small>

                        </div>

                      </div>

                      <div className="col-md-4 mb-3">

                        <div className="text-center">

                          <i className="bi bi-heart text-danger fs-1"></i>

                          <h6 className="mt-2">
                            Wishlist
                          </h6>

                          <small className="text-muted">
                            Products saved for later.
                          </small>

                        </div>

                      </div>

                      <div className="col-md-4 mb-3">

                        <div className="text-center">

                          <i className="bi bi-cart text-success fs-1"></i>

                          <h6 className="mt-2">
                            Shopping Cart
                          </h6>

                          <small className="text-muted">
                            View products in your cart.
                          </small>

                        </div>

                      </div>

                    </div>

                  </div>

                  <div className="row g-3 mb-4">

                    <div className="col-md-4">

                      <Link
                        to="/orders"
                        className="btn btn-primary w-100"
                      >

                        <i className="bi bi-truck me-2"></i>

                        My Orders

                      </Link>

                    </div>

                    <div className="col-md-4">

                      <Link
                        to="/wishlist"
                        className="btn btn-outline-danger w-100"
                      >

                        <i className="bi bi-heart me-2"></i>

                        Wishlist

                      </Link>

                    </div>

                    <div className="col-md-4">

                      <Link
                        to="/cart"
                        className="btn btn-outline-dark w-100"
                      >

                        <i className="bi bi-cart me-2"></i>

                        My Cart

                      </Link>

                    </div>

                  </div>

                </>
              )}

              {/* =================================================
                  VENDOR PROFILE
              ================================================= */}

              {role ===
                "vendor" && (
                <>

                  <div className="border rounded p-4 mb-4">

                    <h5 className="mb-4">

                      <i className="bi bi-shop me-2 text-success"></i>

                      Business Information

                    </h5>

                    <div className="row">

                      <div className="col-md-6 mb-4">

                        <small className="text-muted">
                          Business Name
                        </small>

                        <div className="fw-semibold mt-1">
                          {businessName}
                        </div>

                      </div>

                      <div className="col-md-6 mb-4">

                        <small className="text-muted">
                          Business Type
                        </small>

                        <div className="fw-semibold mt-1">
                          {businessType}
                        </div>

                      </div>

                      <div className="col-md-6 mb-4">

                        <small className="text-muted">
                          GSTIN
                        </small>

                        <div className="fw-semibold mt-1">
                          {gstin}
                        </div>

                      </div>

                      <div className="col-md-6 mb-4">

                        <small className="text-muted">
                          ID Number
                        </small>

                        <div className="fw-semibold mt-1">
                          {idNumber}
                        </div>

                      </div>

                      <div className="col-12 mb-2">

                        <small className="text-muted">
                          Business Address
                        </small>

                        <div className="fw-semibold mt-1">
                          {businessAddress}
                        </div>

                      </div>

                    </div>

                  </div>

                  {/* VENDOR VERIFICATION */}

                  <div className="border rounded p-4 mb-4">

                    <h5 className="mb-4">

                      <i className="bi bi-patch-check me-2 text-success"></i>

                      Vendor Verification

                    </h5>

                    <div className="row">

                      <div className="col-md-4 mb-3">

                        <small className="text-muted">
                          Verification
                        </small>

                        <div className="mt-1">

                          {user?.vendorVerified ===
                          true ? (

                            <span className="badge bg-success">

                              <i className="bi bi-check-circle me-1"></i>

                              Verified

                            </span>

                          ) : (

                            <span className="badge bg-warning text-dark">

                              <i className="bi bi-clock me-1"></i>

                              Pending

                            </span>

                          )}

                        </div>

                      </div>

                      <div className="col-md-4 mb-3">

                        <small className="text-muted">
                          Vendor Status
                        </small>

                        <div className="fw-semibold mt-1">

                          {user?.vendorStatus ||
                            "Not available"}

                        </div>

                      </div>

                      <div className="col-md-4 mb-3">

                        <small className="text-muted">
                          Signature
                        </small>

                        <div className="mt-1">

                          {user?.signatureConfirmed ? (

                            <span className="badge bg-success">

                              <i className="bi bi-check-circle me-1"></i>

                              Confirmed

                            </span>

                          ) : (

                            <span className="badge bg-secondary">
                              Not Available
                            </span>

                          )}

                        </div>

                      </div>

                    </div>

                  </div>

                  {/* VENDOR SUBSCRIPTION */}

                  {subscription && (

                    <div className="border rounded p-4 mb-4">

                      <h5 className="mb-4">

                        <i className="bi bi-stars me-2 text-warning"></i>

                        Vendor Subscription

                      </h5>

                      <div className="row">

                        <div className="col-md-6 mb-4">

                          <small className="text-muted">
                            Subscription Plan
                          </small>

                          <div className="fw-semibold mt-1">

                            {subscription.planName ||
                              "Not available"}

                          </div>

                        </div>

                        <div className="col-md-6 mb-4">

                          <small className="text-muted">
                            Subscription Type
                          </small>

                          <div className="fw-semibold mt-1">

                            {subscription.subscriptionType ||
                              "Not available"}

                          </div>

                        </div>

                        <div className="col-md-6 mb-4">

                          <small className="text-muted">
                            Amount
                          </small>

                          <div className="fw-semibold mt-1">

                            ₹
                            {Number(
                              subscription.amount ||
                                0
                            ).toLocaleString(
                              "en-IN"
                            )}

                          </div>

                        </div>

                        <div className="col-md-6 mb-4">

                          <small className="text-muted">
                            Subscription Status
                          </small>

                          <div className="mt-1">

                            <span
                              className={
                                subscription.status ===
                                "Active"
                                  ? "badge bg-success"
                                  : "badge bg-warning text-dark"
                              }
                            >

                              {subscription.status ||
                                "Pending"}

                            </span>

                          </div>

                        </div>

                        <div className="col-md-6 mb-4">

                          <small className="text-muted">
                            Start Date
                          </small>

                          <div className="fw-semibold mt-1">

                            {formatDate(
                              subscription.startDate
                            )}

                          </div>

                        </div>

                        <div className="col-md-6 mb-4">

                          <small className="text-muted">
                            End Date
                          </small>

                          <div className="fw-semibold mt-1">

                            {formatDate(
                              subscription.endDate
                            )}

                          </div>

                        </div>

                        {subscription.paymentId && (

                          <div className="col-12">

                            <small className="text-muted">
                              Payment / Transaction ID
                            </small>

                            <div className="fw-semibold mt-1">

                              {subscription.paymentId}

                            </div>

                          </div>

                        )}

                      </div>

                    </div>

                  )}

                  {/* VENDOR ACTIONS */}

                  <div className="row g-3 mb-4">

                    <div className="col-md-6">

                      <Link
                        to="/vendor-dashboard"
                        className="btn btn-success w-100"
                      >

                        <i className="bi bi-speedometer2 me-2"></i>

                        Vendor Dashboard

                      </Link>

                    </div>

                    <div className="col-md-6">

                      <Link
                        to="/"
                        className="btn btn-outline-dark w-100"
                      >

                        <i className="bi bi-house me-2"></i>

                        Back to Home

                      </Link>

                    </div>

                  </div>

                </>
              )}

              {/* =================================================
                  ACCOUNT INFORMATION
              ================================================= */}

              <div className="alert alert-light border mt-4 mb-0">

                <div className="d-flex align-items-start">

                  <i className="bi bi-shield-check text-success fs-4 me-3"></i>

                  <div>

                    <strong>
                      Account Information
                    </strong>

                    <p className="small text-muted mb-0 mt-1">

                      Your profile information is loaded
                      from your registered account and
                      current login session.

                    </p>

                  </div>

                </div>

              </div>

            </div>

          </div>

        </div>

      </div>

    </div>
  );
}

export default Profile;