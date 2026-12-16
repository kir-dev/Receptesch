import { ImagePlus, X } from 'lucide-react';
import type { ChangeEvent } from 'react';
import { resolveAssetUrl } from '../api/config';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

interface CoverImageUploaderProps {
  previewUrl: string | null;
  onFileSelect: (file: File) => void;
  onRemove: () => void;
  onError: (message: string) => void;
}

/**
 * File picker and preview widget for uploading or removing a recipe cover image.
 *
 * Enforces a 5 MB client-side size limit and accepts JPEG, PNG, and WebP files.
 */
export function CoverImageUploader({
  previewUrl,
  onFileSelect,
  onRemove,
  onError,
}: CoverImageUploaderProps) {
  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_IMAGE_BYTES) {
      onError('A kép mérete legfeljebb 5 MB lehet.');
      return;
    }
    onFileSelect(file);
  };

  return (
    <div className="field">
      <span>Borítókép (JPEG, PNG vagy WebP, max. 5 MB)</span>
      <div className="image-upload-row">
        {previewUrl ? (
          <div className="image-preview-box">
            <img src={resolveAssetUrl(previewUrl) ?? undefined} alt="Borítókép előnézet" />
            <button
              type="button"
              className="icon-btn image-remove-btn"
              onClick={onRemove}
              title="Kép eltávolítása"
              aria-label="Kép eltávolítása"
            >
              <X size={14} />
            </button>
          </div>
        ) : null}

        <label className="btn btn-outline btn-sm upload-trigger">
          <ImagePlus size={15} /> {previewUrl ? 'Másik kép választása' : 'Kép feltöltése'}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            onChange={handleFileChange}
          />
        </label>
      </div>
    </div>
  );
}
