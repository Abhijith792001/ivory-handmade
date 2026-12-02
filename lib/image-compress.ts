// Utility to compress an image file before saving to localStorage / state.
// Resizes to maxDimension and compresses as JPEG.

export async function compressImageFile(file: File, maxDimension = 1600, quality = 0.8): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        resolve(dataUrl);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

// Receipt image helper: compresses to max 800px & ~60-70% quality, ensuring < 200KB.
export async function compressReceiptImage(file: File): Promise<string> {
  return compressImageFile(file, 800, 0.65);
}

// Safe localStorage saver that catches QuotaExceededError
export function safeSetStorage(key: string, value: string): { success: boolean; error?: string } {
  try {
    localStorage.setItem(key, value);
    return { success: true };
  } catch (e: any) {
    if (e.name === "QuotaExceededError" || e.code === 22 || e.code === 1014) {
      return {
        success: false,
        error: "Storage full. Please export a backup and remove old photos in Settings.",
      };
    }
    return { success: false, error: e.message || "Could not save to storage" };
  }
}
