
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

function SellProduct() {
  const navigate = useNavigate();

  // =========================================
  // VENDOR DETAILS
  // =========================================

  const role = localStorage.getItem(
    "digitalAssetExchangeUserRole"
  );

  const verified =
    localStorage.getItem(
      "digitalAssetExchangeVendorVerified"
    ) === "true";

  const currentEmail =
    localStorage.getItem(
      "digitalAssetExchangeCurrentUser"
    ) || "";

  let currentUser = null;

  try {
    const storedUsers = JSON.parse(
      localStorage.getItem("digitalAssetExchangeUsers") || "[]"
    );

    const users = Array.isArray(storedUsers)
      ? storedUsers
      : storedUsers.users || [];

    currentUser =
      users.find(
        (user) =>
          String(user.email || "").toLowerCase() ===
          currentEmail.toLowerCase()
      ) || null;
  } catch (error) {
    console.error("Unable to load vendor details:", error);
  }

  // =========================================
  // REGISTERED SIGNATURE
  // =========================================

  const registeredSignature =
    currentUser?.signature ||
    localStorage.getItem(
      "digitalAssetExchangeUserSignature"
    ) ||
    "";

  const [signature] = useState(registeredSignature);

  const isSignatureImage =
    typeof signature === "string" &&
    (
      signature.startsWith("data:image/") ||
      signature.startsWith("https://") ||
      signature.startsWith("http://")
    );

  // =========================================
  // PRODUCT FORM
  // =========================================

  const [product, setProduct] = useState({
    name: "",
    category: "Mobiles",
    brand: "",
    model: "",
    price: "",
    oldPrice: "",
    year: "",
    warranty: "Yes",
    description: "",
  });

  // =========================================
  // PRODUCT IMAGES
  // =========================================

  const [images, setImages] = useState([]);
  const [previewImages, setPreviewImages] = useState([]);
  const [uploading, setUploading] = useState(false);

  // =========================================
  // CHECK VENDOR ACCESS
  // =========================================

  if (role !== "vendor" || !verified) {
    return (
      <div className="container py-5 text-center">
        <h2>Vendor verification required</h2>

        <p className="text-muted">
          Only verified vendors can sell products.
        </p>

        <Link to="/" className="btn btn-primary">
          Go Home
        </Link>
      </div>
    );
  }

  // =========================================
  // HANDLE PRODUCT INPUTS
  // =========================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setProduct((previousProduct) => ({
      ...previousProduct,
      [name]: value,
    }));
  };

  // =========================================
  // HANDLE IMAGE SELECTION
  // =========================================

  const handleImages = (e) => {
    const files = Array.from(e.target.files || []);

    if (files.length === 0) return;

    const invalidFiles = files.filter(
      (file) => !file.type.startsWith("image/")
    );

    if (invalidFiles.length > 0) {
      alert("Please select valid image files only.");
      e.target.value = "";
      return;
    }

    // Release the previous selection's preview URLs.
    previewImages.forEach((url) => {
      URL.revokeObjectURL(url);
    });

    // Replace the previous selection.
    const previews = files.map((file) =>
      URL.createObjectURL(file)
    );

    setImages(files);
    setPreviewImages(previews);

    // Allow selecting the same file again.
    e.target.value = "";
  };

  // =========================================
  // REMOVE INDIVIDUAL PRODUCT IMAGE
  // =========================================

  const removeImage = (index) => {
    // Remove only the selected image.
    const updatedImages = images.filter(
      (_, i) => i !== index
    );

    const updatedPreviews = previewImages.filter(
      (_, i) => i !== index
    );

    // Release only the removed image's preview URL.
    if (previewImages[index]) {
      URL.revokeObjectURL(previewImages[index]);
    }

    // Update both arrays together.
    setImages(updatedImages);
    setPreviewImages(updatedPreviews);
  };

  // =========================================
  // CONVERT IMAGE TO BASE64
  // =========================================

  const fileToDataUrl = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = () => resolve(reader.result);

      reader.onerror = () => {
        reject(new Error("Unable to read image."));
      };

      reader.readAsDataURL(file);
    });
  };

  // =========================================
  // SUBMIT PRODUCT
  // =========================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (uploading) return;

    // Do not allow upload without images.
    if (images.length === 0) {
      alert("Please upload at least one product image.");
      return;
    }

    if (!signature || !signature.trim()) {
      alert(
        "Your registered signature was not found. Please register your signature first."
      );
      return;
    }

    if (
      !product.name.trim() ||
      !product.brand.trim() ||
      !product.model.trim() ||
      Number(product.price) <= 0
    ) {
      alert("Please enter valid product details.");
      return;
    }

    try {
      setUploading(true);

      // Convert ONLY the images still selected.
      const imageData = await Promise.all(
        images.map((file) => fileToDataUrl(file))
      );

      const newProduct = {
        ...product,

        id: `vendor-${Date.now()}`,

        price: Number(product.price),

        oldPrice: product.oldPrice
          ? Number(product.oldPrice)
          : 0,

        year: Number(product.year),

        warranty: product.warranty === "Yes",

        seller:
          localStorage.getItem(
            "digitalAssetExchangeUserName"
          ) || "Seller",

        sellerEmail: currentEmail,

        // Registered vendor signature.
        sellerSignature: signature.trim(),

        sellerSignatureCreatedAt:
          new Date().toISOString(),

        rating: 5,

        // Only remaining selected images are saved.
        images: imageData,

        image: imageData[0],

        soldOut: false,

        createdAt: new Date().toISOString(),
      };

      const existingProducts = JSON.parse(
        localStorage.getItem(
          "digitalAssetExchangeProducts"
        ) || "[]"
      );

      if (!Array.isArray(existingProducts)) {
        throw new Error("Invalid product storage format.");
      }

      existingProducts.unshift(newProduct);

      localStorage.setItem(
        "digitalAssetExchangeProducts",
        JSON.stringify(existingProducts)
      );

      alert("Product uploaded successfully.");

      navigate("/my-products");

    } catch (error) {
      console.error("Product upload error:", error);

      alert(
        "There was a problem uploading the product. Please check your image sizes and try again."
      );

    } finally {
      setUploading(false);
    }
  };

  // =========================================
  // SELL PRODUCT PAGE
  // =========================================

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-lg-9">

          <div className="card shadow-sm">
            <div className="card-body p-4">

              <h2 className="mb-4">
                Sell Product
              </h2>

              <form onSubmit={handleSubmit}>

                <div className="row">

                  {/* PRODUCT NAME */}

                  <div className="col-md-6 mb-3">
                    <label className="form-label">
                      Product Name
                    </label>

                    <input
                      name="name"
                      className="form-control"
                      value={product.name}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  {/* CATEGORY */}

                  <div className="col-md-6 mb-3">
                    <label className="form-label">
                      Category
                    </label>

                    <select
                      name="category"
                      className="form-select"
                      value={product.category}
                      onChange={handleChange}
                    >
                      <option>Mobiles</option>
                      <option>Laptops</option>
                      <option>Cameras</option>
                      <option>Audio</option>
                      <option>Gaming</option>
                      <option>Accessories</option>
                    </select>
                  </div>

                  {/* BRAND */}

                  <div className="col-md-6 mb-3">
                    <label className="form-label">
                      Brand
                    </label>

                    <input
                      name="brand"
                      className="form-control"
                      value={product.brand}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  {/* MODEL */}

                  <div className="col-md-6 mb-3">
                    <label className="form-label">
                      Model
                    </label>

                    <input
                      name="model"
                      className="form-control"
                      value={product.model}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  {/* PRICE */}

                  <div className="col-md-6 mb-3">
                    <label className="form-label">
                      Price
                    </label>

                    <input
                      name="price"
                      type="number"
                      min="1"
                      className="form-control"
                      value={product.price}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  {/* OLD PRICE */}

                  <div className="col-md-6 mb-3">
                    <label className="form-label">
                      Old Price
                    </label>

                    <input
                      name="oldPrice"
                      type="number"
                      min="0"
                      className="form-control"
                      value={product.oldPrice}
                      onChange={handleChange}
                    />
                  </div>

                  {/* PURCHASE YEAR */}

                  <div className="col-md-6 mb-3">
                    <label className="form-label">
                      Purchase Year
                    </label>

                    <input
                      name="year"
                      type="number"
                      className="form-control"
                      value={product.year}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  {/* WARRANTY */}

                  <div className="col-md-6 mb-3">
                    <label className="form-label">
                      Warranty
                    </label>

                    <select
                      name="warranty"
                      className="form-select"
                      value={product.warranty}
                      onChange={handleChange}
                    >
                      <option>Yes</option>
                      <option>No</option>
                    </select>
                  </div>

                  {/* DESCRIPTION */}

                  <div className="col-12 mb-3">
                    <label className="form-label">
                      Product Description
                    </label>

                    <textarea
                      name="description"
                      rows="4"
                      className="form-control"
                      value={product.description}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  {/* VENDOR SIGNATURE */}

                  <div className="col-12 mb-4">

                    <label className="form-label fw-semibold">
                      Vendor Signature
                    </label>

                    <div className="border rounded p-3 bg-light">

                      {signature ? (
                        <>
                          <small className="text-muted d-block mb-2">
                            Registered Signature Preview
                          </small>

                          {isSignatureImage ? (
                            <div
                              className="bg-white border rounded p-3 d-flex align-items-center justify-content-center"
                              style={{
                                minHeight: "120px",
                              }}
                            >
                              <img
                                src={signature}
                                alt="Registered Vendor Signature"
                                style={{
                                  maxWidth: "100%",
                                  maxHeight: "100px",
                                  objectFit: "contain",
                                }}
                              />
                            </div>
                          ) : (
                            <div
                              className="bg-white border rounded p-3"
                              style={{
                                fontFamily: "cursive",
                                fontSize: "28px",
                              }}
                            >
                              {signature}
                            </div>
                          )}

                          <small className="text-success d-block mt-2">
                            <i className="bi bi-check-circle me-1"></i>
                            Registered signature attached to this product.
                          </small>
                        </>
                      ) : (
                        <div className="text-danger">
                          <i className="bi bi-exclamation-circle me-2"></i>
                          No registered signature found.
                        </div>
                      )}

                    </div>

                    <small className="text-muted d-block mt-2">
                      Your registered signature will be attached to the
                      product sale and can be displayed on the invoice.
                    </small>

                  </div>

                  {/* PRODUCT IMAGE UPLOAD */}

                  <div className="col-12 mb-4">

                    <label className="form-label fw-semibold">
                      Product Images
                    </label>

                    <input
                      type="file"
                      className="form-control"
                      accept="image/*"
                      multiple
                      onChange={handleImages}
                    />

                    <small className="text-muted">
                      You can select multiple images. Remove any
                      incorrectly selected image before uploading.
                    </small>

                  </div>

                </div>

                {/* =====================================
                    SELECTED IMAGE PREVIEWS
                ===================================== */}

                {previewImages.length > 0 && (

                  <div className="mb-4">

                    <h6 className="fw-bold mb-3">
                      Selected Product Images
                    </h6>

                    <div className="row g-3">

                      {previewImages.map((image, index) => (

                        <div
                          className="col-6 col-md-3"
                          key={`${image}-${index}`}
                        >

                          <div className="position-relative border rounded p-2 bg-light">

                            <img
                              src={image}
                              alt={`Product preview ${index + 1}`}
                              className="img-fluid rounded"
                              style={{
                                height: "150px",
                                width: "100%",
                                objectFit: "cover",
                              }}
                            />

                            {/* REMOVE IMAGE BUTTON */}

                            <button
                              type="button"
                              onClick={() => removeImage(index)}
                              className="btn btn-danger btn-sm position-absolute top-0 end-0 m-1 rounded-circle"
                              style={{
                                width: "30px",
                                height: "30px",
                                padding: 0,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                              }}
                              title="Remove this image"
                              aria-label={`Remove image ${index + 1}`}
                            >
                              <i className="bi bi-x-lg"></i>
                            </button>

                            <small className="text-muted d-block text-center mt-2">
                              Image {index + 1}
                            </small>

                          </div>

                        </div>

                      ))}

                    </div>

                  </div>

                )}

                {/* UPLOAD BUTTON */}

                <button
                  type="submit"
                  className="btn btn-primary btn-lg"
                  disabled={uploading || !signature || images.length === 0}
                >

                  {uploading ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2"></span>
                      Uploading...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-cloud-upload me-2"></i>
                      Upload Product
                    </>
                  )}

                </button>

              </form>

            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

export default SellProduct;
