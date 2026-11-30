import { Schema } from "mongoose";
import { applyAutoSlug, applyDefaultImage, opts, registerModel } from "../helpers";

const CategorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true},
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true},
    icon: { type: String, trim: true, default: ""},
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true, index: true },
  },
  opts
);

applyAutoSlug(CategorySchema);
applyDefaultImage(CategorySchema, { field: "icon", size: "500x500" });

export const Category = registerModel("Category", CategorySchema);