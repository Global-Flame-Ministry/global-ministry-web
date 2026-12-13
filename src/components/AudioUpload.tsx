import React from 'react';
import { Music, X } from 'lucide-react';

interface AudioUploadProps {
  value: string;
  onChange: (url: string) => void;
  label?: string;
}

/**
 * SEC-003: audio files can no longer be uploaded from the browser (all uploads now go
 * through the API, and sermon MP3s are too large for Heroku's 30 s request limit).
 * Existing audio keeps playing and can be removed; how new audio is added is an open decision.
 */
const AudioUpload: React.FC<AudioUploadProps> = ({ value, onChange, label = 'Audio' }) => (
  <div className="space-y-2">
    <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">{label}</p>
    {value ? (
      <div className="flex items-center gap-3 p-3 rounded-lg border border-line">
        <Music className="w-4 h-4 text-plum shrink-0" aria-hidden="true" />
        <span className="flex-1 truncate text-xs text-body">{value}</span>
        <button
          type="button"
          onClick={() => onChange('')}
          className="p-1.5 rounded-lg text-muted hover:text-danger"
          aria-label="Remove audio"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    ) : (
      <p className="text-xs text-muted p-3 rounded-lg border border-dashed border-control">
        Audio upload is temporarily unavailable.
      </p>
    )}
  </div>
);

export default AudioUpload;
