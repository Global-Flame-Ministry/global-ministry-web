import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Heading2, Image as ImageIcon, Pilcrow, Quote, Trash2 } from 'lucide-react';
import ImageUpload from './ImageUpload';
import type { AdminMediaPurpose } from '../api/mediaApi';
import { BLOCK_TYPES, newBlock, type BlockType, type EditorBlock } from './blog/contentBlocks';
import { AutoGrowTextarea } from './admin/blog/AutoGrowTextarea';

interface ContentBlockEditorProps {
  blocks: EditorBlock[];
  onChange: (blocks: EditorBlock[]) => void;
  onUploadingChange?: (uploading: boolean) => void;
  emptyHint?: string;
  /** Upload folder for block images (blog posts vs. clip write-ups). */
  mediaPurpose?: AdminMediaPurpose;
}

const ICON: Record<BlockType, typeof Pilcrow> = { Heading: Heading2, Paragraph: Pilcrow, Image: ImageIcon, Quote };

const field =
  'w-full rounded-md border border-control bg-surface px-3.5 py-2.5 text-ink placeholder:text-muted/80 ' +
  'focus:border-plum focus:outline-none focus:ring-2 focus:ring-plum/25';

/**
 * Quotes are stored as "quote | author" (the public page splits on "|" and trims). The text is
 * kept exactly as typed, so spaces are not lost mid-word; older content without spaces around
 * the bar still opens correctly.
 */
const SEP = ' | ';
const splitQuote = (content?: string) => {
  const c = content ?? '';
  const at = c.indexOf(SEP);
  if (at >= 0) return { text: c.slice(0, at), author: c.slice(at + SEP.length) };
  const bar = c.indexOf('|');
  return bar >= 0 ? { text: c.slice(0, bar).trim(), author: c.slice(bar + 1).trim() } : { text: c, author: '' };
};
const joinQuote = (text: string, author: string) => (author.trim() ? `${text}${SEP}${author}` : text);

/**
 * The article body as an ordered list of blocks (heading, paragraph, quote, image), shared by
 * blog posts and clip write-ups. Text boxes grow with their text, new blocks get focus, and a
 * removed block can be brought back with Undo.
 */
