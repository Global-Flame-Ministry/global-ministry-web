import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Loader } from 'lucide-react';
import toast from 'react-hot-toast';
import { heroApi } from '../../api/heroApi';
import ClipPlayer from '../../components/ClipPlayer';
import ContentBlockEditor from '../../components/ContentBlockEditor';
import { buildBlockDtos, type EditorBlock } from '../../components/blog/contentBlocks';
import type { HeroSlide } from '../../types';
import { getErrorMessage } from '../../utils/apiError';

/** Maps the API clip blocks into the editor's internal block model. */
const toEditorBlocks = (slide: HeroSlide): EditorBlock[] =>
  (slide.contentBlocks ?? [])
    .slice()
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((b, i) => ({
      id: `${b.id ?? 'new'}-${i}`,
      blockType: b.blockType,
      content: b.content ?? '',
      imageUrl: b.imageUrl ?? undefined,
      displayOrder: b.displayOrder,
    }));

const AdminClipWriteUp: React.FC = () => {
  const { id: idParam } = useParams<{ id: string }>();

  const [clip, setClip] = useState<HeroSlide | null>(null);
  const [blocks, setBlocks] = useState<EditorBlock[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadCount, setUploadCount] = useState(0);

  const bg = 'bg-canvas text-ink';
  const border = 'border-line';

  const applyClip = useCallback((slide: HeroSlide) => {
    setClip(slide);
    setBlocks(toEditorBlocks(slide));
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const id = Number(idParam);
      if (!Number.isFinite(id)) return;
      try {
        const res = await heroApi.getSlideById(id);
        if (!active) return;
        if (res.data.data) {
          applyClip(res.data.data);
        } else {
          toast.error('Clip not found');
        }
      } catch (err) {
        toast.error(getErrorMessage(err, 'Failed to load clip'));
      }
    })();
    return () => {
      active = false;
    };
  }, [idParam, applyClip]);

  const handleUploadingChange = useCallback((uploading: boolean) => {
    setUploadCount((prev) => Math.max(0, prev + (uploading ? 1 : -1)));
  }, []);

  const save = async () => {
    if (!clip) return;
    setIsSaving(true);
    try {
      const res = await heroApi.updateSlide(clip.id, {
        mediaType: clip.mediaType,
        url: clip.url,
        slug: clip.slug ?? undefined,
        title: clip.title ?? undefined,
        subtitle: clip.subtitle ?? undefined,
        label: clip.label ?? undefined,
        buttonText: clip.buttonText ?? undefined,
        targetUrl: clip.targetUrl ?? undefined,
        displayOrder: clip.displayOrder,
        isActive: clip.isActive,
        isFeatured: clip.isFeatured,
        featuredOrder: clip.featuredOrder,
        contentBlocks: buildBlockDtos(blocks),
      });
      if (res.data.isSuccess) {
        toast.success('Write-up saved');
        if (res.data.data) applyClip(res.data.data);
      } else {
        toast.error(res.data.message || 'Save failed');
      }
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, 'Failed to save write-up'));
    } finally {
      setIsSaving(false);
    }
  };

  if (!clip) {
    return (
      <div className={`min-h-screen ${bg} flex items-center justify-center`}>
        <Loader className="h-8 w-8 animate-spin text-plum" />
      </div>
    );
  }

  const isUploading = uploadCount > 0;

  return (
    <div className={`min-h-screen ${bg}`}>
      <div className={`rounded-lg border ${border} bg-surface p-6 `}>
        <Link
          to="/admin/hero-slides"
          className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.08em] text-muted hover:text-plum transition-colors mb-6"
        >
          ← Back to clips
        </Link>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
          <div>
            <div className="sticky top-6">
              <h1 className="text-2xl font-bold text-ink mb-1">{clip.title || 'Untitled clip'}</h1>
              <p className="text-sm text-muted mb-4">Write-up for the public clip page.</p>
              <ClipPlayer src={clip.url} title={clip.title} />
              {!!clip.slug && (
                <p className="mt-3 text-xs text-muted">
                  Public URL:{' '}
                  <a
                    href={`/clips/${clip.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-plum hover:underline"
                  >
                    /clips/{clip.slug}
                  </a>
                </p>
              )}
            </div>
          </div>

          <div>
            <ContentBlockEditor
              mediaPurpose="hero"
              blocks={blocks}
              onChange={setBlocks}
              onUploadingChange={handleUploadingChange}
              emptyHint="Add headings, paragraphs, quotes, or images to write up this clip."
            />

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={save}
                disabled={isSaving || isUploading}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-plum px-6 py-3 text-sm font-semibold uppercase tracking-[0.15em] text-on-accent transition hover:bg-plum-hover disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {isSaving ? 'Saving…' : 'Save write-up'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminClipWriteUp;
