import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Eye, Mail, Send } from 'lucide-react';
import { newsletterApi, type NewsletterPreviewInput } from '../../../api/newsletterApi';
import { getErrorMessage } from '../../../utils/apiError';
import { formatDateTime } from '../../../utils/dates';
import { Button } from '../../ui/Button';
import { Modal } from '../../ui/Modal';
import { Switch } from '../../ui/Switch';
import { notify } from '../../ui/notify';

/**
 * "Email this to subscribers" in the blog editor. Off by default. The server emails a post at most
 * once (one campaign per post), so once it has gone out the switch shows when, instead.
 * Preview and "Send a test to me" use what is in the editor now, saved or not.
 */
export function SubscriberEmailSwitch({ checked, onToggle, postId, isPublished, content }: {
  checked: boolean;
  onToggle: () => void;
  postId?: number;
  isPublished: boolean;
  content: NewsletterPreviewInput;
}) {
  const sent = useQuery({
    queryKey: ['admin', 'newsletter', 'for-post', postId],
    queryFn: () => newsletterApi.campaignForPost(postId!),
    enabled: !!postId,
  });
  const [preview, setPreview] = useState<{ subject: string; html: string } | null>(null);
  const [busy, setBusy] = useState<null | 'preview' | 'test'>(null);
  const hasTitle = !!content.title?.trim();

  const run = async (kind: 'preview' | 'test') => {
    setBusy(kind);
    try {
      if (kind === 'preview') setPreview(await newsletterApi.preview(content));
      else notify.success((await newsletterApi.sendTest(content))?.message ?? 'Test email sent');
    } catch (err) {
      notify.error(getErrorMessage(err, kind === 'preview' ? 'Could not show the preview' : 'Could not send the test'));
    } finally {
      setBusy(null);
    }
  };

  const campaign = sent.data;
  return (
    <div>
      {campaign ? (
        <p className="flex items-start gap-2 text-sm text-body">
          <Mail className="mt-0.5 size-4 shrink-0 text-plum" aria-hidden="true" />
          <span>
            <span className="font-semibold text-ink">Emailed to subscribers</span> on {formatDateTime(campaign.createdAt)}
            {' '}({campaign.sentCount} of {campaign.totalRecipients} delivered). Each post is emailed once, so saving again sends nothing.
          </span>
        </p>
      ) : (
        <>
          <Switch checked={checked} onToggle={onToggle}>
            <Mail className="size-4 text-plum" aria-hidden="true" />
            <span className="font-semibold text-ink">Email this to subscribers</span>
          </Switch>
          <p className="mt-2 text-sm text-muted">
            Sends the cover, title, summary and a “Read more” button to everyone who subscribed to new posts. Each post is emailed
            once. {isPublished ? 'Sent when you press Update.' : 'Sent when you press Publish, not for drafts.'}
          </p>
        </>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" onClick={() => run('preview')} loading={busy === 'preview'} disabled={!hasTitle} icon={<Eye className="size-4" aria-hidden="true" />}>
          Preview email
        </Button>
        <Button size="sm" variant="secondary" onClick={() => run('test')} loading={busy === 'test'} disabled={!hasTitle} icon={<Send className="size-4" aria-hidden="true" />}>
          Send a test to me
        </Button>
      </div>
      {!hasTitle && <p className="mt-2 text-xs text-muted">Add a title to preview the email.</p>}

      <Modal open={!!preview} onClose={() => setPreview(null)} title="Email preview" description={preview ? `Subject: ${preview.subject}` : undefined} size="lg">
        {!!preview && (
          <iframe
            title="Email preview"
            srcDoc={preview.html}
            sandbox=""
            className="h-[min(70dvh,44rem)] w-full rounded-md border border-line bg-white"
          />
        )}
      </Modal>
    </div>
  );
}
