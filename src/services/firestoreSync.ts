import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  deleteDoc,
  getDocs,
  writeBatch
} from 'firebase/firestore';
import { db } from './firebase';

// ---------------------------------------------------------------------------
// Status da sincronização com o banco (para avisar o usuário na tela)
// ---------------------------------------------------------------------------

export interface SyncStatus {
  /** Mensagem de erro quando o banco recusa leitura/gravação. null = tudo ok. */
  error: string | null;
  /** Código original do erro (ex: 'permission-denied'). */
  errorCode: string | null;
  /** Quantidade de cadastros deste aparelho enviados para a nuvem na recuperação. */
  recoveredCount: number;
}

let syncStatus: SyncStatus = { error: null, errorCode: null, recoveredCount: 0 };
const failedCollections = new Set<string>();
const statusListeners = new Set<(status: SyncStatus) => void>();

function emitStatus() {
  statusListeners.forEach(listener => listener(syncStatus));
}

function describeError(err: any): string {
  const code = err?.code || '';
  if (code === 'permission-denied') {
    return 'Sincronização bloqueada no Firebase (permissão expirada ou negada). Os dados estão ficando salvos apenas neste aparelho.';
  }
  if (code === 'unavailable') {
    return 'Sem conexão com o banco de dados na nuvem. Os dados estão salvos neste aparelho.';
  }
  return err?.message || 'Falha de comunicação com o banco de dados na nuvem.';
}

function reportFailure(collectionName: string, err: any) {
  failedCollections.add(collectionName);
  syncStatus = {
    ...syncStatus,
    error: describeError(err),
    errorCode: err?.code || 'unknown'
  };
  emitStatus();
}

function reportSuccess(collectionName: string) {
  if (!failedCollections.has(collectionName)) return;
  failedCollections.delete(collectionName);
  if (failedCollections.size === 0 && syncStatus.error) {
    syncStatus = { ...syncStatus, error: null, errorCode: null };
    emitStatus();
  }
}

function reportRecovered(count: number) {
  if (count <= 0) return;
  syncStatus = { ...syncStatus, recoveredCount: syncStatus.recoveredCount + count };
  emitStatus();
}

export function clearRecoveredNotice() {
  if (syncStatus.recoveredCount === 0) return;
  syncStatus = { ...syncStatus, recoveredCount: 0 };
  emitStatus();
}

export function getSyncStatus(): SyncStatus {
  return syncStatus;
}

export function subscribeToSyncStatus(listener: (status: SyncStatus) => void): () => void {
  statusListeners.add(listener);
  return () => {
    statusListeners.delete(listener);
  };
}

// ---------------------------------------------------------------------------
// Controle de "seed" inicial (dados padrão)
// ---------------------------------------------------------------------------

const SEEDED_STORAGE_KEY = 'modbox_firestore_seeded_v1';

function isCollectionSeeded(collectionName: string): boolean {
  try {
    const raw = localStorage.getItem(SEEDED_STORAGE_KEY);
    if (!raw) return false;
    const list: string[] = JSON.parse(raw);
    return Array.isArray(list) && list.includes(collectionName);
  } catch {
    return false;
  }
}

function markCollectionSeeded(collectionName: string): void {
  try {
    const raw = localStorage.getItem(SEEDED_STORAGE_KEY);
    const list: string[] = raw ? JSON.parse(raw) : [];
    if (!list.includes(collectionName)) {
      list.push(collectionName);
      localStorage.setItem(SEEDED_STORAGE_KEY, JSON.stringify(list));
    }
  } catch {
    // ignore storage errors
  }
}

// ---------------------------------------------------------------------------
// Recuperação: envia para a nuvem cadastros que ficaram salvos só neste aparelho
// ---------------------------------------------------------------------------

const RECOVERY_STORAGE_KEY = 'modbox_local_recovery_v1';

function isRecoveryDone(collectionName: string): boolean {
  try {
    const raw = localStorage.getItem(RECOVERY_STORAGE_KEY);
    const list: string[] = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) && list.includes(collectionName);
  } catch {
    return false;
  }
}

function markRecoveryDone(collectionName: string): void {
  try {
    const raw = localStorage.getItem(RECOVERY_STORAGE_KEY);
    const list: string[] = raw ? JSON.parse(raw) : [];
    if (!list.includes(collectionName)) {
      list.push(collectionName);
      localStorage.setItem(RECOVERY_STORAGE_KEY, JSON.stringify(list));
    }
  } catch {
    // ignore storage errors
  }
}

function readLocalItems<T extends { id: string }>(localStorageKey?: string): T[] {
  if (!localStorageKey) return [];
  try {
    const raw = localStorage.getItem(localStorageKey);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter(item => item && typeof item.id === 'string') : [];
  } catch {
    return [];
  }
}

/**
 * Apenas cadastros criados de verdade pelo usuário possuem carimbo de data/hora no ID
 * (ex: "adm-1764980000000", "col-1764980000000", "sale-1764980000000").
 * IDs fixos como "sale-001", "col-01" ou "cnt-01" são dados de demonstração antigos
 * e nunca são reenviados, para não trazê-los de volta.
 */
const isUserCreatedId = (id: string) => /\d{12,}/.test(id);

// ---------------------------------------------------------------------------
// Assinatura em tempo real
// ---------------------------------------------------------------------------

