// src/services/imageService.js
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

// ==================== HELPER FUNCTIONS ====================

// Ensure directory exists
const ensureDirectoryExists = (dirPath) => {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
};

// Get file extension
const getFileExtension = (filename) => {
  return path.extname(filename).toLowerCase();
};

// Get filename without extension
const getFileNameWithoutExt = (filename) => {
  return path.basename(filename, path.extname(filename));
};

// ==================== MAIN IMAGE PROCESSING ====================

// Process image with sharp
const processImage = async (inputPath, outputPath, options = {}) => {
  try {
    const {
      width = null,
      height = null,
      quality = 80,
      format = 'webp',
      fit = 'inside',
      withoutEnlargement = true,
      rotate = false,
    } = options;

    // Ensure output directory exists
    const outputDir = path.dirname(outputPath);
    ensureDirectoryExists(outputDir);

    // Load image with sharp
    let pipeline = sharp(inputPath);

    // Rotate if needed (auto-rotate based on EXIF)
    if (rotate) {
      pipeline = pipeline.rotate();
    }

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
      pipeline = pipeline.jpeg({ quality, progressive: true });
    } else if (format === 'png') {
      pipeline = pipeline.png({ quality, compressionLevel: 9 });
    } else if (format === 'avif') {
      pipeline = pipeline.avif({ quality });
    }

    // Save processed image
    await pipeline.toFile(outputPath);

    return outputPath;
  } catch (error) {
    console.error('Error processing image:', error);
    throw new Error(`Failed to process image: ${error.message}`);
  }
};

// ==================== THUMBNAIL CREATION ====================

// Create thumbnail from image
const createThumbnail = async (imagePath, options = {}) => {
  try {
    const { width = 400, height = 300, fit = 'cover', quality = 60 } = options;
    
    const dir = path.dirname(imagePath);
    const filename = getFileNameWithoutExt(imagePath);
    const ext = getFileExtension(imagePath);
    
    // Create thumbnail filename
    const thumbnailPath = path.join(dir, `${filename}_thumb${ext}`);
    
    await sharp(imagePath)
      .resize(width, height, { fit })
      .webp({ quality })
      .toFile(thumbnailPath);
    
    return thumbnailPath;
  } catch (error) {
    console.error('Error creating thumbnail:', error);
    throw new Error(`Failed to create thumbnail: ${error.message}`);
  }
};

// Create multiple thumbnails (different sizes)
const createMultipleThumbnails = async (imagePath, sizes = []) => {
  try {
    const results = [];
    
    for (const size of sizes) {
      const thumbnail = await createThumbnail(imagePath, size);
      results.push({
        size: `${size.width}x${size.height}`,
        path: thumbnail,
      });
    }
    
    return results;
  } catch (error) {
    console.error('Error creating multiple thumbnails:', error);
    throw error;
  }
};

// ==================== FORMAT CONVERSION ====================

// Convert image to WebP format
const convertToWebP = async (imagePath, quality = 80) => {
  try {
    const dir = path.dirname(imagePath);
    const filename = getFileNameWithoutExt(imagePath);
    const outputPath = path.join(dir, `${filename}.webp`);
    
    await sharp(imagePath)
      .webp({ quality })
      .toFile(outputPath);
    
    // Delete original file
    await deleteImage(imagePath);
    
    return outputPath;
  } catch (error) {
    console.error('Error converting to WebP:', error);
    throw new Error(`Failed to convert to WebP: ${error.message}`);
  }
};

// Convert image to specific format
const convertImage = async (imagePath, targetFormat, options = {}) => {
  try {
    const dir = path.dirname(imagePath);
    const filename = getFileNameWithoutExt(imagePath);
    const outputPath = path.join(dir, `${filename}.${targetFormat}`);
    
    let pipeline = sharp(imagePath);
    
    if (targetFormat === 'webp') {
      pipeline = pipeline.webp({ quality: options.quality || 80 });
    } else if (targetFormat === 'jpg' || targetFormat === 'jpeg') {
      pipeline = pipeline.jpeg({ quality: options.quality || 80, progressive: true });
    } else if (targetFormat === 'png') {
      pipeline = pipeline.png({ quality: options.quality || 80, compressionLevel: 9 });
    } else if (targetFormat === 'avif') {
      pipeline = pipeline.avif({ quality: options.quality || 80 });
    }
    
    await pipeline.toFile(outputPath);
    
    return outputPath;
  } catch (error) {
    console.error('Error converting image:', error);
    throw new Error(`Failed to convert image: ${error.message}`);
  }
};

// ==================== IMAGE DELETION ====================

// Delete single image
const deleteImage = async (imagePath) => {
  try {
    if (fs.existsSync(imagePath)) {
      fs.unlinkSync(imagePath);
      return true;
    }
    return false;
  } catch (error) {
    console.error('Error deleting image:', error);
    return false;
  }
};

// Delete multiple images
const deleteMultipleImages = async (imagePaths) => {
  const results = [];
  
  for (const imagePath of imagePaths) {
    const deleted = await deleteImage(imagePath);
    results.push({ path: imagePath, deleted });
  }
  
  return results;
};

