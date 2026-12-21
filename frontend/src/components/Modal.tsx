import React from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  actions?: React.ReactNode;
  headerAction?: React.ReactNode;
}

const sizeClasses = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl'
};

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  size = 'lg',
  actions,
  headerAction
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-2 sm:p-4">
      <div className={`bg-white rounded-2xl shadow-2xl ${sizeClasses[size]} w-full max-h-[90vh] flex flex-col overflow-hidden`}>
        {/* Header */}
        {(title || headerAction) && (
          <div className="flex justify-between items-start p-4 sm:p-6 border-b border-slate-100 flex-shrink-0">
            {title && (
              <div className="flex-1 min-w-0">
                <h2 className="text-lg sm:text-xl font-bold text-slate-800 break-words">{title}</h2>
                {subtitle && <p className="text-xs sm:text-sm text-slate-500 mt-1">{subtitle}</p>}
              </div>
            )}
            <div className="flex items-center gap-2 ml-4 flex-shrink-0">
              {headerAction}
              <button
                onClick={onClose}
                className="p-2 rounded-lg hover:bg-slate-100 transition text-slate-500 hover:text-slate-700"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {children}
        </div>

        {/* Footer Actions */}
        {actions && (
          <div className="border-t border-slate-100 p-4 sm:p-6 flex-shrink-0 flex justify-end gap-3 bg-slate-50 flex-wrap">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
};
