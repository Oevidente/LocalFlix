import React, { useState } from 'react';
import { X, FolderSync, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { MediaItem } from '../types';
import { FolderBrowser } from './FolderBrowser';
import { ModalMotionBackdrop, ModalMotionPanel } from './MotionPrimitives';

interface RelocateModalProps {
  media: MediaItem;
  onClose: () => void;
  onRelocate: (mediaId: string, newPath: string) => Promise<void>;
}

export const RelocateModal: React.FC<RelocateModalProps> = ({
  media,
  onClose,
  onRelocate,
}) => {
  const [newPath, setNewPath] = useState(media.folderPath);
  const [isRelocating, setIsRelocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPath.trim()) {
      setError('Informe o novo caminho da pasta.');
      return;
    }

    setError(null);
    setIsRelocating(true);
    try {
      await onRelocate(media.id, newPath.trim());
      onClose();
    } catch (err: any) {
      setError(err.message || 'Erro ao relocalizar pasta');
    } finally {
      setIsRelocating(false);
    }
  };

  return (
    <ModalMotionBackdrop
      id="relocate-modal-backdrop"
      className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <ModalMotionPanel
        id="relocate-modal"
        className="relative w-full max-w-lg cine-glass-modal rounded-2xl overflow-hidden border p-5 sm:p-6 text-neutral-200 my-auto"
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
          <div className="w-10 h-10 rounded-xl bg-blue-950/60 border border-blue-700/50 flex items-center justify-center text-blue-400 shrink-0">
            <FolderSync className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-white">Relocalizar Pasta</h2>
            <p className="text-xs text-neutral-300">
              Atualiza a pasta caso a letra do drive (pendrive) ou diretório tenha mudado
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

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Current Info */}
          <div className="p-3 rounded-xl bg-[#111111] border border-white/10 text-xs">
            <div className="text-neutral-400 mb-1">Caminho atual registrado:</div>
            <div className="font-mono text-neutral-200 break-all">{media.folderPath}</div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-200 mb-1.5">
              Novo Caminho da Pasta
            </label>
            <input
              type="text"
              value={newPath}
              onChange={(e) => setNewPath(e.target.value)}
              className="w-full min-h-[42px] bg-[#111111] border border-white/15 rounded-lg px-3.5 py-2 text-base sm:text-xs text-white focus:outline-none focus:border-blue-500 font-mono"
              required
            />
          </div>

          {/* Quick Folder Browser */}
          <div>
            <div className="text-[11px] text-neutral-300 mb-1.5">Selecione o novo local:</div>
            <FolderBrowser onSelectPath={(path) => setNewPath(path)} currentSelected={newPath} />
          </div>

          <div className="pt-2 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 py-2 rounded-lg bg-[#202020] hover:bg-neutral-700 border border-white/10 text-neutral-200 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={isRelocating}
              className="cine-btn-primary min-h-[42px] flex items-center space-x-2 px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold transition-all shadow-lg active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              {isRelocating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Atualizando...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Salvar Novo Local</span>
                </>
              )}
            </button>
          </div>
        </form>
      </ModalMotionPanel>
    </ModalMotionBackdrop>
  );
};
