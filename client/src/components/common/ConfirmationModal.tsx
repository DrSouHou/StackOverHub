import React from 'react';
import { AlertTriangle, Check, X } from 'lucide-react';

interface ConfirmationModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isDestructive?: boolean;
  details?: React.ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  isOpen,
  title,
  description,
  confirmLabel = 'Confirm Action',
  cancelLabel = 'Cancel',
  isDestructive = false,
  details,
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
      <div className="bg-surface border border-muted-ui rounded-card shadow-modal max-w-md w-full p-5 relative select-none">
        {/* Header */}
        <div className="flex items-start gap-3">
          <div
            className={`p-2 rounded-card border ${
              isDestructive
                ? 'bg-accent-danger-soft border-accent-danger/40 text-accent-danger'
                : 'bg-accent-warning-soft border-accent-warning/40 text-accent-warning'
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <h3 className="text-sm font-bold text-ink leading-tight">{title}</h3>
            <p className="text-xs text-ink-muted mt-1 leading-relaxed">{description}</p>
          </div>
        </div>

        {/* Optional Structured Details (like tasks list or code snippet preview) */}
        {details && (
          <div className="my-3 p-3 bg-canvas border border-muted-ui rounded-badge max-h-56 overflow-y-auto text-xs">
            {details}
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-4 pt-3 border-subtle-t flex justify-end gap-2 font-mono">
          <button
            onClick={onCancel}
            className="px-3 py-1.5 rounded-badge border border-muted-ui bg-canvas hover:bg-surface-hover text-ink text-xs font-semibold transition-colors flex items-center gap-1.5"
          >
            <X className="w-3.5 h-3.5" />
            <span>{cancelLabel}</span>
          </button>
          <button
            onClick={onConfirm}
            className={`px-3 py-1.5 rounded-badge text-canvas text-xs font-semibold transition-colors flex items-center gap-1.5 ${
              isDestructive
                ? 'bg-accent-danger hover:bg-[#852E2E]'
                : 'bg-ink hover:bg-ink-dark'
            }`}
          >
            <Check className="w-3.5 h-3.5 text-accent-success" />
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

