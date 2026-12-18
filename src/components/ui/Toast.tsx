import { Toaster } from 'react-hot-toast';

/**
 * One toaster for the whole app, styled to the tokens: white card, hairline border, coloured mark.
 * Toasts are for short confirmations ("Saved"). Form errors belong next to the field, not in a toast.
 */
export function AppToaster() {
  return (
    <Toaster
      position="top-center"
      gutter={10}
      toastOptions={{
        duration: 4000,
        className: '!rounded-lg !border !border-line !bg-surface !text-ink !shadow-overlay !text-[0.9375rem] !font-medium',
        success: { iconTheme: { primary: 'var(--color-success)', secondary: '#fff' } },
        error: { duration: 6000, iconTheme: { primary: 'var(--color-danger)', secondary: '#fff' } },
      }}
    />
  );
}

