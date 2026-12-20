import { Mail } from 'lucide-react';
import { Switch } from '../ui/Switch';

/**
 * "Email members about this": off by default, so only the items an admin picks go out as a
 * mass email. Fewer mass emails keep the ministry's mail out of Gmail's Promotions tab.
 * The server emails members at most once per item, whatever the switch says later.
 */
export function NotifyMembersSwitch({ checked, onToggle, note }: {
  checked: boolean;
  onToggle: () => void;
  /** When it takes effect, e.g. "Only when the book is published." */
  note?: string;
}) {
  return (
    <div>
      <Switch checked={checked} onToggle={onToggle}>
        <Mail className="size-4 text-plum" aria-hidden="true" />
        <span className="font-semibold text-ink">Email members about this</span>
      </Switch>
      <p className="mt-2 text-sm text-muted">
        Sends one email to every member who gets updates. Use it for the things that matter most:
        fewer mass emails keep our emails out of Gmail’s Promotions tab. Members are emailed only once
        about each item.{note ? ` ${note}` : ''}
      </p>
    </div>
  );
}
