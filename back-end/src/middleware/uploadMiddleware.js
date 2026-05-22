// src/middleware/uploadMiddleware.js
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const sharp = require('sharp');

// ==================== STORAGE CONFIGURATIONS ====================

const ensureDirectoryExists = (dirPath) => {
  fs.mkdirSync(dirPath, { recursive: true });
};

// Temporary storage for property images
const propertyTempStorage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const dir = 'uploads/properties/temp/';
    try {
      await ensureDirectoryExists(dir);
      cb(null, dir);
    } catch (err) {
      cb(err);
    }
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname);
    cb(null, `property-${uniqueSuffix}${ext}`);
  },
});

// Temporary storage for profile avatars
const avatarTempStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = 'uploads/profiles/temp/';
    ensureDirectoryExists(dir);
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname);
    cb(null, `avatar-${uniqueSuffix}${ext}`);
  },
});

// Temporary storage for verification documents
const verificationTempStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = 'uploads/verifications/temp/';
    ensureDirectoryExists(dir);
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname);
    cb(null, `verification-${uniqueSuffix}${ext}`);
  },
});

// ==================== FILE FILTERS ====================

// Image filter (jpeg, jpg, png, webp, gif)
const imageFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|webp|gif/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('Only image files are allowed (jpeg, jpg, png, webp, gif)'), false);
  }
};

// Document filter (pdf, jpg, png)
const documentFilter = (req, file, cb) => {
  const allowedTypes = /pdf|jpg|jpeg|png/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('Only PDF and image files are allowed'), false);
  }
};

// ==================== MULTER MIDDLEWARES ====================

// Upload property images (max 10 files, 10MB each)
const uploadPropertyImages = multer({
  storage: propertyTempStorage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
    files: 10, // Max 10 files
  },
  fileFilter: imageFilter,
}).array('images', 10);

// Upload single property image
const uploadSinglePropertyImage = multer({
  storage: propertyTempStorage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
  fileFilter: imageFilter,
}).single('image');

// Upload profile avatar
const uploadProfileAvatar = multer({
  storage: avatarTempStorage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
  },
  fileFilter: imageFilter,
}).single('avatar');

// Upload verification document
const uploadVerificationDocument = multer({
  storage: verificationTempStorage,
  limits: {
    fileSize: 20 * 1024 * 1024, // 20MB
  },
  fileFilter: documentFilter,
}).single('document');

// Upload multiple verification documents
const uploadMultipleVerificationDocuments = multer({
  storage: verificationTempStorage,
  limits: {
    fileSize: 20 * 1024 * 1024, // 20MB
    files: 5, // Max 5 files
  },
  fileFilter: documentFilter,
}).array('documents', 5);

// ==================== IMAGE PROCESSING ====================

// Process and save image with sharp
const processAndSaveImage = async (tempFilePath, targetFolder, options = {}) => {
  try {
    const {
      width = null,
      height = null,
      fit = 'inside',
      quality = 80,
      format = 'webp',
      withoutEnlargement = true,
    } = options;

    // Ensure target directory exists
    const targetDir = path.join(__dirname, '../..', targetFolder);
    ensureDirectoryExists(targetDir);

    // Generate unique filename
    const timestamp = Date.now();
    const random = Math.round(Math.random() * 1e9);
    const ext = format === 'webp' ? 'webp' : 'jpg';
    const filename = `${timestamp}-${random}.${ext}`;
    const outputPath = path.join(targetDir, filename);

    // Load image with sharp
    let pipeline = sharp(tempFilePath);

    // Resize if dimensions provided
    if (width || height) {
      pipeline = pipeline.resize(width, height, {
        fit: fit,
        withoutEnlargement: withoutEnlargement,
      });
    }

    // Convert to desired format
    if (format === 'webp') {
      pipeline = pipeline.webp({ quality });
    } else if (format === 'jpg' || format === 'jpeg') {
      pipeline = pipeline.jpeg({ quality });
    } else if (format === 'png') {
      pipeline = pipeline.png({ quality });
    }

    // Save processed image
    await pipeline.toFile(outputPath);

    // Delete temporary file
    await fs.promises.unlink(tempFilePath).catch(() => {});

    // Return relative path
    const relativePath = `${targetFolder}/${filename}`;
    return relativePath;
  } catch (error) {
    console.error('Error processing image:', error);
    // Clean up temp file if it exists
    await fs.promises.unlink(tempFilePath).catch(() => {});
    throw new Error(`Failed to process image: ${error.message}`);
  }
};

