const Product = require("../models/products");
const mongoose = require("mongoose");
const Cart = require("../models/cart");
const Offer = require("../models/offer");
const Logo = require("../models/logo");
const Category = require("../models/categories");

exports.createProduct = async (req, res) => {
  try {
    const {
      name,
      description,
      categoryId,
      subcategoryId,
      subsubcategoryId,
      brand,
      vehicleType,
      price,
      fuelType,
      transmission,
      bodyType,
      specs,
      tags,
      speciality,
      variants,
      images,
      slug,
      metaTitle,
      metaDescription,
      discountPercentage,
      url,
      image,
      galleryImages,
    } = req.body;

    // Lowercase check to prevent duplicates
    const safeName = String(name || req.body.brandModel || "Vehicle").trim();
    const escapedName = safeName.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const existingProduct = await Product.findOne({
      name: new RegExp(`^${escapedName}$`, "i"),
    });

    if (existingProduct) {
      return res.status(409).json({
        responseCode: 409,
        message: "Product already exists with the same name",
      });
    }

    // ✅ Fetch category name safely
    const category =
      categoryId && mongoose.Types.ObjectId.isValid(categoryId)
        ? await Category.findById(categoryId)
        : null;
    const categoryName = category?.name || "X";
    const categoryInitial = categoryName.charAt(0).toUpperCase();

    // ✅ Size enum mapping
    const sizeMap = {

    };

    const getSizeCode = (size) => {
      const key = (size || "").trim().toUpperCase();
      return sizeMap[key] || "SZ";
    };

    const getColorCode = (color) => {
      if (!color || typeof color !== "string") return "XXX";
      return color.trim().replace(/\s+/g, "").toUpperCase().substring(0, 3);
    };

    const generateSKU = (size, color) => {
      const sizeCode = getSizeCode(size);
      const colorCode = getColorCode(color);
      const random4Digit = Math.floor(1000 + Math.random() * 9000);
      return `K${categoryInitial}${sizeCode}${colorCode}${random4Digit}`;
    };

    // ✅ Assign SKUs & normalize vehicle variants (ensure `color` is never missing for legacy schema)
    const normalizedVariants = Array.isArray(variants)
      ? variants.map((variant) => {
          const v = variant && typeof variant === "object" ? { ...variant } : { name: String(variant || "") };
          const resolvedColor = String(
            v.color || v.name || v.variantName || v.variantOrDeckLength || "Standard"
          ).trim() || "Standard";
          v.color = resolvedColor;
          if (v.price !== undefined && typeof v.price !== "number") {
            v.exShowroomPrice = v.exShowroomPrice || String(v.price);
            v.price = Number(String(v.price).replace(/[^0-9.]/g, "")) || 0;
          }
          if (Array.isArray(v.sizes)) {
            v.sizes.forEach((size) => {
              size.sku = generateSKU(size.size, resolvedColor);
              if (!size.finalPrice && size.price) {
                const discount = size.discountPercentage || 0;
                size.finalPrice = size.price - (size.price * discount) / 100;
              }
            });
          }
          return v;
        })
      : [];

    const toUrlList = (arr) =>
      Array.isArray(arr)
        ? arr.map((item) => (typeof item === "string" ? item : item?.url || "")).filter(Boolean)
        : [];

    const collectedGallery = [
      ...(Array.isArray(galleryImages) ? galleryImages : []),
      ...toUrlList(req.body.exteriorImages),
      ...toUrlList(req.body.sideProfileImages),
      ...toUrlList(req.body.interiorImages),
    ].filter((v, i, a) => v && a.indexOf(v) === i);

    const resolvedImage = image || collectedGallery[0] || "";
    const resolvedDescription =
      String(description || `${brand || req.body.brandName || ""} ${safeName} ${vehicleType || ""}`).trim() || safeName;
    const resolvedSubcategoryId = subcategoryId || req.body.subCategoryId;

    const baseSlug =
      String(
        req.body.slug ||
          `${String(safeName || "vehicle")
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "")}`
      ) || `vehicle-${Date.now().toString(36)}`;
    const existingSlug = await Product.findOne({ slug: baseSlug.toLowerCase() }).select("_id").lean();
    const finalSlug = existingSlug ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;

    const {
      _id: _ignoreId,
      specs: _ignoreSpecs,
      image: _ignoreImg,
      galleryImages: _ignoreGal,
      exteriorImages: _ignoreExt,
      sideProfileImages: _ignoreSide,
      interiorImages: _ignoreInt,
      __v: _ignoreV,
      createdAt: _ignoreCreated,
      updatedAt: _ignoreUpdated,
      ...bodyForSpecs
    } = req.body || {};
    const mergedSpecs = {
      ...(typeof specs === "object" && specs ? specs : {}),
      ...bodyForSpecs,
    };

    // ✅ Save product
    const product = new Product({
      ...req.body,
      name: safeName,
      description: resolvedDescription,
      categoryId: categoryId && mongoose.Types.ObjectId.isValid(categoryId) ? categoryId : undefined,
      subcategoryId:
        resolvedSubcategoryId && mongoose.Types.ObjectId.isValid(resolvedSubcategoryId)
          ? resolvedSubcategoryId
          : undefined,
      subsubcategoryId:
        subsubcategoryId && mongoose.Types.ObjectId.isValid(subsubcategoryId) ? subsubcategoryId : undefined,
      brand: brand || req.body.brandName || "",
      vehicleType: vehicleType || "",
      price: Number(req.body.price || String(req.body.priceMin || specs?.exShowroomPrice || "0").replace(/[^0-9.]/g, "")) || 0,
      fuelType: fuelType || specs?.fuelType || "",
      transmission: transmission || specs?.transmission || specs?.gearbox || "",
      bodyType: bodyType || specs?.bodyType || specs?.category || specs?.truckCategory || "",
      specs: mergedSpecs,
      tags,
      speciality: speciality || "None",
      variants: normalizedVariants,
      images,
      slug: finalSlug,
      metaTitle,
      metaDescription,
      discountPercentage,
      url,
      image: resolvedImage,
      galleryImages: collectedGallery,
    });

    const savedProduct = await product.save();

    res.status(201).json({
      responseCode: 200,
      message: "Product added successfully",
      savedProduct,
    });
  } catch (error) {
    console.error("Error creating product:", error);
    res.status(500).json({
      responseCode: 500,
      message: "Failed to create product",
      error: error.message,
    });
  }
};

