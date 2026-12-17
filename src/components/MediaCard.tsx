import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import { Play, Info, CheckCircle2, Radio, Laptop } from 'lucide-react';
import { MediaItem, Episode } from '../types';
import { formatTime } from '../utils';
import { CardOriginRect } from './MotionPrimitives';

interface MediaCardProps {
  media: MediaItem;
  continueEpisode?: Episode;
  onPlay: (media: MediaItem, episode?: Episode) => void;
  onOpenDetails: (media: MediaItem, originRect?: CardOriginRect) => void;
  variant?: 'poster' | 'backdrop';
  gallery?: boolean;
  enterDelayMs?: number;
}

export const MediaCard: React.FC<MediaCardProps> = ({
  media,
  continueEpisode,
  onPlay,
  onOpenDetails,
  variant = 'poster',
  gallery = false,
  enterDelayMs,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const hoverCloseTimeout = useRef<number | null>(null);
  const hoverUnmountTimeout = useRef<number | null>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [isPreviewMounted, setIsPreviewMounted] = useState(false);
  const [isPreviewVisible, setIsPreviewVisible] = useState(false);
  const [hoverPosition, setHoverPosition] = useState<{ left: number; top: number; width: number } | null>(null);

  useEffect(() => {
    if (!isHovered) return;

    const updateHoverPosition = () => {
      const rect = cardRef.current?.getBoundingClientRect();
      if (!rect) return;

      const width = Math.min(rect.width * 1.2, window.innerWidth - 24);
      const height = width * (9 / 16) + 112;
      const left = Math.max(12, Math.min(rect.left + (rect.width - width) / 2, window.innerWidth - width - 12));
      const top = Math.min(Math.max(8, rect.top - 8), Math.max(8, window.innerHeight - height - 8));
      setHoverPosition({ left, top, width });
    };

    updateHoverPosition();
    window.addEventListener('resize', updateHoverPosition);
    window.addEventListener('scroll', updateHoverPosition, true);
    return () => {
      window.removeEventListener('resize', updateHoverPosition);
      window.removeEventListener('scroll', updateHoverPosition, true);
    };
  }, [isHovered]);

  useEffect(() => () => {
    if (hoverCloseTimeout.current !== null) window.clearTimeout(hoverCloseTimeout.current);
    if (hoverUnmountTimeout.current !== null) window.clearTimeout(hoverUnmountTimeout.current);
  }, []);

  const openHoverCard = () => {
    if (hoverCloseTimeout.current !== null) {
      window.clearTimeout(hoverCloseTimeout.current);
    }
    if (hoverUnmountTimeout.current !== null) {
      window.clearTimeout(hoverUnmountTimeout.current);
    }
    setIsHovered(true);
    setIsPreviewMounted(true);
    setIsPreviewVisible(true);
  };

  const scheduleHoverCardClose = () => {
    hoverCloseTimeout.current = window.setTimeout(() => {
      setIsHovered(false);
      setIsPreviewVisible(false);
      hoverUnmountTimeout.current = window.setTimeout(() => {
        setIsPreviewMounted(false);
        hoverUnmountTimeout.current = null;
      }, 180);
      hoverCloseTimeout.current = null;
    }, 120);
  };

  const [logoFailed, setLogoFailed] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    setLogoFailed(false);
    setImageFailed(false);
    setImageLoaded(Boolean(imgRef.current?.complete && imgRef.current.naturalWidth > 0));
  }, [media.id, media.logoPath, media.posterPath, media.backdropPath]);

  // Check if fully watched
  const isAllWatched = media.seasons.every((s) => s.episodes.every((e) => e.watched));

  // Determine active episode for progress
  const activeEp =
    continueEpisode ||
    (media.lastWatchedEpisodeId
      ? media.seasons.flatMap((s) => s.episodes).find((e) => e.id === media.lastWatchedEpisodeId)
      : media.seasons[0]?.episodes[0]);

  const hasProgress = activeEp && activeEp.durationSeconds > 0 && activeEp.progressSeconds > 0 && !activeEp.watched;
  const progressPercent = hasProgress
    ? Math.min(100, Math.floor((activeEp.progressSeconds / activeEp.durationSeconds) * 100))
    : 0;

  const posterUrl = media.posterPath?.startsWith('http')
    ? media.posterPath
    : `/api/media/${media.id}/poster`;

  const backdropUrl = media.backdropPath
    ? (media.backdropPath.startsWith('http') ? media.backdropPath : `/api/media/${media.id}/backdrop`)
    : (activeEp ? `/api/media/${media.id}/episode/${activeEp.id}/thumb` : posterUrl);

  const displayImage = variant === 'backdrop' ? backdropUrl : posterUrl;

  const logoUrl = media.logoPath?.startsWith('http')
    ? media.logoPath
    : (media.logoPath || media.tmdbId ? `/api/media/${media.id}/logo` : undefined);

  const prefersReduced = useReducedMotion();
  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rotateX = useSpring(rawRotateX, { stiffness: 260, damping: 22, mass: 0.6 });
  const rotateY = useSpring(rawRotateY, { stiffness: 260, damping: 22, mass: 0.6 });

  const openDetailsWithOrigin = () => {
    const r = surfaceRef.current?.getBoundingClientRect() || cardRef.current?.getBoundingClientRect();
    onOpenDetails(
      media,
      r ? { left: r.left, top: r.top, width: r.width, height: r.height } : undefined
    );
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || !surfaceRef.current) return;
    const rect = surfaceRef.current.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    surfaceRef.current.style.setProperty('--spot-x', `${px}px`);
    surfaceRef.current.style.setProperty('--spot-y', `${py}px`);

    if (!prefersReduced && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      const nx = (px / Math.max(1, rect.width)) * 2 - 1;
      const ny = (py / Math.max(1, rect.height)) * 2 - 1;
      rawRotateY.set(Math.max(-1, Math.min(1, nx)) * 6);
      rawRotateX.set(Math.max(-1, Math.min(1, ny)) * -5);
    }
  };

  const handlePointerLeaveTilt = () => {
    rawRotateX.set(0);
    rawRotateY.set(0);
  };

  const cardEnterStyle =
    typeof enterDelayMs === 'number'
      ? ({ '--card-delay': `${enterDelayMs}ms` } as React.CSSProperties)
      : undefined;

  return (
    <div
      ref={cardRef}
      id={`media-card-${media.id}`}
      role="button"
      tabIndex={0}
      aria-label={`Abrir detalhes de ${media.title}`}
      style={cardEnterStyle}
      className={`group cine-card-interactive ${typeof enterDelayMs === 'number' ? 'cine-card-enter ' : ''}relative ${gallery ? 'w-full md:hover:z-10' : 'shrink-0'} select-none cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#141414]`}
      onClick={openDetailsWithOrigin}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openDetailsWithOrigin();
        }
      }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeaveTilt}
      onMouseEnter={() => {
        if (!gallery && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
          openHoverCard();
        }
      }}
      onMouseLeave={gallery ? undefined : scheduleHoverCardClose}
    >
      <motion.div
        ref={surfaceRef}
        style={
          prefersReduced
            ? undefined
            : { transformPerspective: 900, rotateX, rotateY }
        }
        className={`cine-card-surface cine-card-spotlight relative rounded-lg overflow-hidden bg-[#181818] border border-white/10 transition-[border-color,box-shadow] duration-150 ${
          gallery
            ? 'w-full aspect-[2/3] md:group-hover:border-white/70 md:group-hover:ring-2 md:group-hover:ring-white/80'
            : variant === 'backdrop'
            ? 'w-[44vw] sm:w-[calc((100vw_-_4rem)/3)] md:w-[calc((100vw_-_4.5rem)/4)] lg:w-[calc((100vw_-_6rem)/5)] xl:w-[calc((100vw_-_6.5rem)/6)] 2xl:w-[calc((100vw_-_7rem)/7)] aspect-video group-hover:border-white/30'
            : 'w-36 sm:w-44 aspect-[2/3] group-hover:border-white/30'
        }`}
      >
        {/* Discrete Skeleton Shimmer while image loads */}
        {!imageLoaded && !imageFailed && (
          <div className="cine-skeleton absolute inset-0 z-0" aria-hidden="true" />
        )}

        {/* Poster / Thumbnail Image */}
        {!imageFailed ? (
          <img
            ref={imgRef}
            src={displayImage}
            alt={media.title}
            onLoad={() => setImageLoaded(true)}
            className={`cine-card-media w-full h-full object-cover transition-opacity duration-200 ${
              imageLoaded ? 'opacity-100' : 'opacity-0'
            }`}
            onError={() => {
              setImageFailed(true);
              setImageLoaded(true);
            }}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#202020] via-[#181818] to-[#111111] flex items-center justify-center p-4 text-center">
            <span className="text-xs sm:text-sm font-bold text-neutral-300 line-clamp-3">
              {media.title}
            </span>
          </div>
        )}

        {/* Top Badges: Standardized size, position, and solid translucent backing */}
        <div className="absolute top-2 left-2 right-2 flex items-start justify-between gap-1 z-10 pointer-events-none">
          <div className="flex items-center flex-wrap gap-1 min-w-0">
            <span className="h-5 inline-flex items-center rounded bg-[#111111]/88 border border-white/15 text-[10px] uppercase font-bold tracking-wide text-neutral-100 px-1.5 leading-none">
              {media.kind === 'series' ? 'Série' : 'Filme'}
            </span>
            {activeEp?.resolution && (
              <span className="h-5 inline-flex items-center rounded bg-[#111111]/88 border border-white/15 text-[10px] uppercase font-bold tracking-wide text-neutral-100 px-1.5 leading-none tabular-nums">
                {activeEp.resolution}
              </span>
            )}
            {media.isTorrent && (
              <span className="h-5 inline-flex items-center gap-1 rounded bg-red-950/90 text-red-200 border border-red-700/60 text-[10px] uppercase font-bold px-1.5 leading-none">
                <Radio className="w-2.5 h-2.5 text-red-400 shrink-0" />
                <span>Magnet</span>
              </span>
            )}
            {media.nodeName && media.nodeId && media.nodeId !== 'local' && (
              <span
                className="h-5 inline-flex items-center gap-1 rounded bg-purple-950/90 text-purple-200 border border-purple-700/60 text-[10px] font-semibold px-1.5 leading-none"
                title={`Armazenado no nó remoto: ${media.nodeName}`}
              >
                <Laptop className="w-2.5 h-2.5 text-purple-300 shrink-0" />
                <span className="truncate max-w-[60px]">{media.nodeName}</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {media.rating ? (
              <span className="h-5 inline-flex items-center gap-0.5 rounded bg-[#111111]/88 border border-white/15 text-emerald-300 text-[10px] font-bold px-1.5 leading-none tabular-nums">
                ★ {media.rating.toFixed(1)}
              </span>
            ) : media.year && !gallery ? (
              <span className="h-5 inline-flex items-center rounded bg-[#111111]/88 border border-white/15 text-neutral-200 text-[10px] font-bold px-1.5 leading-none tabular-nums">
                {media.year}
              </span>
            ) : null}
            {isAllWatched && (
              <span
                className="h-5 w-5 inline-flex items-center justify-center rounded bg-emerald-950/90 text-emerald-300 border border-emerald-700/60"
                title="Assistido"
              >
                <CheckCircle2 className="w-3 h-3" />
              </span>
            )}
          </div>
        </div>

        {/* Bottom-left Logo / Stylized Title overlay */}
        {!gallery && (
          <div className="absolute inset-x-0 bottom-0 pt-8 pb-2.5 px-2.5 sm:px-3 bg-gradient-to-t from-black/90 via-black/45 to-transparent pointer-events-none z-10 flex items-end">
            {logoUrl && !logoFailed ? (
              <img
                src={logoUrl}
                alt={media.title}
                className={`object-contain object-left-bottom drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] ${
                  variant === 'backdrop' ? 'max-h-7 sm:max-h-8 max-w-[80%]' : 'max-h-6 sm:max-h-7 max-w-[88%]'
                }`}
                onError={() => setLogoFailed(true)}
              />
            ) : (
              <span
                className={`font-extrabold text-white tracking-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] line-clamp-2 ${
                  variant === 'backdrop' ? 'text-xs sm:text-sm leading-tight' : 'text-xs leading-tight'
                }`}
              >
                {media.title}
              </span>
            )}
          </div>
        )}

        {/* Bottom Red Progress Bar (Continuar Assistindo) */}
        {hasProgress && (
          <div className="absolute bottom-0 left-0 right-0 h-[5px] bg-black/80 border-t border-white/10 z-20">
            <div className="cine-progress-bar h-full bg-[#E50914]" style={{ width: `${progressPercent}%` }} />
          </div>
        )}
      </motion.div>

      {/* Subtitle text below card for backdrop variant */}
      {variant === 'backdrop' && continueEpisode && (
        <div className="mt-1.5 min-h-[2.5rem] px-0.5">
          <div className="text-xs font-semibold text-neutral-100 line-clamp-1">{media.title}</div>
          <div className="text-[11px] text-neutral-300 flex items-center justify-between gap-2 tabular-nums mt-0.5">
            <span>
              T{continueEpisode.seasonNumber}:E{continueEpisode.episodeNumber}
            </span>
            {continueEpisode.durationSeconds > 0 && (
              <span className="text-neutral-400">
                {formatTime(continueEpisode.progressSeconds)} / {formatTime(continueEpisode.durationSeconds)}
              </span>
            )}
          </div>
        </div>
      )}

      {gallery && (
        <div className="mt-2 min-h-[2.75rem] px-0.5">
          <div className="truncate text-xs sm:text-sm font-semibold text-neutral-100">{media.title}</div>
          <div className="mt-0.5 truncate text-[11px] sm:text-xs text-neutral-400 tabular-nums">
            {[media.year, media.genres?.[0], media.rating ? `★ ${media.rating.toFixed(1)}` : undefined]
              .filter(Boolean)
              .join(' · ')}
          </div>
        </div>
      )}

      {!gallery && isPreviewMounted && hoverPosition && createPortal(
        <div
          className={`media-hover-preview fixed z-[45] overflow-hidden rounded-xl border border-white/15 bg-[#181818] shadow-2xl shadow-black/85${isPreviewVisible ? '' : ' is-closing'}`}
          style={{ left: hoverPosition.left, top: hoverPosition.top, width: hoverPosition.width }}
          onMouseEnter={openHoverCard}
          onMouseLeave={scheduleHoverCardClose}
          onClick={openDetailsWithOrigin}
        >
          <div className="relative aspect-video bg-[#111111]">
            {!imageFailed ? (
              <img src={displayImage} alt={media.title} className="h-full w-full object-cover" />
            ) : (
              <div className="h-full w-full flex items-center justify-center p-4 text-center text-sm font-bold text-neutral-300">
                {media.title}
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#181818] via-black/30 to-transparent" />
            {logoUrl && !logoFailed && (
              <div className="absolute left-3 bottom-3 right-3 z-10 pointer-events-none">
                <img
                  src={logoUrl}
                  alt={media.title}
                  className="max-h-8 sm:max-h-10 max-w-[75%] object-contain object-left-bottom drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]"
                />
              </div>
            )}
            {hasProgress && (
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/15 z-20">
                <div className="h-full bg-[#E50914]" style={{ width: `${progressPercent}%` }} />
              </div>
            )}
          </div>

          <div className="space-y-2.5 p-3.5">
            <div className="flex items-center gap-2">
              <button
                onClick={(event) => {
                  event.stopPropagation();
                  onPlay(media, activeEp);
                }}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-black transition-colors hover:bg-neutral-200 cursor-pointer"
                title="Assistir agora"
                aria-label="Assistir agora"
              >
                <Play className="cine-icon-play ml-0.5 h-4 w-4 fill-black" />
              </button>
              <button
                onClick={(event) => {
                  event.stopPropagation();
                  openDetailsWithOrigin();
                }}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/30 text-white transition-colors hover:border-white hover:bg-white/10 cursor-pointer"
                title="Mais informações"
                aria-label="Mais informações"
              >
                <Info className="cine-icon-hover h-4 w-4" />
              </button>
              <span className="ml-auto text-xs font-semibold text-neutral-300 tabular-nums">
                {media.kind === 'series'
                  ? `${media.totalSeasons} temporada${media.totalSeasons === 1 ? '' : 's'}`
                  : activeEp?.durationSeconds
                    ? formatTime(activeEp.durationSeconds)
                    : 'Filme'}
              </span>
            </div>

            <div>
              <h3 className="line-clamp-1 text-sm font-bold text-white">{media.title}</h3>
              <p className="mt-1 line-clamp-1 text-xs text-neutral-300 tabular-nums">
                {[media.year, media.genres?.slice(0, 2).join(' · '), media.rating ? `★ ${media.rating.toFixed(1)}` : undefined]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>

            {continueEpisode && (
              <p className="line-clamp-1 text-xs text-neutral-200 tabular-nums">
                T{continueEpisode.seasonNumber}:E{continueEpisode.episodeNumber} · {continueEpisode.title}
              </p>
            )}
            {media.overview && <p className="line-clamp-2 text-xs leading-relaxed text-neutral-400">{media.overview}</p>}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
