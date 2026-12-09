'use client';

import { Eye, EyeOff, X } from 'lucide-react';
import { forwardRef, useId, useState } from 'react';

export interface AppInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label?: string;
  errorMessage?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  clearable?: boolean;
  onClear?: () => void;
  size?: 'sm' | 'md';
}

export const AppInput = forwardRef<HTMLInputElement, AppInputProps>(
  (
    {
      id,
      label,
      errorMessage,
      helperText,
      leftIcon,
      clearable = false,
      onClear,
      size = 'md',
      type = 'text',
      value,
      className = '',
      ...props
    },
    ref,
  ) => {
    const genId = useId();
    const inputId = id ?? genId;
    const [showPassword, setShowPassword] = useState(false);

    const isPassword = type === 'password';
    const resolvedType = isPassword && showPassword ? 'text' : type;
    const heightCls = size === 'sm' ? 'h-8 text-xs' : 'h-9 text-xs';

    return (
      <div className={`space-y-1 ${className}`}>
        {label && (
          <label htmlFor={inputId} className="block text-xs font-medium text-foreground">
            {label}
            {props.required && <span className="ml-1 text-destructive">*</span>}
          </label>
        )}
        <div
          className={`flex items-center gap-2 rounded-md border bg-card px-3 transition focus-within:ring-2 ${
            errorMessage
              ? 'border-destructive focus-within:ring-destructive/20'
              : 'border-border focus-within:border-primary focus-within:ring-primary/20'
          } ${heightCls}`}
        >
          {leftIcon && <span className="shrink-0 text-muted-foreground">{leftIcon}</span>}
          <input
            ref={ref}
            id={inputId}
            type={resolvedType}
            value={value}
            aria-invalid={Boolean(errorMessage) || undefined}
            className="w-full min-w-0 bg-transparent text-foreground outline-none placeholder:text-muted-foreground [color-scheme:dark]"
            {...props}
          />
          {clearable && String(value ?? '').length > 0 && (
            <button
              type="button"
              aria-label="Clear input"
              onClick={onClear}
              className="shrink-0 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          {isPassword && (
            <button
              type="button"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword((v) => !v)}
              className="shrink-0 text-muted-foreground hover:text-foreground"
            >
              {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
          )}
        </div>
        {(errorMessage || helperText) && (
          <p className={`text-[11px] ${errorMessage ? 'text-destructive' : 'text-muted-foreground'}`}>
            {errorMessage || helperText}
          </p>
        )}
      </div>
    );
  },
);
AppInput.displayName = 'AppInput';