exports.search = async (req, res) => {
  try {
    const src = { ...req.query, ...req.body };
    let {
      name,
      brand,
      speciality,
      tags,
      color, // now expecting array like ["Red", "Blue"]
      size,
      minPrice,
      maxPrice,
      minDiscount,
      maxDiscount,
      subcategoryId,
      subsubCategoryId,
    } = src;

    // Query strings arrive as comma-separated values; normalize to arrays
    if (typeof brand === "string") brand = brand.split(",").filter(Boolean);
    if (typeof color === "string") color = color.split(",").filter(Boolean);
    if (typeof tags === "string") tags = tags.split(",").filter(Boolean);

    const pipeline = [];

    const matchStage = {
      isDeleted: false,
      ...(subcategoryId && {
        subcategoryId: new mongoose.Types.ObjectId(subcategoryId),
      }),
      ...(subsubCategoryId && {
        subsubcategoryId: new mongoose.Types.ObjectId(subsubCategoryId),
      }),
      ...(name && { name: { $regex: name, $options: "i" } }),
      // ✅ Multi-brand filter
      ...(brand &&
        Array.isArray(brand) &&
        brand.length > 0 && {
        brand: { $in: brand.map((b) => new RegExp(b, "i")) },
      }),
      ...(speciality && { speciality }),
      ...(tags && {
        tags: { $in: Array.isArray(tags) ? tags : tags.split(",") },
      }),
    };

    pipeline.push({ $match: matchStage });

    // ✅ Filter variants by colorCode array
    pipeline.push({
      $addFields: {
        variants: {
          $filter: {
            input: "$variants",
            as: "variant",
            cond: {
              $and: [
                ...(Array.isArray(color) && color.length > 0
                  ? [{ $in: ["$$variant.colorCode", color] }]
                  : []),
                { $gt: [{ $size: "$$variant.sizes" }, 0] },
              ],
            },
          },
        },
      },
    });

    // ✅ Filter sizes within variants
    pipeline.push({
      $addFields: {
        variants: {
          $map: {
            input: "$variants",
            as: "variant",
            in: {
              $mergeObjects: [
                "$$variant",
                {
                  sizes: {
                    $filter: {
                      input: "$$variant.sizes",
                      as: "sizeObj",
                      cond: {
                        $and: [
                          size ? { $eq: ["$$sizeObj.size", size] } : {},
                          minPrice
                            ? {
                              $gte: ["$$sizeObj.price", parseFloat(minPrice)],
                            }
                            : {},
                          maxPrice
                            ? {
                              $lte: ["$$sizeObj.price", parseFloat(maxPrice)],
                            }
                            : {},
                          minDiscount
                            ? {
                              $gte: [
                                "$$sizeObj.discountPercentage",
                                parseFloat(minDiscount),
                              ],
                            }
                            : {},
                          maxDiscount
                            ? {
                              $lte: [
                                "$$sizeObj.discountPercentage",
                                parseFloat(maxDiscount),
                              ],
                            }
                            : {},
                        ],
                      },
                    },
                  },
                },
              ],
            },
          },
        },
      },
    });

    // ✅ Remove products that have no matching variants/sizes
    pipeline.push({
      $match: {
        "variants.0": { $exists: true },
        "variants.sizes.0": { $exists: true },
      },
    });

    const products = await Product.aggregate(pipeline);

    res.status(200).json(products);
  } catch (error) {
    console.error("Search error:", error);
    res.status(500).json({ error: error.message });
  }
};

