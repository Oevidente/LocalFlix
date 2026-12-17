import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Tv,
  Radio,
  Search,
  Star,
  Play,
  RefreshCw,
  Filter,
  Grid,
  List as ListIcon,
  ChevronRight,
  ChevronLeft,
  Globe,
  SlidersHorizontal,
  Upload,
  Link as LinkIcon,
  Layers,
  Sparkles,
  Check,
  AlertCircle,
  Film,
  Zap,
} from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { IptvChannel, IptvPreset, IptvPlaylistSummary, ChannelStatusInfo } from '../types';
import { ModalMotionBackdrop, ModalMotionPanel, AnimatedCounter } from './MotionPrimitives';

interface ChannelsPageProps {
  onPlayChannel: (channel: IptvChannel, allChannels: IptvChannel[]) => void;
  favorites: string[];
  favoriteChannels: IptvChannel[];
  onToggleFavorite: (channel: IptvChannel) => void;
}

const DEFAULT_PLAYLIST_URL = 'https://iptv-org.github.io/iptv/index.m3u';

export const ChannelsPage: React.FC<ChannelsPageProps> = ({
  onPlayChannel,
  favorites,
  favoriteChannels,
  onToggleFavorite,
}) => {
  const [playlistUrl, setPlaylistUrl] = useState<string>(() => {
    return localStorage.getItem('cine_iptv_playlist_url') || DEFAULT_PLAYLIST_URL;
  });
  const [playlistData, setPlaylistData] = useState<IptvPlaylistSummary | null>(null);
  const [presets, setPresets] = useState<IptvPreset[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Channel Status Map (online / offline)
  const [statusMap, setStatusMap] = useState<Record<string, ChannelStatusInfo>>({});
  const [statusFilter, setStatusFilter] = useState<'all' | 'online' | 'offline'>('all');
  const [isCheckingBatch, setIsCheckingBatch] = useState<boolean>(false);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedCountry, setSelectedCountry] = useState<string>('all');
  const [selectedQuality, setSelectedQuality] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [showCustomModal, setShowCustomModal] = useState<boolean>(false);
  const [customUrlInput, setCustomUrlInput] = useState<string>('');
  const [failedLogos, setFailedLogos] = useState<Record<string, boolean>>({});

  const ITEMS_PER_PAGE = 48;

  // Load presets & status map
  useEffect(() => {
    fetch('/api/iptv/presets')
      .then((res) => res.json())
      .then((data) => setPresets(data))
      .catch((err) => console.error('Erro ao carregar presets IPTV:', err));

    fetch('/api/iptv/statuses')
      .then((res) => res.json())
      .then((data) => {
        if (data && typeof data === 'object') {
          setStatusMap(data);
        }
      })
      .catch((err) => console.error('Erro ao carregar status dos canais:', err));
  }, []);

  // Fetch playlist
  const loadPlaylist = useCallback(async (url: string, forceRefresh = false) => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/iptv/playlist?url=${encodeURIComponent(url)}${forceRefresh ? '&refresh=true' : ''}`);
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Falha ao carregar lista de canais IPTV');
      }
      const data: IptvPlaylistSummary = await res.json();
      setPlaylistData(data);
      setCurrentPage(1);
    } catch (err: any) {
      console.error('Erro ao buscar canais:', err);
      setErrorMsg(err.message || 'Não foi possível baixar os canais. Verifique a URL ou conexão.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPlaylist(playlistUrl);
  }, [playlistUrl, loadPlaylist]);

  const handleSelectPreset = (url: string) => {
    setPlaylistUrl(url);
    localStorage.setItem('cine_iptv_playlist_url', url);
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customUrlInput.trim()) return;
    setPlaylistUrl(customUrlInput.trim());
    localStorage.setItem('cine_iptv_playlist_url', customUrlInput.trim());
    setShowCustomModal(false);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsLoading(true);
    try {
      const text = await file.text();
      const res = await fetch('/api/iptv/parse-custom', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: text, name: file.name }),
      });
      if (!res.ok) throw new Error('Falha ao processar arquivo M3U');
      const data = await res.json();
      setPlaylistData(data);
      setPlaylistUrl(`Arquivo Local: ${file.name}`);
      setShowCustomModal(false);
    } catch (err: any) {
      alert(`Erro: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  // Filter channels
  const filteredChannels = useMemo(() => {
    if (!playlistData) return [];

    return playlistData.channels.filter((ch) => {
      // Availability filter
      const chStatus = statusMap[ch.url]?.status;
      if (statusFilter === 'online' && chStatus === 'offline') return false;
      if (statusFilter === 'offline' && chStatus !== 'offline') return false;

      // Favorites filter
      if (selectedCategory === 'favorites') {
        if (!favorites.includes(ch.id)) return false;
      } else if (selectedCategory !== 'all') {
        if (ch.group.toLowerCase() !== selectedCategory.toLowerCase()) return false;
      }

      // Country filter
      if (selectedCountry !== 'all') {
        if (ch.country?.toUpperCase() !== selectedCountry.toUpperCase()) return false;
      }

      // Quality filter
      if (selectedQuality !== 'all') {
        if (!ch.resolution || !ch.resolution.includes(selectedQuality)) return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = ch.name.toLowerCase().includes(q);
        const matchGroup = ch.group.toLowerCase().includes(q);
        const matchCountry = ch.country?.toLowerCase().includes(q);
        if (!matchName && !matchGroup && !matchCountry) return false;
      }

      return true;
    });
  }, [playlistData, selectedCategory, selectedCountry, selectedQuality, searchQuery, favorites, statusMap, statusFilter]);

  // Favorite channels list for top shelf
  const favoriteChannelsList = useMemo(() => {
    const channelsById = new Map(favoriteChannels.map((channel) => [channel.id, channel]));
    for (const channel of playlistData?.channels || []) {
      if (favorites.includes(channel.id)) channelsById.set(channel.id, channel);
    }
    return favorites.flatMap((id) => {
      const channel = channelsById.get(id);
      return channel ? [channel] : [];
    });
  }, [playlistData, favorites, favoriteChannels]);

  // Pagination calculation
  const totalPages = Math.ceil(filteredChannels.length / ITEMS_PER_PAGE);
  const paginatedChannels = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredChannels.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredChannels, currentPage]);

  // Batch prober for channels on the current page
  const handleCheckCurrentPageStatus = async () => {
    if (isCheckingBatch || paginatedChannels.length === 0) return;
    setIsCheckingBatch(true);
    try {
      const urls = paginatedChannels.map((c) => c.url);
      const res = await fetch('/api/iptv/check-batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ urls }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.results) {
          setStatusMap((prev) => ({ ...prev, ...data.results }));
        }
      }
    } catch (err) {
      console.error('Erro ao verificar status dos canais:', err);
    } finally {
      setIsCheckingBatch(false);
    }
  };

  // Main popular categories to show as quick chips
  const popularCategoryChips = [
    { id: 'all', label: 'Todos os Canais', icon: Tv },
    { id: 'favorites', label: `⭐ Favoritos (${favoriteChannelsList.length})`, icon: Star },
    { id: 'General', label: 'Geral', icon: Radio },
    { id: 'News', label: 'Notícias', icon: Radio },
    { id: 'Movies', label: 'Filmes', icon: Film },
    { id: 'Sports', label: 'Esportes', icon: Zap },
    { id: 'Music', label: 'Música', icon: Sparkles },
    { id: 'Kids', label: 'Infantil', icon: Tv },
    { id: 'Documentary', label: 'Documentários', icon: Globe },
    { id: 'Entertainment', label: 'Entretenimento', icon: Tv },
  ];

  return (
    <div className="min-h-screen bg-[#141414] text-white pt-24 sm:pt-28 pb-24 sm:pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      {/* Hero Header */}
      <div className="relative rounded-2xl bg-gradient-to-r from-[#240a0c] via-[#181818] to-[#141414] border border-white/10 p-5 sm:p-8 mb-7 overflow-hidden shadow-2xl">
        <div className="absolute -right-10 -bottom-10 opacity-10 pointer-events-none">
          <Tv className="w-72 h-72 sm:w-80 sm:h-80 text-red-500" />
        </div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-2.5 mb-2.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-red-600/25 border border-red-500/40 text-red-300 text-xs font-bold uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-red-500 cine-live-pulse" />
                <span>IPTV Ao Vivo</span>
              </span>
              <span className="text-neutral-300 text-xs font-mono tabular-nums">
                {playlistData ? (
                  <>
                    <AnimatedCounter value={playlistData.totalChannels} /> canais carregados
                  </>
                ) : (
                  'Carregando...'
                )}
              </span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white mb-2">
              TV Ao Vivo & Canais de Streaming
            </h1>
            <p className="text-neutral-300 text-sm max-w-2xl leading-relaxed">
              Assista canais abertos e temáticos de todo o mundo via IPTV. Compatível com HLS, reprodução direta ou proxy anti-CORS.
            </p>
          </div>

          {/* Playlist selector / preset dropdown */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <select
              value={playlistUrl.startsWith('http') ? playlistUrl : 'custom'}
              onChange={(e) => {
                if (e.target.value === 'custom') {
                  setShowCustomModal(true);
                } else {
                  handleSelectPreset(e.target.value);
                }
              }}
              aria-label="Selecionar lista IPTV"
              className="min-h-[44px] bg-[#111111] border border-white/15 hover:border-white/30 text-white text-sm sm:text-xs rounded-lg px-3.5 py-2 focus:outline-none focus:border-[#E50914] cursor-pointer"
            >
              <optgroup label="Listas Prontas (iptv-org)">
                {presets.map((p) => (
                  <option key={p.url} value={p.url}>
                    {p.name}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Personalizado">
                <option value="custom">➕ Inserir outro Link M3U...</option>
              </optgroup>
            </select>

            <button
              onClick={() => loadPlaylist(playlistUrl, true)}
              disabled={isLoading}
              className="min-w-[44px] min-h-[44px] px-3 bg-[#181818] hover:bg-[#222222] text-neutral-200 hover:text-white rounded-lg transition-colors border border-white/15 cursor-pointer flex items-center justify-center disabled:opacity-50"
              title="Atualizar lista de canais"
              aria-label="Atualizar lista de canais"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-red-500' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Top Shelf: Favorited Channels (if any) */}
      {favoriteChannelsList.length > 0 && (
        <div className="mb-9">
          <div className="flex items-center gap-2 mb-4">
            <Star className="w-5 h-5 text-amber-400 fill-amber-400 shrink-0" />
            <h2 className="text-lg font-bold text-white tracking-tight">Meus Canais Favoritos</h2>
            <span className="text-xs text-amber-300 font-mono font-bold tabular-nums">
              ({favoriteChannelsList.length})
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
            {favoriteChannelsList.map((ch) => (
              <div
                key={`fav-${ch.id}`}
                role="button"
                tabIndex={0}
                onClick={() => onPlayChannel(ch, favoriteChannelsList)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onPlayChannel(ch, favoriteChannelsList);
                  }
                }}
                className="group cine-card-interactive relative bg-[#181818] hover:bg-[#222222] border border-amber-500/35 hover:border-amber-400/80 rounded-xl p-3.5 flex flex-col items-center justify-between text-center transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#141414]"
              >
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFavorite(ch);
                  }}
                  className="absolute top-1.5 right-1.5 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-amber-400 hover:text-neutral-300 hover:bg-white/10 transition-colors z-10 cursor-pointer"
                  title="Remover dos favoritos"
                  aria-label={`Remover ${ch.name} dos favoritos`}
                >
                  <Star className="w-4 h-4 fill-amber-400" />
                </button>

                <div className="w-16 sm:w-20 aspect-square my-2 flex items-center justify-center bg-[#111111] rounded-xl p-2.5 border border-white/10 overflow-hidden">
                  {ch.logo && !failedLogos[ch.id] ? (
                    <img
                      src={ch.logo}
                      alt={ch.name}
                      className="w-full h-full object-contain filter drop-shadow"
                      onError={() => setFailedLogos((prev) => ({ ...prev, [ch.id]: true }))}
                    />
                  ) : (
                    <Tv className="w-8 h-8 text-neutral-400" />
                  )}
                </div>

                <div className="w-full">
                  <h3 className="text-xs sm:text-sm font-bold text-white truncate mb-1">{ch.name}</h3>
                  <div className="flex items-center justify-center gap-1.5 text-[11px] text-neutral-300">
                    <span className="truncate max-w-[96px]">{ch.group}</span>
                    {ch.resolution && (
                      <>
                        <span className="text-neutral-500" aria-hidden="true">·</span>
                        <span className="text-emerald-300 font-mono font-bold tabular-nums">{ch.resolution}</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Hover Play Icon (Desktop pointer only) */}
                <div className="hidden [@media(hover:hover)_and_(pointer:fine)]:flex absolute inset-0 bg-black/60 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity items-center justify-center pointer-events-none">
                  <div className="w-11 h-11 rounded-full bg-[#E50914] text-white flex items-center justify-center shadow-lg">
                    <Play className="w-5 h-5 fill-current ml-0.5" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Category Chips Bar */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 mb-5">
        {popularCategoryChips.map((chip) => {
          const Icon = chip.icon;
          const isSelected = selectedCategory === chip.id;
          return (
            <button
              key={chip.id}
              onClick={() => {
                setSelectedCategory(chip.id);
                setCurrentPage(1);
              }}
              aria-pressed={isSelected}
              className={`min-h-[40px] flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                isSelected
                  ? 'cine-btn-primary bg-[#E50914] border-[#E50914] text-white shadow-md shadow-red-950/35'
                  : 'bg-[#181818] hover:bg-[#222222] text-neutral-300 hover:text-white border-white/10 hover:border-white/25'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{chip.label}</span>
            </button>
          );
        })}
      </div>

      {/* Search, Country & View Filter Toolbar */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 bg-[#181818] border border-white/10 rounded-xl p-4 mb-6">
        {/* Search Bar */}
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Buscar canal por nome, categoria ou país..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full min-h-[42px] bg-[#111111] border border-white/15 rounded-lg pl-10 pr-9 py-2 text-base sm:text-sm text-white placeholder-neutral-400 focus:outline-none focus:border-[#E50914]"
          />
          {searchQuery && (
            <button
              onClick={() => {
                setSearchQuery('');
                setCurrentPage(1);
              }}
              aria-label="Limpar busca de canal"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-neutral-300 hover:text-white text-xs cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>

        {/* Dropdowns: Category, Country, Quality */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Full Categories Dropdown */}
          {playlistData && playlistData.categories.length > 0 && (
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filtrar por categoria"
              className="min-h-[42px] bg-[#111111] border border-white/15 text-neutral-200 rounded-lg px-3 py-2 focus:outline-none focus:border-[#E50914] cursor-pointer"
            >
              <option value="all">Todas as Categorias ({playlistData.categories.length})</option>
              <option value="favorites">⭐ Favoritos</option>
              {playlistData.categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          )}

          {/* Country Dropdown */}
          {playlistData && playlistData.countries.length > 0 && (
            <select
              value={selectedCountry}
              onChange={(e) => {
                setSelectedCountry(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filtrar por país"
              className="min-h-[42px] bg-[#111111] border border-white/15 text-neutral-200 rounded-lg px-3 py-2 focus:outline-none focus:border-[#E50914] cursor-pointer"
            >
              <option value="all">Todos os Países</option>
              <option value="BR">Brasil 🇧🇷 (BR)</option>
              <option value="PT">Portugal 🇵🇹 (PT)</option>
              <option value="US">Estados Unidos 🇺🇸 (US)</option>
              <option value="ES">Espanha 🇪🇸 (ES)</option>
              <option value="FR">França 🇫🇷 (FR)</option>
              <option value="AR">Argentina 🇦🇷 (AR)</option>
              <option value="IT">Itália 🇮🇹 (IT)</option>
              <option value="UK">Reino Unido 🇬🇧 (UK)</option>
              {playlistData.countries
                .filter((c) => !['BR', 'PT', 'US', 'ES', 'FR', 'AR', 'IT', 'UK'].includes(c))
                .map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
            </select>
          )}

          {/* Quality Dropdown */}
          <select
            value={selectedQuality}
            onChange={(e) => {
              setSelectedQuality(e.target.value);
              setCurrentPage(1);
            }}
            aria-label="Filtrar por qualidade"
            className="min-h-[42px] bg-[#111111] border border-white/15 text-neutral-200 rounded-lg px-3 py-2 focus:outline-none focus:border-[#E50914] cursor-pointer"
          >
            <option value="all">Qualquer Qualidade</option>
            <option value="1080P">1080p / Full HD</option>
            <option value="720P">720p / HD</option>
            <option value="4K">4K Ultra HD</option>
          </select>

          {/* Availability Status Filter Dropdown */}
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as any);
              setCurrentPage(1);
            }}
            aria-label="Filtrar por disponibilidade"
            className="min-h-[42px] bg-[#111111] border border-white/15 text-neutral-200 rounded-lg px-3 py-2 focus:outline-none focus:border-[#E50914] cursor-pointer"
          >
            <option value="all">Status: Todos</option>
            <option value="online">🟢 Apenas Disponíveis (Online)</option>
            <option value="offline">🔴 Apenas Fora do Ar (Indisponíveis)</option>
          </select>

          {/* Test Visible Channels Button */}
          <button
            onClick={handleCheckCurrentPageStatus}
            disabled={isCheckingBatch || paginatedChannels.length === 0}
            className="min-h-[42px] flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#222222] hover:bg-neutral-700 border border-white/15 text-neutral-100 hover:text-white font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
            title="Testar sinal dos canais visíveis nesta página"
          >
            {isCheckingBatch ? (
              <RefreshCw className="w-4 h-4 text-red-400 animate-spin" />
            ) : (
              <Zap className="w-4 h-4 text-amber-400" />
            )}
            <span>{isCheckingBatch ? 'Testando sinais...' : 'Testar Sinais'}</span>
          </button>

          {/* View Mode */}
          <div className="flex items-center min-h-[42px] bg-[#111111] border border-white/15 rounded-lg p-1 ml-auto">
            <button
              onClick={() => setViewMode('grid')}
              className={`min-w-[36px] min-h-[34px] flex items-center justify-center rounded-md cursor-pointer transition-colors ${viewMode === 'grid' ? 'bg-[#E50914] text-white' : 'text-neutral-300 hover:text-white'}`}
              title="Grade"
              aria-label="Visualização em grade"
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`min-w-[36px] min-h-[34px] flex items-center justify-center rounded-md cursor-pointer transition-colors ${viewMode === 'list' ? 'bg-[#E50914] text-white' : 'text-neutral-300 hover:text-white'}`}
              title="Lista"
              aria-label="Visualização em lista"
            >
              <ListIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Loading State: Discrete Channel Card Skeleton Shimmer */}
      {isLoading && (
        <div className="space-y-5 py-4">
          <div className="flex items-center gap-2.5 text-sm text-neutral-300">
            <RefreshCw className="w-4 h-4 text-[#E50914] animate-spin shrink-0" />
            <span className="font-semibold text-white">Carregando canais IPTV...</span>
            <span className="text-neutral-400 text-xs hidden sm:inline">Baixando e indexando a lista de transmissão</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
            {Array.from({ length: 12 }).map((_, idx) => (
              <div
                key={idx}
                className="cine-skeleton rounded-xl border border-white/10 p-3.5 flex flex-col items-center justify-between gap-3 h-[168px] sm:h-[184px]"
              >
                <div className="w-16 sm:w-20 aspect-square rounded-xl bg-white/[0.06] mt-2" />
                <div className="w-full space-y-1.5 flex flex-col items-center">
                  <div className="h-3.5 w-3/4 rounded bg-white/[0.07]" />
                  <div className="h-2.5 w-1/2 rounded bg-white/[0.05]" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Error Message */}
      {errorMsg && !isLoading && (
        <div className="bg-red-950/35 border border-red-700/60 rounded-xl p-6 text-center my-8 max-w-lg mx-auto">
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-white mb-1">Erro ao Carregar Canais</h3>
          <p className="text-neutral-200 text-sm mb-4">{errorMsg}</p>
          <button
            onClick={() => loadPlaylist(playlistUrl, true)}
            className="cine-btn-primary min-h-[42px] px-5 py-2 bg-[#E50914] hover:bg-[#c90812] text-white rounded-lg text-xs font-bold transition-colors shadow-md cursor-pointer"
          >
            Tentar Novamente
          </button>
        </div>
      )}

      {/* Channel Grid / List */}
      {!isLoading && !errorMsg && (
        <>
          {filteredChannels.length === 0 ? (
            <div className="bg-[#181818] border border-white/10 rounded-2xl p-8 sm:p-10 text-center my-10 max-w-lg mx-auto flex flex-col items-center">
              <div className="w-14 h-14 rounded-xl bg-white/[0.05] border border-white/10 flex items-center justify-center text-neutral-400 mb-4">
                <Tv className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-bold text-white mb-1">Nenhum canal encontrado</h3>
              <p className="text-neutral-300 text-xs sm:text-sm mb-5">Tente alterar os filtros ou o termo de busca.</p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                  setSelectedCountry('all');
                  setSelectedQuality('all');
                }}
                className="cine-btn-primary min-h-[42px] px-5 py-2 bg-[#E50914] hover:bg-[#c90812] text-white rounded-lg text-xs font-semibold cursor-pointer shadow-md"
              >
                Limpar Filtros
              </button>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
              {paginatedChannels.map((ch) => {
                const isFav = favorites.includes(ch.id);
                const statusInfo = statusMap[ch.url];
                const isOffline = statusInfo?.status === 'offline';
                const isOnline = statusInfo?.status === 'online';

                return (
                  <div
                    key={ch.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => onPlayChannel(ch, filteredChannels)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onPlayChannel(ch, filteredChannels);
                      }
                    }}
                    className={`group cine-card-interactive relative bg-[#181818] hover:bg-[#222222] border rounded-xl p-3.5 flex flex-col items-center justify-between text-center transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#141414] ${
                      isOffline
                        ? 'opacity-70 hover:opacity-100 border-red-800/50 bg-[#141111]'
                        : isOnline
                        ? 'border-emerald-700/50 hover:border-emerald-500/80'
                        : 'border-white/10 hover:border-white/30'
                    }`}
                  >
                    {/* Status Badge (Online / Offline) */}
                    {isOffline && (
                      <span
                        className="absolute top-2 left-2 flex items-center gap-1 px-1.5 py-0.5 rounded bg-red-950/90 border border-red-700/80 text-red-200 text-[10px] font-bold z-10"
                        title="Sinal offline ou indisponível no momento"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
                        <span>Indisponível</span>
                      </span>
                    )}
                    {isOnline && (
                      <span
                        className="absolute top-2 left-2 flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-950/90 border border-emerald-700/80 text-emerald-200 text-[10px] font-bold z-10"
                        title="Sinal testado e ativo"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        <span>Online</span>
                      </span>
                    )}

                    {/* Favorite Button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavorite(ch);
                      }}
                      className="absolute top-1.5 right-1.5 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-neutral-400 hover:text-amber-400 hover:bg-white/10 transition-colors z-10 cursor-pointer"
                      title={isFav ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
                      aria-label={isFav ? `Remover ${ch.name} dos favoritos` : `Adicionar ${ch.name} aos favoritos`}
                    >
                      <Star className={`w-4 h-4 ${isFav ? 'text-amber-400 fill-amber-400' : ''}`} />
                    </button>

                    {/* Logo */}
                    <div className="w-16 sm:w-20 aspect-square my-2.5 flex items-center justify-center bg-[#111111] rounded-xl p-2.5 border border-white/10 overflow-hidden">
                      {ch.logo && !failedLogos[ch.id] ? (
                        <img
                          src={ch.logo}
                          alt={ch.name}
                          className="w-full h-full object-contain filter drop-shadow"
                          onError={() => setFailedLogos((prev) => ({ ...prev, [ch.id]: true }))}
                        />
                      ) : (
                        <Tv className="w-8 h-8 text-neutral-400" />
                      )}
                    </div>

                    {/* Info */}
                    <div className="w-full">
                      <h3 className="text-xs sm:text-sm font-bold text-white truncate mb-1">{ch.name}</h3>
                      <div className="flex items-center justify-center gap-1.5 text-[11px] text-neutral-300">
                        <span className="truncate max-w-[90px]">{ch.group}</span>
                        {ch.country && (
                          <>
                            <span className="text-neutral-500" aria-hidden="true">·</span>
                            <span>{ch.country}</span>
                          </>
                        )}
                        {ch.resolution && (
                          <>
                            <span className="text-neutral-500" aria-hidden="true">·</span>
                            <span className="text-red-300 font-mono font-bold tabular-nums">{ch.resolution}</span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Hover Play Button (Desktop pointer only) */}
                    <div className="hidden [@media(hover:hover)_and_(pointer:fine)]:flex absolute inset-0 bg-black/60 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity items-center justify-center pointer-events-none">
                      <div className={`w-11 h-11 rounded-full text-white flex items-center justify-center shadow-lg ${isOffline ? 'bg-neutral-700' : 'bg-[#E50914]'}`}>
                        <Play className="w-5 h-5 fill-current ml-0.5" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-[#181818] border border-white/10 rounded-xl divide-y divide-white/10 overflow-hidden">
              {paginatedChannels.map((ch) => {
                const isFav = favorites.includes(ch.id);
                const statusInfo = statusMap[ch.url];
                const isOffline = statusInfo?.status === 'offline';
                const isOnline = statusInfo?.status === 'online';

                return (
                  <div
                    key={ch.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => onPlayChannel(ch, filteredChannels)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onPlayChannel(ch, filteredChannels);
                      }
                    }}
                    className={`flex items-center justify-between p-3.5 sm:p-4 hover:bg-white/[0.05] cursor-pointer transition-colors focus-visible:outline-none focus-visible:bg-white/[0.08] ${
                      isOffline ? 'opacity-70 hover:opacity-100 bg-red-950/10' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 overflow-hidden min-w-0">
                      <div className="w-11 sm:w-12 aspect-square rounded-lg bg-[#111111] border border-white/10 p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
                        {ch.logo && !failedLogos[ch.id] ? (
                          <img
                            src={ch.logo}
                            alt={ch.name}
                            className="w-full h-full object-contain"
                            onError={() => setFailedLogos((prev) => ({ ...prev, [ch.id]: true }))}
                          />
                        ) : (
                          <Tv className="w-6 h-6 text-neutral-400" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-white flex items-center flex-wrap gap-2">
                          <span className="truncate">{ch.name}</span>
                          {isOffline && (
                            <span className="px-1.5 py-0.5 rounded bg-red-950/90 border border-red-700/80 text-red-200 text-[10px] font-bold inline-flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
                              <span>Indisponível</span>
                            </span>
                          )}
                          {isOnline && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-950/90 border border-emerald-700/80 text-emerald-200 text-[10px] font-bold inline-flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                              <span>Online</span>
                            </span>
                          )}
                          {ch.resolution && (
                            <span className="text-neutral-300 text-[11px] font-mono tabular-nums">
                              {ch.resolution}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-neutral-300 mt-0.5 flex items-center gap-2">
                          <span>{ch.group}</span>
                          {ch.country && <span>· 🏳️ {ch.country}</span>}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavorite(ch);
                        }}
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-neutral-400 hover:text-amber-400 hover:bg-white/10 transition-colors cursor-pointer"
                        aria-label={isFav ? `Remover ${ch.name} dos favoritos` : `Adicionar ${ch.name} aos favoritos`}
                      >
                        <Star className={`w-4 h-4 ${isFav ? 'text-amber-400 fill-amber-400' : ''}`} />
                      </button>

                      <div className={`w-9 h-9 rounded-full text-white flex items-center justify-center shadow-md ${isOffline ? 'bg-neutral-700' : 'bg-[#E50914]'}`}>
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-8 pt-6 border-t border-white/10 text-xs text-neutral-300 tabular-nums">
              <div>
                Mostrando {((currentPage - 1) * ITEMS_PER_PAGE + 1).toLocaleString()} -{' '}
                {Math.min(currentPage * ITEMS_PER_PAGE, filteredChannels.length).toLocaleString()} de{' '}
                {filteredChannels.length.toLocaleString()} canais
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg bg-[#181818] border border-white/15 text-white disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#222222] cursor-pointer"
                  title="Página Anterior"
                  aria-label="Página Anterior"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum = currentPage;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (currentPage <= 3) {
                      pageNum = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = currentPage - 2 + i;
                    }

                    return (
                      <button
                        key={pageNum}
                        onClick={() => setCurrentPage(pageNum)}
                        className={`min-w-[40px] min-h-[40px] px-2 rounded-lg font-semibold transition-colors cursor-pointer ${
                          currentPage === pageNum
                            ? 'bg-[#E50914] text-white'
                            : 'bg-[#181818] text-neutral-200 hover:bg-[#222222] border border-white/10'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                </div>

                <button
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg bg-[#181818] border border-white/15 text-white disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#222222] cursor-pointer"
                  title="Próxima Página"
                  aria-label="Próxima Página"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Custom M3U Modal */}
      <AnimatePresence>
        {showCustomModal && (
          <ModalMotionBackdrop
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowCustomModal(false)}
          >
            <ModalMotionPanel
              className="cine-glass-modal border rounded-2xl p-6 max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
            <h2 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
              <LinkIcon className="w-5 h-5 text-[#E50914]" />
              <span>Adicionar Playlist M3U</span>
            </h2>
            <p className="text-neutral-300 text-xs sm:text-sm mb-4">
              Insira o link de uma lista IPTV (.m3u / .m3u8) ou envie um arquivo .m3u salvo no seu computador.
            </p>

            <form onSubmit={handleCustomSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-200 mb-1.5">URL da Lista M3U</label>
                <input
                  type="url"
                  placeholder="https://exemplo.com/lista.m3u"
                  value={customUrlInput}
                  onChange={(e) => setCustomUrlInput(e.target.value)}
                  className="w-full min-h-[42px] bg-[#111111] border border-white/15 rounded-lg px-3 py-2 text-base sm:text-sm text-white placeholder-neutral-400 focus:outline-none focus:border-[#E50914]"
                />
              </div>

              <div className="relative border-t border-white/10 pt-4">
                <label className="block text-xs font-semibold text-neutral-200 mb-2">Ou carregue um arquivo .m3u:</label>
                <label className="min-h-[44px] flex items-center justify-center gap-2 bg-[#222222] hover:bg-neutral-700 border border-white/15 rounded-lg p-3 text-xs font-semibold text-neutral-100 cursor-pointer transition-colors">
                  <Upload className="w-4 h-4" />
                  <span>Selecionar Arquivo .m3u do PC</span>
                  <input type="file" accept=".m3u,.m3u8" onChange={handleFileUpload} className="hidden" />
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setShowCustomModal(false)}
                  className="min-h-[42px] px-4 py-2 bg-[#222222] hover:bg-neutral-700 border border-white/10 text-neutral-200 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="cine-btn-primary min-h-[42px] px-5 py-2 bg-[#E50914] hover:bg-[#c90812] text-white rounded-lg text-xs font-semibold shadow-md cursor-pointer"
                >
                  Carregar Lista
                </button>
              </div>
            </form>
            </ModalMotionPanel>
          </ModalMotionBackdrop>
        )}
      </AnimatePresence>
    </div>
  );
};
