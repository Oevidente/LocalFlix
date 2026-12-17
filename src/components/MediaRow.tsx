import React, { useRef, useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { MediaCard } from './MediaCard';
import { MediaItem, Episode } from '../types';
import { CardOriginRect, handleSpecularPointerMove } from './MotionPrimitives';

interface MediaRowProps {
  id: string;
  title: string;
  items: { media: MediaItem; continueEpisode?: Episode }[];
  onPlay: (media: MediaItem, episode?: Episode) => void;
  onOpenDetails: (media: MediaItem, originRect?: CardOriginRect) => void;
  variant?: 'poster' | 'backdrop';
  layout?: 'carousel' | 'gallery';
  rowIndex?: number;
}

export const MediaRow: React.FC<MediaRowProps> = ({
  id,
  title,
  items,
  onPlay,
  onOpenDetails,
  variant = 'poster',
  layout = 'carousel',
  rowIndex = 0,
}) => {
  const rowRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollEdges = useCallback(() => {
    const el = rowRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }, []);

  useEffect(() => {
    if (layout !== 'carousel') return;
    updateScrollEdges();
    const el = rowRef.current;
    if (!el) return;

    const handleResize = () => updateScrollEdges();
    window.addEventListener('resize', handleResize);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    ro?.observe(el);
    return () => {
      window.removeEventListener('resize', handleResize);
      ro?.disconnect();
    };
  }, [layout, items.length, updateScrollEdges]);

  const handleScroll = (direction: 'left' | 'right') => {
    if (!rowRef.current) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scrollAmount = rowRef.current.clientWidth * 0.75;
    rowRef.current.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
  };

  if (items.length === 0) return null;

  const rowStyle = {
    '--row-delay': `${Math.min(rowIndex * 50, 180)}ms`,
  } as React.CSSProperties;

  return (
    <section id={id} style={rowStyle} className="cine-row-enter relative mb-8 sm:mb-10 group/row">
      <div className="px-4 sm:px-6 lg:px-8 mb-2.5 flex items-center justify-between">
        <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
          {title}
        </h2>
      </div>

      {layout === 'gallery' ? (
        <div className="grid grid-cols-2 min-[480px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-8 gap-x-3.5 gap-y-6 sm:gap-x-4 sm:gap-y-7 px-4 sm:px-6 lg:px-8 py-2">
          {items.map(({ media, continueEpisode }, idx) => (
            <MediaCard
              key={`${media.id}-${continueEpisode?.id || 'main'}`}
              media={media}
              continueEpisode={continueEpisode}
              onPlay={onPlay}
              onOpenDetails={onOpenDetails}
              variant="poster"
              gallery
              enterDelayMs={idx < 10 ? Math.min(rowIndex * 40 + idx * 24, 240) : undefined}
            />
          ))}
        </div>
      ) : (
      <div className="relative">
        {/* Left Edge Fade */}
        {canScrollLeft && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 bottom-0 w-10 sm:w-16 bg-gradient-to-r from-[#141414] via-[#141414]/65 to-transparent z-20"
          />
        )}

        {/* Left scroll button: glass, desktop pointer-fine only */}
        {canScrollLeft && (
          <button
            type="button"
            onClick={() => handleScroll('left')}
            onPointerMove={handleSpecularPointerMove}
            className="hidden [@media(hover:hover)_and_(pointer:fine)]:flex absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full cine-glass-player cine-glass-specular border text-white items-center justify-center opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100 hover:scale-105 active:scale-95 transition-[opacity,transform] duration-200 cursor-pointer shadow-2xl"
            aria-label="Rolar para esquerda"
          >
            <ChevronLeft className="w-6 h-6 text-white relative z-[1]" />
          </button>
        )}

        {/* Horizontal Card Container */}
        <div
          ref={rowRef}
          onScroll={updateScrollEdges}
          className="flex gap-2.5 sm:gap-3 overflow-x-auto no-scrollbar scroll-smooth px-4 sm:px-6 lg:px-8 py-2"
        >
          {items.map(({ media, continueEpisode }, idx) => (
            <MediaCard
              key={`${media.id}-${continueEpisode?.id || 'main'}`}
              media={media}
              continueEpisode={continueEpisode}
              onPlay={onPlay}
              onOpenDetails={onOpenDetails}
              variant={variant}
              enterDelayMs={idx < 8 ? Math.min(rowIndex * 40 + idx * 28, 220) : undefined}
            />
          ))}
        </div>

        {/* Right Edge Fade */}
        {canScrollRight && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-0 top-0 bottom-0 w-10 sm:w-16 bg-gradient-to-l from-[#141414] via-[#141414]/65 to-transparent z-20"
          />
        )}

        {/* Right scroll button: glass, desktop pointer-fine only */}
        {canScrollRight && (
          <button
            type="button"
            onClick={() => handleScroll('right')}
            onPointerMove={handleSpecularPointerMove}
            className="hidden [@media(hover:hover)_and_(pointer:fine)]:flex absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full cine-glass-player cine-glass-specular border text-white items-center justify-center opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100 hover:scale-105 active:scale-95 transition-[opacity,transform] duration-200 cursor-pointer shadow-2xl"
            aria-label="Rolar para direita"
          >
            <ChevronRight className="w-6 h-6 text-white relative z-[1]" />
          </button>
        )}
      </div>
      )}
    </section>
  );
};
