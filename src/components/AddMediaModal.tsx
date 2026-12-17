import React, { useState, useEffect } from 'react';
import { X, FolderPlus, FolderSearch, AlertCircle, Loader2, FolderOpen } from 'lucide-react';
import { FolderBrowser } from './FolderBrowser';
import { ModalMotionBackdrop, ModalMotionPanel } from './MotionPrimitives';

interface AddMediaModalProps {
  onClose: () => void;
  onAddFolder: (folderPath: string, title?: string, nodeId?: string) => Promise<void>;
  initialFolderPath?: string;
  onOpenNodesModal?: () => void;
}

export const AddMediaModal: React.FC<AddMediaModalProps> = ({
  onClose,
  onAddFolder,
  initialFolderPath = '',
  onOpenNodesModal,
}) => {
  const [folderPath, setFolderPath] = useState(initialFolderPath);
  const [selectedNodeId, setSelectedNodeId] = useState<string>('local');
  const [title, setTitle] = useState('');
  const [titleWasEdited, setTitleWasEdited] = useState(false);
  const [showBrowser, setShowBrowser] = useState(!initialFolderPath);
  const [isScanning, setIsScanning] = useState(false);
  const [isPickingNative, setIsPickingNative] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialFolderPath) {
      setFolderPath(initialFolderPath);
      setShowBrowser(false);
      setTitleWasEdited(false);
      // Auto fill title from folder name if empty
      const parts = initialFolderPath.replace(/\\/g, '/').split('/').filter(Boolean);
      const folderName = parts[parts.length - 1];
      if (folderName && !title) {
        setTitle(folderName);
      }
    }
  }, [initialFolderPath]);

  const handleOpenNativeExplorer = async () => {
    setIsPickingNative(true);
    setError(null);
    try {
      const res = await fetch('/api/system/pick-folder', { method: 'POST' });
      const data = await res.json();
      if (data.success && data.folderPath) {
        setFolderPath(data.folderPath);
        setShowBrowser(false);
        const parts = data.folderPath.replace(/\\/g, '/').split('/').filter(Boolean);
        const folderName = parts[parts.length - 1];
        if (folderName && !titleWasEdited) {
          setTitle(folderName);
        }
        return;
      } else if (data.cancelled) {
        // User cancelled picker dialog
        return;
      } else if (data.unsupported) {
        // If native GUI on server is unsupported, try browser native directory picker if available
        if (typeof (window as any).showDirectoryPicker === 'function') {
          try {
            const handle = await (window as any).showDirectoryPicker();
            if (handle && handle.name) {
              setFolderPath(`./${handle.name}`);
              if (!titleWasEdited) setTitle(handle.name);
              return;
            }
          } catch (err: any) {
            if (err.name !== 'AbortError') {
              setError('Selecione uma pasta utilizando a árvore abaixo.');
            }
            return;
          }
        }
        setError('Explorador gráfico indisponível no ambiente atual. Utilize o navegador de pastas abaixo.');
        setShowBrowser(true);
      }
    } catch (err: any) {
      setError(err.message || 'Erro ao abrir explorador');
    } finally {
      setIsPickingNative(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!folderPath.trim()) {
      setError('Informe o caminho da pasta onde estão os vídeos.');
      return;
    }

    setError(null);
    setIsScanning(true);
    try {
      const explicitTitle = titleWasEdited ? title.trim() || undefined : undefined;
      await onAddFolder(folderPath.trim(), explicitTitle, selectedNodeId);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Erro ao escanear pasta');
    } finally {
      setIsScanning(false);
    }
  };

  return (
    <ModalMotionBackdrop
      id="add-media-modal-backdrop"
      className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <ModalMotionPanel
        id="add-media-modal"
        className="relative w-full max-w-xl cine-glass-modal rounded-2xl overflow-hidden border p-5 sm:p-6 text-neutral-200 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="absolute top-4 right-4 min-w-[40px] min-h-[40px] rounded-full bg-white/[0.06] hover:bg-neutral-700 border border-white/10 text-neutral-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Title */}
        <div className="flex items-center space-x-3 mb-5 pr-10">
          <div className="w-10 h-10 rounded-xl bg-[#E50914]/20 border border-[#E50914]/40 flex items-center justify-center text-[#E50914] shrink-0">
            <FolderPlus className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-white">Adicionar Série ou Filme</h2>
            <p className="text-xs text-neutral-300">
              Escaneia vídeos (MP4, MKV, AVI, WebM) e extrai temporadas e episódios
            </p>
          </div>
        </div>

        {/* Error Notification */}
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-950/50 border border-red-800/60 flex items-start space-x-2 text-xs text-red-200">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <label className="text-xs font-semibold text-neutral-200">Caminho da Pasta no PC</label>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  id="open-native-dialog-btn"
                  onClick={handleOpenNativeExplorer}
                  disabled={isPickingNative}
                  className="text-xs text-amber-400 hover:text-amber-300 flex items-center space-x-1 font-semibold py-1 cursor-pointer"
                  title="Abrir a janela do explorador nativo do Windows ou do sistema"
                >
                  {isPickingNative ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Aguardando seleção...</span>
                    </>
                  ) : (
                    <>
                      <FolderOpen className="w-3.5 h-3.5" />
                      <span>Abrir Explorador do PC</span>
                    </>
                  )}
                </button>
                <span className="text-neutral-600 hidden sm:inline">|</span>
                <button
                  type="button"
                  onClick={() => setShowBrowser(!showBrowser)}
                  className="text-xs text-neutral-300 hover:text-white flex items-center space-x-1 py-1 cursor-pointer"
                >
                  <FolderSearch className="w-3.5 h-3.5" />
                  <span>{showBrowser ? 'Ocultar Pastas' : 'Navegar no Servidor'}</span>
                </button>
              </div>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={folderPath}
                onChange={(e) => setFolderPath(e.target.value)}
                placeholder="Ex: C:\Series\Stranger Things ou ./demo_media"
                className="flex-1 min-w-0 min-h-[42px] bg-[#111111] border border-white/15 rounded-lg px-3.5 py-2 text-base sm:text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-[#E50914] font-mono"
                required
              />
              <button
                type="button"
                id="btn-trigger-system-explorer"
                onClick={handleOpenNativeExplorer}
                disabled={isPickingNative}
                className="shrink-0 min-h-[42px] px-3.5 py-2 rounded-lg bg-[#202020] hover:bg-neutral-700 border border-white/15 text-neutral-100 text-xs font-semibold flex items-center space-x-1.5 transition-colors cursor-pointer"
                title="Abrir explorador de arquivos nativo do sistema"
              >
                {isPickingNative ? (
                  <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                ) : (
                  <FolderOpen className="w-4 h-4 text-amber-400" />
                )}
                <span className="hidden sm:inline">Explorador do PC</span>
              </button>
            </div>
          </div>

          {/* Folder Browser */}
          {showBrowser && (
            <div className="animate-in fade-in duration-150">
              <div className="text-[11px] text-neutral-300 mb-1.5">Selecione o computador e a pasta do acervo:</div>
              <FolderBrowser
                onSelectPath={(path, nodeId) => {
                  setFolderPath(path);
                  if (nodeId) setSelectedNodeId(nodeId);
                  const parts = path.replace(/\\/g, '/').split('/').filter(Boolean);
                  const folderName = parts[parts.length - 1];
                  if (folderName && !titleWasEdited) {
                    setTitle(folderName);
                  }
                }}
                currentSelected={folderPath}
                onOpenNodesModal={onOpenNodesModal}
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-neutral-200 mb-1.5">
              Título Personalizado <span className="text-neutral-400 font-normal">(opcional)</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitleWasEdited(true);
                setTitle(e.target.value);
              }}
              placeholder="Deixe em branco para usar o nome da pasta"
              className="w-full min-h-[42px] bg-[#111111] border border-white/15 rounded-lg px-3.5 py-2 text-base sm:text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-[#E50914]"
            />
          </div>

          {/* Buttons */}
          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 py-2 rounded-lg bg-[#202020] hover:bg-neutral-700 border border-white/10 text-neutral-200 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={isScanning}
              className="cine-btn-primary min-h-[42px] flex items-center space-x-2 px-5 py-2 rounded-lg bg-[#E50914] hover:bg-[#b80710] text-white text-xs sm:text-sm font-bold transition-all shadow-lg active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              {isScanning ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Escaneando...</span>
                </>
              ) : (
                <span>Escanear Pasta</span>
              )}
            </button>
          </div>
        </form>
      </ModalMotionPanel>
    </ModalMotionBackdrop>
  );
};

