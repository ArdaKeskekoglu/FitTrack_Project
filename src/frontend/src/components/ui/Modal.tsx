import { useEffect, useId, type ReactNode } from 'react';

export interface ModalProps {
  isOpen: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

export function Modal({ isOpen, title, onClose, children }: ModalProps) {
  const titleId = useId();

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 animate-backdrop-in bg-brand-800/35 backdrop-blur-[2px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="ft-surface-accent relative z-50 flex max-h-[calc(100vh-2rem)] w-full max-w-md animate-modal-in flex-col shadow-modal"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-[#D8EAE8]/80 bg-gradient-to-r from-[#F3FBF9] via-surface to-[#EEF7FC] px-5 py-3.5">
          <h2 id={titleId} className="ft-section-title">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl px-2.5 text-sm font-medium text-ink-muted transition-colors duration-ui ease-out hover:bg-brand-50 hover:text-brand-700 focus-visible:outline-none focus-visible:shadow-focus-emerald"
          >
            Kapat
          </button>
        </div>
        <div className="overflow-y-auto bg-surface p-5 sm:p-6">{children}</div>
      </div>
    </div>
  );
}
