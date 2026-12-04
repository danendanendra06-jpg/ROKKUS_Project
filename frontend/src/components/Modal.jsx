import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Info } from 'lucide-react';

export default function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  icon: Icon = Info,
  children,
  maxWidth = 'max-w-md',
}) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed -inset-1 !m-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed -inset-1 !m-0 bg-slate-900/50 backdrop-blur-md transition-opacity"
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div
        className={`relative w-full ${maxWidth} rounded-3xl shadow-2xl ring-1 ring-slate-900/10 overflow-hidden transform transition-all z-10`}
      >
        <div className="px-6 py-4 bg-brand-dark text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {Icon && <Icon className="w-5 h-5 text-brand-light shrink-0" />}
            <div>
              <h3 className="font-bold text-base">{title}</h3>
              {subtitle && (
                <p className="text-xs text-brand-cream/80">{subtitle}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition"
            title="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 bg-white max-h-[80vh] overflow-y-auto">{children}</div>
      </div>
    </div>,
    document.body
  );
}
