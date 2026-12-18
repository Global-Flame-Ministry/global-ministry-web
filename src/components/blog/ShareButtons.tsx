import { useEffect, useState } from 'react';
import { Check, Link2, Loader2, Share2 } from 'lucide-react';
import { buttonClasses } from '../ui/buttonStyles';
import { WhatsAppIcon } from '../ui/BrandIcons';
import { notify } from '../ui/notify';
import { prepareStatusFile, statusCaption } from '../../utils/whatsappStatus';

interface ShareButtonsProps {
  url: string;
  title: string;
  /** Extra line for the shared message (e.g. the speaker). */
  text?: string;
  /** Short clips: the clip's video and poster, for "Post to WhatsApp Status". */
  status?: { videoUrl?: string; posterUrl?: string };
  /** Hide the "Share" label (when the page already says what this row is). */
  bare?: boolean;
}

type StatusStep = 'idle' | 'preparing' | 'ready';

/**
 * Share row: WhatsApp first (most visitors are on phones in Nigeria), Facebook and X, then
 *  - "Share", which opens the phone's own share sheet (only shown where the browser has one);
 *  - "Copy link", which only copies and says "Link copied";
 *  - for clips, "Post to WhatsApp Status".
 */
const ShareButtons: React.FC<ShareButtonsProps> = ({ url, title, text, status, bare }) => {
  const [copied, setCopied] = useState(false);
  const [step, setStep] = useState<StatusStep>('idle');
  const [file, setFile] = useState<File | null>(null);
  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const message = [title, text].filter(Boolean).join(' · ');
  const u = encodeURIComponent(url);
  const shares = [
    { label: 'WhatsApp', href: `https://wa.me/?text=${encodeURIComponent(`${message}\n${url}`)}`, icon: <WhatsAppIcon className="size-4" /> },
    { label: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    { label: 'X', href: `https://twitter.com/intent/tweet?url=${u}&text=${encodeURIComponent(message)}` },
  ];

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2500);
    return () => clearTimeout(t);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      notify.success('Link copied');
    } catch {
      notify.error('Couldn’t copy the link. Copy it from the address bar instead.');
    }
  };

  const nativeShare = async () => {
    try {
      await navigator.share({ title, text: message, url });
    } catch {
      /* the visitor closed the share sheet */
    }
  };

  const caption = statusCaption(title, url);

  const shareFile = async (f: File) => {
    try {
      await navigator.share({ files: [f], text: caption });
      setStep('idle');
      setFile(null);
    } catch (err) {
      // Preparing took too long for the browser to still count the tap: one more tap shares it.
      if (err instanceof DOMException && err.name === 'NotAllowedError') setStep('ready');
      else setStep('idle');
    }
  };

  const postToStatus = async () => {
    if (step === 'ready' && file) { await shareFile(file); return; }
    setStep('preparing');
    const f = await prepareStatusFile(status?.videoUrl, status?.posterUrl);
    if (!f) {
      setStep('idle');
      try { await navigator.clipboard.writeText(caption); } catch { /* ignore */ }
      notify.success('Status posting works from the WhatsApp app on your phone. The link is copied: paste it into your status.');
      return;
    }
    setFile(f);
    await shareFile(f);
  };

  const btn = buttonClasses('secondary', 'sm');
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Share">
      {!bare && <span className="mr-1 text-[0.9375rem] font-semibold text-ink">Share</span>}
      {!!status && (
        <button type="button" onClick={postToStatus} disabled={step === 'preparing'} className={buttonClasses('primary', 'sm')}>
          {step === 'preparing' ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <WhatsAppIcon className="size-4" />}
          {step === 'preparing' ? 'Preparing clip…' : step === 'ready' ? 'Tap to post to Status' : 'Post to WhatsApp Status'}
        </button>
      )}
      {shares.map((s) => (
        <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className={btn}>
          {s.icon}
          {s.label}<span className="sr-only"> (opens in a new tab)</span>
        </a>
      ))}
      {!!canNativeShare && (
        <button type="button" onClick={nativeShare} className={btn}>
          <Share2 className="size-4" aria-hidden="true" /> Share
        </button>
      )}
      <button type="button" onClick={copy} className={btn}>
        {copied ? <Check className="size-4 text-success" aria-hidden="true" /> : <Link2 className="size-4" aria-hidden="true" />}
        <span aria-live="polite">{copied ? 'Link copied' : 'Copy link'}</span>
      </button>
    </div>
  );
};

export default ShareButtons;
