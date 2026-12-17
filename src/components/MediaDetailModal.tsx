import React, { useState, useEffect } from 'react';
import {
  X,
  Play,
  ChevronDown,
  RotateCw,
  FolderSync,
  Trash2,
  CheckCircle2,
  Circle,
  Folder,
  Subtitles,
  Volume2,
  Image as ImageIcon,
  Check,
  Loader2,
  Upload,
  Search,
  Download,
  Star,
  Radio,
  Film,
  Tv,
  Sparkles,
  Network,
} from 'lucide-react';
import { MediaItem, Episode, OnlineSubtitleOption, Season, TorrentStatus } from '../types';
import { formatTime, formatBytes } from '../utils';
import { TorrentHealthBadge } from './TorrentHealthBadge';
import { ModalMotionBackdrop, ModalMotionPanel, CardOriginRect, MagneticWrap, handleSpecularPointerMove } from './MotionPrimitives';

interface MediaDetailModalProps {
  media: MediaItem;
  originRect?: CardOriginRect | null;
  onClose: () => void;
  onPlayEpisode: (media: MediaItem, episode: Episode) => void;
  onToggleWatched: (mediaId: string, episodeId: string, watched?: boolean) => void;
  onRescan: (mediaId: string) => Promise<void>;
  onOpenRelocate: (media: MediaItem) => void;
  onDeleteMedia: (mediaId: string) => void;
  onUpdateBanner?: (mediaId: string, bannerUrl: string) => Promise<boolean>;
  onUpdatePoster?: (mediaId: string, posterUrl: string) => Promise<boolean>;
  onUpdateKind?: (mediaId: string, kind: 'movie' | 'series') => Promise<void>;
  onRefreshMetadata?: (mediaId: string, query?: string, tmdbId?: number) => Promise<{ success: boolean; error?: string }>;
  onImportSubtitle: (mediaId: string, episodeId: string, file: File) => Promise<void>;
  onRemoveImportedSubtitle: (mediaId: string, episodeId: string, trackIndex: number) => Promise<void>;
  onSearchOnlineSubtitles: (mediaId: string, episodeId: string) => Promise<OnlineSubtitleOption[]>;
  onDownloadOnlineSubtitle: (mediaId: string, episodeId: string, option: OnlineSubtitleOption) => Promise<void>;
  onOpenTmdbModal?: () => void;
}

