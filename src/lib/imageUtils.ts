import { BrandingConfig } from '@/src/types';

/**
 * Converts an image URL to a base64 data URL.
 */
export const getBase64ImageFromURL = (url: string): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.setAttribute("crossOrigin", "anonymous");
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        const dataURL = canvas.toDataURL("image/png");
        resolve(dataURL);
      } else {
        reject(new Error("Could not get canvas context"));
      }
    };
    img.onerror = error => reject(error);
    img.src = url.startsWith('/') ? window.location.origin + url : url;
  });
};

/**
 * Helper to get branding with base64 logo replacement
 */
export const getBrandingWithBase64Logo = async (originalBranding: BrandingConfig | null): Promise<BrandingConfig | null> => {
  if (!originalBranding || !originalBranding.letterhead?.logoUrl) return originalBranding;
  
  try {
    // If it's already a data URI, do nothing
    if (originalBranding.letterhead.logoUrl.startsWith('data:')) return originalBranding;
    
    const base64Logo = await getBase64ImageFromURL(originalBranding.letterhead.logoUrl);
    return {
      ...originalBranding,
      letterhead: {
        ...originalBranding.letterhead,
        logoUrl: base64Logo
      }
    };
  } catch (error) {
    console.error('Failed to convert logo to base64:', error);
    return originalBranding;
  }
};