// Process multiple images
const processAndSaveMultipleImages = async (tempFiles, targetFolder, options = {}) => {
  const results = [];
  
  for (const file of tempFiles) {
    try {
      const processedPath = await processAndSaveImage(file.path, targetFolder, options);
      results.push({
        originalName: file.originalname,
        path: processedPath,
        success: true,
      });
    } catch (error) {
      results.push({
        originalName: file.originalname,
        error: error.message,
        success: false,
      });
    }
  }
  
  return results;
};

// ==================== SPECIALIZED PROCESSING FUNCTIONS ====================

// Process property image (create main and thumbnail)
const processPropertyImage = async (tempFilePath, propertyId, index) => {
  try {
    const baseFolder = 'uploads/properties';
    const timestamp = Date.now();
    const random = Math.round(Math.random() * 1e9);
    
    // Process main image (1200x800)
    const mainFilename = `${propertyId}-${timestamp}-${index}.webp`;
    const mainOutputPath = path.join(__dirname, '../..', baseFolder, mainFilename);
    
    await sharp(tempFilePath)
      .resize(1200, 800, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 80 })
      .toFile(mainOutputPath);
    
    // Process thumbnail (400x300)
    const thumbFilename = `${propertyId}-${timestamp}-${index}-thumb.webp`;
    const thumbOutputPath = path.join(__dirname, '../..', baseFolder, thumbFilename);
    
    await sharp(tempFilePath)
      .resize(400, 300, { fit: 'cover' })
      .webp({ quality: 60 })
      .toFile(thumbOutputPath);
    
    // Delete temporary file
    await fs.promises.unlink(tempFilePath).catch(() => {});
    
    return {
      main: `${baseFolder}/${mainFilename}`,
      thumbnail: `${baseFolder}/${thumbFilename}`,
    };
  } catch (error) {
    console.error('Error processing property image:', error);
    await fs.promises.unlink(tempFilePath).catch(() => {});
    throw error;
  }
};

// Process profile avatar (create avatar and thumbnail)
const processProfileAvatar = async (tempFilePath, userId) => {
  try {
    const baseFolder = 'uploads/profiles';
    const timestamp = Date.now();
    
    // Process main avatar (300x300)
    const avatarFilename = `avatar-${userId}-${timestamp}.webp`;
    const avatarOutputPath = path.join(__dirname, '../..', baseFolder, avatarFilename);
    
    await sharp(tempFilePath)
      .resize(300, 300, { fit: 'cover' })
      .webp({ quality: 80 })
      .toFile(avatarOutputPath);
    
    // Process thumbnail (100x100)
    const thumbFilename = `avatar-${userId}-${timestamp}-thumb.webp`;
    const thumbOutputPath = path.join(__dirname, '../..', baseFolder, thumbFilename);
    
    await sharp(tempFilePath)
      .resize(100, 100, { fit: 'cover' })
      .webp({ quality: 60 })
      .toFile(thumbOutputPath);
    
    // Delete temporary file
    await fs.promises.unlink(tempFilePath).catch(() => {});
    
    return {
      avatar: `${baseFolder}/${avatarFilename}`,
      thumbnail: `${baseFolder}/${thumbFilename}`,
    };
  } catch (error) {
    console.error('Error processing profile avatar:', error);
    await fs.promises.unlink(tempFilePath).catch(() => {});
    throw error;
  }
};

// ==================== ERROR HANDLER ====================

const handleMulterError = (err, req, res, next) => {
  next(err);
};

// ==================== EXPORTS ====================

module.exports = {
  // Multer middleware
  uploadPropertyImages,
  uploadSinglePropertyImage,
  uploadProfileAvatar,
  uploadVerificationDocument,
  uploadMultipleVerificationDocuments,
  
  // Processing functions
  processAndSaveImage,
  processAndSaveMultipleImages,
  processPropertyImage,
  processProfileAvatar,
  
  // Error handler
  handleMulterError,
};