export const MediaDetailModal: React.FC<MediaDetailModalProps> = ({
  media,
  originRect,
  onClose,
  onPlayEpisode,
  onToggleWatched,
  onRescan,
  onOpenRelocate,
  onDeleteMedia,
  onUpdateBanner,
  onUpdatePoster,
  onUpdateKind,
  onRefreshMetadata,
  onImportSubtitle,
  onRemoveImportedSubtitle,
  onSearchOnlineSubtitles,
  onDownloadOnlineSubtitle,
  onOpenTmdbModal,
}) => {
  const [selectedSeasonNumber, setSelectedSeasonNumber] = useState<number>(
    media.seasons[0]?.seasonNumber || 1
  );
  const [isRescanning, setIsRescanning] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showBannerInput, setShowBannerInput] = useState(false);
  const [bannerUrlInput, setBannerUrlInput] = useState(media.backdropPath || '');
  const [isSavingBanner, setIsSavingBanner] = useState(false);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  // Poster URL State
  const [showPosterInput, setShowPosterInput] = useState(false);
  const [posterUrlInput, setPosterUrlInput] = useState(media.posterPath || '');
  const [isSavingPoster, setIsSavingPoster] = useState(false);
  const [posterMessage, setPosterMessage] = useState<string | null>(null);

  // TMDb Search State
  const [showTmdbSearch, setShowTmdbSearch] = useState(false);
  const [tmdbSearchQuery, setTmdbSearchQuery] = useState(media.title || '');
  const [isFetchingTmdb, setIsFetchingTmdb] = useState(false);
  const [tmdbSearchMessage, setTmdbSearchMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const [tmdbSearchResults, setTmdbSearchResults] = useState<Array<{
    id: number;
    title?: string;
    name?: string;
    release_date?: string;
    first_air_date?: string;
    poster_path?: string | null;
    overview?: string;
    vote_average?: number;
    media_type?: string;
  }>>([]);
  const [isSearchingCandidates, setIsSearchingCandidates] = useState(false);
  const [importingSubtitleEpisodeId, setImportingSubtitleEpisodeId] = useState<string | null>(null);
  const [removingSubtitleKey, setRemovingSubtitleKey] = useState<string | null>(null);
  const [subtitleMessage, setSubtitleMessage] = useState<{ episodeId: string; text: string; error?: boolean } | null>(null);
  const [onlineSubtitleOptions, setOnlineSubtitleOptions] = useState<Record<string, OnlineSubtitleOption[]>>({});
  const [searchingOnlineEpisodeId, setSearchingOnlineEpisodeId] = useState<string | null>(null);
  const [downloadingOnlineFileId, setDownloadingOnlineFileId] = useState<number | null>(null);
  const [logoFailed, setLogoFailed] = useState(false);
  const [torrentStatus, setTorrentStatus] = useState<TorrentStatus | null>(null);

  useEffect(() => {
    setBannerUrlInput(media.backdropPath || '');
    setPosterUrlInput(media.posterPath || '');
    setTmdbSearchQuery(media.title || '');
    setLogoFailed(false);
    setTorrentStatus(null);

    if (media.isTorrent && media.infoHash) {
      fetch(`/api/torrent/status/${media.infoHash}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data) setTorrentStatus(data);
        })
        .catch(() => {});
    }
  }, [media.id, media.backdropPath, media.posterPath, media.logoPath, media.title, media.isTorrent, media.infoHash]);

  const logoUrl = media.logoPath?.startsWith('http')
    ? media.logoPath
    : (media.logoPath || media.tmdbId ? `/api/media/${media.id}/logo` : undefined);

  const selectedSeason: Season | undefined =
    media.seasons.find((s) => s.seasonNumber === selectedSeasonNumber) || media.seasons[0];

  const handleRescan = async () => {
    setIsRescanning(true);
    try {
      await onRescan(media.id);
    } finally {
      setIsRescanning(false);
    }
  };

  const handleSubtitleFileChange = async (episodeId: string, file?: File) => {
    if (!file) return;
    setImportingSubtitleEpisodeId(episodeId);
    setSubtitleMessage(null);
    try {
      await onImportSubtitle(media.id, episodeId, file);
      setSubtitleMessage({ episodeId, text: 'Legenda importada.' });
    } catch (error) {
      setSubtitleMessage({
        episodeId,
        text: error instanceof Error ? error.message : 'Não foi possível importar a legenda.',
        error: true,
      });
    } finally {
      setImportingSubtitleEpisodeId(null);
    }
  };

  const handleRemoveImportedSubtitle = async (episodeId: string, trackIndex: number) => {
    const key = `${episodeId}-${trackIndex}`;
    setRemovingSubtitleKey(key);
    setSubtitleMessage(null);
    try {
      await onRemoveImportedSubtitle(media.id, episodeId, trackIndex);
      setSubtitleMessage({ episodeId, text: 'Legenda removida.' });
    } catch (error) {
      setSubtitleMessage({
        episodeId,
        text: error instanceof Error ? error.message : 'Não foi possível remover a legenda.',
        error: true,
      });
    } finally {
      setRemovingSubtitleKey(null);
    }
  };

  const handleSearchOnline = async (episodeId: string) => {
    setSearchingOnlineEpisodeId(episodeId);
    setSubtitleMessage(null);
    try {
      const options = await onSearchOnlineSubtitles(media.id, episodeId);
      setOnlineSubtitleOptions((current) => ({ ...current, [episodeId]: options }));
      if (options.length === 0) {
        setSubtitleMessage({ episodeId, text: 'Nenhuma legenda encontrada para este episódio.', error: true });
      }
    } catch (error) {
      setSubtitleMessage({
        episodeId,
        text: error instanceof Error ? error.message : 'Não foi possível buscar legendas online.',
        error: true,
      });
    } finally {
      setSearchingOnlineEpisodeId(null);
    }
  };

  const handleDownloadOnline = async (episodeId: string, option: OnlineSubtitleOption) => {
    setDownloadingOnlineFileId(option.fileId);
    setSubtitleMessage(null);
    try {
      await onDownloadOnlineSubtitle(media.id, episodeId, option);
      setSubtitleMessage({ episodeId, text: 'Legenda online baixada e adicionada.' });
      setOnlineSubtitleOptions((current) => ({ ...current, [episodeId]: [] }));
    } catch (error) {
      setSubtitleMessage({
        episodeId,
        text: error instanceof Error ? error.message : 'Não foi possível baixar a legenda online.',
        error: true,
      });
    } finally {
      setDownloadingOnlineFileId(null);
    }
  };

  const handleSaveBanner = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!onUpdateBanner) return;

    setIsSavingBanner(true);
    setBannerMessage(null);
    try {
      const ok = await onUpdateBanner(media.id, bannerUrlInput.trim());
      if (ok) {
        setBannerMessage('Banner salvo com sucesso!');
        setTimeout(() => {
          setBannerMessage(null);
          setShowBannerInput(false);
        }, 1200);
      } else {
        setBannerMessage('Não foi possível salvar o banner.');
      }
    } catch {
      setBannerMessage('Erro ao atualizar banner.');
    } finally {
      setIsSavingBanner(false);
    }
  };

  const handleRemoveBanner = async () => {
    if (!onUpdateBanner) return;
    setIsSavingBanner(true);
    setBannerMessage(null);
    try {
      const ok = await onUpdateBanner(media.id, '');
      if (ok) {
        setBannerUrlInput('');
        setBannerMessage('Banner removido!');
        setTimeout(() => {
          setBannerMessage(null);
          setShowBannerInput(false);
        }, 1200);
      }
    } finally {
      setIsSavingBanner(false);
    }
  };

  const handleSavePoster = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdatePoster) return;
    setIsSavingPoster(true);
    setPosterMessage(null);
    try {
      const ok = await onUpdatePoster(media.id, posterUrlInput.trim());
      if (ok) {
        setPosterMessage('Capa atualizada com sucesso!');
        setTimeout(() => {
          setPosterMessage(null);
          setShowPosterInput(false);
        }, 1200);
      } else {
        setPosterMessage('Não foi possível atualizar a capa.');
      }
    } catch {
      setPosterMessage('Erro ao atualizar capa.');
    } finally {
      setIsSavingPoster(false);
    }
  };

  const handleRemovePoster = async () => {
    if (!onUpdatePoster) return;
    setIsSavingPoster(true);
    setPosterMessage(null);
    try {
      const ok = await onUpdatePoster(media.id, '');
      if (ok) {
        setPosterUrlInput('');
        setPosterMessage('Capa removida!');
        setTimeout(() => {
          setPosterMessage(null);
          setShowPosterInput(false);
        }, 1200);
      }
    } finally {
      setIsSavingPoster(false);
    }
  };

  const handleTriggerTmdbSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!onRefreshMetadata) return;
    setIsFetchingTmdb(true);
    setTmdbSearchMessage(null);
    try {
      const res = await onRefreshMetadata(media.id, tmdbSearchQuery.trim());
      if (res.success) {
        setTmdbSearchMessage({ text: 'Metadados e capa atualizados com sucesso pelo TMDb!' });
        setTimeout(() => {
          setTmdbSearchMessage(null);
          setShowTmdbSearch(false);
        }, 1600);
      } else {
        setTmdbSearchMessage({ text: res.error || 'Não foi possível encontrar este título no TMDb.', error: true });
        // Automatically search candidates to help the user choose
        handleSearchCandidates(tmdbSearchQuery.trim());
      }
    } catch (err: any) {
      setTmdbSearchMessage({ text: err?.message || 'Erro ao conectar ao TMDb.', error: true });
    } finally {
      setIsFetchingTmdb(false);
    }
  };

  const handleSearchCandidates = async (queryToSearch: string) => {
    const q = queryToSearch.trim();
    if (!q) return;
    setIsSearchingCandidates(true);
    try {
      const res = await fetch(`/api/system/tmdb/search?query=${encodeURIComponent(q)}&kind=${media.kind}`);
      const data = await res.json();
      if (data.results && Array.isArray(data.results)) {
        setTmdbSearchResults(data.results.slice(0, 8));
        if (data.results.length === 0) {
          setTmdbSearchMessage({ text: `Nenhum resultado encontrado no TMDb para "${q}". Tente digitar o título oficial em português ou inglês.`, error: true });
        }
      }
    } catch {
      // ignore
    } finally {
      setIsSearchingCandidates(false);
    }
  };

  const handleApplyCandidate = async (tmdbId: number) => {
    if (!onRefreshMetadata) return;
    setIsFetchingTmdb(true);
    setTmdbSearchMessage(null);
    try {
      const res = await onRefreshMetadata(media.id, undefined, tmdbId);
      if (res.success) {
        setTmdbSearchMessage({ text: 'Título e capa aplicados com sucesso!' });
        setTmdbSearchResults([]);
        setTimeout(() => {
          setTmdbSearchMessage(null);
          setShowTmdbSearch(false);
        }, 1600);
      } else {
        setTmdbSearchMessage({ text: res.error || 'Erro ao aplicar metadados do TMDb.', error: true });
      }
    } catch (err: any) {
      setTmdbSearchMessage({ text: err?.message || 'Erro ao aplicar título.', error: true });
    } finally {
      setIsFetchingTmdb(false);
    }
  };

  const bannerUrl = media.backdropPath
    ? (media.backdropPath.startsWith('http') ? media.backdropPath : `/api/media/${media.id}/backdrop`)
    : (media.posterPath?.startsWith('http') ? media.posterPath : `/api/media/${media.id}/poster`);

  return (
    <ModalMotionBackdrop
      id="media-detail-modal-backdrop"
      className="fixed inset-0 z-50 overflow-y-auto bg-black/85 backdrop-blur-md flex justify-center p-2.5 sm:p-4 md:p-6"
      onClick={onClose}
    >
      {/* Contained Ambient Glow behind the detail modal */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden [mask-image:radial-gradient(ellipse_62%_56%_at_50%_40%,#000_20%,transparent_75%)]"
      >
        <img
          src={bannerUrl}
          alt=""
          className="w-full h-full object-cover blur-[64px] saturate-150 opacity-30 scale-110"
          onError={(e) => {
            (e.target as HTMLElement).style.display = 'none';
          }}
        />
      </div>

      <ModalMotionPanel
        id="media-detail-modal"
        originRect={originRect}
        className="relative z-10 w-full max-w-5xl cine-glass-modal rounded-2xl overflow-hidden border my-auto text-neutral-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          onPointerMove={handleSpecularPointerMove}
          aria-label="Fechar"
          className="absolute top-3.5 right-3.5 z-30 min-w-[40px] min-h-[40px] rounded-full cine-glass-player cine-glass-specular hover:bg-neutral-800 text-white flex items-center justify-center transition-colors border cursor-pointer"
        >
          <X className="w-5 h-5 relative z-[1]" />
        </button>

        {/* Modal Header Banner */}
        <div className="relative min-h-[21rem] sm:min-h-[24rem] w-full overflow-hidden bg-black flex flex-col justify-end pt-14 sm:pt-16 pb-6 px-4 sm:px-8">
          <div className="pointer-events-none absolute inset-0">
            <img
              src={bannerUrl}
              alt={media.title}
              className="w-full h-full object-cover object-[center_35%]"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_75%_30%,transparent_30%,rgba(18,18,20,0.72)_100%)]" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#161618] via-[#161618]/75 via-30% to-black/20" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#161618]/92 via-[#161618]/45 to-transparent" />
          </div>

          {/* Title & Quick Info */}
          <div className="relative z-10 flex flex-col items-start gap-4">
            <div className="w-full">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs font-semibold mb-2.5 text-neutral-200 tabular-nums">
                {onUpdateKind ? (
                  <button
                    type="button"
                    onClick={() => onUpdateKind(media.id, media.kind === 'series' ? 'movie' : 'series')}
                    className="bg-[#E50914] hover:bg-[#b80710] text-white min-h-[30px] px-2.5 py-1 rounded-md font-bold text-[11px] tracking-tight transition flex items-center gap-1.5 cursor-pointer shadow-md active:scale-95"
                    title={`Mídia atualmente como ${media.kind === 'series' ? 'Série' : 'Filme'}. Clique para alterar para ${media.kind === 'series' ? 'Filme' : 'Série'}.`}
                  >
                    {media.kind === 'series' ? <Tv className="w-3.5 h-3.5 text-amber-300" /> : <Film className="w-3.5 h-3.5 text-sky-300" />}
                    <span>{media.kind === 'series' ? 'SÉRIE' : 'FILME'}</span>
                    <span className="text-[10px] font-medium text-white/90 bg-black/30 px-1.5 py-0.5 rounded">Alterar</span>
                  </button>
                ) : (
                  <span className="bg-[#E50914] text-white px-2.5 py-1 rounded-md font-bold text-[11px] tracking-tight">
                    {media.kind === 'series' ? 'SÉRIE' : 'FILME'}
                  </span>
                )}
                {media.isTorrent && (
                  <>
                    <span className="bg-red-950/90 text-red-200 border border-red-700/60 text-[11px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1">
                      <Radio className="w-3 h-3 text-red-400" />
                      MAGNET
                    </span>
                    <TorrentHealthBadge
                      peers={torrentStatus?.peers}
                      downloadSpeed={torrentStatus?.downloadSpeed}
                      state={torrentStatus?.state}
                      health={torrentStatus?.health}
                      compact
                    />
                  </>
                )}
                {media.kind === 'series' ? (
                  <>
                    <span className="text-neutral-400">·</span>
                    <span>{media.totalEpisodes} Episódio{media.totalEpisodes > 1 ? 's' : ''}</span>
                    {media.totalSeasons > 0 && (
                      <>
                        <span className="text-neutral-400">·</span>
                        <span>{media.totalSeasons} Temporada{media.totalSeasons > 1 ? 's' : ''}</span>
                      </>
                    )}
                  </>
                ) : (
                  <>
                    <span className="text-neutral-400">·</span>
                    <span>Filme</span>
                    {selectedSeason?.episodes[0]?.durationSeconds ? (
                      <>
                        <span className="text-neutral-400">·</span>
                        <span>{formatTime(selectedSeason.episodes[0].durationSeconds)}</span>
                      </>
                    ) : null}
                  </>
                )}
                {media.nodeName && media.nodeId && media.nodeId !== 'local' && (
                  <>
                    <span className="text-neutral-400">·</span>
                    <span className="text-purple-300 flex items-center gap-1 font-medium">
                      <Network className="w-3.5 h-3.5" />
                      <span>{media.nodeName}</span>
                    </span>
                  </>
                )}
              </div>
              {logoUrl && !logoFailed ? (
                <div className="mb-2.5 max-w-xs sm:max-w-md">
                  <img
                    src={logoUrl}
                    alt={media.title}
                    className="max-h-16 sm:max-h-24 w-auto object-contain object-left drop-shadow-[0_4px_16px_rgba(0,0,0,0.95)]"
                    onError={() => setLogoFailed(true)}
                  />
                </div>
              ) : (
                <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold text-white drop-shadow-md leading-tight">
                  {media.title}
                </h1>
              )}
              {(media.year || media.rating !== undefined || media.genres?.length) && (
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs text-neutral-100 tabular-nums">
                  {media.year && (
                    <span className="inline-flex items-center rounded-md bg-black/55 border border-white/15 px-2 py-0.5 font-semibold">
                      {media.year}
                    </span>
                  )}
                  {media.rating !== undefined && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-black/65 border border-emerald-500/40 px-2 py-0.5 text-emerald-300 font-semibold">
                      <Star className="h-3.5 w-3.5 fill-current" />
                      {media.rating.toFixed(1)}
                    </span>
                  )}
                  {media.genres?.slice(0, 4).map((genre) => (
                    <span key={genre} className="inline-flex items-center rounded-md bg-black/55 border border-white/15 px-2 py-0.5 text-neutral-200 font-medium">
                      {genre}
                    </span>
                  ))}
                </div>
              )}
              {media.overview && (
                <p className="mt-2.5 max-w-2xl text-xs sm:text-sm leading-relaxed text-neutral-200 line-clamp-3">
                  {media.overview}
                </p>
              )}
            </div>

            {/* Main Play Button matching Hero hierarchy (magnetic + hover icon animation) */}
            {selectedSeason?.episodes[0] && (
              <MagneticWrap strength={5}>
                <button
                  type="button"
                  onClick={() => onPlayEpisode(media, selectedSeason.episodes[0])}
                  className="cine-btn-primary shrink-0 min-h-[44px] flex items-center space-x-2 px-6 py-2.5 rounded-lg bg-[#E50914] hover:bg-[#c90812] text-white font-bold transition-colors shadow-xl shadow-red-950/50 active:scale-95 cursor-pointer"
                >
                  <Play className="cine-icon-play w-5 h-5 fill-white shrink-0" />
                  <span>{media.kind === 'movie' ? 'Assistir Filme' : 'Reproduzir'}</span>
                </button>
              </MagneticWrap>
            )}
          </div>
        </div>

        <details className="group border-y border-white/10 bg-[#141414]/60">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 sm:px-8 min-h-[48px] py-3 text-sm font-semibold text-neutral-200 transition-colors hover:bg-white/5 hover:text-white [&::-webkit-details-marker]:hidden">
            <span>Ferramentas da biblioteca</span>
            <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" />
          </summary>
          <div className="border-t border-white/10">
        {/* Action & Path Bar */}
        <div className="px-4 sm:px-8 py-3.5 bg-[#111111]/80 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Path info */}
          <div className="flex items-center space-x-2 text-neutral-300 max-w-md truncate">
            {media.isTorrent ? (
              <>
                <Radio className="w-4 h-4 shrink-0 text-red-500" />
                <span className="font-mono truncate text-neutral-200" title={media.magnetUri || media.folderPath}>
                  {media.infoHash ? `Hash: ${media.infoHash}` : media.folderPath}
                </span>
              </>
            ) : (
              <>
                <Folder className="w-4 h-4 shrink-0 text-amber-400" />
                <span className="font-mono truncate" title={media.folderPath}>
                  {media.folderPath}
                </span>
              </>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {onRefreshMetadata && (
              <button
                type="button"
                id="detail-refresh-tmdb-btn"
                onClick={() => setShowTmdbSearch(!showTmdbSearch)}
                className={`min-h-[36px] flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-medium transition-colors border cursor-pointer ${
                  showTmdbSearch
                    ? 'bg-purple-950/80 border-purple-500/70 text-purple-100'
                    : 'bg-[#202020] hover:bg-neutral-700 text-neutral-100 border-white/10'
                }`}
                title="Buscar capa, sinopse e detalhes oficiais no TMDb"
              >
                <Sparkles className="w-3.5 h-3.5 text-pink-400" />
                <span>Buscar no TMDb</span>
              </button>
            )}

            {onUpdatePoster && (
              <button
                type="button"
                id="detail-edit-poster-btn"
                onClick={() => setShowPosterInput(!showPosterInput)}
                className={`min-h-[36px] flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-medium transition-colors border cursor-pointer ${
                  showPosterInput
                    ? 'bg-pink-950/70 border-pink-600/70 text-pink-200'
                    : 'bg-[#202020] hover:bg-neutral-700 text-neutral-100 border-white/10'
                }`}
                title="Adicionar ou alterar imagem da capa (poster) através de URL"
              >
                <Film className="w-3.5 h-3.5 text-amber-400" />
                <span>Capa (URL)</span>
              </button>
            )}

            {onUpdateBanner && (
              <button
                type="button"
                id="detail-edit-banner-action-btn"
                onClick={() => setShowBannerInput(!showBannerInput)}
                className={`min-h-[36px] flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-medium transition-colors border cursor-pointer ${
                  showBannerInput
                    ? 'bg-pink-950/70 border-pink-600/70 text-pink-200'
                    : 'bg-[#202020] hover:bg-neutral-700 text-neutral-100 border-white/10'
                }`}
                title="Adicionar ou alterar imagem do banner através de URL"
              >
                <ImageIcon className="w-3.5 h-3.5 text-pink-400" />
                <span>Banner (URL)</span>
              </button>
            )}

            {onUpdateKind && (
              <button
                type="button"
                onClick={() => onUpdateKind(media.id, media.kind === 'series' ? 'movie' : 'series')}
                className="min-h-[36px] flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-medium transition-colors bg-[#202020] hover:bg-neutral-700 text-neutral-100 border border-white/10 cursor-pointer"
                title={media.kind === 'series' ? 'Alterar classificação desta mídia para Filme' : 'Alterar classificação desta mídia para Série'}
              >
                {media.kind === 'series' ? (
                  <>
                    <Film className="w-3.5 h-3.5 text-sky-400" />
                    <span>Mudar para Filme</span>
                  </>
                ) : (
                  <>
                    <Tv className="w-3.5 h-3.5 text-amber-400" />
                    <span>Mudar para Série</span>
                  </>
                )}
              </button>
            )}

            {!media.isTorrent && (
              <button
                type="button"
                onClick={() => onOpenRelocate(media)}
                className="min-h-[36px] flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-[#202020] hover:bg-neutral-700 text-neutral-100 font-medium transition-colors border border-white/10 cursor-pointer"
                title="Mudar pasta (caso a letra do drive do pendrive mude)"
              >
                <FolderSync className="w-3.5 h-3.5 text-blue-400" />
                <span>Relocalizar</span>
              </button>
            )}

            {!media.isTorrent && (
              <button
                type="button"
                onClick={handleRescan}
                disabled={isRescanning}
                className="min-h-[36px] flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-[#202020] hover:bg-neutral-700 text-neutral-100 font-medium transition-colors border border-white/10 disabled:opacity-50 cursor-pointer"
                title="Escanear pasta novamente para novos episódios"
              >
                <RotateCw className={`w-3.5 h-3.5 text-emerald-400 ${isRescanning ? 'animate-spin' : ''}`} />
                <span>{isRescanning ? 'Escaneando...' : 'Re-escanear'}</span>
              </button>
            )}

            {confirmDelete ? (
              <div className="flex items-center space-x-1.5">
                <button
                  type="button"
                  onClick={() => onDeleteMedia(media.id)}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-red-700 hover:bg-red-600 text-white font-bold text-xs cursor-pointer"
                >
                  Confirmar Remoção
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-neutral-700 hover:bg-neutral-600 text-white text-xs cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                aria-label="Remover da biblioteca"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg bg-[#202020] hover:bg-red-950/50 text-neutral-300 hover:text-red-400 transition-colors border border-white/10 cursor-pointer"
                title="Remover da biblioteca (não apaga os arquivos do PC)"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {media.cast && media.cast.length > 0 && (
          <div className="border-b border-white/10 bg-black/25 px-4 sm:px-8 py-3 text-xs text-neutral-300">
            <span className="font-semibold text-white">Elenco: </span>
            {media.cast.slice(0, 8).map((member, index) => (
              <React.Fragment key={member.id}>
                {index > 0 && ', '}
                <span className="text-neutral-300">{member.name}</span>
              </React.Fragment>
            ))}
          </div>
        )}

        {/* TMDb Search & Enriched Metadata Panel */}
        {showTmdbSearch && (
          <div className="p-4 sm:p-6 bg-[#141414] border-b border-white/10 animate-in fade-in duration-200">
            <div className="max-w-3xl mx-auto space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-white">
                  <Sparkles className="w-4 h-4 text-pink-400" />
                  <span>Buscar Capa e Metadados Oficiais no TMDb</span>
                  {onOpenTmdbModal && (
                    <button
                      type="button"
                      onClick={onOpenTmdbModal}
                      className="px-2.5 py-1 rounded-md bg-pink-950/60 hover:bg-pink-900/80 border border-pink-700/50 text-[11px] text-pink-200 font-medium transition-colors cursor-pointer"
                      title="Abrir tela de configuração de chave do TMDb"
                    >
                      Configurar Chave
                    </button>
                  )}
                </div>
                {tmdbSearchMessage && (
                  <span className={`text-xs font-semibold flex items-center space-x-1 ${
                    tmdbSearchMessage.error ? 'text-amber-300' : 'text-emerald-400'
                  }`}>
                    {!tmdbSearchMessage.error && <Check className="w-3.5 h-3.5" />}
                    <span>{tmdbSearchMessage.text}</span>
                  </span>
                )}
              </div>

              <form onSubmit={handleTriggerTmdbSearch} className="space-y-3">
                <div>
                  <label className="block text-xs text-neutral-300 mb-1.5 font-medium">
                    Nome do filme ou série a pesquisar no TMDb:
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 min-w-[220px]">
                      <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                      <input
                        id="tmdb-search-input"
                        type="text"
                        value={tmdbSearchQuery}
                        onChange={(e) => setTmdbSearchQuery(e.target.value)}
                        placeholder="Ex: Resident Evil, Breaking Bad, O Poderoso Chefão..."
                        className="w-full min-h-[40px] bg-[#111111] border border-white/15 focus:border-purple-500 rounded-lg pl-9 pr-3 py-2 text-base sm:text-xs text-white placeholder-neutral-500 font-sans outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isFetchingTmdb || !tmdbSearchQuery.trim()}
                      className="min-h-[40px] px-4 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 disabled:opacity-50 text-white text-xs font-semibold transition-all shadow shrink-0 flex items-center space-x-1.5 cursor-pointer"
                      title="Baixar capa e metadados automaticamente"
                    >
                      {isFetchingTmdb ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                      <span>{isFetchingTmdb ? 'Buscando...' : 'Buscar e Aplicar'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSearchCandidates(tmdbSearchQuery)}
                      disabled={isSearchingCandidates || !tmdbSearchQuery.trim()}
                      className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#202020] hover:bg-neutral-700 border border-white/10 disabled:opacity-50 text-neutral-100 text-xs font-medium transition-colors shrink-0 flex items-center space-x-1 cursor-pointer"
                      title="Ver lista de títulos encontrados no TMDb para escolher"
                    >
                      {isSearchingCandidates ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5 text-pink-400" />}
                      <span>Ver Resultados</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowTmdbSearch(false);
                        setTmdbSearchResults([]);
                      }}
                      className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#202020] hover:bg-neutral-700 border border-white/10 text-neutral-300 hover:text-white text-xs font-medium transition-colors cursor-pointer"
                    >
                      Fechar
                    </button>
                  </div>
                  <p className="text-[11px] text-neutral-400 mt-1.5">
                    Isso fará o download da capa oficial em alta definição, banner de fundo, sinopse em português, ano, gêneros e elenco do TMDb.
                  </p>
                </div>
              </form>

              {/* Candidate Results List */}
              {tmdbSearchResults.length > 0 && (
                <div className="pt-3 border-t border-white/10 space-y-2">
                  <div className="text-xs font-semibold text-neutral-200">
                    Selecione o título correto encontrado no catálogo:
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
                    {tmdbSearchResults.map((candidate) => {
                      const title = candidate.title || candidate.name || 'Sem título';
                      const date = candidate.release_date || candidate.first_air_date || '';
                      const year = date ? date.slice(0, 4) : '';
                      const posterUrl = candidate.poster_path ? `https://image.tmdb.org/t/p/w200${candidate.poster_path}` : null;
                      return (
                        <div
                          key={candidate.id}
                          className="flex gap-2.5 p-2.5 bg-[#181818] hover:bg-[#202020] border border-white/10 rounded-xl transition-colors group"
                        >
                          <div className="w-12 h-16 bg-black rounded-lg overflow-hidden shrink-0 border border-white/10 flex items-center justify-center">
                            {posterUrl ? (
                              <img src={posterUrl} alt={title} className="w-full h-full object-cover" />
                            ) : (
                              <Film className="w-5 h-5 text-neutral-500" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0 flex flex-col justify-between">
                            <div>
                              <div className="text-xs font-semibold text-white truncate">{title}</div>
                              <div className="text-[11px] text-neutral-300 flex items-center gap-2 mt-0.5 tabular-nums">
                                {year && <span>{year}</span>}
                                {candidate.vote_average ? (
                                  <span className="text-amber-400 flex items-center gap-0.5">
                                    ★ {candidate.vote_average.toFixed(1)}
                                  </span>
                                ) : null}
                                {candidate.media_type && (
                                  <span className="uppercase text-[10px] px-1.5 py-0.5 bg-white/10 rounded">
                                    {candidate.media_type === 'tv' ? 'Série' : 'Filme'}
                                  </span>
                                )}
                              </div>
                              {candidate.overview && (
                                <p className="text-[11px] text-neutral-400 line-clamp-2 mt-1 leading-snug">
                                  {candidate.overview}
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleApplyCandidate(candidate.id)}
                              disabled={isFetchingTmdb}
                              className="self-start mt-2 min-h-[32px] px-3 py-1 bg-pink-600 hover:bg-pink-700 disabled:opacity-50 text-white text-[11px] font-semibold rounded-md shadow transition-all flex items-center space-x-1 cursor-pointer"
                            >
                              {isFetchingTmdb ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                              <span>Aplicar este</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Poster URL Editor Panel */}
        {showPosterInput && (
          <div className="p-4 sm:p-6 bg-[#141414] border-b border-white/10 animate-in fade-in duration-200">
            <div className="max-w-2xl mx-auto space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center space-x-2 text-xs font-bold text-white">
                  <Film className="w-4 h-4 text-amber-400" />
                  <span>Personalizar Capa (Poster Vertical por URL)</span>
                </div>
                {posterMessage && (
                  <span className="text-xs font-semibold text-emerald-400 flex items-center space-x-1">
                    <Check className="w-3.5 h-3.5" />
                    <span>{posterMessage}</span>
                  </span>
                )}
              </div>

              <form onSubmit={handleSavePoster} className="space-y-3">
                <div>
                  <label className="block text-xs text-neutral-300 mb-1.5 font-medium">
                    Insira a URL direta da capa (ex: link de imagem web ou poster TMDb):
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      id="poster-url-input"
                      type="url"
                      value={posterUrlInput}
                      onChange={(e) => setPosterUrlInput(e.target.value)}
                      placeholder="https://exemplo.com/poster.jpg"
                      className="flex-1 min-w-[200px] min-h-[40px] bg-[#111111] border border-white/15 focus:border-amber-500 rounded-lg px-3 py-2 text-base sm:text-xs text-white placeholder-neutral-500 font-mono outline-none"
                    />
                    <button
                      type="submit"
                      disabled={isSavingPoster || !posterUrlInput.trim()}
                      className="min-h-[40px] px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-xs font-semibold transition-all shadow shrink-0 flex items-center space-x-1 cursor-pointer"
                    >
                      {isSavingPoster ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <span>Salvar Capa</span>}
                    </button>
                    {media.posterPath && (
                      <button
                        type="button"
                        onClick={handleRemovePoster}
                        disabled={isSavingPoster}
                        className="min-h-[40px] px-3 py-2 rounded-lg bg-[#202020] hover:bg-red-950/50 border border-white/10 text-neutral-300 hover:text-red-300 text-xs font-medium transition-colors cursor-pointer"
                      >
                        Remover
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowPosterInput(false)}
                      className="min-h-[40px] px-3 py-2 rounded-lg bg-[#202020] hover:bg-neutral-700 border border-white/10 text-neutral-300 hover:text-white text-xs font-medium transition-colors cursor-pointer"
                    >
                      Fechar
                    </button>
                  </div>
                </div>

                {/* Poster Live Preview */}
                {posterUrlInput.trim() && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] text-neutral-400">Prévia da Capa:</div>
                    <div className="relative w-28 h-40 rounded-lg overflow-hidden bg-black border border-white/10">
                      <img
                        src={posterUrlInput.trim()}
                        alt="Prévia da Capa"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          const target = e.currentTarget;
                          target.style.display = 'none';
                        }}
                      />
                    </div>
                  </div>
                )}
              </form>
            </div>
          </div>
        )}

        {/* Banner URL Editor Panel */}
        {showBannerInput && (
          <div className="p-4 sm:p-6 bg-[#141414] border-b border-white/10 animate-in fade-in duration-200">
            <div className="max-w-2xl mx-auto space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center space-x-2 text-xs font-bold text-white">
                  <ImageIcon className="w-4 h-4 text-pink-400" />
                  <span>Personalizar Imagem do Banner (Backdrop por URL)</span>
                </div>
                {bannerMessage && (
                  <span className="text-xs font-semibold text-emerald-400 flex items-center space-x-1">
                    <Check className="w-3.5 h-3.5" />
                    <span>{bannerMessage}</span>
                  </span>
                )}
              </div>

              <form onSubmit={handleSaveBanner} className="space-y-3">
                <div>
                  <label className="block text-xs text-neutral-300 mb-1.5 font-medium">
                    Insira a URL direta da imagem (ex: https://image.tmdb.org/... ou link de imagem web):
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      id="banner-url-input"
                      type="url"
                      value={bannerUrlInput}
                      onChange={(e) => setBannerUrlInput(e.target.value)}
                      placeholder="https://exemplo.com/imagem-banner.jpg"
                      className="flex-1 min-w-[200px] min-h-[40px] bg-[#111111] border border-white/15 focus:border-pink-500 rounded-lg px-3 py-2 text-base sm:text-xs text-white placeholder-neutral-500 font-mono outline-none"
                    />
                    <button
                      type="submit"
                      disabled={isSavingBanner || !bannerUrlInput.trim()}
                      className="min-h-[40px] px-4 py-2 rounded-lg bg-pink-600 hover:bg-pink-700 disabled:opacity-50 text-white text-xs font-bold transition-all shadow active:scale-95 flex items-center space-x-1 cursor-pointer"
                    >
                      {isSavingBanner ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Salvando...</span>
                        </>
                      ) : (
                        <span>Salvar Banner</span>
                      )}
                    </button>
                    {media.backdropPath && (
                      <button
                        type="button"
                        onClick={handleRemoveBanner}
                        disabled={isSavingBanner}
                        className="min-h-[40px] px-3 py-2 rounded-lg bg-[#202020] hover:bg-neutral-700 border border-white/10 text-neutral-200 text-xs font-medium transition-colors cursor-pointer"
                      >
                        Remover
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowBannerInput(false)}
                      className="min-h-[40px] px-3 py-2 rounded-lg bg-[#202020] hover:bg-neutral-700 border border-white/10 text-neutral-300 hover:text-white text-xs font-medium transition-colors cursor-pointer"
                    >
                      Fechar
                    </button>
                  </div>
                </div>

                {/* Banner Live Preview */}
                {bannerUrlInput.trim() && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] text-neutral-400">Prévia da Imagem do Banner:</div>
                    <div className="relative w-full h-32 rounded-lg overflow-hidden bg-black border border-white/10">
                      <img
                        src={bannerUrlInput.trim()}
                        alt="Prévia do Banner"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          const target = e.currentTarget;
                          target.style.display = 'none';
                        }}
                      />
                    </div>
                  </div>
                )}
              </form>
            </div>
          </div>
        )}

          </div>
        </details>

        {/* Season Selector & Episode List */}
        <div className="px-4 py-6 sm:px-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-white">
              {media.kind === 'series' ? 'Episódios' : 'Reprodução'}
            </h2>
            {media.kind === 'series' && media.seasons.length > 1 && (
              <select
                value={selectedSeasonNumber}
                onChange={(e) => setSelectedSeasonNumber(Number(e.target.value))}
                className="min-h-[40px] rounded-lg border border-white/15 bg-[#111111] px-3.5 py-2 text-sm text-white focus:border-[#E50914] focus:outline-none cursor-pointer"
                aria-label="Selecionar temporada"
              >
                {media.seasons.map((season) => (
                  <option key={season.seasonNumber} value={season.seasonNumber}>
                    {season.title || `Temporada ${season.seasonNumber}`} ({season.episodes.length} episódios)
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Episode List */}
          <div className="divide-y divide-white/10">
            {selectedSeason?.episodes.map((ep) => {
              const hasProgress = ep.durationSeconds > 0 && ep.progressSeconds > 0 && !ep.watched;
              const progressPercent = hasProgress
                ? Math.min(100, Math.floor((ep.progressSeconds / ep.durationSeconds) * 100))
                : 0;
              const importedSubtitles = ep.subtitleTracks.filter((track) => track.isImported);
              const episodeImageUrl = ep.stillPath?.startsWith('http')
                ? ep.stillPath
                : `/api/media/${media.id}/episode/${ep.id}/thumb`;

              return (
                <div
                  key={ep.id}
                  id={`episode-row-${ep.id}`}
                  className="group flex flex-col gap-3.5 px-2 sm:px-3 py-4 transition-colors hover:bg-white/[0.04] rounded-lg sm:flex-row sm:items-center sm:justify-between"
                >
                  {/* Left: Episode info & Thumb */}
                  <div
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 sm:gap-4"
                    onClick={() => onPlayEpisode(media, ep)}
                  >
                    {media.kind === 'series' && (
                      <span className="w-6 shrink-0 text-center text-lg font-medium text-neutral-400 tabular-nums">
                        {ep.episodeNumber}
                      </span>
                    )}

                    {/* Episode Thumbnail Container */}
                    <div className="relative w-28 sm:w-36 aspect-video bg-black rounded-lg overflow-hidden shrink-0 border border-white/10">
                      <img
                        src={episodeImageUrl}
                        alt={ep.title}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          const image = e.currentTarget;
                          if (image.dataset.fallback !== 'true') {
                            image.dataset.fallback = 'true';
                            image.src = bannerUrl;
                          } else {
                            image.style.display = 'none';
                          }
                        }}
                      />
                      {/* Play Icon on hover */}
                      <div className="absolute inset-0 bg-black/45 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="w-9 h-9 rounded-full bg-white/95 text-black flex items-center justify-center shadow-lg">
                          <Play className="w-4 h-4 fill-black ml-0.5" />
                        </div>
                      </div>

                      {/* Red Progress Bar */}
                      {hasProgress && (
                        <div className="absolute bottom-0 left-0 right-0 h-1 bg-neutral-800">
                          <div className="h-full bg-[#E50914]" style={{ width: `${progressPercent}%` }} />
                        </div>
                      )}
                    </div>

                    {/* Metadata */}
                    <div className="min-w-0">
                      <div className="flex items-center space-x-2">
                        <h4 className="text-sm font-semibold text-white truncate group-hover:text-red-400 transition-colors">
                          {media.kind === 'movie' ? (media.title || ep.title) : ep.title}
                        </h4>
                      </div>

                      {ep.overview && (
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-neutral-300">
                          {ep.overview}
                        </p>
                      )}

                      <div className="text-xs text-neutral-300 mt-1 flex flex-wrap items-center gap-2 tabular-nums">
                        {ep.durationSeconds > 0 && <span>{formatTime(ep.durationSeconds)}</span>}
                        {ep.resolution && <span>· {ep.resolution}</span>}
                        {ep.extension && <span className="uppercase text-[10px] bg-white/10 px-1.5 py-0.5 rounded">{ep.extension.replace('.', '')}</span>}
                        <span>· {formatBytes(ep.sizeBytes)}</span>
                      </div>

                      {/* Audio & Subtitle stream tags */}
                      <div className="flex items-center space-x-3 text-[11px] text-neutral-300 mt-1 tabular-nums">
                        {ep.audioTracks.length > 0 && (
                          <span className="flex items-center space-x-1" title={`${ep.audioTracks.length} faixa(s) de áudio`}>
                            <Volume2 className="w-3 h-3 text-emerald-400" />
                            <span>{ep.audioTracks.length} áudio{ep.audioTracks.length > 1 ? 's' : ''}</span>
                          </span>
                        )}
                        {ep.subtitleTracks.length > 0 && (
                          <span className="flex items-center space-x-1" title={`${ep.subtitleTracks.length} legenda(s)`}>
                            <Subtitles className="w-3 h-3 text-sky-400" />
                            <span>{ep.subtitleTracks.length} legenda{ep.subtitleTracks.length > 1 ? 's' : ''}</span>
                          </span>
                        )}
                      </div>

                      {importedSubtitles.length > 0 && (
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          {importedSubtitles.map((track) => {
                            const removeKey = `${ep.id}-${track.index}`;
                            return (
                              <span
                                key={removeKey}
                                className="inline-flex max-w-full items-center gap-1 rounded-md bg-sky-950/60 border border-sky-800/40 px-2 py-0.5 text-[11px] text-sky-200"
                                title={track.filePath}
                              >
                                <span className="max-w-[12rem] truncate">{track.title || 'Legenda importada'}</span>
                                <button
                                  type="button"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    void handleRemoveImportedSubtitle(ep.id, track.index);
                                  }}
                                  disabled={removingSubtitleKey === removeKey}
                                  className="rounded p-0.5 text-sky-200 hover:bg-sky-800/70 hover:text-white disabled:opacity-50 cursor-pointer"
                                  title="Remover legenda importada"
                                  aria-label="Remover legenda importada"
                                >
                                  {removingSubtitleKey === removeKey ? (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                  ) : (
                                    <X className="h-3 w-3" />
                                  )}
                                </button>
                              </span>
                            );
                          })}
                        </div>
                      )}
                      {subtitleMessage?.episodeId === ep.id && (
                        <div className={`mt-1 text-xs ${subtitleMessage.error ? 'text-red-400' : 'text-emerald-400'}`}>
                          {subtitleMessage.text}
                        </div>
                      )}
                      {(onlineSubtitleOptions[ep.id] || []).length > 0 && (
                        <div className="mt-2 flex max-w-xl flex-wrap gap-1.5">
                          {(onlineSubtitleOptions[ep.id] || []).slice(0, 6).map((option) => (
                            <button
                              key={option.fileId}
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                void handleDownloadOnline(ep.id, option);
                              }}
                              disabled={downloadingOnlineFileId === option.fileId}
                              className="inline-flex max-w-[16rem] items-center gap-1 rounded-md bg-indigo-950/70 border border-indigo-700/40 px-2.5 py-1 text-[11px] text-indigo-100 hover:bg-indigo-800/70 disabled:opacity-50 cursor-pointer"
                              title={option.release || option.fileName || 'Baixar legenda'}
                            >
                              {downloadingOnlineFileId === option.fileId ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Download className="h-3 w-3" />
                              )}
                              <span className="truncate">
                                {option.languageName || option.language} {option.release ? `· ${option.release}` : ''}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right: Actions */}
                  <div className="flex flex-wrap items-center justify-end gap-2 shrink-0 self-end sm:self-center">
                    {/* Search online subtitle */}
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        void handleSearchOnline(ep.id);
                      }}
                      disabled={searchingOnlineEpisodeId === ep.id}
                      className="min-h-[38px] flex items-center space-x-1.5 rounded-lg bg-indigo-950/60 border border-indigo-700/40 px-3 py-1.5 text-xs text-indigo-200 transition-colors hover:bg-indigo-800/70 hover:text-white disabled:opacity-60 cursor-pointer"
                      title="Buscar legendas no OpenSubtitles"
                    >
                      {searchingOnlineEpisodeId === ep.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Search className="h-3.5 w-3.5" />
                      )}
                      <span className="hidden sm:inline">Online</span>
                    </button>

                    {/* Import subtitle */}
                    <label
                      htmlFor={`subtitle-import-${ep.id}`}
                      onClick={(event) => event.stopPropagation()}
                      className={`min-h-[38px] flex cursor-pointer items-center space-x-1.5 rounded-lg bg-[#202020] border border-white/10 px-3 py-1.5 text-xs text-neutral-200 transition-colors hover:bg-neutral-700 hover:text-white ${
                        importingSubtitleEpisodeId === ep.id ? 'pointer-events-none opacity-60' : ''
                      }`}
                      title="Importar legenda (.srt, .vtt, .ass ou .ssa)"
                    >
                      {importingSubtitleEpisodeId === ep.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-400" />
                      ) : (
                        <Upload className="h-3.5 w-3.5 text-sky-400" />
                      )}
                      <span className="hidden sm:inline">Legenda</span>
                      <input
                        id={`subtitle-import-${ep.id}`}
                        type="file"
                        accept=".srt,.vtt,.ass,.ssa,text/plain,text/vtt"
                        className="hidden"
                        onClick={(event) => event.stopPropagation()}
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          event.target.value = '';
                          void handleSubtitleFileChange(ep.id, file);
                        }}
                      />
                    </label>

                    {/* Watched toggle */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleWatched(media.id, ep.id, !ep.watched);
                      }}
                      className={`min-h-[38px] flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs transition-colors border cursor-pointer ${
                        ep.watched
                          ? 'bg-emerald-950/60 text-emerald-300 border-emerald-700/60 hover:bg-emerald-900/50'
                          : 'bg-[#202020] text-neutral-300 border-white/10 hover:text-white hover:bg-neutral-700'
                      }`}
                      title={ep.watched ? 'Marcar como não assistido' : 'Marcar como assistido'}
                    >
                      {ep.watched ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />}
                      <span>{ep.watched ? 'Assistido' : 'Não visto'}</span>
                    </button>

                    {/* Play */}
                    <button
                      type="button"
                      onClick={() => onPlayEpisode(media, ep)}
                      className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-full bg-[#202020] border border-white/10 hover:bg-[#E50914] hover:border-[#E50914] text-white transition-colors cursor-pointer"
                      title="Assistir"
                      aria-label={`Assistir ${ep.title}`}
                    >
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {(media.overview || media.cast?.length || media.genres?.length) && (
            <section className="mt-8 border-t border-white/10 pt-6">
              <h2 className="text-lg font-semibold text-white">Sobre {media.title}</h2>
              {media.overview && <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-300">{media.overview}</p>}
              {media.cast && media.cast.length > 0 && (
                <p className="mt-3 text-xs leading-relaxed text-neutral-300">
                  <span className="font-semibold text-white">Elenco: </span>
                  {media.cast.slice(0, 8).map((member) => member.name).join(', ')}
                </p>
              )}
              {media.genres && media.genres.length > 0 && (
                <p className="mt-2 text-xs text-neutral-400">Gêneros: {media.genres.join(' · ')}</p>
              )}
            </section>
          )}
        </div>
      </ModalMotionPanel>
    </ModalMotionBackdrop>
  );
};
