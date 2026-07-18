/**
 * Native Canvas-based Image Compressor
 * Compresses an image file to be under the specified maximum size (in KB)
 * 
 * @param {File} file The original image file
 * @param {number} maxSizeKB The maximum target size in KB (default: 500)
 * @returns {Promise<File>} Compressed File object
 */
export const compressImage = (file, maxSizeKB = 500) => {
  return new Promise((resolve, reject) => {
    // Only compress image files
    if (!file.type.startsWith('image/')) {
      return resolve(file);
    }

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        // Limit dimensions to max 1200px to reduce raw memory usage
        const MAX_WIDTH = 1200;
        const MAX_HEIGHT = 1200;
        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        // Iteratively check file size and compress
        let quality = 0.8;
        const attemptCompression = (q) => {
          canvas.toBlob(
            (blob) => {
              if (!blob) {
                return reject(new Error('Gagal melakukan kompresi gambar.'));
              }
              
              const currentSizeKB = blob.size / 1024;
              
              // If still exceeds maximum size and quality is acceptable, compress further
              if (currentSizeKB > maxSizeKB && q > 0.1) {
                attemptCompression(q - 0.1);
              } else {
                // Done compressing, package as new File object
                const compressedFile = new File([blob], file.name.replace(/\.[^/.]+$/, "") + ".jpg", {
                  type: 'image/jpeg',
                  lastModified: Date.now()
                });
                resolve(compressedFile);
              }
            },
            'image/jpeg',
            q
          );
        };

        attemptCompression(quality);
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
};
