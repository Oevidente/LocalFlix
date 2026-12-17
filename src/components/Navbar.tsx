import React, { useState, useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Film, Plus, HardDrive, Search, Tv, Radio, Sparkles, Home, MoreVertical, X, FolderPlus, Network, Smartphone } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import { MobileAccessBanner } from './MobileAccessBanner';
import { handleSpecularPointerMove } from './MotionPrimitives';

interface NavbarProps {
  activeTab: 'all' | 'series' | 'movie' | 'channels';
  onTabChange: (tab: 'all' | 'series' | 'movie' | 'channels') => void;
  onOpenAddModal: () => void;
  onOpenSystemModal: () => void;
  onOpenTorrentModal: () => void;
  onOpenTmdbModal?: () => void;
  onOpenStorageNodesModal?: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onTabChange,
  onOpenAddModal,
  onOpenSystemModal,
  onOpenTorrentModal,
  onOpenTmdbModal,
  onOpenStorageNodesModal,
  searchQuery,
  onSearchChange,
}) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [showMobileAccess, setShowMobileAccess] = useState(false);
  const desktopSearchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  const isExpanded = isSearchOpen || Boolean(searchQuery && searchQuery.trim().length > 0);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Auto focus input whenever search opens
  useEffect(() => {
    if (isSearchOpen) {
      setTimeout(() => {
        desktopSearchInputRef.current?.focus();
      }, 50);
    }
  }, [isSearchOpen]);

  // Handle clicking outside of search bar to close if empty
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node) &&
        !searchQuery
      ) {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [searchQuery]);

  return (
    <>
      {/* Top Header Navbar */}
      <header
        id="navbar"
        onPointerMove={isScrolled ? handleSpecularPointerMove : undefined}
        className={`fixed top-0 left-0 right-0 z-40 transition-[background-color,box-shadow,backdrop-filter,padding,border-color] duration-200 w-full ${
          isScrolled
            ? 'cine-glass-navbar cine-glass-specular py-2 sm:py-2.5 border-b'
            : 'bg-gradient-to-b from-black/95 via-black/65 to-transparent py-2.5 sm:py-3.5 border-b border-transparent'
        }`}
      >
        <div className="px-4 sm:px-6 lg:px-8 flex items-center justify-between w-full min-w-0 gap-2 md:gap-3 lg:gap-4">
          {/* Left: Brand Logo + Desktop Navigation / Expanding Search Bar */}
          <div className="flex items-center flex-1 min-w-0 mr-1 sm:mr-2 lg:mr-4">
            {/* Brand Logo */}
            <button
              type="button"
              id="brand-logo"
              onClick={() => {
                onTabChange('all');
                setShowMobileMenu(false);
              }}
              className="cursor-pointer flex items-center space-x-2 shrink-0 group select-none mr-2 sm:mr-4 md:mr-3 lg:mr-6 py-1 rounded-lg text-left"
            >
              <div className="w-8 h-8 rounded-md bg-[#E50914] flex items-center justify-center font-black text-white text-lg sm:text-xl tracking-tighter shadow-lg shadow-red-950/40 shrink-0">
                C
              </div>
              <span className="text-base sm:text-xl lg:text-2xl font-black tracking-wider text-[#E50914] uppercase drop-shadow-md whitespace-nowrap">
                Cine<span className="text-white">Local</span>
              </span>
            </button>

            {/* Desktop Navigation Links */}
            <nav
              aria-label="Navegação principal"
              className={`hidden md:flex items-center space-x-1 lg:space-x-2 xl:space-x-4 text-xs lg:text-sm font-medium transition-opacity duration-200 shrink-0 ${
                isExpanded ? 'opacity-0 pointer-events-none w-0 overflow-hidden' : 'opacity-100'
              }`}
            >
              <button
                id="nav-tab-all"
                onClick={() => onTabChange('all')}
                aria-current={activeTab === 'all' ? 'page' : undefined}
                className={`cine-btn-primary relative h-9 px-3 lg:px-3.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center ${
                  activeTab === 'all'
                    ? 'bg-[#E50914] text-white font-semibold shadow-md shadow-red-950/40'
                    : 'text-neutral-300 hover:text-white hover:bg-white/10'
                }`}
              >
                <span>Início</span>
              </button>
              <button
                id="nav-tab-series"
                onClick={() => onTabChange('series')}
                aria-current={activeTab === 'series' ? 'page' : undefined}
                className={`cine-btn-primary relative h-9 px-3 lg:px-3.5 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'series'
                    ? 'bg-[#E50914] text-white font-semibold shadow-md shadow-red-950/40'
                    : 'text-neutral-300 hover:text-white hover:bg-white/10'
                }`}
              >
                <Tv className="w-3.5 h-3.5 shrink-0" />
                <span>Séries</span>
              </button>
              <button
                id="nav-tab-movie"
                onClick={() => onTabChange('movie')}
                aria-current={activeTab === 'movie' ? 'page' : undefined}
                className={`cine-btn-primary relative h-9 px-3 lg:px-3.5 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'movie'
                    ? 'bg-[#E50914] text-white font-semibold shadow-md shadow-red-950/40'
                    : 'text-neutral-300 hover:text-white hover:bg-white/10'
                }`}
              >
                <Film className="w-3.5 h-3.5 shrink-0" />
                <span>Filmes</span>
              </button>
              <button
                id="nav-tab-channels"
                onClick={() => onTabChange('channels')}
                aria-current={activeTab === 'channels' ? 'page' : undefined}
                className={`cine-btn-primary h-9 transition-colors flex items-center gap-1.5 px-3 lg:px-3.5 rounded-lg cursor-pointer whitespace-nowrap shrink-0 border ${
                  activeTab === 'channels'
                    ? 'bg-[#E50914] text-white border-[#E50914] font-semibold shadow-md shadow-red-950/40'
                    : 'text-neutral-300 border-transparent hover:text-white hover:bg-red-950/35 hover:border-red-500/35'
                }`}
              >
                <Radio className={`w-3.5 h-3.5 shrink-0 ${activeTab === 'channels' ? 'text-white' : 'text-red-500'} cine-live-pulse`} />
                <span className="hidden xl:inline">Canais </span>
                <span>Ao Vivo</span>
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 cine-live-pulse ${activeTab === 'channels' ? 'bg-white' : 'bg-red-500'}`} />
              </button>
            </nav>

            {/* Expanded Search Bar filling space dynamically right after CineLocal logo */}
            <div
              ref={searchContainerRef}
              className={`hidden md:flex items-center transition-all duration-200 ease-out ${
                isExpanded
                  ? 'flex-1 opacity-100 max-w-full'
                  : 'w-0 opacity-0 pointer-events-none overflow-hidden'
              }`}
            >
              <div className="relative flex items-center w-full h-9 lg:h-10 bg-[#181818] border border-white/20 hover:border-white/30 focus-within:border-white/60 rounded-lg px-3.5 text-xs lg:text-sm transition-colors">
                <Search className="w-4 h-4 text-neutral-400 mr-2.5 shrink-0" />
                <input
                  ref={desktopSearchInputRef}
                  id="search-input"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Buscar filmes, séries, atores, diretores..."
                  className="bg-transparent border-none text-white focus:outline-none w-full text-sm placeholder-neutral-400"
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      onSearchChange('');
                      setIsSearchOpen(false);
                    }
                  }}
                />
                {searchQuery ? (
                  <button
                    onClick={() => {
                      onSearchChange('');
                      setIsSearchOpen(false);
                    }}
                    className="text-neutral-300 hover:text-white p-1.5 rounded-md hover:bg-white/10 transition-colors ml-1 shrink-0 cursor-pointer"
                    title="Limpar e fechar busca"
                    aria-label="Limpar e fechar busca"
                  >
                    <X className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    onClick={() => setIsSearchOpen(false)}
                    className="text-neutral-400 hover:text-white p-1.5 rounded-md hover:bg-white/10 transition-colors ml-1 shrink-0 cursor-pointer"
                    title="Fechar busca"
                    aria-label="Fechar busca"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right: Actions on Desktop & Tablet */}
          <div className="hidden md:flex items-center gap-1.5 lg:gap-2 shrink-0">
            {/* Search Toggle Button (Lupa) */}
            {!isExpanded && (
              <button
                id="search-toggle-btn"
                onClick={() => {
                  setIsSearchOpen(true);
                }}
                className="w-9 h-9 text-neutral-300 hover:text-white transition-colors rounded-lg hover:bg-white/10 cursor-pointer flex items-center justify-center shrink-0"
                title="Buscar filmes, séries, atores, diretores..."
                aria-label="Buscar"
              >
                <Search className="cine-icon-hover w-4 h-4 lg:w-5 lg:h-5" />
              </button>
            )}

            {/* Torrent Player Button */}
            <button
              id="torrent-player-btn"
              onClick={onOpenTorrentModal}
              className="h-9 flex items-center gap-1.5 px-2.5 lg:px-3 rounded-lg bg-transparent hover:bg-white/10 text-neutral-300 hover:text-white text-xs lg:text-sm font-medium transition-colors border border-transparent hover:border-white/10 cursor-pointer shrink-0 whitespace-nowrap"
              title="Abrir Player Torrent / Link Magnet"
            >
              <Radio className="cine-icon-hover w-4 h-4 shrink-0" />
              <span className="hidden xl:inline">Player </span>
              <span>Torrent</span>
            </button>

            {/* Nuvem Multi-PC Button */}
            {onOpenStorageNodesModal && (
              <button
                id="storage-nodes-navbar-btn"
                onClick={onOpenStorageNodesModal}
                className="h-9 flex items-center gap-1.5 px-2.5 lg:px-3 rounded-lg bg-transparent hover:bg-white/10 text-neutral-300 hover:text-white text-xs lg:text-sm font-medium transition-colors border border-transparent hover:border-white/10 cursor-pointer shrink-0 whitespace-nowrap"
                title="Nuvem Multi-PC (Conectar 2º PC / Tailscale)"
              >
                <Network className="cine-icon-hover w-4 h-4 shrink-0" />
                <span className="hidden xl:inline">Nuvem </span>
                <span>Multi-PC</span>
              </button>
            )}

            {/* Add Folder Button */}
            <button
              id="add-folder-btn"
              onClick={onOpenAddModal}
              className="h-9 flex items-center gap-1.5 px-3 lg:px-3.5 rounded-lg bg-white/12 hover:bg-white/20 border border-white/10 text-white text-xs lg:text-sm font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
              title="Adicionar pasta do PC pelo explorador nativo"
            >
              <Plus className="cine-icon-hover w-4 h-4 text-[#E50914] shrink-0" />
              <span className="hidden xl:inline">Adicionar </span>
              <span>Pasta</span>
              <span className="hidden 2xl:inline"> PC</span>
            </button>

            {/* Install PWA Button */}
            <PWAInstallButton />

            {/* TMDb Config button */}
            {onOpenTmdbModal && (
              <button
                id="tmdb-config-navbar-btn"
                onClick={onOpenTmdbModal}
                className="w-9 h-9 flex items-center justify-center text-neutral-300 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                title="Configurar TMDb (Capas e Sinopses)"
                aria-label="Configurar TMDb"
              >
                <Sparkles className="cine-icon-hover w-4 h-4 lg:w-5 lg:h-5" />
              </button>
            )}

            {/* System Status button */}
            <button
              id="system-status-btn"
              onClick={onOpenSystemModal}
              className="w-9 h-9 flex items-center justify-center text-neutral-300 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              title="Status do Sistema e Portabilidade"
              aria-label="Status do Sistema"
            >
              <HardDrive className="cine-icon-hover w-4 h-4 lg:w-5 lg:h-5" />
            </button>

            <button
              id="mobile-access-btn"
              onClick={() => setShowMobileAccess((isOpen) => !isOpen)}
              className={`w-9 h-9 flex items-center justify-center rounded-lg transition-colors cursor-pointer shrink-0 ${
                showMobileAccess
                  ? 'bg-white/15 text-white border border-white/20'
                  : 'text-neutral-300 hover:text-white hover:bg-white/10'
              }`}
              title="Acesso no celular"
              aria-label="Acesso no celular"
              aria-expanded={showMobileAccess}
            >
              <Smartphone className="cine-icon-hover w-4 h-4 lg:w-5 lg:h-5" />
            </button>
          </div>

          {/* Right: Actions on Mobile (44px+ touch targets) */}
          <div className="flex md:hidden items-center gap-1.5 shrink-0">
            <button
              id="mobile-search-toggle"
              onClick={() => setIsSearchOpen(true)}
              className="min-w-[44px] min-h-[44px] text-neutral-200 hover:text-white active:bg-white/10 rounded-lg transition-colors cursor-pointer flex items-center justify-center"
              title="Buscar"
              aria-label="Buscar"
            >
              <Search className="w-5 h-5" />
            </button>

            <button
              id="mobile-add-folder-btn"
              onClick={onOpenAddModal}
              className="min-w-[44px] min-h-[44px] bg-[#E50914] hover:bg-[#c90812] text-white rounded-lg active:scale-95 transition-colors shadow cursor-pointer flex items-center justify-center"
              title="Adicionar Pasta do PC"
              aria-label="Adicionar Pasta do PC"
            >
              <Plus className="w-5 h-5" />
            </button>

            <button
              id="mobile-torrent-btn"
              onClick={onOpenTorrentModal}
              className="min-w-[44px] min-h-[44px] bg-[#181818] text-amber-400 border border-white/15 hover:border-white/30 rounded-lg active:scale-95 transition-colors cursor-pointer flex items-center justify-center"
              title="Player Torrent"
              aria-label="Player Torrent"
            >
              <Radio className="w-5 h-5" />
            </button>

            <button
              id="mobile-menu-toggle"
              onClick={() => setShowMobileMenu(!showMobileMenu)}
              className="min-w-[44px] min-h-[44px] text-neutral-200 hover:text-white active:bg-white/10 rounded-lg transition-colors cursor-pointer flex items-center justify-center"
              title="Menu de Ferramentas"
              aria-label="Menu de Ferramentas"
            >
              <MoreVertical className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Mobile Fullscreen Header Search Bar Overlay */}
        {isExpanded && (
          <div className="md:hidden absolute inset-0 bg-[#141414] px-3 sm:px-4 flex items-center justify-between gap-2 z-50 border-b border-white/10">
            <div className="flex items-center flex-1 min-h-[42px] bg-[#181818] border border-white/20 focus-within:border-white/50 rounded-lg px-3 py-1.5">
              <Search className="w-4 h-4 text-neutral-400 mr-2 shrink-0" />
              <input
                id="mobile-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Buscar filmes, séries, atores, diretores..."
                className="bg-transparent border-none text-white focus:outline-none w-full text-base sm:text-sm placeholder-neutral-400"
                autoFocus
              />
              {searchQuery && (
                <button
                  onClick={() => onSearchChange('')}
                  className="p-2 text-neutral-300 hover:text-white"
                  aria-label="Limpar busca"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              onClick={() => {
                setIsSearchOpen(false);
                onSearchChange('');
              }}
              className="min-h-[42px] text-sm font-semibold text-neutral-200 hover:text-white px-3.5 rounded-lg bg-[#202020] border border-white/10 shrink-0 cursor-pointer"
            >
              Fechar
            </button>
          </div>
        )}

        <AnimatePresence>
          {showMobileAccess && (
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: -8, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={prefersReduced ? { opacity: 0, transition: { duration: 0.01 } } : { opacity: 0, y: -6, scale: 0.985 }}
              transition={prefersReduced ? { duration: 0.01 } : { duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="absolute left-3 right-3 sm:left-auto sm:right-6 lg:right-8 top-full mt-2 w-auto sm:w-[min(92vw,52rem)] max-h-[calc(100dvh-5rem)] overflow-y-auto shadow-2xl rounded-xl cine-glass-modal border"
            >
              <MobileAccessBanner onCloseBanner={() => setShowMobileAccess(false)} />
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Mobile Drawer / Action Sheet Modal */}
      <AnimatePresence>
        {showMobileMenu && (
          <motion.div
            initial={prefersReduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReduced ? { opacity: 0, transition: { duration: 0.01 } } : { opacity: 0 }}
            transition={prefersReduced ? { duration: 0.01 } : { duration: 0.18, ease: 'easeOut' }}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 md:hidden"
            onClick={() => setShowMobileMenu(false)}
          >
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={prefersReduced ? { opacity: 0, transition: { duration: 0.01 } } : { opacity: 0, y: 20, scale: 0.985 }}
              transition={prefersReduced ? { duration: 0.01 } : { duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-md cine-glass-modal rounded-t-2xl sm:rounded-2xl border-t sm:border p-5 pb-7 text-neutral-200 space-y-4 shadow-2xl max-h-[88dvh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
            {/* Sheet Handle */}
            <div className="w-12 h-1 bg-neutral-600 rounded-full mx-auto mb-2 sm:hidden" />

            {/* Title & Close */}
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-md bg-[#E50914] flex items-center justify-center font-black text-white text-base">
                  C
                </div>
                <span className="font-bold text-white text-base">Ferramentas CineLocal</span>
              </div>
              <button
                onClick={() => setShowMobileMenu(false)}
                className="min-w-[40px] min-h-[40px] rounded-full bg-white/10 text-neutral-300 hover:text-white flex items-center justify-center"
                aria-label="Fechar menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Menu Action List */}
            <div className="space-y-2.5 text-sm">
              <button
                onClick={() => {
                  setShowMobileMenu(false);
                  setShowMobileAccess(true);
                }}
                className="w-full flex items-center space-x-3 p-3.5 min-h-[56px] rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-left transition-colors cursor-pointer"
              >
                <div className="p-2 rounded-lg bg-white/10 text-neutral-200 shrink-0">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-white">Acesso no Celular</div>
                  <div className="text-xs text-neutral-300">Endereço e instruções para outros dispositivos</div>
                </div>
              </button>

              <button
                onClick={() => {
                  setShowMobileMenu(false);
                  onOpenAddModal();
                }}
                className="w-full flex items-center space-x-3 p-3.5 min-h-[56px] rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-left transition-colors cursor-pointer"
              >
                <div className="p-2 rounded-lg bg-red-600/20 text-[#E50914] shrink-0">
                  <FolderPlus className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-white">Adicionar Pasta do PC</div>
                  <div className="text-xs text-neutral-300">Escaneie vídeos do seu computador ou pendrive</div>
                </div>
              </button>

              <button
                onClick={() => {
                  setShowMobileMenu(false);
                  onOpenTorrentModal();
                }}
                className="w-full flex items-center space-x-3 p-3.5 min-h-[56px] rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-left transition-colors cursor-pointer"
              >
                <div className="p-2 rounded-lg bg-amber-500/20 text-amber-400 shrink-0">
                  <Radio className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-white">Player Torrent & Magnet</div>
                  <div className="text-xs text-neutral-300">Reproduza vídeos diretamente por links P2P</div>
                </div>
              </button>

              {onOpenStorageNodesModal && (
                <button
                  onClick={() => {
                    setShowMobileMenu(false);
                    onOpenStorageNodesModal();
                  }}
                  className="w-full flex items-center space-x-3 p-3.5 min-h-[56px] rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-left transition-colors cursor-pointer"
                >
                  <div className="p-2 rounded-lg bg-purple-500/20 text-purple-300 shrink-0">
                    <Network className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-white">Nuvem Privada Multi-PC</div>
                    <div className="text-xs text-neutral-300">Conecte computadores em outros estados (Piauí / PE) via Tailscale</div>
                  </div>
                </button>
              )}

              {onOpenTmdbModal && (
                <button
                  onClick={() => {
                    setShowMobileMenu(false);
                    onOpenTmdbModal();
                  }}
                  className="w-full flex items-center space-x-3 p-3.5 min-h-[56px] rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-left transition-colors cursor-pointer"
                >
                  <div className="p-2 rounded-lg bg-pink-500/20 text-pink-300 shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-white">Capas e Sinopses (TMDb)</div>
                    <div className="text-xs text-neutral-300">Configurar metadados automáticos em HD</div>
                  </div>
                </button>
              )}

              <button
                onClick={() => {
                  setShowMobileMenu(false);
                  onOpenSystemModal();
                }}
                className="w-full flex items-center space-x-3 p-3.5 min-h-[56px] rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-left transition-colors cursor-pointer"
              >
                <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-300 shrink-0">
                  <HardDrive className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-white">Status do Sistema e Portabilidade</div>
                  <div className="text-xs text-neutral-300">Verifique o FFmpeg, acelerador de vídeo e dados local</div>
                </div>
              </button>

              <div className="pt-2 flex items-center justify-between gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    setShowMobileMenu(false);
                    onOpenSystemModal();
                  }}
                  className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-lg bg-emerald-950/60 border border-emerald-700/60 text-emerald-300 text-xs font-mono cursor-pointer"
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>100% Offline (Local)</span>
                </button>

                <PWAInstallButton />
              </div>
            </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        id="mobile-bottom-nav"
        aria-label="Navegação inferior"
        className="fixed bottom-0 left-0 right-0 z-40 cine-glass-navbar border-t md:hidden px-2 py-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] flex items-center justify-around"
      >
        <button
          onClick={() => onTabChange('all')}
          className={`flex flex-col items-center justify-center flex-1 min-h-[48px] py-1 rounded-lg transition-colors cursor-pointer ${
            activeTab === 'all' ? 'text-[#E50914] font-semibold' : 'text-neutral-300 hover:text-white'
          }`}
        >
          <Home className="w-5 h-5 mb-0.5" />
          <span className="text-[11px] leading-tight">Início</span>
        </button>

        <button
          onClick={() => onTabChange('series')}
          className={`flex flex-col items-center justify-center flex-1 min-h-[48px] py-1 rounded-lg transition-colors cursor-pointer ${
            activeTab === 'series' ? 'text-[#E50914] font-semibold' : 'text-neutral-300 hover:text-white'
          }`}
        >
          <Tv className="w-5 h-5 mb-0.5" />
          <span className="text-[11px] leading-tight">Séries</span>
        </button>

        <button
          onClick={() => onTabChange('movie')}
          className={`flex flex-col items-center justify-center flex-1 min-h-[48px] py-1 rounded-lg transition-colors cursor-pointer ${
            activeTab === 'movie' ? 'text-[#E50914] font-semibold' : 'text-neutral-300 hover:text-white'
          }`}
        >
          <Film className="w-5 h-5 mb-0.5" />
          <span className="text-[11px] leading-tight">Filmes</span>
        </button>

        <button
          onClick={() => onTabChange('channels')}
          className={`flex flex-col items-center justify-center flex-1 min-h-[48px] py-1 rounded-lg transition-colors cursor-pointer relative ${
            activeTab === 'channels' ? 'text-[#E50914] font-bold' : 'text-neutral-300 hover:text-red-400'
          }`}
        >
          <div className="relative">
            <Radio className="w-5 h-5 mb-0.5" />
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-red-500 cine-live-pulse" />
          </div>
          <span className="text-[11px] leading-tight">Ao Vivo</span>
        </button>
      </nav>
    </>
  );
};
