import AuthShell from '../../components/auth/AuthShell';
import { LinkButton } from '../../components/ui/Button';

export function BrokenLink({ what }: { what: string }) {
  return (
    <AuthShell title="This link isn’t complete">
      <p className="text-body">
        Please open the {what} link from your latest Global Flame Ministry email again. If it still doesn’t work, the link may
        have expired: you can sign up again at the bottom of any page.
      </p>
      <LinkButton to="/blog" variant="secondary" block className="mt-6">Go to the blog</LinkButton>
    </AuthShell>
  );
}