// Delete image and its thumbnail
const deleteImageWithThumbnail = async (imagePath) => {
  try {
    const dir = path.dirname(imagePath);
    const filename = getFileNameWithoutExt(imagePath);
    const ext = getFileExtension(imagePath);
    
    // Delete original
    await deleteImage(imagePath);
    
    // Delete thumbnail if exists
    const thumbnailPath = path.join(dir, `${filename}_thumb${ext}`);
    await deleteImage(thumbnailPath);
    
    // Delete WebP version if exists
    const webpPath = path.join(dir, `${filename}.webp`);
    await deleteImage(webpPath);
    
    return true;
  } catch (error) {
    console.error('Error deleting image with thumbnail:', error);
    return false;
  }
};

// ==================== IMAGE INFO ====================

// Get image metadata
const getImageMetadata = async (imagePath) => {
  try {
    const metadata = await sharp(imagePath).metadata();
    return {
      width: metadata.width,
      height: metadata.height,
      format: metadata.format,
      size: metadata.size,
      hasAlpha: metadata.hasAlpha,
      orientation: metadata.orientation,
    };
  } catch (error) {
    console.error('Error getting image metadata:', error);
    return null;
  }
};

// Get image file size
const getImageSize = async (imagePath) => {
  try {
    const stats = fs.statSync(imagePath);
    return stats.size;
  } catch (error) {
    console.error('Error getting image size:', error);
    return 0;
  }
};

// ==================== TEMP CLEANUP ====================

// Clean up temporary images older than specified hours
const cleanupTempImages = async (hoursOld = 24) => {
  try {
    const tempDirs = [
      path.join(__dirname, '../../uploads/properties/temp'),
      path.join(__dirname, '../../uploads/profiles/temp'),
      path.join(__dirname, '../../uploads/verifications/temp'),
    ];
    
    const now = Date.now();
    const maxAge = hoursOld * 60 * 60 * 1000;
    let deletedCount = 0;
    
    for (const tempDir of tempDirs) {
      if (!fs.existsSync(tempDir)) continue;
      
      const files = fs.readdirSync(tempDir);
      
      for (const file of files) {
        const filePath = path.join(tempDir, file);
        const stats = fs.statSync(filePath);
        
        if (now - stats.mtimeMs > maxAge) {
          fs.unlinkSync(filePath);
          deletedCount++;
          console.log(`Deleted old temp file: ${filePath}`);
        }
      }
    }
    
    console.log(`🧹 Cleaned up ${deletedCount} temporary images older than ${hoursOld} hours`);
    return deletedCount;
  } catch (error) {
    console.error('Error cleaning up temp images:', error);
    return 0;
  }
};

// ==================== BULK PROCESSING ====================

// Process multiple images
const processMultipleImages = async (inputPaths, outputDir, options = {}) => {
  const results = [];
  
  for (let i = 0; i < inputPaths.length; i++) {
    try {
      const inputPath = inputPaths[i];
      const filename = path.basename(inputPath);
      const outputPath = path.join(outputDir, filename);
      
      const processedPath = await processImage(inputPath, outputPath, options);
      results.push({
        input: inputPath,
        output: processedPath,
        success: true,
      });
    } catch (error) {
      results.push({
        input: inputPaths[i],
        error: error.message,
        success: false,
      });
    }
  }
  
  return results;
};

// ==================== OPTIMIZATION ====================

// Optimize image for web
const optimizeForWeb = async (imagePath, options = {}) => {
  const defaultOptions = {
    width: 1200,
    quality: 80,
    format: 'webp',
  };
  
  const finalOptions = { ...defaultOptions, ...options };
  
  const outputPath = imagePath.replace(/\.[^/.]+$/, `.${finalOptions.format}`);
  
  return await processImage(imagePath, outputPath, finalOptions);
};

// Create responsive image set
const createResponsiveSet = async (imagePath, baseWidth = 1200) => {
  const sizes = [
    { width: 400, suffix: 'sm' },
    { width: 800, suffix: 'md' },
    { width: 1200, suffix: 'lg' },
    { width: 1600, suffix: 'xl' },
  ];
  
  const results = [];
  const dir = path.dirname(imagePath);
  const filename = getFileNameWithoutExt(imagePath);
  
  for (const size of sizes) {
    const outputPath = path.join(dir, `${filename}_${size.suffix}.webp`);
    await processImage(imagePath, outputPath, {
      width: size.width,
      quality: 80,
      format: 'webp',
    });
    results.push({
      width: size.width,
      suffix: size.suffix,
      path: outputPath,
    });
  }
  
  return results;
};

module.exports = {
  // Main processing
  processImage,
  processMultipleImages,
  
  // Thumbnails
  createThumbnail,
  createMultipleThumbnails,
  
  // Format conversion
  convertToWebP,
  convertImage,
  
  // Deletion
  deleteImage,
  deleteMultipleImages,
  deleteImageWithThumbnail,
  
  // Info
  getImageMetadata,
  getImageSize,
  
  // Cleanup
  cleanupTempImages,
  
  // Optimization
  optimizeForWeb,
  createResponsiveSet,
};