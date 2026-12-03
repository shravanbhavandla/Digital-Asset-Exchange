import React, { useState } from "react";
import {
  Link,
  useNavigate,
} from "react-router-dom";

function SellProduct() {
  const navigate = useNavigate();

  const role =
    localStorage.getItem(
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
    const users =
      JSON.parse(
        localStorage.getItem(
          "digitalAssetExchangeUsers"
        )
      ) || [];

    currentUser = users.find(
      (user) =>
        user.email &&
        user.email.toLowerCase() ===
          currentEmail.toLowerCase()
    ) || null;
  } catch {
    currentUser = null;
  }

  const registeredSignature =
    currentUser?.signature ||
    localStorage.getItem(
      "digitalAssetExchangeUserSignature"
    ) ||
    "";

  const [signature, setSignature] =
    useState(registeredSignature);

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

  const [images, setImages] = useState([]);
  const [previewImages, setPreviewImages] =
    useState([]);

  if (role !== "vendor" || !verified) {
    return (
      <div className="container py-5 text-center">
        <h2>Vendor verification required</h2>

        <p className="text-muted">
          Only verified vendors can sell products.
        </p>

        <Link
          to="/"
          className="btn btn-primary"
        >
          Go Home
        </Link>
      </div>
    );
  }

  const handleChange = (e) => {
    setProduct({
      ...product,
      [e.target.name]: e.target.value,
    });
  };

  const handleImages = (e) => {
    const files = Array.from(e.target.files);

    setImages(files);

    const previews = files.map(
      (file) => URL.createObjectURL(file)
    );

    setPreviewImages(previews);
  };

  const fileToDataUrl = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = () =>
        resolve(reader.result);

      reader.onerror = reject;

      reader.readAsDataURL(file);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (images.length === 0) {
      alert("Please upload at least one product image.");
      return;
    }

    if (!signature.trim()) {
      alert("Please enter your signature before selling a product.");
      return;
    }

    try {
      const imageData = await Promise.all(
        images.map((file) =>
          fileToDataUrl(file)
        )
      );

      const newProduct = {
        ...product,

        id: `vendor-${Date.now()}`,

        price: Number(product.price),

        oldPrice: product.oldPrice
          ? Number(product.oldPrice)
          : 0,

        year: Number(product.year),

        warranty:
          product.warranty === "Yes",

        seller:
          localStorage.getItem(
            "digitalAssetExchangeUserName"
          ) || "Seller",

        sellerEmail:
          localStorage.getItem(
            "digitalAssetExchangeCurrentUser"
          ) || "",

        sellerSignature: signature.trim(),
        sellerSignatureCreatedAt:
          new Date().toISOString(),

        rating: 5,

        images: imageData,

        image: imageData[0],

        soldOut: false,

        createdAt:
          new Date().toISOString(),
      };

      const existingProducts =
        JSON.parse(
          localStorage.getItem(
            "digitalAssetExchangeProducts"
          )
        ) || [];

      existingProducts.unshift(newProduct);

      localStorage.setItem(
        "digitalAssetExchangeProducts",
        JSON.stringify(
          existingProducts
        )
      );

      alert("Product uploaded successfully.");

      navigate("/my-products");
    } catch (error) {
      alert(
        "There was a problem uploading the product."
      );
    }
  };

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

                  <div className="col-md-6 mb-3">
                    <label className="form-label">
                      Price
                    </label>

                    <input
                      name="price"
                      type="number"
                      className="form-control"
                      value={product.price}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="col-md-6 mb-3">
                    <label className="form-label">
                      Old Price
                    </label>

                    <input
                      name="oldPrice"
                      type="number"
                      className="form-control"
                      value={product.oldPrice}
                      onChange={handleChange}
                    />
                  </div>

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

                  <div className="col-12 mb-4">
                    <label className="form-label">
                      Vendor Signature
                    </label>

                    <input
                      type="text"
                      className="form-control"
                      value={signature}
                      onChange={(e) =>
                        setSignature(e.target.value)
                      }
                      placeholder="Your registered signature"
                      required
                    />

                    <small className="text-muted">
                      This signature is attached to the product sale and
                      displayed on the invoice.
                    </small>

                    {signature.trim() && (
                      <div className="mt-2 border rounded p-3 bg-light">
                        <small className="text-muted d-block">
                          Signature Preview
                        </small>
                        <div
                          style={{
                            fontFamily: "cursive",
                            fontSize: "26px",
                          }}
                        >
                          {signature}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="col-12 mb-4">
                    <label className="form-label">
                      Product Images
                    </label>

                    <input
                      type="file"
                      className="form-control"
                      accept="image/*"
                      multiple
                      onChange={handleImages}
                      required
                    />

                    <small className="text-muted">
                      You can select multiple images.
                    </small>
                  </div>
                </div>

                {previewImages.length > 0 && (
                  <div className="row g-3 mb-4">
                    {previewImages.map(
                      (image, index) => (
                        <div
                          className="col-4 col-md-3"
                          key={index}
                        >
                          <img
                            src={image}
                            alt="Preview"
                            className="img-fluid rounded border"
                            style={{
                              height: "150px",
                              width: "100%",
                              objectFit: "cover",
                            }}
                          />
                        </div>
                      )
                    )}
                  </div>
                )}

                <button className="btn btn-primary btn-lg">
                  <i className="bi bi-cloud-upload me-2"></i>
                  Upload Product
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