exports.getAllProducts = async (req, res) => {
  try {
    const { subsubcategoryId } = req.body;

    if (!subsubcategoryId) {
      return res.status(400).json({
        responseCode: 400,
        message: "Subsubcategory ID is required.",
      });
    }

    const products = await Product.find({ subsubcategoryId })
      .populate("categoryId", "name") // ✅ only populate `name`
      .populate("subcategoryId", "name") // ✅ only populate `name`
      .populate("subsubcategoryId", "name"); // ✅ only populate `name`

    return res.status(200).json({
      responseCode: 200,
      message: "Products fetched successfully.",
      data: products,
    });
  } catch (error) {
    console.error("Error fetching products:", error);
    return res.status(500).json({
      responseCode: 500,
      message: "Internal server error.",
      error: error.message,
    });
  }
};

exports.getProducts = async (req, res) => {
  try {
    const { minDiscount, maxDiscount } = req.query;

    let matchStage = {
      isDeleted: false,
    };

    // 🔥 FILTER BY DISCOUNT RANGE
    if (minDiscount || maxDiscount) {
      matchStage["variants.sizes.discountPercentage"] = {};

      if (minDiscount) {
        matchStage["variants.sizes.discountPercentage"].$gte =
          Number(minDiscount);
      }

      if (maxDiscount) {
        matchStage["variants.sizes.discountPercentage"].$lte =
          Number(maxDiscount);
      }
    }

    const rawProducts = await Product.find(matchStage)
      .select(
        "-specs.image -specs.galleryImages -specs.categorizedImages -specs.exteriorImages -specs.sideProfileImages -specs.interiorImages -specs.exteriorGallery -specs.interiorGallery -specs.heroImage -specs.featuredImage -specs.primaryHeroImageUrl -exteriorImages -sideProfileImages -interiorImages -galleryImages -categorizedImages -heroImage -exteriorGallery -interiorGallery -featuredImage -primaryHeroImageUrl"
      )
      .lean();
    const products = rawProducts.map((p) => {
      if (p?.specs && typeof p.specs === "object") {
        const {
          image: _si,
          galleryImages: _sg,
          categorizedImages: _sc,
          exteriorImages: _se,
          sideProfileImages: _ss,
          interiorImages: _sn,
          exteriorGallery: _seg,
          interiorGallery: _sig,
          heroImage: _sh,
          ...cleanSpecs
        } = p.specs;
        return { ...p, specs: cleanSpecs };
      }
      return p;
    });

    res.status(200).json({
      responseCode: 200,
      products,
    });
  } catch (error) {
    console.error("Error fetching products:", error);
    res.status(500).json({
      responseCode: 500,
      error: "Failed to fetch products",
    });
  }
};

