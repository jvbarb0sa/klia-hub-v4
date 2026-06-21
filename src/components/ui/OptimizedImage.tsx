import React, { useState, ImgHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

interface OptimizedImageProps extends ImgHTMLAttributes<HTMLImageElement> {
  fallbackSrc?: string;
  containerClassName?: string;
}

export function OptimizedImage({
  src,
  alt,
  className,
  containerClassName,
  fallbackSrc,
  loading = 'lazy',
  decoding = 'async',
  ...props
}: OptimizedImageProps) {
  const [error, setError] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // Fallback silencioso (imagem transparente ou src de erro) se src falhar ou não existir
  const imgSrc = error || !src ? (fallbackSrc || 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7') : src;

  return (
    <div className={cn('relative overflow-hidden', containerClassName, className)}>
      {!loaded && !error && (
        <div className="absolute inset-0 bg-muted/40 animate-pulse" aria-hidden="true" />
      )}
      <img
        src={imgSrc}
        alt={alt || ''}
        loading={loading}
        decoding={decoding}
        onLoad={() => setLoaded(true)}
        onError={() => {
          setError(true);
          setLoaded(true);
        }}
        className={cn(
          'w-full h-full object-cover transition-opacity duration-300',
          loaded ? 'opacity-100' : 'opacity-0',
          className
        )}
        {...props}
      />
    </div>
  );
}
