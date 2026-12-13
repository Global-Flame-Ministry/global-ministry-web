import React, { useState } from 'react';
import { Youtube, X } from 'lucide-react';
import { isYouTubeUrl, youTubeThumbnail } from '../utils/youtube';

interface YouTubeLinkInputProps {
  value?: string | null;
  onChange: (url: string | null) => void;
  label?: string;
  /** Tighter layout for use inside modal forms. */
  compact?: boolean;
}

/**
 * Videos are not uploaded through the site (Heroku's 30 s request limit, SEC-003).
 * Admins paste a YouTube link instead; the API accepts only youtube.com / youtu.be.
 */
const YouTubeLinkInput: React.FC<YouTubeLinkInputProps> = ({ value, onChange, label = 'YouTube video', compact = false }) => {
  const [touched, setTouched] = useState(false);
  const current = value ?? '';
  const isLegacy = !!current && !isYouTubeUrl(current) && /res\.cloudinary\.com\/.+\/video\/upload\//.test(current);
  const invalid = touched && !!current && !isYouTubeUrl(current) && !isLegacy;
  const thumb = youTubeThumbnail(current);

  return (
    <div className="space-y-2">
      {!!label && <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">{label}</p>}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Youtube className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-danger" aria-hidden="true" />
          <input
            type="url"
            inputMode="url"
            value={current}
            onChange={(e) => onChange(e.target.value.trim() || null)}
            onBlur={() => setTouched(true)}
            placeholder="https://www.youtube.com/watch?v=… or https://youtu.be/…"
            aria-invalid={invalid}
            className={`w-full pl-9 pr-3 py-2.5 border rounded-lg text-sm outline-none bg-surface 
              text-ink  ${invalid ? 'border-danger' : 'border-line '}`}
          />
        </div>
        {!!current && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="p-2 rounded-lg bg-subtle text-muted hover:text-danger"
            aria-label="Remove video"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      {!!invalid && <p className="text-xs text-danger">Paste a YouTube link (youtube.com or youtu.be).</p>}
      {!!isLegacy && (
        <p className="text-xs text-warning">
          This is an older uploaded video. It keeps working, but new videos must be YouTube links.
        </p>
      )}
      {!!thumb && (
        <img
          src={thumb}
          alt="YouTube preview"
          className={`rounded-lg border border-line  object-cover ${compact ? 'h-28' : 'h-44'}`}
        />
      )}
    </div>
  );
};

export default YouTubeLinkInput;
