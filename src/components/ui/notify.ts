import { toast } from 'react-hot-toast';

/** Short confirmations. Form errors belong next to the field, not in a toast. */
export const notify = {
  success: (message: string) => toast.success(message),
  error: (message: string) => toast.error(message),
  info: (message: string) => toast(message),
};