exports.updateLogo = async (req, res) => {
  try {
    const { _id, logo } = req.body;

    const banners = await Logo.findByIdAndUpdate(_id, { logo }, { new: true });

    if (!banners) {
      return res
        .status(200)
        .json({ responseCode: 404, message: "Logo not found" });
    }
    res
      .status(200)
      .json({ responseCode: 200, message: " Logo updated Successfully" });
  } catch (error) {
    console.error("Error fetching menu items:", error);
    res
      .status(500)
      .json({ responseCode: 500, error: "Failed to fetch menu items" });
  }
};

exports.getLogo = async (req, res) => {
  try {
    const banners = await Logo.findOne();
    res.status(200).json({ responseCode: 200, logo: banners });
  } catch (error) {
    console.error("Error fetching menu items:", error);
    res
      .status(500)
      .json({ responseCode: 500, error: "Failed to fetch menu items" });
  }
};

exports.createOffer = async (req, res) => {
  try {
    const { name, code, startDate, expiryDate, description } = req.body;
    const offer = await Offer.findOne({ code });
    console.log(offer);
    if (offer) {
      return res.status(200).json({ message: "Name With Offer Already Exist" });
    }

    const offers = await Offer({
      name,
      code,
      startDate,
      expiryDate,
      description,
    });

    await offers.save();

    res
      .status(200)
      .json({ responseCode: 200, message: "Offer Created Successfully" });
  } catch (error) {
    console.error("Error fetching menu items:", error);
    res
      .status(500)
      .json({ responseCode: 500, error: "Failed to fetch menu items" });
  }
};
exports.getOffer = async (req, res) => {
  try {
    const offers = await Offer.find();

    res.status(200).json({ responseCode: 200, offers });
  } catch (error) {
    console.error("Error fetching menu items:", error);
    res
      .status(500)
      .json({ responseCode: 500, error: "Failed to fetch menu items" });
  }
};

exports.updateOffer = async (req, res) => {
  try {
    const { name, description, startDate, expiryDate, code } = req.body;
    const _id = req.params.id || req.body._id;

    const offers = await Offer.findByIdAndUpdate(
      _id,
      { name, description, startDate, expiryDate, code },
      { new: true },
    );

    if (!offers) {
      return res
        .status(200)
        .json({ responseCode: 404, message: "Banners not found" });
    }

    res
      .status(200)
      .json({ responseCode: 200, message: "Offer Updated Successfully" });
  } catch (error) {
    console.error("Error fetching menu items:", error);
    res
      .status(500)
      .json({ responseCode: 500, error: "Failed to fetch menu items" });
  }
};

exports.deleteOffer = async (req, res) => {
  try {
    const _id = req.params.id || req.body._id;

    const offers = await Offer.findByIdAndDelete(_id);

    if (!offers) {
      return res
        .status(200)
        .json({ responseCode: 404, message: "Banners not found" });
    }

    res
      .status(200)
      .json({ responseCode: 200, message: "Offer Delete Successfully" });
  } catch (error) {
    console.error("Error fetching menu items:", error);
    res
      .status(500)
      .json({ responseCode: 500, error: "Failed to fetch menu items" });
  }
};
exports.getByProduct = async (req, res) => {
  try {
    const productId = req.params.id || req.params.productId;

    if (!productId) {
      return res
        .status(400)
        .json({ responseCode: 400, message: "Product ID is required" });
    }

    if (productId === "create" || productId === "update") {
      return res.status(200).json({
        responseCode: 200,
        message: `Use ${productId === "create" ? "POST" : "PUT"} /AdminSart/api/product/${productId} to ${productId} a product.`,
      });
    }

    if (!/^[a-fA-F0-9]{24}$/.test(String(productId))) {
      return res.status(404).json({
        responseCode: 404,
        message: "Product not found",
        product: null,
      });
    }

    // Fetch the product with populated category info
    const product = await Product.findById(productId)
      .populate("categoryId", "name") // ✅ Populate category name
      .populate("subcategoryId", "name") // ✅ Populate subcategory name
      .populate("subsubcategoryId", "name"); // ✅ Populate subsubcategory name

    if (!product) {
      return res.status(404).json({
        responseCode: 404,
        message: "Product not found",
        product: null,
      });
    }

    res.status(200).json({
      responseCode: 200,
      message: "Product fetched successfully",
      product,
    });
  } catch (error) {
    console.error("Error fetching product:", error.message);
    res.status(500).json({
      responseCode: 500,
      error: "Failed to fetch product",
    });
  }
};

