import React, { useState, useRef, useCallback, useEffect } from 'react';
import { ImageIcon, Upload, X, CheckCircle2, AlertCircle, Loader2, RefreshCw, Maximize2 } from 'lucide-react';
import { Modal } from './ui/Modal';
import { mediaApi, type AdminMediaPurpose } from '../api/mediaApi';
import { getErrorMessage } from '../utils/apiError';

interface ImageUploadProps {
  /** Where the image is used; the API stores it in that purpose's folder. */
  purpose: AdminMediaPurpose;
  value?: string | null;
  onChange: (url: string | null) => void;
  label?: string;
  /** Tighter layout for use inside modal forms. */
  compact?: boolean;
  /** Notifies the parent when an upload starts/finishes. */
  onUploadingChange?: (uploading: boolean) => void;
}

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const ACCEPTED_EXT   = 'JPG, PNG, WEBP';

type UploadState = 'idle' | 'uploading' | 'success' | 'error';

const ImageUpload: React.FC<ImageUploadProps> = ({
  purpose,
  value,
  onChange,
  label = 'Image',
  compact = false,
  onUploadingChange,
}) => {
  const [state, setState]       = useState<UploadState>('idle');
  const [progress, setProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  // The image just removed, so a mistaken remove can be undone (for 10 seconds).
  const [removed, setRemoved] = useState<string | null>(null);
  const [viewing, setViewing] = useState(false);

  useEffect(() => {
    if (!removed) return;
    const t = setTimeout(() => setRemoved(null), 10_000);
    return () => clearTimeout(t);
  }, [removed]);

  // ── Core upload logic ────────────────────────────────────────────────────
  const uploadFile = useCallback(async (file: File) => {
    // Validate type
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setErrorMsg(`Unsupported file type. Please use ${ACCEPTED_EXT}.`);
      setState('error');
      return;
    }
    // Validate size
    if (file.size > MAX_BYTES) {
      setErrorMsg('File is too large. Maximum size is 10 MB.');
      setState('error');
      return;
    }

    setState('uploading');
    setProgress(0);
    setErrorMsg('');
    onUploadingChange?.(true);

    // Upload through the backend which relays to Cloudinary
    try {
      const res = await mediaApi.uploadFile(file, purpose, (p) => setProgress(p));
      const url: string | undefined = res.data?.data?.url;
      if (!url) {
        setErrorMsg('Upload failed. Please try again.');
        setState('error');
        return;
      }
      onChange(url);
      setRemoved(null);
      setState('success');
      setProgress(100);
    } catch (err) {
      setErrorMsg(getErrorMessage(err, 'Upload failed. Please try again.'));
      setState('error');
    } finally {
      onUploadingChange?.(false);
    }
  }, [onChange, onUploadingChange, purpose]);

  // ── File input change ────────────────────────────────────────────────────
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) uploadFile(file);
    // Reset input so the same file can be re-selected after removal
    e.target.value = '';
  };

  // ── Drag events ──────────────────────────────────────────────────────────
  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    // Visually signal a valid drop target
    e.dataTransfer.dropEffect = 'copy';
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    // Only fire when leaving the drop zone itself, not child elements
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const file = e.dataTransfer.files?.[0];
    if (file) uploadFile(file);
  };

  // ── Remove ───────────────────────────────────────────────────────────────
  const handleRemove = () => {
    if (value) setRemoved(value);
    onChange(null);
    setState('idle');
    setProgress(0);
    setErrorMsg('');
  };

  const openPicker = () => inputRef.current?.click();
  const undoRemove = () => {
    if (!removed) return;
    onChange(removed);
    setRemoved(null);
    setState('success');
  };

  const zoneClass = `relative rounded-lg border-2 border-dashed
    transition-all duration-200 cursor-pointer
    ${isDragging
      ? 'border-plum bg-plum-tint scale-[1.01]'
      : state === 'error'
        ? 'border-danger bg-danger-tint '
        : 'border-control bg-canvas hover:border-plum hover:bg-plum-tint '
    } ${state === 'uploading' ? 'pointer-events-none' : ''}`;

  const progressBar = (
    <div className={`w-full bg-subtle  rounded-full overflow-hidden
      ${compact ? 'max-w-[10rem] h-1' : 'max-w-xs h-1.5'}`}>
      <div
        className="h-full bg-plum rounded-full transition-all duration-300"
        style={{ width: `${progress}%` }}
      />
    </div>
  );

  return (
    <div className="space-y-2">
      {!!label && (
        <p className="text-xs font-semibold text-muted">
          {label}
        </p>
      )}

      {/* Hidden file input — kept mounted in every state so "Change" works */}
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_TYPES.join(',')}
        onChange={handleFileChange}
        className="hidden"
      />

      {value && state !== 'uploading' ? (
        // ── Preview state (uploaded / pre-existing URL) ──────────────────
        // Change and Remove are always visible (not only on hover), so they work on phones and by
        // keyboard. "Change" keeps the current image until the new one has uploaded.
        <div className="space-y-2">
          <div className="relative overflow-hidden rounded-lg border border-line bg-subtle">
            <button type="button" onClick={() => setViewing(true)} className="block w-full" aria-label="Preview the image at full size">
              <img
                src={value}
                alt=""
                loading="lazy"
                className={`w-full object-cover ${compact ? 'h-28' : 'h-48'}`}
              />
            </button>
            <div className="pointer-events-none absolute top-2 left-2 flex items-center gap-1.5 rounded-full bg-success px-2.5 py-1 text-xs font-semibold text-on-accent">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> {state === 'success' ? 'Uploaded' : 'Current image'}
            </div>
            <button
              type="button"
              onClick={handleRemove}
              className="absolute top-2 right-2 inline-flex size-9 items-center justify-center rounded-full bg-night/75 text-on-night transition-colors hover:bg-danger"
              aria-label="Remove image"
              title="Remove image"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {state === 'error' && (
            <p role="alert" className="flex items-center gap-1.5 text-xs font-medium text-danger">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> {errorMsg} The current image was kept.
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={openPicker} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-semibold text-body transition-colors hover:border-plum hover:text-plum">
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Change image
            </button>
            <button type="button" onClick={() => setViewing(true)} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-semibold text-body transition-colors hover:border-plum hover:text-plum">
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" /> Preview
            </button>
            <button type="button" onClick={handleRemove} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-danger/30 bg-danger-tint px-3 text-xs font-semibold text-danger transition-colors hover:border-danger">
              <X className="h-3.5 w-3.5" aria-hidden="true" /> Remove
            </button>
          </div>
          <Modal open={viewing} onClose={() => setViewing(false)} title="Image preview" size="lg">
            <img src={value} alt="" className="max-h-[70vh] w-full rounded-md bg-subtle object-contain" />
          </Modal>
        </div>
      ) : (
        // ── Drop zone (idle / uploading / error states) ──────────────────
        <div
          onDragEnter={handleDragEnter}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => state !== 'uploading' && openPicker()}
          className={zoneClass}
        >
          {compact ? (
            <div className="flex flex-col items-center justify-center py-4 px-4 text-center">
              {state === 'uploading' ? (
                <>
                  <Loader2 className="w-6 h-6 text-plum animate-spin mb-2" />
                  <p className="text-xs font-bold text-body mb-2">
                    Uploading… {progress}%
                  </p>
                  {progressBar}
                </>
              ) : (
                <>
                  <div className={`w-9 h-9 rounded-full flex items-center
                    justify-center mb-2 transition-colors ${
                      isDragging
                        ? 'bg-plum-tint '
                        : 'bg-subtle '
                    }`}>
                    {isDragging
                      ? <Upload className="w-4 h-4 text-plum" />
                      : <ImageIcon className="w-4 h-4 text-muted" />
                    }
                  </div>
                  <p className="text-xs font-bold text-body">
                    {isDragging ? 'Drop to upload' : `Click or drop image · ${ACCEPTED_EXT} · max 10 MB`}
                  </p>
                </>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-10 px-6 text-center">
              {state === 'uploading' ? (
                <>
                  <Loader2 className="w-10 h-10 text-plum animate-spin mb-4" />
                  <p className="text-sm font-bold text-body mb-3">
                    Uploading... {progress}%
                  </p>
                  {progressBar}
                </>
              ) : state === 'error' ? (
                <>
                  <AlertCircle className="w-10 h-10 text-danger mb-3" />
                  <p className="text-sm font-bold text-danger mb-1">
                    Upload Failed
                  </p>
                  <p className="text-xs text-danger mb-4">
                    {errorMsg}
                  </p>
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      setState('idle');
                      openPicker();
                    }}
                    className="px-4 py-2 bg-plum hover:bg-plum-hover text-on-accent text-xs font-semibold rounded-lg transition-colors"
                  >
                    Try Again
                  </button>
                </>
              ) : (
                <>
                  <div className={`w-14 h-14 rounded-full flex items-center
                    justify-center mb-4 transition-colors ${
                      isDragging
                        ? 'bg-plum-tint '
                        : 'bg-subtle '
                    }`}>
                    {isDragging
                      ? <Upload className="w-7 h-7 text-plum" />
                      : <ImageIcon className="w-7 h-7 text-muted" />
                    }
                  </div>

                  {isDragging ? (
                    <p className="text-sm font-semibold text-plum">
                      Drop to upload
                    </p>
                  ) : (
                    <>
                      <p className="text-xs font-semibold text-body mb-1">
                        Drag & Drop or Click to Select
                      </p>
                      <p className="text-xs text-muted mb-5">
                        {ACCEPTED_EXT} — max 10 MB
                      </p>
                      <button
                        type="button"
                        onClick={e => { e.stopPropagation(); openPicker(); }}
                        className="flex items-center gap-2 px-5 py-2.5 bg-plum hover:bg-plum-hover text-on-accent text-xs font-semibold rounded-lg transition-colors"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        Choose File
                      </button>
                    </>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}

      {!value && !!removed && state !== 'uploading' && (
        <div role="status" className="flex items-center justify-between gap-3 rounded-lg bg-night px-3 py-2 text-xs text-on-night">
          <span>Image removed.</span>
          <button type="button" onClick={undoRemove} className="rounded-md px-2 py-1 font-semibold text-gold underline-offset-2 hover:underline">
            Undo
          </button>
        </div>
      )}

      {/* Inline error under the zone for compact/modal usage */}
      {!!compact && state === 'error' && (
        <p className="flex items-center gap-1.5 text-xs font-medium text-danger">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errorMsg}
        </p>
      )}

      {/* Helper text (full-size only) */}
      {!compact && state === 'idle' && (
        <p className="text-xs text-muted text-center">
          You can also drag and drop a file directly onto the area above.
        </p>
      )}
    </div>
  );
};

export default ImageUpload;
