import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { db, handleFirestoreError, OperationType, storage, testConnection } from '../lib/firebase';
import { generateId, getTodayMX, MX_TIMEZONE, roundMoney } from '../lib/format';
import {
  BudgetRecord,
  computeLevelFromXp,
  CustomCategory,
  DebtPaymentRecord,
  DebtRecord,
  GameRecord,
  JournalEntryRecord,
  NosotrosRecord,
  PersonalGoalRecord,
  ReceivablePaymentRecord,
  ReceivableRecord,
  SavingsContributionRecord,
  SavingsGoalRecord,
  TaskRecord,
  TransactionKind,
  TransactionRecord,
  UserProfile,
  WorkExpenseRecord,
  WorkTripRecord,
  XpEventRecord,
} from '../lib/types';
import { useAuth } from './AuthContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { ToastMessage } from '../components/ui/Primitives';

export type SyncState = 'loading' | 'synced' | 'pending' | 'offline' | 'error';

interface BackupPayload {
  app: 'PUCHITO OS';
  version: number;
  exportedAt: string;
  profile: UserProfile | null;
  collections: {
    transactions: TransactionRecord[];
    categories: CustomCategory[];
    receivables: ReceivableRecord[];
    receivablePayments: ReceivablePaymentRecord[];
    debts: DebtRecord[];
    debtPayments: DebtPaymentRecord[];
    budgets: BudgetRecord[];
    savingsGoals: SavingsGoalRecord[];
    savingsContributions: SavingsContributionRecord[];
    goals: PersonalGoalRecord[];
    tasks: TaskRecord[];
    xpEvents: XpEventRecord[];
    workTrips: WorkTripRecord[];
    workExpenses: WorkExpenseRecord[];
    journalEntries: JournalEntryRecord[];
    games: GameRecord[];
    nosotrosItems: NosotrosRecord[];
  };
}

interface DataContextValue {
  profile: UserProfile | null;
  transactions: TransactionRecord[];
  categories: CustomCategory[];
  receivables: ReceivableRecord[];
  receivablePayments: ReceivablePaymentRecord[];
  debts: DebtRecord[];
  debtPayments: DebtPaymentRecord[];
  budgets: BudgetRecord[];
  savingsGoals: SavingsGoalRecord[];
  savingsContributions: SavingsContributionRecord[];
  goals: PersonalGoalRecord[];
  tasks: TaskRecord[];
  xpEvents: XpEventRecord[];
  workTrips: WorkTripRecord[];
  workExpenses: WorkExpenseRecord[];
  journalEntries: JournalEntryRecord[];
  games: GameRecord[];
  nosotrosItems: NosotrosRecord[];
  syncState: SyncState;
  lastError: string | null;
  toasts: ToastMessage[];
  notify: (type: ToastMessage['type'], text: string) => void;
  dismissToast: (id: string) => void;

  // Profile & XP
  updateUserProfile: (patch: Partial<Pick<UserProfile, 'displayName' | 'gamerTag' | 'gamerBio' | 'favoriteQuoteIndex'>>) => Promise<void>;
  awardXpOnce: (eventKey: string, sourceType: string, sourceId: string, points: number, label: string) => Promise<boolean>;

  // Finance
  addTransaction: (data: Omit<TransactionRecord, 'id' | 'ownerId' | 'cashDelta'> & { cashDelta?: number }) => Promise<string>;
  updateTransaction: (id: string, patch: Omit<TransactionRecord, 'id' | 'ownerId' | 'cashDelta'> & { cashDelta?: number }) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  addCustomCategory: (name: string, type: 'income' | 'expense') => Promise<void>;
  deleteCustomCategory: (id: string) => Promise<void>;

  // Receivables ("Me Deben")
  addReceivable: (data: Omit<ReceivableRecord, 'id' | 'ownerId' | 'paidAmount' | 'pendingBalance' | 'status'>, deductCashAsLoan: boolean, method: string) => Promise<string>;
  updateReceivable: (id: string, data: Partial<ReceivableRecord>) => Promise<void>;
  addReceivablePayment: (receivable: ReceivableRecord, amount: number, date: string, method: string, note?: string) => Promise<void>;
  settleReceivable: (receivable: ReceivableRecord) => Promise<void>;
  deleteReceivable: (id: string) => Promise<void>;

  // Debts ("Yo Debo")
  addDebt: (data: Omit<DebtRecord, 'id' | 'ownerId' | 'paidAmount' | 'pendingBalance' | 'status'>, addCashAsLoanReceived: boolean, method: string) => Promise<string>;
  updateDebt: (id: string, data: Partial<DebtRecord>) => Promise<void>;
  addDebtPayment: (debt: DebtRecord, amount: number, date: string, method: string, note?: string) => Promise<void>;
  settleDebt: (debt: DebtRecord) => Promise<void>;
  deleteDebt: (id: string) => Promise<void>;

  // Budgets & Savings
  saveBudget: (month: string, category: string, limitAmount: number) => Promise<void>;
  deleteBudget: (id: string) => Promise<void>;
  addSavingsGoal: (data: Omit<SavingsGoalRecord, 'id' | 'ownerId' | 'savedAmount' | 'status'>) => Promise<string>;
  updateSavingsGoal: (id: string, patch: Partial<SavingsGoalRecord>) => Promise<void>;
  addSavingsContribution: (goal: SavingsGoalRecord, amount: number, kind: 'deposit' | 'withdraw', date: string, note: string, affectCash: boolean) => Promise<void>;
  deleteSavingsGoal: (id: string) => Promise<void>;

