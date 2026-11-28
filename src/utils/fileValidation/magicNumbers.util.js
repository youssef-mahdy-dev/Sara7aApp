import fs from "fs/promises";
import { fileTypeFromFile } from "file-type";

const allowedImageTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export const validateMagicNumbers = async (req, res, next) => {
  try {
    const files = [];

    if (req.file) {
      files.push(req.file);
    }

    if (req.files?.length) {
      files.push(...req.files);
    }

    for (const file of files) {
      const detectedType = await fileTypeFromFile(file.path);

      if (!detectedType || !allowedImageTypes.has(detectedType.mime)) {
        await Promise.all(
          files.map((item) => fs.unlink(item.path).catch(() => {}))
        );

        return res.status(400).json({
          message: `Invalid file content: ${file.originalname}`,
        });
      }
    }

    next();
  } catch (error) {
    next(error);
  }
};