exports.getBycategory = async (req, res) => {
  try {
    const categoryId = req.params.categoryId || req.body.categoryId;

    if (!categoryId) {
      return res
        .status(400)
        .json({ responseCode: 400, message: "Category ID is required" });
    }

    // Fetch all menu items under the given category
    const products = await Product.find({ categoryId });

    if (!products.length) {
      return res.status(200).json({
        responseCode: 200,
        message: "No items found in this category",
        products: products,
      });
    }

    res.status(200).json({ responseCode: 200, message: "Products fetched successfully", products });
  } catch (error) {
    res.status(500).json({ message: " Internal  server error" });
  }
};

exports.updatedProduct = async (req, res) => {
  try {
    const _id = req.params.id || req.body._id;
    const {
      name,
      description,
      categoryId,
      subcategoryId,
      subsubcategoryId,
      brand,
      vehicleType,
      price,
      fuelType,
      transmission,
      bodyType,
      specs,
      tags,
      speciality,
      variants,
      images,
      slug,
      metaTitle,
      metaDescription,
      discountPercentage,
      available,
      url,
      image,
      galleryImages,
    } = req.body;

    const {
      _id: _omitId,
      __v: _omitV,
      createdAt: _omitCreated,
      updatedAt: _omitUpdated,
      specs: _omitSpecs,
      categoryId: _omitCat,
      subcategoryId: _omitSubcat,
      subsubcategoryId: _omitSubsubcat,
      image: _omitImg,
      galleryImages: _omitGal,
      exteriorImages: _omitExt,
      sideProfileImages: _omitSide,
      interiorImages: _omitInt,
      ...restBody
    } = req.body || {};

    const extractObjectId = (val) => {
      if (!val) return "";
      if (typeof val === "object") return String(val._id || val.id || "");
      return String(val);
    };
    const cleanCategoryId = extractObjectId(categoryId);
    const cleanSubcategoryId = extractObjectId(subcategoryId || req.body?.subCategoryId);
    const cleanSubsubcategoryId = extractObjectId(subsubcategoryId);
    const restBodyWithImages = {
      ...restBody,
      ...(req.body?.exteriorImages !== undefined ? { exteriorImages: req.body.exteriorImages } : {}),
      ...(req.body?.sideProfileImages !== undefined ? { sideProfileImages: req.body.sideProfileImages } : {}),
      ...(req.body?.interiorImages !== undefined ? { interiorImages: req.body.interiorImages } : {}),
    };
    const normalizedVariants = Array.isArray(variants)
      ? variants.map((variant) => {
          const v = variant && typeof variant === "object" ? { ...variant } : { name: String(variant || "") };
          v.color = String(v.color || v.name || v.variantName || v.variantOrDeckLength || "Standard").trim() || "Standard";
          if (v.price !== undefined && typeof v.price !== "number") {
            v.exShowroomPrice = v.exShowroomPrice || String(v.price);
            v.price = Number(String(v.price).replace(/[^0-9.]/g, "")) || 0;
          }
          return v;
        })
      : variants;

    const toUrlList = (arr) =>
      Array.isArray(arr)
        ? arr.map((item) => (typeof item === "string" ? item : item?.url || "")).filter(Boolean)
        : [];
    const collectedGallery = [
      ...(Array.isArray(galleryImages) ? galleryImages : []),
      ...toUrlList(req.body.exteriorImages),
      ...toUrlList(req.body.sideProfileImages),
      ...toUrlList(req.body.interiorImages),
    ].filter((v, i, a) => v && a.indexOf(v) === i);

    const {
      categorizedImages: _omitSpecCatImg,
      exteriorGallery: _omitSpecExtGal,
      interiorGallery: _omitSpecIntGal,
      heroImage: _omitSpecHero,
      ...specsWithoutImages
    } = restBody;

    const mergedUpdateSpecs = {
      ...specsWithoutImages,
    };

    let safeUpdateSlug = slug;
    if (safeUpdateSlug) {
      const dupSlug = await Product.findOne({
        slug: String(safeUpdateSlug).toLowerCase(),
        _id: { $ne: _id },
      })
        .select("_id")
        .lean();
      if (dupSlug) {
        safeUpdateSlug = `${safeUpdateSlug}-${Date.now().toString(36)}`;
      }
    }

    const updatePayload = {
      ...restBodyWithImages,
      specs: mergedUpdateSpecs,
      ...(name !== undefined ? { name } : {}),
      ...(description !== undefined ? { description } : {}),
      ...(safeUpdateSlug ? { slug: safeUpdateSlug } : {}),
      ...(cleanCategoryId && mongoose.Types.ObjectId.isValid(cleanCategoryId) ? { categoryId: cleanCategoryId } : {}),
      ...(cleanSubcategoryId && mongoose.Types.ObjectId.isValid(cleanSubcategoryId)
        ? { subcategoryId: cleanSubcategoryId }
        : {}),
      ...(cleanSubsubcategoryId && mongoose.Types.ObjectId.isValid(cleanSubsubcategoryId)
        ? { subsubcategoryId: cleanSubsubcategoryId }
        : {}),
      ...(brand !== undefined || req.body.brandName ? { brand: brand || req.body.brandName } : {}),
      ...(vehicleType !== undefined ? { vehicleType } : {}),
      ...(price !== undefined || req.body.priceMin !== undefined
        ? { price: Number(price || String(req.body.priceMin || "0").replace(/[^0-9.]/g, "")) || 0 }
        : {}),
      ...(normalizedVariants !== undefined ? { variants: normalizedVariants } : {}),
      ...(image || collectedGallery[0] ? { image: image || collectedGallery[0] } : {}),
      ...(collectedGallery.length ? { galleryImages: collectedGallery } : {}),
    };

    const updatedProduct = await Product.findByIdAndUpdate(
      _id,
      updatePayload,
      { new: true, strict: false },
    ).select("_id name brand vehicleType price");

    if (!updatedProduct) {
      return res
        .status(404)
        .json({ responseCode: 404, message: "Product not found" });
    }

    res.status(200).json({
      responseCode: 200,
      message: "Product updated successfully",
      product: updatedProduct,
    });
  } catch (error) {
    console.error("Error updating product:", error);
    res
      .status(500)
      .json({ error: "Failed to update product", message: error.message });
  }
};