/**
 * Assina uma coleção do Firestore em tempo real.
 * Se `localStorageKey` for informado, na primeira conexão bem-sucedida os cadastros
 * criados neste aparelho que ainda não existem na nuvem são enviados ao Firestore
 * antes de atualizar o estado local — evitando perda de dados criados offline/bloqueados.
 */
export function subscribeToCollection<T extends { id: string }>(
  collectionName: string,
  onUpdate: (items: T[]) => void,
  initialData: T[],
  localStorageKey?: string
): () => void {
  const colRef = collection(db, collectionName);
  let recoveryChecked = isRecoveryDone(collectionName);

  // Captura os itens locais no momento da montagem, antes de qualquer atualização vinda da nuvem
  const initialLocalItems = readLocalItems<T>(localStorageKey);

  // Check if seeding is needed (only if never seeded/modified before)
  getDocs(colRef)
    .then((snapshot: any) => {
      reportSuccess(collectionName);
      if (snapshot.empty && initialData.length > 0 && !isCollectionSeeded(collectionName)) {
        markCollectionSeeded(collectionName);
        // Se houver versão local de um item inicial (ex: adm-01 com PIN alterado), preserva a local
        const seedSource = initialData.map(initItem => {
          const localMatch = initialLocalItems.find(l => l.id === initItem.id);
          return localMatch || initItem;
        });
        const batch = writeBatch(db);
        seedSource.forEach((item) => {
          const docRef = doc(colRef, item.id);
          batch.set(docRef, JSON.parse(JSON.stringify(item)));
        });
        batch.commit().catch((err: any) => {
          reportFailure(collectionName, err);
          console.warn(`[Firestore] Could not seed ${collectionName}:`, err);
        });
      } else if (!snapshot.empty) {
        markCollectionSeeded(collectionName);
      }
    })
    .catch((err: any) => {
      reportFailure(collectionName, err);
      console.warn(`[Firestore] Initial check failed for ${collectionName}:`, err);
    });

  // Real-time listener — updates state whenever Firestore changes (including deletions)
  const unsubscribe = onSnapshot(
    colRef,
    (snapshot: any) => {
      const items: T[] = snapshot.docs.map((docSnap: any) => docSnap.data() as T);
      const fromCache = Boolean(snapshot.metadata?.fromCache);

      // Sem resposta do servidor e cache do Firestore vazio: preserva os dados locais na tela
      if (fromCache && items.length === 0) return;
      if (!fromCache) reportSuccess(collectionName);

      // Recuperação automática (uma vez por aparelho/coleção, somente com resposta real do servidor)
      if (!recoveryChecked && !fromCache) {
        recoveryChecked = true;
        const cloudIds = new Set(items.map(item => item.id));
        const currentLocal = readLocalItems<T>(localStorageKey);
        const candidates = currentLocal.length > 0 ? currentLocal : initialLocalItems;

        const localOnly = candidates.filter(
          item => !cloudIds.has(item.id) && isUserCreatedId(item.id)
        );

        if (localOnly.length === 0) {
          markRecoveryDone(collectionName);
        } else {
          // Mantém imediatamente na tela a união da nuvem + cadastros locais
          onUpdate([...items, ...localOnly]);

          const batch = writeBatch(db);
          localOnly.forEach(item => {
            batch.set(doc(colRef, item.id), JSON.parse(JSON.stringify(item)));
          });
          batch
            .commit()
            .then(() => {
              markRecoveryDone(collectionName);
              markCollectionSeeded(collectionName);
              reportRecovered(localOnly.length);
              console.info(`[Firestore] ${localOnly.length} cadastro(s) local(is) enviado(s) para ${collectionName}.`);
            })
            .catch((err: any) => {
              recoveryChecked = false;
              reportFailure(collectionName, err);
              console.warn(`[Firestore] Falha ao enviar cadastros locais de ${collectionName}:`, err);
            });
          return;
        }
      }

      onUpdate(items);
    },
    (error: any) => {
      reportFailure(collectionName, error);
      console.warn(`[Firestore] Listener error on ${collectionName}:`, error);
    }
  );

  return unsubscribe;
}

/**
 * Saves or updates a document in Firestore.
 * Automatically sanitizes the item to remove `undefined` fields, which Firestore rejects.
 */
export async function setFirestoreDoc<T extends { id: string }>(
  collectionName: string,
  item: T
): Promise<void> {
  try {
    markCollectionSeeded(collectionName);
    const docRef = doc(db, collectionName, item.id);
    const cleanItem = JSON.parse(JSON.stringify(item));
    await setDoc(docRef, cleanItem, { merge: true });
    reportSuccess(collectionName);
  } catch (err) {
    reportFailure(collectionName, err);
    console.warn(`[Firestore] Error setting ${collectionName}/${item.id}:`, err);
  }
}

/**
 * Deletes a document from Firestore.
 */
export async function deleteFirestoreDoc(
  collectionName: string,
  id: string
): Promise<void> {
  try {
    markCollectionSeeded(collectionName);
    const docRef = doc(db, collectionName, id);
    await deleteDoc(docRef);
    reportSuccess(collectionName);
  } catch (err) {
    reportFailure(collectionName, err);
    console.warn(`[Firestore] Error deleting ${collectionName}/${id}:`, err);
  }
}