const ContentBlockEditor: React.FC<ContentBlockEditorProps> = ({
  blocks,
  onChange,
  onUploadingChange,
  emptyHint = 'Start with a paragraph, or add a heading, quote or image.',
  mediaPurpose = 'blog',
}) => {
  const focusId = useRef<string | null>(null);
  const [removed, setRemoved] = useState<{ block: EditorBlock; index: number } | null>(null);

  useEffect(() => {
    if (!focusId.current) return;
    // The block's text box; for an image block, its upload control. Never the move/remove buttons.
    const root = document.querySelector(`[data-block-id="${focusId.current}"]`);
    const el = root?.querySelector<HTMLElement>('textarea, input:not([type=file])')
      ?? root?.querySelector<HTMLElement>('[data-block-body] button, [data-block-body] [tabindex="0"]');
    el?.focus();
    el?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
    focusId.current = null;
  }, [blocks]);

  useEffect(() => {
    if (!removed) return;
    const t = setTimeout(() => setRemoved(null), 8000);
    return () => clearTimeout(t);
  }, [removed]);

  const renumber = (list: EditorBlock[]) => list.map((b, i) => ({ ...b, displayOrder: i + 1 }));

  const addBlock = (type: BlockType) => {
    const block = newBlock(type, blocks.length + 1);
    focusId.current = block.id;
    onChange([...blocks, block]);
  };

  const moveBlock = (index: number, by: -1 | 1) => {
    const to = index + by;
    if (to < 0 || to >= blocks.length) return;
    const next = [...blocks];
    [next[index], next[to]] = [next[to], next[index]];
    onChange(renumber(next));
  };

  const removeBlock = (index: number) => {
    setRemoved({ block: blocks[index], index });
    onChange(renumber(blocks.filter((_, i) => i !== index)));
  };

  const undoRemove = () => {
    if (!removed) return;
    const next = [...blocks];
    next.splice(Math.min(removed.index, next.length), 0, removed.block);
    focusId.current = removed.block.id;
    setRemoved(null);
    onChange(renumber(next));
  };

  const setBlock = (index: number, patch: Partial<EditorBlock>) =>
    onChange(blocks.map((b, i) => (i === index ? { ...b, ...patch } : b)));

  const control =
    'inline-flex size-9 items-center justify-center rounded-md text-muted transition-colors hover:bg-subtle hover:text-ink disabled:pointer-events-none disabled:opacity-30';

  return (
    <div>
      {blocks.length === 0 && (
        <p className="rounded-lg border border-dashed border-control px-5 py-8 text-center text-[0.9375rem] text-muted">{emptyHint}</p>
      )}

      <ol className="space-y-3">
        {blocks.map((block, index) => {
          const Icon = ICON[block.blockType as BlockType] ?? Pilcrow;
          const name = `${block.blockType.toLowerCase()} ${index + 1}`;
          return (
            <li key={block.id} data-block-id={block.id} className="group rounded-lg border border-line bg-surface p-3 sm:p-4">
              <div className="mb-2 flex items-center gap-2">
                <Icon className="size-4 text-muted" aria-hidden="true" />
                <span className="text-xs font-semibold text-muted">{block.blockType}</span>
                <div className="ml-auto flex items-center">
                  <button type="button" className={control} onClick={() => moveBlock(index, -1)} disabled={index === 0} aria-label={`Move ${name} up`} title="Move up">
                    <ArrowUp className="size-4" />
                  </button>
                  <button type="button" className={control} onClick={() => moveBlock(index, 1)} disabled={index === blocks.length - 1} aria-label={`Move ${name} down`} title="Move down">
                    <ArrowDown className="size-4" />
                  </button>
                  <button type="button" className={`${control} hover:bg-danger-tint hover:text-danger`} onClick={() => removeBlock(index)} aria-label={`Remove ${name}`} title="Remove">
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>

              <div data-block-body>
              {block.blockType === 'Heading' && (
                <input
                  value={block.content ?? ''}
                  onChange={(e) => setBlock(index, { content: e.target.value })}
                  placeholder="Section heading"
                  aria-label={`Heading ${index + 1}`}
                  className={`${field} text-lg font-semibold`}
                />
              )}
              {block.blockType === 'Paragraph' && (
                <AutoGrowTextarea
                  value={block.content ?? ''}
                  onChange={(e) => setBlock(index, { content: e.target.value })}
                  rows={4}
                  placeholder="Write here…"
                  aria-label={`Paragraph ${index + 1}`}
                  className={`${field} text-base leading-relaxed`}
                />
              )}
              {block.blockType === 'Quote' && (() => {
                const q = splitQuote(block.content);
                return (
                  <div className="space-y-2 border-l-2 border-plum pl-3">
                    <AutoGrowTextarea
                      value={q.text}
                      onChange={(e) => setBlock(index, { content: joinQuote(e.target.value.replace(/\|/g, '/'), q.author) })}
                      rows={2}
                      placeholder="Quote or scripture"
                      aria-label={`Quote ${index + 1}`}
                      className={`${field} text-lg`}
                    />
                    <input
                      value={q.author}
                      onChange={(e) => setBlock(index, { content: joinQuote(q.text, e.target.value.replace(/\|/g, '/')) })}
                      placeholder="Who said it, or the reference (optional)"
                      aria-label={`Quote ${index + 1}: who said it`}
                      className={`${field} text-sm`}
                    />
                  </div>
                );
              })()}
              {block.blockType === 'Image' && (
                <ImageUpload
                  purpose={mediaPurpose}
                  label=""
                  value={block.imageUrl ?? null}
                  onChange={(url) => setBlock(index, { imageUrl: url ?? undefined })}
                  onUploadingChange={onUploadingChange}
                />
              )}
              </div>
            </li>
          );
        })}
      </ol>

      {!!removed && (
        <div role="status" className="mt-3 flex items-center justify-between gap-3 rounded-lg bg-night px-4 py-2.5 text-sm text-on-night">
          <span>{removed.block.blockType} removed.</span>
          <button type="button" onClick={undoRemove} className="rounded-md px-2 py-1 font-semibold text-gold underline-offset-2 hover:underline">
            Undo
          </button>
        </div>
      )}

      {/*
        Always in reach: the add buttons stick to the bottom of the screen while you write, so a
        heading, paragraph, image or quote can be added after long content without scrolling back.
      */}
      <div
        className="sticky bottom-0 z-10 -mx-2 mt-4 flex flex-wrap items-center gap-2 rounded-t-lg border-t border-line bg-canvas/95 px-2 py-3"
        role="group"
        aria-label="Add a block"
        data-add-bar
      >
        <span className="mr-1 text-sm font-semibold text-muted">Add</span>
        {BLOCK_TYPES.map((type) => {
          const Icon = ICON[type];
          return (
            <button
              type="button"
              key={type}
              onClick={() => addBlock(type)}
              className="inline-flex min-h-10 items-center gap-2 rounded-md border border-line bg-surface px-3.5 text-sm font-semibold text-body transition-colors hover:border-plum hover:text-plum"
            >
              <Icon className="size-4" aria-hidden="true" />
              {type}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default ContentBlockEditor;
