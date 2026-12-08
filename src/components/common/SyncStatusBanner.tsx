import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, RefreshCw, X } from 'lucide-react';
import {
  clearRecoveredNotice,
  getSyncStatus,
  subscribeToSyncStatus,
  SyncStatus
} from '../../services/firestoreSync';

/**
 * Faixa de aviso caso a sincronização com o Firebase falhe (ex: regras expiradas ou sem internet),
 * ou confirmação rápida quando cadastros locais retidos no aparelho são enviados para a nuvem.
 */
export const SyncStatusBanner: React.FC = () => {
  const [status, setStatus] = useState<SyncStatus>(() => getSyncStatus());

  useEffect(() => {
    return subscribeToSyncStatus(next => setStatus({ ...next }));
  }, []);

  useEffect(() => {
    if (status.recoveredCount <= 0 || status.error) return;
    const timer = window.setTimeout(() => {
      clearRecoveredNotice();
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [status.recoveredCount, status.error]);

  if (status.error) {
    return (
      <div className="bg-rose-500/15 border-b border-rose-500/40 text-rose-200">
        <div className="max-w-7xl mx-auto px-4 py-2.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-start sm:items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5 sm:mt-0" />
            <span>
              <strong className="text-rose-300">Atenção:</strong> {status.error}
            </span>
          </div>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-100 font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Tentar novamente</span>
          </button>
        </div>
      </div>
    );
  }

  if (status.recoveredCount > 0) {
    return (
      <div className="bg-emerald-500/15 border-b border-emerald-500/40 text-emerald-200">
        <div className="max-w-7xl mx-auto px-4 py-2 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              <strong>Sincronização concluída!</strong> {status.recoveredCount}{' '}
              {status.recoveredCount === 1 ? 'cadastro deste aparelho foi enviado' : 'cadastros deste aparelho foram enviados'} para a nuvem.
            </span>
          </div>
          <button
            type="button"
            onClick={clearRecoveredNotice}
            className="p-1 rounded-md text-emerald-300 hover:text-white transition-colors cursor-pointer"
            aria-label="Fechar aviso"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  return null;
};

