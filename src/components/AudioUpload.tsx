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
    <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">{label}</p>
    {value ? (
      <div className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
        <Music className="w-4 h-4 text-fuchsia-500 shrink-0" aria-hidden="true" />
        <span className="flex-1 truncate text-xs text-slate-600 dark:text-slate-300">{value}</span>
        <button
          type="button"
          onClick={() => onChange('')}
          className="p-1.5 rounded-lg text-slate-500 hover:text-red-500"
          aria-label="Remove audio"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    ) : (
      <p className="text-xs text-slate-500 dark:text-slate-400 p-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700">
        Audio upload is temporarily unavailable.
      </p>
    )}
  </div>
);

export default AudioUpload;
