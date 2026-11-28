import multer from "multer";
import path from "node:path";
import fs from "node:fs";

export const fileValidation = {
  images: ["image/png", "image/jpeg", "image/jpg", "image/webp"],
  videos: ["video/mp4", "video/mj2", "video/mpeg"],
  audios: ["audio/webm", "audio/x-pn-realaudio-plugin"],
  documents: ["application/pdf", "application/msword"],
};

export const cloudFileUploadMulter = ({ validation = [] }) => {
  const storage = multer.diskStorage({});

  const fileFilter = (req, file, cb) => {
    if (validation.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Invalid file type"), false);
    }
  };

  return multer({ fileFilter, storage });
};