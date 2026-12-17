import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { Play, Info, ChevronLeft, ChevronRight } from 'lucide-react';
import { MediaItem, Episode } from '../types';
import { formatTime, formatDurationLabel } from '../utils';
import { CardOriginRect, MagneticWrap, handleSpecularPointerMove } from './MotionPrimitives';

interface HeroBannerProps {
  items?: MediaItem[];
  media?: MediaItem;
  onPlayEpisode: (media: MediaItem, episode: Episode) => void;
  onOpenDetails: (media: MediaItem, originRect?: CardOriginRect) => void;
}

const SLIDE_DURATION_MS = 7000;

export const HeroBanner: React.FC<HeroBannerProps> = ({
  items,
  media,
  onPlayEpisode,
  onOpenDetails,
}) => {
  // Extract up to 5 items for the carousel
  const mediaList = useMemo(() => {
    if (items && items.length > 0) {
      return items.slice(0, 5);
    }
    if (media) {
      return [media];
    }
    return [];
  }, [items, media]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [logoFailedMap, setLogoFailedMap] = useState<Record<string, boolean>>({});
  const prefersReduced = useReducedMotion();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const cardFrameRef = useRef<HTMLDivElement>(null);

  // Touch gesture coordinates
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  // Desktop mouse parallax (zero React re-renders)
  const rawMouseX = useMotionValue(0);
  const rawMouseY = useMotionValue(0);
  const smoothMouseX = useSpring(rawMouseX, { stiffness: 120, damping: 24, mass: 0.8 });
  const smoothMouseY = useSpring(rawMouseY, { stiffness: 120, damping: 24, mass: 0.8 });

  // Scroll parallax within hero bounds (does NOT hijack scroll)
  const { scrollYProgress } = useScroll({
    target: wrapperRef,
    offset: ['start start', 'end start'],
  });
  const scrollBgY = useTransform(scrollYProgress, [0, 1], [0, 28]);
  const bgParallaxX = useTransform(smoothMouseX, [-1, 1], [10, -10]);
  const bgParallaxY = useTransform(
    [smoothMouseY, scrollBgY],
    ([my, sy]: number[]) => (prefersReduced ? 0 : my * -8 + sy)
  );
  const contentParallaxX = useTransform(smoothMouseX, [-1, 1], [-4, 4]);
  const contentParallaxY = useTransform(smoothMouseY, [-1, 1], [-3, 3]);

  // Keep index within bounds
  const safeIndex =
    mediaList.length > 0
      ? ((currentIndex % mediaList.length) + mediaList.length) % mediaList.length
      : 0;

  const currentMedia: MediaItem | undefined = mediaList[safeIndex];

  // Auto-advance every 7 seconds when not paused/hovered
  useEffect(() => {
    if (mediaList.length <= 1 || isHovered) return;

    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % mediaList.length);
    }, SLIDE_DURATION_MS);

    return () => clearInterval(timer);
  }, [mediaList.length, isHovered, safeIndex]);

  const handleNext = () => {
    if (mediaList.length <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % mediaList.length);
  };

  const handlePrev = () => {
    if (mediaList.length <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + mediaList.length) % mediaList.length);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReduced || e.pointerType !== 'mouse' || !cardFrameRef.current) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const rect = cardFrameRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    rawMouseX.set(Math.max(-1, Math.min(1, nx)));
    rawMouseY.set(Math.max(-1, Math.min(1, ny)));
  };

  const handlePointerLeave = () => {
    setIsHovered(false);
    rawMouseX.set(0);
    rawMouseY.set(0);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0].clientX;
    touchStartYRef.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartXRef.current;
    const deltaY =
      touchStartYRef.current !== null
        ? Math.abs(e.changedTouches[0].clientY - touchStartYRef.current)
        : 0;
    touchStartXRef.current = null;
    touchStartYRef.current = null;

    if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > deltaY) {
      if (deltaX < 0) {
        handleNext();
      } else {
        handlePrev();
      }
    }
  };

  if (!currentMedia) {
    return null;
  }

  // Determine target episode: next unwatched or in-progress
  let targetEpisode: Episode | undefined;
  const allEpisodes = currentMedia.seasons.flatMap((s) => s.episodes);
  if (currentMedia.lastWatchedEpisodeId) {
    const lastIdx = allEpisodes.findIndex((e) => e.id === currentMedia.lastWatchedEpisodeId);
    if (lastIdx >= 0) {
      const lastEp = allEpisodes[lastIdx];
      if (lastEp.watched && currentMedia.kind === 'series') {
        const nextUnwatched = allEpisodes.slice(lastIdx + 1).find((e) => !e.watched);
        targetEpisode = nextUnwatched || lastEp;
      } else {
        targetEpisode = lastEp;
      }
    }
  }
  if (!targetEpisode) {
    targetEpisode =
      allEpisodes.find((e) => e.progressSeconds > 10 && !e.watched) ||
      allEpisodes.find((e) => !e.watched) ||
      allEpisodes[0];
  }

  const isContinue = Boolean(
    targetEpisode && targetEpisode.progressSeconds > 10 && !targetEpisode.watched
  );

  const logoUrl = currentMedia.logoPath?.startsWith('http')
    ? currentMedia.logoPath
    : currentMedia.logoPath || currentMedia.tmdbId
      ? `/api/media/${currentMedia.id}/logo`
      : undefined;

  const isLogoFailed = Boolean(logoUrl && logoFailedMap[currentMedia.id]);

  const activeBannerUrl = currentMedia.backdropPath
    ? currentMedia.backdropPath.startsWith('http')
      ? currentMedia.backdropPath
      : `/api/media/${currentMedia.id}/backdrop`
    : currentMedia.posterPath?.startsWith('http')
      ? currentMedia.posterPath
      : `/api/media/${currentMedia.id}/poster`;

  // Metadata badges (only existing values from media/episode)
  const metaBadges: { label: string; highlight?: boolean; accent?: 'rating' }[] = [];
  metaBadges.push({ label: currentMedia.kind === 'series' ? 'Série' : 'Filme' });

  if (currentMedia.year) {
    metaBadges.push({ label: String(currentMedia.year) });
  }

  if (currentMedia.kind === 'series') {
    metaBadges.push({
      label: `${currentMedia.totalSeasons} Temporada${currentMedia.totalSeasons > 1 ? 's' : ''}`,
    });
  } else if (targetEpisode?.durationSeconds) {
    metaBadges.push({ label: formatDurationLabel(targetEpisode.durationSeconds) });
  }

  if (currentMedia.rating) {
    metaBadges.push({ label: `★ ${currentMedia.rating.toFixed(1)}`, accent: 'rating' });
  }

  if (targetEpisode?.resolution) {
    metaBadges.push({ label: targetEpisode.resolution, highlight: true });
  }

  if (currentMedia.genres && currentMedia.genres.length > 0) {
    for (const genre of currentMedia.genres.slice(0, 2)) {
      metaBadges.push({ label: genre });
    }
  }

  const overviewText =
    currentMedia.overview ||
    targetEpisode?.overview ||
    (currentMedia.kind === 'series'
      ? 'Assista a todos os episódios no seu servidor local offline com áudio original e suporte a legendas.'
      : 'Filme disponível para reprodução imediata na sua biblioteca local com qualidade de alta definição.');

  const titleWords = currentMedia.title.split(/\s+/).filter(Boolean);

  return (
    <div
      ref={wrapperRef}
      className="relative w-full pt-16 sm:pt-20 pb-3 px-4 sm:px-6 lg:px-8 select-none"
      onMouseEnter={() => setIsHovered(true)}
      onPointerMove={handlePointerMove}
      onMouseLeave={handlePointerLeave}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Fluid Ambient Glow (ONE single blurred aura bleeding from active backdrop into page edges) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-6 -top-12 -bottom-24 z-0 overflow-hidden [mask-image:radial-gradient(ellipse_78%_72%_at_52%_44%,#000_25%,transparent_78%)]"
      >
        <AnimatePresence mode="sync">
          <motion.div
            key={`ambient-${currentMedia.id}`}
            initial={prefersReduced ? false : { opacity: 0, scale: 1.06 }}
            animate={{ opacity: 0.48, scale: 1.12 }}
            exit={prefersReduced ? { opacity: 0, transition: { duration: 0.01 } } : { opacity: 0 }}
            transition={prefersReduced ? { duration: 0.01 } : { duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0"
          >
            <img
              src={activeBannerUrl}
              alt=""
              className="w-full h-full object-cover blur-[64px] saturate-150 brightness-90"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
          </motion.div>
        </AnimatePresence>
      </div>

      <div
        ref={cardFrameRef}
        className="relative z-10 mx-auto w-full min-h-[370px] sm:min-h-[420px] sm:h-[44vw] lg:h-[42vw] max-h-[76vh] rounded-2xl overflow-hidden bg-[#111111] border border-white/10 shadow-2xl group"
      >
        {/* Depth Carousel Backdrop Layers + Slow Ken Burns & Mouse/Scroll Parallax */}
        <motion.div
          style={prefersReduced ? undefined : { x: bgParallaxX, y: bgParallaxY }}
          className="absolute -inset-3 pointer-events-none"
        >
          {mediaList.map((item, idx) => {
            const isActive = idx === safeIndex;
            const bannerUrl = item.backdropPath
              ? item.backdropPath.startsWith('http')
                ? item.backdropPath
                : `/api/media/${item.id}/backdrop`
              : item.posterPath?.startsWith('http')
                ? item.posterPath
                : `/api/media/${item.id}/poster`;

            return (
              <div
                key={item.id}
                className={`absolute inset-0 ${
                  prefersReduced ? '' : 'transition-[opacity,transform,filter] duration-700 ease-out'
                } ${
                  isActive
                    ? 'opacity-90 scale-100 blur-0 z-0'
                    : `opacity-0 ${prefersReduced ? 'scale-100 blur-0' : 'scale-[1.06] blur-[6px]'} -z-10`
                }`}
              >
                <img
                  key={isActive ? `kb-${item.id}-${safeIndex}` : `idle-${item.id}`}
                  src={bannerUrl}
                  alt={item.title}
                  className={`w-full h-full object-cover object-center ${
                    isActive && !prefersReduced
                      ? `cine-ken-burns ${isHovered ? 'cine-ken-burns-paused' : ''}`
                      : ''
                  }`}
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
              </div>
            );
          })}
        </motion.div>

        {/* Measured cinema contrast vignette & scrims */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_72%_35%,transparent_32%,rgba(14,14,16,0.68)_100%)] z-[1] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-[#141414]/65 via-35% to-transparent z-[1] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#141414]/95 via-[#141414]/55 to-transparent w-full md:w-[72%] z-[1] pointer-events-none" />

        {/* Billboard Hero Content with subtle counter-parallax */}
        <motion.div
          key={`content-${currentMedia.id}`}
          style={prefersReduced ? undefined : { x: contentParallaxX, y: contentParallaxY }}
          className="cine-hero-content-enter relative h-full w-full px-5 pt-14 pb-12 sm:px-8 sm:pb-12 lg:px-10 lg:pb-14 flex flex-col justify-end z-10"
        >
          {/* Word-by-word blur headline or Official Transparent Logo blur settle */}
          {logoUrl && !isLogoFailed ? (
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, filter: 'blur(8px)', y: 8, scale: 0.985 }}
              animate={{ opacity: 1, filter: 'blur(0px)', y: 0, scale: 1 }}
              transition={prefersReduced ? { duration: 0.01 } : { duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
              className="mb-3 max-w-[14rem] sm:max-w-sm md:max-w-md lg:max-w-lg"
            >
              <img
                src={logoUrl}
                alt={currentMedia.title}
                className="max-h-16 sm:max-h-28 lg:max-h-36 w-auto object-contain object-left drop-shadow-[0_4px_16px_rgba(0,0,0,0.95)]"
                onError={() =>
                  setLogoFailedMap((prev) => ({ ...prev, [currentMedia.id]: true }))
                }
              />
            </motion.div>
          ) : (
            <h1
              id="hero-media-title"
              className="text-[clamp(1.65rem,4vw,3.5rem)] font-black text-white tracking-tight leading-[1.08] drop-shadow-2xl mb-3 max-w-3xl line-clamp-2"
            >
              {prefersReduced
                ? currentMedia.title
                : titleWords.map((word, wIdx) => (
                    <motion.span
                      key={`${currentMedia.id}-word-${wIdx}`}
                      initial={{ opacity: 0, filter: 'blur(8px)', y: 10 }}
                      animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
                      transition={{
                        duration: 0.42,
                        delay: Math.min(wIdx * 0.045, 0.32),
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className="inline-block mr-[0.26em] last:mr-0"
                    >
                      {word}
                    </motion.span>
                  ))}
            </h1>
          )}

          {/* Unified Metadata Badges */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-3 tabular-nums">
            {metaBadges.map((badge, idx) => (
              <span
                key={`${badge.label}-${idx}`}
                className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] sm:text-xs font-semibold leading-tight shadow-sm ${
                  badge.accent === 'rating'
                    ? 'bg-black/65 border-emerald-500/40 text-emerald-300'
                    : badge.highlight
                    ? 'bg-black/65 border-white/25 text-white'
                    : 'bg-black/55 border-white/15 text-neutral-100'
                }`}
              >
                {badge.label}
              </span>
            ))}
          </div>

          {/* Episode Info if Series / Continue Watching */}
          {targetEpisode && isContinue && (
            <div className="text-xs sm:text-sm text-neutral-200 font-medium mb-2 flex items-center flex-wrap gap-2 tabular-nums">
              <span className="text-red-400 font-bold">
                {currentMedia.kind === 'series'
                  ? `T${targetEpisode.seasonNumber}:E${targetEpisode.episodeNumber} - ${targetEpisode.title}`
                  : targetEpisode.title}
              </span>
              <span className="text-neutral-300 text-xs">
                (Parou em {formatTime(targetEpisode.progressSeconds)})
              </span>
            </div>
          )}

          {/* Progress Bar if partially watched */}
          {targetEpisode &&
            targetEpisode.durationSeconds > 0 &&
            targetEpisode.progressSeconds > 0 &&
            isContinue && (
              <div className="w-60 max-w-full bg-black/75 border border-white/10 rounded-full h-1.5 mb-3 overflow-hidden">
                <div
                  className="cine-progress-bar bg-[#E50914] h-full"
                  style={{
                    width: `${Math.min(
                      100,
                      (targetEpisode.progressSeconds / targetEpisode.durationSeconds) * 100
                    )}%`,
                  }}
                />
              </div>
            )}

          {/* Synopsis / Description */}
          <p className="text-xs sm:text-sm lg:text-base text-neutral-200 line-clamp-2 max-w-2xl font-normal leading-relaxed mb-4 drop-shadow">
            {overviewText}
          </p>

          {/* Action Buttons: Magnetic Primary CTA (#E50914) + Specular Liquid Glass Secondary */}
          <div className="flex items-center gap-3 pr-24 sm:pr-0">
            {targetEpisode && (
              <MagneticWrap strength={5}>
                <button
                  id="hero-play-button"
                  onClick={() => onPlayEpisode(currentMedia, targetEpisode!)}
                  className="cine-btn-primary group/play min-h-[44px] flex items-center gap-2 px-5 py-2.5 text-sm sm:px-7 sm:py-3 sm:text-base rounded-lg bg-[#E50914] hover:bg-[#c90812] text-white font-bold transition-colors shadow-xl shadow-red-950/50 active:scale-95 shrink-0 whitespace-nowrap cursor-pointer z-10"
                >
                  <Play className="cine-icon-play w-5 h-5 fill-white shrink-0 transition-transform" />
                  <span>{isContinue ? 'Continuar Assistindo' : 'Assistir'}</span>
                </button>
              </MagneticWrap>
            )}

            <MagneticWrap strength={4}>
              <button
                id="hero-info-button"
                onClick={() => {
                  const r = cardFrameRef.current?.getBoundingClientRect();
                  onOpenDetails(
                    currentMedia,
                    r ? { left: r.left, top: r.top, width: r.width, height: r.height } : undefined
                  );
                }}
                onPointerMove={handleSpecularPointerMove}
                aria-label="Mais Informações"
                title="Mais Informações"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center sm:gap-2 px-0 sm:px-6 py-2.5 sm:py-3 text-sm sm:text-base rounded-lg cine-glass-player cine-glass-specular hover:bg-white/25 border text-white font-semibold transition-all shadow-lg active:scale-95 shrink-0 whitespace-nowrap cursor-pointer z-10"
              >
                <Info className="cine-icon-hover w-5 h-5 shrink-0 relative z-[1]" />
                <span className="hidden sm:inline relative z-[1]">Mais Informações</span>
              </button>
            </MagneticWrap>
          </div>
        </motion.div>

        {/* Carousel Navigation Arrows (Desktop) */}
        {mediaList.length > 1 && (
          <>
            <button
              onClick={handlePrev}
              onPointerMove={handleSpecularPointerMove}
              aria-label="Item anterior do carrossel"
              className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 z-30 p-2 rounded-full cine-glass-player cine-glass-specular hover:bg-black/80 text-white/90 hover:text-white border transition-opacity active:scale-95 shadow-xl opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 hidden sm:flex items-center justify-center cursor-pointer min-w-[44px] min-h-[44px]"
            >
              <ChevronLeft className="w-6 h-6 relative z-[1]" />
            </button>
            <button
              onClick={handleNext}
              onPointerMove={handleSpecularPointerMove}
              aria-label="Próximo item do carrossel"
              className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 z-30 p-2 rounded-full cine-glass-player cine-glass-specular hover:bg-black/80 text-white/90 hover:text-white border transition-opacity active:scale-95 shadow-xl opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 hidden sm:flex items-center justify-center cursor-pointer min-w-[44px] min-h-[44px]"
            >
              <ChevronRight className="w-6 h-6 relative z-[1]" />
            </button>
          </>
        )}

        {/* Carousel Slide Indicators: Real-time timed progress bar on active slide */}
        {mediaList.length > 1 && (
          <div className="absolute bottom-3.5 right-4 sm:bottom-6 sm:right-8 z-30 flex items-center gap-1.5">
            {mediaList.map((item, idx) => {
              const isActive = idx === safeIndex;
              return (
                <button
                  key={`indicator-${item.id}-${idx}`}
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`Slide ${idx + 1} de ${mediaList.length}: ${item.title}`}
                  aria-current={isActive ? 'true' : undefined}
                  className="group/ind min-h-[32px] px-0.5 flex items-center cursor-pointer"
                >
                  {isActive ? (
                    <div className="relative h-1.5 w-9 sm:w-12 rounded-full bg-white/30 overflow-hidden shadow-[0_0_10px_rgba(255,255,255,0.25)]">
                      {prefersReduced ? (
                        <div className="h-full w-full bg-white rounded-full" />
                      ) : (
                        <motion.div
                          key={`progress-${item.id}-${safeIndex}-${isHovered ? 'paused' : 'run'}`}
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: isHovered ? 0.35 : 1 }}
                          transition={{
                            duration: isHovered ? 0.25 : SLIDE_DURATION_MS / 1000,
                            ease: 'linear',
                          }}
                          style={{ transformOrigin: 'left center' }}
                          className="h-full w-full bg-[#E50914] rounded-full"
                        />
                      )}
                    </div>
                  ) : (
                    <div className="h-1.5 w-2.5 sm:w-3.5 rounded-full bg-white/40 hover:bg-white/75 transition-all duration-300" />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