  // Metas & Tasks
  addGoal: (data: Omit<PersonalGoalRecord, 'id' | 'ownerId' | 'status'>) => Promise<string>;
  updateGoal: (id: string, patch: Partial<PersonalGoalRecord>) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
  addTask: (data: Omit<TaskRecord, 'id' | 'ownerId' | 'completed' | 'streak'>) => Promise<string>;
  toggleTaskComplete: (task: TaskRecord) => Promise<void>;
  updateTask: (id: string, patch: Partial<TaskRecord>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;

  // Work
  addWorkTrip: (data: Omit<WorkTripRecord, 'id' | 'ownerId' | 'spentAmount'>) => Promise<string>;
  updateWorkTrip: (id: string, patch: Partial<WorkTripRecord>) => Promise<void>;
  deleteWorkTrip: (id: string) => Promise<void>;
  addWorkExpense: (trip: WorkTripRecord, data: Omit<WorkExpenseRecord, 'id' | 'ownerId' | 'tripId' | 'linkedPersonalTxId'>, alsoLogPersonal: boolean, personalMethod?: string) => Promise<void>;
  deleteWorkExpense: (exp: WorkExpenseRecord, trip: WorkTripRecord) => Promise<void>;

  // Bienestar
  addJournalEntry: (data: Omit<JournalEntryRecord, 'id' | 'ownerId'>) => Promise<void>;
  deleteJournalEntry: (id: string) => Promise<void>;

  // Gaming
  addGame: (data: Omit<GameRecord, 'id' | 'ownerId'>) => Promise<void>;
  updateGame: (id: string, patch: Partial<GameRecord>) => Promise<void>;
  deleteGame: (id: string) => Promise<void>;

  // Nosotros
  uploadNosotrosPhoto: (file: File) => Promise<{ url: string; path: string }>;
  addNosotrosItem: (data: Omit<NosotrosRecord, 'id' | 'ownerId'>) => Promise<void>;
  updateNosotrosItem: (id: string, patch: Partial<NosotrosRecord>) => Promise<void>;
  deleteNosotrosItem: (item: NosotrosRecord) => Promise<void>;

  // Backup
  exportBackup: () => void;
  importBackup: (rawJson: string) => Promise<{ importedCount: number }>;
}

const DataContext = createContext<DataContextValue | null>(null);

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

function defaultCashDelta(kind: TransactionKind, amount: number): number {
  const abs = Math.abs(roundMoney(amount));
  switch (kind) {
    case 'income':
    case 'receivable_payment':
    case 'loan_received':
    case 'savings_withdraw':
      return abs;
    case 'expense':
    case 'debt_payment':
    case 'loan_given':
    case 'savings_deposit':
      return -abs;
    case 'adjustment':
      return roundMoney(amount);
  }
}

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, authReady } = useAuth();
  const isOnline = useOnlineStatus();
  const uid = user?.uid ?? null;

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [categories, setCategories] = useState<CustomCategory[]>([]);
  const [receivables, setReceivables] = useState<ReceivableRecord[]>([]);
  const [receivablePayments, setReceivablePayments] = useState<ReceivablePaymentRecord[]>([]);
  const [debts, setDebts] = useState<DebtRecord[]>([]);
  const [debtPayments, setDebtPayments] = useState<DebtPaymentRecord[]>([]);
  const [budgets, setBudgets] = useState<BudgetRecord[]>([]);
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoalRecord[]>([]);
  const [savingsContributions, setSavingsContributions] = useState<SavingsContributionRecord[]>([]);
  const [goals, setGoals] = useState<PersonalGoalRecord[]>([]);
  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [xpEvents, setXpEvents] = useState<XpEventRecord[]>([]);
  const [workTrips, setWorkTrips] = useState<WorkTripRecord[]>([]);
  const [workExpenses, setWorkExpenses] = useState<WorkExpenseRecord[]>([]);
  const [journalEntries, setJournalEntries] = useState<JournalEntryRecord[]>([]);
  const [games, setGames] = useState<GameRecord[]>([]);
  const [nosotrosItems, setNosotrosItems] = useState<NosotrosRecord[]>([]);

  const [initialLoaded, setInitialLoaded] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [lastError, setLastError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const xpEventsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    xpEventsRef.current = new Set(xpEvents.map((e) => e.id));
  }, [xpEvents]);

  const notify = useCallback((type: ToastMessage['type'], text: string) => {
    const id = generateId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, type === 'error' ? 6000 : 3800);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Boot connection check
  useEffect(() => {
    testConnection().then((status) => {
      if (status === 'offline') {
        setLastError('Modo sin conexión: usando caché local hasta recuperar red.');
      }
    });
  }, []);

  // Clear state when signed out
  useEffect(() => {
    if (!uid) {
      setProfile(null);
      setTransactions([]);
      setCategories([]);
      setReceivables([]);
      setReceivablePayments([]);
      setDebts([]);
      setDebtPayments([]);
      setBudgets([]);
      setSavingsGoals([]);
      setSavingsContributions([]);
      setGoals([]);
      setTasks([]);
      setXpEvents([]);
      setWorkTrips([]);
      setWorkExpenses([]);
      setJournalEntries([]);
      setGames([]);
      setNosotrosItems([]);
      setInitialLoaded(false);
      setLastError(null);
    }
  }, [uid]);

  // Subscribe to all private user collections once auth is ready
  useEffect(() => {
    if (!authReady || !uid) return;
    let active = true;
    const unsubs: (() => void)[] = [];
    const pendingMap = new Map<string, boolean>();

    const updatePendingFlag = (key: string, hasPending: boolean) => {
      pendingMap.set(key, hasPending);
      let count = 0;
      for (const v of pendingMap.values()) if (v) count++;
      if (active) setPendingCount(count);
    };

    const userDocRef = doc(db, 'users', uid);

    // Ensure profile exists (without creating any mock financial data!)
    getDoc(userDocRef)
      .then(async (snap) => {
        if (!active) return;
        if (!snap.exists()) {
          const initialProfile: UserProfile = {
            ownerId: uid,
            displayName: (user?.displayName || 'Propietario').slice(0, 100),
            email: (user?.email || '').slice(0, 160),
            currency: 'MXN',
            timezone: MX_TIMEZONE,
            xp: 0,
            level: 1,
            streakDays: 0,
            lastActiveDate: getTodayMX(),
            gamerTag: '',
            gamerBio: '',
            favoriteQuoteIndex: 0,
            schemaVersion: 1,
          };
          await setDoc(userDocRef, initialProfile);
        }
      })
      .catch((err) => {
        console.warn('Error verificando perfil inicial:', err);
      });

    // Listen to profile
    unsubs.push(
      onSnapshot(
        userDocRef,
        { includeMetadataChanges: true },
        (snap) => {
          updatePendingFlag('profile', snap.metadata.hasPendingWrites);
          if (snap.exists()) {
            setProfile(snap.data() as UserProfile);
          }
          setInitialLoaded(true);
        },
        (err) => {
          setLastError('Error de sincronización en perfil.');
          handleFirestoreError(err, OperationType.GET, `users/${uid}`);
        }
      )
    );

    const watchCollection = <T extends { id: string }>(
      subName: string,
      setter: React.Dispatch<React.SetStateAction<T[]>>,
      maxLimit = 500
    ) => {
      const path = `users/${uid}/${subName}`;
      const q = query(collection(db, path), where('ownerId', '==', uid), limit(maxLimit));
      unsubs.push(
        onSnapshot(
          q,
          { includeMetadataChanges: true },
          (snap) => {
            updatePendingFlag(subName, snap.metadata.hasPendingWrites);
            const rows: T[] = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<T, 'id'>) } as T));
            setter(rows);
          },
          (err) => {
            setLastError(`Error al sincronizar ${subName}.`);
            handleFirestoreError(err, OperationType.LIST, path);
          }
        )
      );
    };

    watchCollection<TransactionRecord>('transactions', setTransactions, 800);
    watchCollection<CustomCategory>('categories', setCategories, 100);
    watchCollection<ReceivableRecord>('receivables', setReceivables, 300);
    watchCollection<ReceivablePaymentRecord>('receivablePayments', setReceivablePayments, 800);
    watchCollection<DebtRecord>('debts', setDebts, 300);
    watchCollection<DebtPaymentRecord>('debtPayments', setDebtPayments, 800);
    watchCollection<BudgetRecord>('budgets', setBudgets, 250);
    watchCollection<SavingsGoalRecord>('savingsGoals', setSavingsGoals, 100);
    watchCollection<SavingsContributionRecord>('savingsContributions', setSavingsContributions, 500);
    watchCollection<PersonalGoalRecord>('goals', setGoals, 200);
    watchCollection<TaskRecord>('tasks', setTasks, 300);
    watchCollection<XpEventRecord>('xpEvents', setXpEvents, 500);
    watchCollection<WorkTripRecord>('workTrips', setWorkTrips, 200);
    watchCollection<WorkExpenseRecord>('workExpenses', setWorkExpenses, 600);
    watchCollection<JournalEntryRecord>('journalEntries', setJournalEntries, 300);
    watchCollection<GameRecord>('games', setGames, 200);
    watchCollection<NosotrosRecord>('nosotrosItems', setNosotrosItems, 200);

    return () => {
      active = false;
      unsubs.forEach((u) => u());
    };
  }, [authReady, uid, user?.displayName, user?.email]);

  const syncState: SyncState = useMemo(() => {
    if (!uid) return 'synced';
    if (!isOnline) return 'offline';
    if (lastError) return 'error';
    if (!initialLoaded) return 'loading';
    if (pendingCount > 0) return 'pending';
    return 'synced';
  }, [uid, isOnline, lastError, initialLoaded, pendingCount]);

  const requireUid = useCallback((): string => {
    if (!uid) throw new Error('Inicia sesión para guardar cambios.');
    return uid;
  }, [uid]);

  const runSave = useCallback(
    async <T,>(op: () => Promise<T>, path: string, opType: OperationType, okMsg?: string): Promise<T> => {
      try {
        setLastError(null);
        const res = await op();
        if (okMsg) notify('success', okMsg);
        return res;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'No se pudo guardar el registro.';
        setLastError(message);
        notify('error', isOnline ? 'No se pudo guardar. Revisa tu conexión e intenta de nuevo.' : 'Sin conexión: el cambio quedará en espera.');
        handleFirestoreError(err, opType, path);
      }
    },
    [notify, isOnline]
  );

  // Anti-XP-farm deterministic XP reward
  const awardXpOnce = useCallback(
    async (eventKey: string, sourceType: string, sourceId: string, points: number, label: string): Promise<boolean> => {
      const userId = uid;
      if (!userId || points <= 0) return false;
      const safeKey = eventKey.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
      if (xpEventsRef.current.has(safeKey)) return false;

      const eventRef = doc(db, 'users', userId, 'xpEvents', safeKey);
      const userRef = doc(db, 'users', userId);

      try {
        const existingSnap = await getDoc(eventRef);
        if (existingSnap.exists()) return false;

        const currentXp = profile?.xp ?? 0;
        const nextXp = currentXp + Math.round(points);
        const { level } = computeLevelFromXp(nextXp);
        const today = getTodayMX();
        const prevDate = profile?.lastActiveDate;
        let streak = profile?.streakDays ?? 0;
        if (prevDate !== today) {
          const yesterday = new Date(Date.parse(`${today}T12:00:00Z`) - 86400000).toISOString().slice(0, 10);
          streak = prevDate === yesterday ? streak + 1 : 1;
        }

        const batch = writeBatch(db);
        batch.set(eventRef, {
          ownerId: userId,
          sourceType: sourceType.slice(0, 40),
          sourceId: sourceId.slice(0, 128),
          points: Math.round(points),
          label: label.slice(0, 160),
        });
        batch.update(userRef, {
          xp: nextXp,
          level,
          streakDays: streak,
          lastActiveDate: today,
        });
        await batch.commit();
        notify('info', `+${Math.round(points)} XP · ${label}`);
        return true;
      } catch {
        // Silently ignore if already awarded (rules deny duplicate xpEvents)
        return false;
      }
    },
    [uid, profile, notify]
  );

  const updateUserProfile = useCallback(
    async (patch: Partial<Pick<UserProfile, 'displayName' | 'gamerTag' | 'gamerBio' | 'favoriteQuoteIndex'>>) => {
      const userId = requireUid();
      const refDoc = doc(db, 'users', userId);
      await runSave(
        () => updateDoc(refDoc, stripUndefined(patch)),
        `users/${userId}`,
        OperationType.UPDATE,
        'Perfil actualizado'
      );
    },
    [requireUid, runSave]
  );

  // FINANCE — Transactions
  const addTransaction = useCallback(
    async (data: Omit<TransactionRecord, 'id' | 'ownerId' | 'cashDelta'> & { cashDelta?: number }) => {
      const userId = requireUid();
      const id = generateId('tx');
      const amt = data.kind === 'adjustment' ? roundMoney(data.amount) : Math.abs(roundMoney(data.amount));
      const cashDelta = data.cashDelta !== undefined ? roundMoney(data.cashDelta) : defaultCashDelta(data.kind, amt);
      const payload = stripUndefined({
        ownerId: userId,
        kind: data.kind,
        amount: Math.abs(amt),
        cashDelta,
        category: data.category.trim().slice(0, 80) || 'Otros',
        date: data.date,
        method: data.method.trim().slice(0, 60) || 'Efectivo',
        description: data.description.trim().slice(0, 200),
        notes: data.notes?.trim().slice(0, 600),
        linkedEntityId: data.linkedEntityId,
        linkedEntityType: data.linkedEntityType,
      });
      await runSave(
        () => setDoc(doc(db, 'users', userId, 'transactions', id), payload),
        `users/${userId}/transactions/${id}`,
        OperationType.CREATE,
        'Movimiento guardado'
      );
      if (transactions.length === 0) {
        awardXpOnce('first_tx', 'finance', id, 50, 'Logro: Primer movimiento');
      }
      return id;
    },
    [requireUid, runSave, transactions.length, awardXpOnce]
  );

  const updateTransaction = useCallback(
    async (id: string, data: Omit<TransactionRecord, 'id' | 'ownerId' | 'cashDelta'> & { cashDelta?: number }) => {
      const userId = requireUid();
      const amt = data.kind === 'adjustment' ? roundMoney(data.amount) : Math.abs(roundMoney(data.amount));
      const cashDelta = data.cashDelta !== undefined ? roundMoney(data.cashDelta) : defaultCashDelta(data.kind, amt);
      const payload = stripUndefined({
        ownerId: userId,
        kind: data.kind,
        amount: Math.abs(amt),
        cashDelta,
        category: data.category.trim().slice(0, 80) || 'Otros',
        date: data.date,
        method: data.method.trim().slice(0, 60) || 'Efectivo',
        description: data.description.trim().slice(0, 200),
        notes: data.notes?.trim().slice(0, 600),
        linkedEntityId: data.linkedEntityId,
        linkedEntityType: data.linkedEntityType,
      });
      await runSave(
        () => setDoc(doc(db, 'users', userId, 'transactions', id), payload),
        `users/${userId}/transactions/${id}`,
        OperationType.UPDATE,
        'Movimiento actualizado'
      );
    },
    [requireUid, runSave]
  );

  const deleteTransaction = useCallback(
    async (id: string) => {
      const userId = requireUid();
      await runSave(
        () => deleteDoc(doc(db, 'users', userId, 'transactions', id)),
        `users/${userId}/transactions/${id}`,
        OperationType.DELETE,
        'Movimiento eliminado'
      );
    },
    [requireUid, runSave]
  );

  const addCustomCategory = useCallback(
    async (name: string, type: 'income' | 'expense') => {
      const userId = requireUid();
      const id = generateId('cat');
      await runSave(
        () => setDoc(doc(db, 'users', userId, 'categories', id), { ownerId: userId, name: name.trim().slice(0, 80), type }),
        `users/${userId}/categories/${id}`,
        OperationType.CREATE,
        'Categoría agregada'
      );
    },
    [requireUid, runSave]
  );

  const deleteCustomCategory = useCallback(
    async (id: string) => {
      const userId = requireUid();
      await runSave(
        () => deleteDoc(doc(db, 'users', userId, 'categories', id)),
        `users/${userId}/categories/${id}`,
        OperationType.DELETE,
        'Categoría eliminada'
      );
    },
    [requireUid, runSave]
  );

  // FINANCE — "Me Deben" (Receivables)
  const addReceivable = useCallback(
    async (
      data: Omit<ReceivableRecord, 'id' | 'ownerId' | 'paidAmount' | 'pendingBalance' | 'status'>,
      deductCashAsLoan: boolean,
      method: string
    ) => {
      const userId = requireUid();
      const id = generateId('rec');
      const total = Math.max(0, roundMoney(data.totalAmount));
      const initialDeposit = Math.min(total, Math.max(0, roundMoney(data.initialDeposit || 0)));
      const pending = roundMoney(total - initialDeposit);
      const status: 'active' | 'settled' = pending <= 0 ? 'settled' : 'active';

      const batch = writeBatch(db);
      batch.set(
        doc(db, 'users', userId, 'receivables', id),
        stripUndefined({
          ownerId: userId,
          personName: data.personName.trim().slice(0, 120),
          concept: data.concept.trim().slice(0, 180),
          agreementType: data.agreementType?.slice(0, 60),
          totalAmount: total,
          initialDeposit,
          paidAmount: initialDeposit,
          pendingBalance: pending,
          startDate: data.startDate,
          nextPaymentDate: data.nextPaymentDate || '',
          frequency: data.frequency || '',
          installmentsCount: data.installmentsCount || 0,
          status,
          notes: data.notes?.trim().slice(0, 800),
        })
      );

      // Accounting rule: ONLY deduct cash if the user actually lent cash out now.
      if (deductCashAsLoan && total > 0) {
        const txOutId = generateId('tx');
        batch.set(doc(db, 'users', userId, 'transactions', txOutId), {
          ownerId: userId,
          kind: 'loan_given',
          amount: total,
          cashDelta: -total,
          category: 'Préstamos otorgados',
          date: data.startDate,
          method: method || 'Efectivo',
          description: `Préstamo a ${data.personName.trim()}: ${data.concept.trim()}`.slice(0, 200),
          linkedEntityId: id,
          linkedEntityType: 'receivable',
        });
      }
      if (initialDeposit > 0) {
        const payId = generateId('rpay');
        const txInId = generateId('tx');
        batch.set(doc(db, 'users', userId, 'receivablePayments', payId), {
          ownerId: userId,
          receivableId: id,
          amount: initialDeposit,
          date: data.startDate,
          method: method || 'Efectivo',
          note: 'Anticipo inicial',
          txId: txInId,
        });
        batch.set(doc(db, 'users', userId, 'transactions', txInId), {
          ownerId: userId,
          kind: 'receivable_payment',
          amount: initialDeposit,
          cashDelta: initialDeposit,
          category: 'Cobros',
          date: data.startDate,
          method: method || 'Efectivo',
          description: `Anticipo de ${data.personName.trim()}: ${data.concept.trim()}`.slice(0, 200),
          linkedEntityId: id,
          linkedEntityType: 'receivable',
        });
      }

      await runSave(() => batch.commit(), `users/${userId}/receivables/${id}`, OperationType.CREATE, 'Acuerdo "Me deben" registrado');
      awardXpOnce('first_receivable', 'finance', id, 50, 'Logro: Cuentas claras');
      return id;
    },
    [requireUid, runSave, awardXpOnce]
  );

  const updateReceivable = useCallback(
    async (id: string, patch: Partial<ReceivableRecord>) => {
      const userId = requireUid();
      await runSave(
        () => updateDoc(doc(db, 'users', userId, 'receivables', id), stripUndefined(patch as Record<string, unknown>)),
        `users/${userId}/receivables/${id}`,
        OperationType.UPDATE,
        'Acuerdo actualizado'
      );
    },
    [requireUid, runSave]
  );

  const addReceivablePayment = useCallback(
    async (receivable: ReceivableRecord, amount: number, date: string, method: string, note?: string) => {
      const userId = requireUid();
      const payAmt = roundMoney(Math.min(receivable.pendingBalance, Math.max(0, amount)));
      if (payAmt <= 0) {
        notify('warning', 'Ingresa una cantidad válida mayor a $0.');
        return;
      }
      const payId = generateId('rpay');
      const txId = generateId('tx');
      const newPaid = roundMoney(receivable.paidAmount + payAmt);
      const newPending = Math.max(0, roundMoney(receivable.totalAmount - newPaid));
      const newStatus: 'active' | 'settled' = newPending <= 0.009 ? 'settled' : 'active';

      // Atomic batch guarantees rule #2, #7, #8 (cash increases + receivable decreases ONCE)
      const batch = writeBatch(db);
      batch.set(
        doc(db, 'users', userId, 'receivablePayments', payId),
        stripUndefined({
          ownerId: userId,
          receivableId: receivable.id,
          amount: payAmt,
          date,
          method: method || 'Efectivo',
          note: note?.trim().slice(0, 300),
          txId,
        })
      );
      batch.update(doc(db, 'users', userId, 'receivables', receivable.id), {
        paidAmount: newPaid,
        pendingBalance: newPending,
        status: newStatus,
      });
      batch.set(
        doc(db, 'users', userId, 'transactions', txId),
        stripUndefined({
          ownerId: userId,
          kind: 'receivable_payment',
          amount: payAmt,
          cashDelta: payAmt,
          category: 'Cobros',
          date,
          method: method || 'Efectivo',
          description: `Abono de ${receivable.personName}: ${receivable.concept}`.slice(0, 200),
          notes: note?.trim().slice(0, 600),
          linkedEntityId: receivable.id,
          linkedEntityType: 'receivable',
        })
      );

      await runSave(
        () => batch.commit(),
        `users/${userId}/receivables/${receivable.id}`,
        OperationType.WRITE,
        newStatus === 'settled' ? 'Acuerdo liquidado y efectivo actualizado' : 'Abono registrado y efectivo actualizado'
      );
    },
    [requireUid, runSave, notify]
  );

  const settleReceivable = useCallback(
    async (receivable: ReceivableRecord) => {
      const userId = requireUid();
      await runSave(
        () => updateDoc(doc(db, 'users', userId, 'receivables', receivable.id), { status: 'settled', pendingBalance: 0, paidAmount: receivable.totalAmount }),
        `users/${userId}/receivables/${receivable.id}`,
        OperationType.UPDATE,
        'Acuerdo marcado como liquidado'
      );
    },
    [requireUid, runSave]
  );

  const deleteReceivable = useCallback(
    async (id: string) => {
      const userId = requireUid();
      await runSave(
        () => deleteDoc(doc(db, 'users', userId, 'receivables', id)),
        `users/${userId}/receivables/${id}`,
        OperationType.DELETE,
        'Acuerdo eliminado'
      );
    },
    [requireUid, runSave]
  );

  // FINANCE — "Yo Debo" (Debts)
  const addDebt = useCallback(
    async (
      data: Omit<DebtRecord, 'id' | 'ownerId' | 'paidAmount' | 'pendingBalance' | 'status'>,
      addCashAsLoanReceived: boolean,
      method: string
    ) => {
      const userId = requireUid();
      const id = generateId('debt');
      const total = Math.max(0, roundMoney(data.totalAmount));
      const initialPaid = Math.min(total, Math.max(0, roundMoney(data.initialPaid || 0)));
      const pending = roundMoney(total - initialPaid);
      const status: 'active' | 'settled' = pending <= 0 ? 'settled' : 'active';

      const batch = writeBatch(db);
      batch.set(
        doc(db, 'users', userId, 'debts', id),
        stripUndefined({
          ownerId: userId,
          creditorName: data.creditorName.trim().slice(0, 120),
          concept: data.concept.trim().slice(0, 180),
          debtType: data.debtType?.slice(0, 60),
          totalAmount: total,
          initialPaid,
          paidAmount: initialPaid,
          pendingBalance: pending,
          interestRate: data.interestRate || 0,
          startDate: data.startDate,
          nextPaymentDate: data.nextPaymentDate || '',
          frequency: data.frequency || '',
          installmentsCount: data.installmentsCount || 0,
          status,
          notes: data.notes?.trim().slice(0, 800),
        })
      );

      // Rules #4 & #5: Loan received increases cash AND debt, NEVER ordinary income!
      if (addCashAsLoanReceived && total > 0) {
        const txInId = generateId('tx');
        batch.set(doc(db, 'users', userId, 'transactions', txInId), {
          ownerId: userId,
          kind: 'loan_received',
          amount: total,
          cashDelta: total,
          category: 'Préstamos recibidos',
          date: data.startDate,
          method: method || 'Efectivo',
          description: `Préstamo de ${data.creditorName.trim()}: ${data.concept.trim()}`.slice(0, 200),
          linkedEntityId: id,
          linkedEntityType: 'debt',
        });
      }

      await runSave(() => batch.commit(), `users/${userId}/debts/${id}`, OperationType.CREATE, 'Obligación "Yo debo" registrada');
      awardXpOnce('first_receivable', 'finance', id, 50, 'Logro: Cuentas claras');
      return id;
    },
    [requireUid, runSave, awardXpOnce]
  );

  const updateDebt = useCallback(
    async (id: string, patch: Partial<DebtRecord>) => {
      const userId = requireUid();
      await runSave(
        () => updateDoc(doc(db, 'users', userId, 'debts', id), stripUndefined(patch as Record<string, unknown>)),
        `users/${userId}/debts/${id}`,
        OperationType.UPDATE,
        'Deuda actualizada'
      );
    },
    [requireUid, runSave]
  );

  const addDebtPayment = useCallback(
    async (debt: DebtRecord, amount: number, date: string, method: string, note?: string) => {
      const userId = requireUid();
      const payAmt = roundMoney(Math.min(debt.pendingBalance, Math.max(0, amount)));
      if (payAmt <= 0) {
        notify('warning', 'Ingresa una cantidad válida mayor a $0.');
        return;
      }
      const payId = generateId('dpay');
      const txId = generateId('tx');
      const newPaid = roundMoney(debt.paidAmount + payAmt);
      const newPending = Math.max(0, roundMoney(debt.totalAmount - newPaid));
      const newStatus: 'active' | 'settled' = newPending <= 0.009 ? 'settled' : 'active';

      // Rules #3, #6, #7, #8: Cash decreases + debt decreases ONCE, NOT counted as ordinary expense
      const batch = writeBatch(db);
      batch.set(
        doc(db, 'users', userId, 'debtPayments', payId),
        stripUndefined({
          ownerId: userId,
          debtId: debt.id,
          amount: payAmt,
          date,
          method: method || 'Efectivo',
          note: note?.trim().slice(0, 300),
          txId,
        })
      );
      batch.update(doc(db, 'users', userId, 'debts', debt.id), {
        paidAmount: newPaid,
        pendingBalance: newPending,
        status: newStatus,
      });
      batch.set(
        doc(db, 'users', userId, 'transactions', txId),
        stripUndefined({
          ownerId: userId,
          kind: 'debt_payment',
          amount: payAmt,
          cashDelta: -payAmt,
          category: 'Deudas',
          date,
          method: method || 'Efectivo',
          description: `Pago a ${debt.creditorName}: ${debt.concept}`.slice(0, 200),
          notes: note?.trim().slice(0, 600),
          linkedEntityId: debt.id,
          linkedEntityType: 'debt',
        })
      );

      await runSave(
        () => batch.commit(),
        `users/${userId}/debts/${debt.id}`,
        OperationType.WRITE,
        newStatus === 'settled' ? 'Deuda liquidada' : 'Pago registrado y saldo actualizado'
      );
    },
    [requireUid, runSave, notify]
  );

  const settleDebt = useCallback(
    async (debt: DebtRecord) => {
      const userId = requireUid();
      await runSave(
        () => updateDoc(doc(db, 'users', userId, 'debts', debt.id), { status: 'settled', pendingBalance: 0, paidAmount: debt.totalAmount }),
        `users/${userId}/debts/${debt.id}`,
        OperationType.UPDATE,
        'Deuda marcada como liquidada'
      );
    },
    [requireUid, runSave]
  );

  const deleteDebt = useCallback(
    async (id: string) => {
      const userId = requireUid();
      await runSave(
        () => deleteDoc(doc(db, 'users', userId, 'debts', id)),
        `users/${userId}/debts/${id}`,
        OperationType.DELETE,
        'Deuda eliminada'
      );
    },
    [requireUid, runSave]
  );

  // BUDGETS
  const saveBudget = useCallback(
    async (month: string, category: string, limitAmount: number) => {
      const userId = requireUid();
      const safeCat = category.replace(/[^a-zA-Z0-9]/g, '_').slice(0, 40);
      const id = `bud_${month.replace('-', '')}_${safeCat}`;
      await runSave(
        () => setDoc(doc(db, 'users', userId, 'budgets', id), { ownerId: userId, month, category: category.trim().slice(0, 80), limitAmount: Math.max(1, roundMoney(limitAmount)) }),
        `users/${userId}/budgets/${id}`,
        OperationType.WRITE,
        'Presupuesto guardado'
      );
      awardXpOnce('first_budget', 'finance', id, 50, 'Logro: Planificador');
    },
    [requireUid, runSave, awardXpOnce]
  );

  const deleteBudget = useCallback(
    async (id: string) => {
      const userId = requireUid();
      await runSave(
        () => deleteDoc(doc(db, 'users', userId, 'budgets', id)),
        `users/${userId}/budgets/${id}`,
        OperationType.DELETE,
        'Presupuesto eliminado'
      );
    },
    [requireUid, runSave]
  );

  // SAVINGS
  const addSavingsGoal = useCallback(
    async (data: Omit<SavingsGoalRecord, 'id' | 'ownerId' | 'savedAmount' | 'status'>) => {
      const userId = requireUid();
      const id = generateId('sav');
      await runSave(
        () =>
          setDoc(
            doc(db, 'users', userId, 'savingsGoals', id),
            stripUndefined({
              ownerId: userId,
              name: data.name.trim().slice(0, 120),
              targetAmount: Math.max(1, roundMoney(data.targetAmount)),
              savedAmount: 0,
              targetDate: data.targetDate || '',
              notes: data.notes?.trim().slice(0, 400),
              status: 'active',
            })
          ),
        `users/${userId}/savingsGoals/${id}`,
        OperationType.CREATE,
        'Meta de ahorro creada'
      );
      return id;
    },
    [requireUid, runSave]
  );

  const updateSavingsGoal = useCallback(
    async (id: string, patch: Partial<SavingsGoalRecord>) => {
      const userId = requireUid();
      await runSave(
        () => updateDoc(doc(db, 'users', userId, 'savingsGoals', id), stripUndefined(patch as Record<string, unknown>)),
        `users/${userId}/savingsGoals/${id}`,
        OperationType.UPDATE,
        'Meta de ahorro actualizada'
      );
    },
    [requireUid, runSave]
  );

  const addSavingsContribution = useCallback(
    async (
      goal: SavingsGoalRecord,
      amount: number,
      kind: 'deposit' | 'withdraw',
      date: string,
      note: string,
      affectCash: boolean
    ) => {
      const userId = requireUid();
      const amt = roundMoney(Math.max(0, amount));
      if (amt <= 0) {
        notify('warning', 'Ingresa una cantidad mayor a $0.');
        return;
      }
      const delta = kind === 'deposit' ? amt : -Math.min(goal.savedAmount, amt);
      const nextSaved = Math.max(0, roundMoney(goal.savedAmount + delta));
      const nextStatus: 'active' | 'completed' = nextSaved >= goal.targetAmount ? 'completed' : 'active';
      const contribId = generateId('sc');
      const txId = affectCash ? generateId('tx') : undefined;

      const batch = writeBatch(db);
      batch.set(
        doc(db, 'users', userId, 'savingsContributions', contribId),
        stripUndefined({
          ownerId: userId,
          goalId: goal.id,
          amount: Math.abs(delta),
          kind,
          date,
          note: note?.trim().slice(0, 300),
          txId,
        })
      );
      batch.update(doc(db, 'users', userId, 'savingsGoals', goal.id), {
        savedAmount: nextSaved,
        status: nextStatus,
      });
      if (affectCash && txId) {
        batch.set(
          doc(db, 'users', userId, 'transactions', txId),
          stripUndefined({
            ownerId: userId,
            kind: kind === 'deposit' ? 'savings_deposit' : 'savings_withdraw',
            amount: Math.abs(delta),
            cashDelta: kind === 'deposit' ? -Math.abs(delta) : Math.abs(delta),
            category: 'Ahorro',
            date,
            method: 'Transferencia',
            description: `${kind === 'deposit' ? 'Aportación' : 'Retiro'} ahorro: ${goal.name}`.slice(0, 200),
            notes: note?.trim().slice(0, 600),
            linkedEntityId: goal.id,
            linkedEntityType: 'savingsGoal',
          })
        );
      }

      await runSave(
        () => batch.commit(),
        `users/${userId}/savingsGoals/${goal.id}`,
        OperationType.WRITE,
        kind === 'deposit' ? 'Aportación guardada' : 'Retiro registrado'
      );
      if (kind === 'deposit') {
        awardXpOnce('first_saving', 'savings', goal.id, 60, 'Logro: Semilla de ahorro');
      }
    },
    [requireUid, runSave, notify, awardXpOnce]
  );

  const deleteSavingsGoal = useCallback(
    async (id: string) => {
      const userId = requireUid();
      await runSave(
        () => deleteDoc(doc(db, 'users', userId, 'savingsGoals', id)),
        `users/${userId}/savingsGoals/${id}`,
        OperationType.DELETE,
        'Meta de ahorro eliminada'
      );
    },
    [requireUid, runSave]
  );

  // METAS & TASKS
  const addGoal = useCallback(
    async (data: Omit<PersonalGoalRecord, 'id' | 'ownerId' | 'status'>) => {
      const userId = requireUid();
      const id = generateId('goal');
      const status = data.currentValue >= data.targetValue ? 'completed' : 'active';
      await runSave(
        () =>
          setDoc(
            doc(db, 'users', userId, 'goals', id),
            stripUndefined({
              ownerId: userId,
              area: data.area,
              title: data.title.trim().slice(0, 140),
              targetValue: Math.max(1, roundMoney(data.targetValue)),
              currentValue: Math.max(0, roundMoney(data.currentValue)),
              unit: data.unit?.trim().slice(0, 40) || '',
              deadline: data.deadline || '',
              status,
              notes: data.notes?.trim().slice(0, 500),
            })
          ),
        `users/${userId}/goals/${id}`,
        OperationType.CREATE,
        'Meta creada'
      );
      awardXpOnce('first_goal', 'goal', id, 50, 'Logro: Con rumbo fijo');
      return id;
    },
    [requireUid, runSave, awardXpOnce]
  );

  const updateGoal = useCallback(
    async (id: string, patch: Partial<PersonalGoalRecord>) => {
      const userId = requireUid();
      await runSave(
        () => updateDoc(doc(db, 'users', userId, 'goals', id), stripUndefined(patch as Record<string, unknown>)),
        `users/${userId}/goals/${id}`,
        OperationType.UPDATE,
        'Meta actualizada'
      );
      if (patch.status === 'completed') {
        awardXpOnce(`goal_done_${id}`, 'goal', id, 80, 'Meta completada');
      }
    },
    [requireUid, runSave, awardXpOnce]
  );

  const deleteGoal = useCallback(
    async (id: string) => {
      const userId = requireUid();
      await runSave(
        () => deleteDoc(doc(db, 'users', userId, 'goals', id)),
        `users/${userId}/goals/${id}`,
        OperationType.DELETE,
        'Meta eliminada'
      );
    },
    [requireUid, runSave]
  );

  const addTask = useCallback(
    async (data: Omit<TaskRecord, 'id' | 'ownerId' | 'completed' | 'streak'>) => {
      const userId = requireUid();
      const id = generateId('task');
      await runSave(
        () =>
          setDoc(
            doc(db, 'users', userId, 'tasks', id),
            stripUndefined({
              ownerId: userId,
              kind: data.kind,
              title: data.title.trim().slice(0, 160),
              priority: data.priority,
              dueDate: data.dueDate || '',
              completed: false,
              lastCompletedDate: '',
              streak: 0,
              xpReward: Math.min(500, Math.max(5, Math.round(data.xpReward || 25))),
              notes: data.notes?.trim().slice(0, 400),
            })
          ),
        `users/${userId}/tasks/${id}`,
        OperationType.CREATE,
        'Actividad guardada'
      );
      return id;
    },
    [requireUid, runSave]
  );

  const toggleTaskComplete = useCallback(
    async (task: TaskRecord) => {
      const userId = requireUid();
      const today = getTodayMX();
      const isHabitOrDaily = task.kind === 'habit' || task.kind === 'daily_mission';
      const nextCompleted = !task.completed;
      const patch: Record<string, unknown> = {
        completed: nextCompleted,
      };
      if (nextCompleted) {
        patch.lastCompletedDate = today;
        if (isHabitOrDaily && task.lastCompletedDate !== today) {
          patch.streak = (task.streak || 0) + 1;
        }
      }
      await runSave(
        () => updateDoc(doc(db, 'users', userId, 'tasks', task.id), patch),
        `users/${userId}/tasks/${task.id}`,
        OperationType.UPDATE
      );
      if (nextCompleted) {
        // Anti-XP-farm: unique deterministic eventKey prevents re-triggering on toggle
        const eventKey = isHabitOrDaily ? `task_${task.id}_${today}` : `task_${task.id}_done`;
        await awardXpOnce(eventKey, 'task', task.id, task.xpReward || 25, task.title);
        const completedCount = tasks.filter((t) => t.completed).length + 1;
        if (completedCount >= 5) {
          await awardXpOnce('five_tasks', 'achievement', 'five_tasks', 100, 'Logro: Racha productiva');
        }
      }
    },
    [requireUid, runSave, awardXpOnce, tasks]
  );

  const updateTask = useCallback(
    async (id: string, patch: Partial<TaskRecord>) => {
      const userId = requireUid();
      await runSave(
        () => updateDoc(doc(db, 'users', userId, 'tasks', id), stripUndefined(patch as Record<string, unknown>)),
        `users/${userId}/tasks/${id}`,
        OperationType.UPDATE,
        'Actividad actualizada'
      );
    },
    [requireUid, runSave]
  );

  const deleteTask = useCallback(
    async (id: string) => {
      const userId = requireUid();
      await runSave(
        () => deleteDoc(doc(db, 'users', userId, 'tasks', id)),
        `users/${userId}/tasks/${id}`,
        OperationType.DELETE,
        'Actividad eliminada'
      );
    },
    [requireUid, runSave]
  );

  // WORK (Strictly separated from personal finances!)
  const addWorkTrip = useCallback(
    async (data: Omit<WorkTripRecord, 'id' | 'ownerId' | 'spentAmount'>) => {
      const userId = requireUid();
      const id = generateId('trip');
      await runSave(
        () =>
          setDoc(
            doc(db, 'users', userId, 'workTrips', id),
            stripUndefined({
              ownerId: userId,
              title: data.title.trim().slice(0, 140),
              destination: data.destination?.trim().slice(0, 120) || '',
              date: data.date,
              endDate: data.endDate || '',
              budgetReceived: Math.max(0, roundMoney(data.budgetReceived)),
              spentAmount: 0,
              pendingActivities: data.pendingActivities?.trim().slice(0, 600) || '',
              pendingReceipts: data.pendingReceipts?.trim().slice(0, 600) || '',
              notes: data.notes?.trim().slice(0, 800) || '',
              status: data.status || 'active',
            })
          ),
        `users/${userId}/workTrips/${id}`,
        OperationType.CREATE,
        'Comisión registrada'
      );
      return id;
    },
    [requireUid, runSave]
  );

  const updateWorkTrip = useCallback(
    async (id: string, patch: Partial<WorkTripRecord>) => {
      const userId = requireUid();
      await runSave(
        () => updateDoc(doc(db, 'users', userId, 'workTrips', id), stripUndefined(patch as Record<string, unknown>)),
        `users/${userId}/workTrips/${id}`,
        OperationType.UPDATE,
        'Comisión actualizada'
      );
    },
    [requireUid, runSave]
  );

  const deleteWorkTrip = useCallback(
    async (id: string) => {
      const userId = requireUid();
      await runSave(
        () => deleteDoc(doc(db, 'users', userId, 'workTrips', id)),
        `users/${userId}/workTrips/${id}`,
        OperationType.DELETE,
        'Comisión eliminada'
      );
    },
    [requireUid, runSave]
  );

  const addWorkExpense = useCallback(
    async (
      trip: WorkTripRecord,
      data: Omit<WorkExpenseRecord, 'id' | 'ownerId' | 'tripId' | 'linkedPersonalTxId'>,
      alsoLogPersonal: boolean,
      personalMethod = 'Efectivo'
    ) => {
      const userId = requireUid();
      const expId = generateId('wexp');
      const amt = Math.max(0.01, roundMoney(data.amount));
      const txId = alsoLogPersonal ? generateId('tx') : undefined;

      const batch = writeBatch(db);
      batch.set(
        doc(db, 'users', userId, 'workExpenses', expId),
        stripUndefined({
          ownerId: userId,
          tripId: trip.id,
          concept: data.concept.trim().slice(0, 160),
          amount: amt,
          date: data.date,
          hasReceipt: data.hasReceipt,
          notes: data.notes?.trim().slice(0, 400) || '',
          linkedPersonalTxId: txId,
        })
      );
      batch.update(doc(db, 'users', userId, 'workTrips', trip.id), {
        spentAmount: roundMoney(trip.spentAmount + amt),
      });
      if (alsoLogPersonal && txId) {
        batch.set(doc(db, 'users', userId, 'transactions', txId), {
          ownerId: userId,
          kind: 'expense',
          amount: amt,
          cashDelta: -amt,
          category: 'Transporte',
          date: data.date,
          method: personalMethod,
          description: `Gasto laboral (${trip.title}): ${data.concept.trim()}`.slice(0, 200),
          linkedEntityId: expId,
          linkedEntityType: 'workExpense',
        });
      }

      await runSave(
        () => batch.commit(),
        `users/${userId}/workExpenses/${expId}`,
        OperationType.CREATE,
        alsoLogPersonal ? 'Gasto laboral y personal registrados' : 'Gasto laboral registrado (separado de finanzas personales)'
      );
    },
    [requireUid, runSave]
  );

  const deleteWorkExpense = useCallback(
    async (exp: WorkExpenseRecord, trip: WorkTripRecord) => {
      const userId = requireUid();
      const batch = writeBatch(db);
      batch.delete(doc(db, 'users', userId, 'workExpenses', exp.id));
      batch.update(doc(db, 'users', userId, 'workTrips', trip.id), {
        spentAmount: Math.max(0, roundMoney(trip.spentAmount - exp.amount)),
      });
      await runSave(() => batch.commit(), `users/${userId}/workExpenses/${exp.id}`, OperationType.DELETE, 'Gasto laboral eliminado');
    },
    [requireUid, runSave]
  );

  // BIENESTAR
  const addJournalEntry = useCallback(
    async (data: Omit<JournalEntryRecord, 'id' | 'ownerId'>) => {
      const userId = requireUid();
      const id = generateId('jrn');
      await runSave(
        () =>
          setDoc(
            doc(db, 'users', userId, 'journalEntries', id),
            stripUndefined({
              ownerId: userId,
              date: data.date,
              mood: data.mood,
              title: data.title.trim().slice(0, 140),
              content: data.content.trim().slice(0, 4000),
              reflection: data.reflection?.trim().slice(0, 1200) || '',
            })
          ),
        `users/${userId}/journalEntries/${id}`,
        OperationType.CREATE,
        'Entrada guardada en tu diario'
      );
      await awardXpOnce(`journal_${data.date}`, 'bienestar', id, 40, 'Diario de bienestar');
    },
    [requireUid, runSave, awardXpOnce]
  );

  const deleteJournalEntry = useCallback(
    async (id: string) => {
      const userId = requireUid();
      await runSave(
        () => deleteDoc(doc(db, 'users', userId, 'journalEntries', id)),
        `users/${userId}/journalEntries/${id}`,
        OperationType.DELETE,
        'Entrada eliminada'
      );
    },
    [requireUid, runSave]
  );

  // GAMING
  const addGame = useCallback(
    async (data: Omit<GameRecord, 'id' | 'ownerId'>) => {
      const userId = requireUid();
      const id = generateId('game');
      await runSave(
        () =>
          setDoc(
            doc(db, 'users', userId, 'games', id),
            stripUndefined({
              ownerId: userId,
              title: data.title.trim().slice(0, 120),
              platform: data.platform.trim().slice(0, 60),
              genre: data.genre?.trim().slice(0, 60) || '',
              status: data.status,
              progressPct: Math.min(100, Math.max(0, Math.round(data.progressPct || 0))),
              hoursPlayed: Math.max(0, Number(data.hoursPlayed || 0)),
              rating: Math.min(10, Math.max(0, Number(data.rating || 0))),
              notes: data.notes?.trim().slice(0, 600) || '',
            })
          ),
        `users/${userId}/games/${id}`,
        OperationType.CREATE,
        'Juego agregado'
      );
      await awardXpOnce('first_game', 'gaming', id, 40, 'Logro: Jugador activo');
    },
    [requireUid, runSave, awardXpOnce]
  );

  const updateGame = useCallback(
    async (id: string, patch: Partial<GameRecord>) => {
      const userId = requireUid();
      await runSave(
        () => updateDoc(doc(db, 'users', userId, 'games', id), stripUndefined(patch as Record<string, unknown>)),
        `users/${userId}/games/${id}`,
        OperationType.UPDATE,
        'Juego actualizado'
      );
      if (patch.status === 'completado') {
        await awardXpOnce(`game_done_${id}`, 'gaming', id, 75, 'Juego completado');
      }
    },
    [requireUid, runSave, awardXpOnce]
  );

  const deleteGame = useCallback(
    async (id: string) => {
      const userId = requireUid();
      await runSave(
        () => deleteDoc(doc(db, 'users', userId, 'games', id)),
        `users/${userId}/games/${id}`,
        OperationType.DELETE,
        'Juego eliminado'
      );
    },
    [requireUid, runSave]
  );

  // NOSOTROS (with real Firebase Storage photo upload!)
  const uploadNosotrosPhoto = useCallback(
    async (file: File): Promise<{ url: string; path: string }> => {
      const userId = requireUid();
      if (!file.type.startsWith('image/')) {
        throw new Error('Selecciona únicamente archivos de imagen (JPG, PNG, WEBP).');
      }
      if (file.size > 5 * 1024 * 1024) {
        throw new Error('La imagen debe pesar menos de 5 MB.');
      }
      const ext = file.name.split('.').pop()?.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8) || 'jpg';
      const storagePath = `users/${userId}/media/${generateId('foto')}.${ext}`;
      const storageRef = ref(storage, storagePath);
      await uploadBytes(storageRef, file, { contentType: file.type });
      const url = await getDownloadURL(storageRef);
      return { url, path: storagePath };
    },
    [requireUid]
  );

  const addNosotrosItem = useCallback(
    async (data: Omit<NosotrosRecord, 'id' | 'ownerId'>) => {
      const userId = requireUid();
      const id = data.kind === 'sobre' && data.envelopeKey ? `sobre_${data.envelopeKey}` : generateId('nos');
      await runSave(
        () =>
          setDoc(
            doc(db, 'users', userId, 'nosotrosItems', id),
            stripUndefined({
              ownerId: userId,
              kind: data.kind,
              envelopeKey: data.envelopeKey,
              title: data.title.trim().slice(0, 160),
              content: data.content.trim().slice(0, 4000),
              date: data.date || '',
              photoUrl: data.photoUrl || '',
              storagePath: data.storagePath || '',
              redeemed: Boolean(data.redeemed),
            })
          ),
        `users/${userId}/nosotrosItems/${id}`,
        OperationType.WRITE,
        'Guardado en Nosotros'
      );
    },
    [requireUid, runSave]
  );

  const updateNosotrosItem = useCallback(
    async (id: string, patch: Partial<NosotrosRecord>) => {
      const userId = requireUid();
      await runSave(
        () => updateDoc(doc(db, 'users', userId, 'nosotrosItems', id), stripUndefined(patch as Record<string, unknown>)),
        `users/${userId}/nosotrosItems/${id}`,
        OperationType.UPDATE,
        'Actualizado en Nosotros'
      );
    },
    [requireUid, runSave]
  );

  const deleteNosotrosItem = useCallback(
    async (item: NosotrosRecord) => {
      const userId = requireUid();
      if (item.storagePath) {
        deleteObject(ref(storage, item.storagePath)).catch(() => {});
      }
      await runSave(
        () => deleteDoc(doc(db, 'users', userId, 'nosotrosItems', item.id)),
        `users/${userId}/nosotrosItems/${item.id}`,
        OperationType.DELETE,
        'Elemento eliminado'
      );
    },
    [requireUid, runSave]
  );

  // BACKUP EXPORT & IMPORT
  const exportBackup = useCallback(() => {
    const payload: BackupPayload = {
      app: 'PUCHITO OS',
      version: 1,
      exportedAt: new Date().toISOString(),
      profile,
      collections: {
        transactions,
        categories,
        receivables,
        receivablePayments,
        debts,
        debtPayments,
        budgets,
        savingsGoals,
        savingsContributions,
        goals,
        tasks,
        xpEvents,
        workTrips,
        workExpenses,
        journalEntries,
        games,
        nosotrosItems,
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `PUCHITO-OS-respaldo-${getTodayMX()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    notify('success', 'Copia de seguridad descargada');
  }, [
    profile,
    transactions,
    categories,
    receivables,
    receivablePayments,
    debts,
    debtPayments,
    budgets,
    savingsGoals,
    savingsContributions,
    goals,
    tasks,
    xpEvents,
    workTrips,
    workExpenses,
    journalEntries,
    games,
    nosotrosItems,
    notify,
  ]);

  const importBackup = useCallback(
    async (rawJson: string): Promise<{ importedCount: number }> => {
      const userId = requireUid();
      let parsed: BackupPayload;
      try {
        parsed = JSON.parse(rawJson) as BackupPayload;
      } catch {
        throw new Error('El archivo no es un JSON válido.');
      }
      if (!parsed || parsed.app !== 'PUCHITO OS' || !parsed.collections) {
        throw new Error('El archivo no corresponde a un respaldo válido de PUCHITO OS.');
      }

      const ALLOWED_COLLECTIONS = new Set([
        'transactions',
        'categories',
        'receivables',
        'receivablePayments',
        'debts',
        'debtPayments',
        'budgets',
        'savingsGoals',
        'savingsContributions',
        'goals',
        'tasks',
        'workTrips',
        'workExpenses',
        'journalEntries',
        'games',
        'nosotrosItems',
      ]);
      const collectionEntries = Object.entries(parsed.collections) as unknown as [string, Array<{ id: string } & Record<string, unknown>>][];
      let importedCount = 0;

      for (const [colName, docsList] of collectionEntries) {
        if (!Array.isArray(docsList) || !ALLOWED_COLLECTIONS.has(colName)) continue;
        // Write in chunks of 300 to stay safely below Firestore 500 batch limit
        for (let i = 0; i < docsList.length; i += 300) {
          const chunk = docsList.slice(i, i + 300);
          const batch = writeBatch(db);
          for (const item of chunk) {
            if (!item || typeof item.id !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(item.id)) continue;
            const { id, ...rest } = item;
            batch.set(doc(db, 'users', userId, colName, id), stripUndefined({ ...rest, ownerId: userId }));
            importedCount++;
          }
          await batch.commit();
        }
      }

      // Verify profile exists
      if (parsed.profile) {
        const safeProfile = stripUndefined({
          ...parsed.profile,
          ownerId: userId,
          currency: 'MXN',
          timezone: MX_TIMEZONE,
        });
        await setDoc(doc(db, 'users', userId), safeProfile, { merge: true });
      }

      // Refresh check
      await getDocs(query(collection(db, 'users', userId, 'transactions'), where('ownerId', '==', userId), limit(1)));
      notify('success', `Respaldo restaurado (${importedCount} registros)`);
      return { importedCount };
    },
    [requireUid, notify]
  );

  return (
    <DataContext.Provider
      value={{
        profile,
        transactions,
        categories,
        receivables,
        receivablePayments,
        debts,
        debtPayments,
        budgets,
        savingsGoals,
        savingsContributions,
        goals,
        tasks,
        xpEvents,
        workTrips,
        workExpenses,
        journalEntries,
        games,
        nosotrosItems,
        syncState,
        lastError,
        toasts,
        notify,
        dismissToast,
        updateUserProfile,
        awardXpOnce,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        addCustomCategory,
        deleteCustomCategory,
        addReceivable,
        updateReceivable,
        addReceivablePayment,
        settleReceivable,
        deleteReceivable,
        addDebt,
        updateDebt,
        addDebtPayment,
        settleDebt,
        deleteDebt,
        saveBudget,
        deleteBudget,
        addSavingsGoal,
        updateSavingsGoal,
        addSavingsContribution,
        deleteSavingsGoal,
        addGoal,
        updateGoal,
        deleteGoal,
        addTask,
        toggleTaskComplete,
        updateTask,
        deleteTask,
        addWorkTrip,
        updateWorkTrip,
        deleteWorkTrip,
        addWorkExpense,
        deleteWorkExpense,
        addJournalEntry,
        deleteJournalEntry,
        addGame,
        updateGame,
        deleteGame,
        uploadNosotrosPhoto,
        addNosotrosItem,
        updateNosotrosItem,
        deleteNosotrosItem,
        exportBackup,
        importBackup,
      }}
    >
      {children}
    </DataContext.Provider>
  );
};

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData debe utilizarse dentro de DataProvider');
  return ctx;
}
