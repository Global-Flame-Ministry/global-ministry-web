import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, type TextareaHTMLAttributes } from 'react';
import { cn } from '../../ui/cn';

/** A textarea that grows with its text, so long paragraphs never scroll inside a tiny box. */
export const AutoGrowTextarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function AutoGrowTextarea({ className, value, rows = 1, ...rest }, ref) {
    const el = useRef<HTMLTextAreaElement>(null);
    useImperativeHandle(ref, () => el.current as HTMLTextAreaElement);

    useLayoutEffect(() => {
      const t = el.current;
      if (!t) return;
      t.style.height = 'auto';
      t.style.height = `${t.scrollHeight + 2}px`;
    }, [value]);

    return <textarea ref={el} rows={rows} value={value} className={cn('resize-none overflow-hidden', className)} {...rest} />;
  },
);