// Delete Category Item
exports.deleteProduct = async (req, res) => {
  try {
    const _id = req.params.id || req.body._id;

    const deletedCategory = await Product.findByIdAndDelete(_id);

    if (!deletedCategory) {
      return res
        .status(404)
        .json({ responseCode: 404, message: "Product not found" });
    }

    res
      .status(200)
      .json({ responseCode: 200, message: "Product deleted successfully" });
  } catch (error) {
    console.error("Error deleting category:", error);
    res.status(500).json({ error: "Failed to delete Product" });
  }
};

exports.getProductsByCategorySubcategorySubsubcategory = async (req, res) => {
  try {
    const { categoryId, subcategoryId, subsubcategoryId } = { ...req.query, ...req.body };

    // Build the query based on provided parameters
    const query = {};
    if (categoryId) query.categoryId = categoryId;
    if (subcategoryId) query.subcategoryId = subcategoryId;
    if (subsubcategoryId) query.subsubcategoryId = subsubcategoryId;

    // Fetch products based on the constructed query
    const products = await Product.find(query);

    res.status(200).json({ responseCode: 200, products });
  } catch (error) {
    console.error("Error fetching products:", error);
    res
      .status(500)
      .json({ responseCode: 500, error: "Failed to fetch products" });
  }
};

exports.getProductsBySubsubcategoryId = async (req, res) => {
  try {
    const subsubcategoryId = req.params.subSubcategoryId || req.body.subsubcategoryId;

    // Fetch products based on the constructed query
    const products = await Product.find({ subsubcategoryId });

    res.status(200).json({ responseCode: 200, products });
  } catch (error) {
    console.error("Error fetching products:", error);
    res
      .status(500)
      .json({ responseCode: 500, error: "Failed to fetch products" });
  }
};
