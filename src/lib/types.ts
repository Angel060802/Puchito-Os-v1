export type ModuleId =
  | 'inicio'
  | 'finanzas'
  | 'metas'
  | 'trabajo'
  | 'bienestar'
  | 'gaming'
  | 'nosotros'
  | 'cuenta';

export type TransactionKind =
  | 'income'
  | 'expense'
  | 'receivable_payment'
  | 'debt_payment'
  | 'loan_received'
  | 'loan_given'
  | 'savings_deposit'
  | 'savings_withdraw'
  | 'adjustment';

export interface UserProfile {
  ownerId: string;
  displayName: string;
  email?: string;
  currency: 'MXN';
  timezone: string;
  xp: number;
  level: number;
  streakDays: number;
  lastActiveDate?: string;
  gamerTag?: string;
  gamerBio?: string;
  favoriteQuoteIndex?: number;
  schemaVersion?: number;
}

export interface TransactionRecord {
  id: string;
  ownerId: string;
  kind: TransactionKind;
  amount: number;
  cashDelta: number;
  category: string;
  date: string;
  method: string;
  description: string;
  notes?: string;
  linkedEntityId?: string;
  linkedEntityType?: string;
}

export interface CustomCategory {
  id: string;
  ownerId: string;
  name: string;
  type: 'income' | 'expense';
}

export interface ReceivableRecord {
  id: string;
  ownerId: string;
  personName: string;
  concept: string;
  agreementType?: string;
  totalAmount: number;
  initialDeposit?: number;
  paidAmount: number;
  pendingBalance: number;
  startDate: string;
  nextPaymentDate?: string;
  frequency?: string;
  installmentsCount?: number;
  status: 'active' | 'settled';
  notes?: string;
}

export interface ReceivablePaymentRecord {
  id: string;
  ownerId: string;
  receivableId: string;
  amount: number;
  date: string;
  method: string;
  note?: string;
  txId?: string;
}

export interface DebtRecord {
  id: string;
  ownerId: string;
  creditorName: string;
  concept: string;
  debtType?: string;
  totalAmount: number;
  initialPaid?: number;
  paidAmount: number;
  pendingBalance: number;
  interestRate?: number;
  startDate: string;
  nextPaymentDate?: string;
  frequency?: string;
  installmentsCount?: number;
  status: 'active' | 'settled';
  notes?: string;
}

export interface DebtPaymentRecord {
  id: string;
  ownerId: string;
  debtId: string;
  amount: number;
  date: string;
  method: string;
  note?: string;
  txId?: string;
}

export interface BudgetRecord {
  id: string;
  ownerId: string;
  month: string;
  category: string;
  limitAmount: number;
}

export interface SavingsGoalRecord {
  id: string;
  ownerId: string;
  name: string;
  targetAmount: number;
  savedAmount: number;
  targetDate?: string;
  notes?: string;
  status: 'active' | 'completed';
}

export interface SavingsContributionRecord {
  id: string;
  ownerId: string;
  goalId: string;
  amount: number;
  kind: 'deposit' | 'withdraw';
  date: string;
  note?: string;
  txId?: string;
}

export interface PersonalGoalRecord {
  id: string;
  ownerId: string;
  area: 'personal' | 'financiera' | 'laboral';
  title: string;
  targetValue: number;
  currentValue: number;
  unit?: string;
  deadline?: string;
  status: 'active' | 'completed';
  notes?: string;
}

export interface TaskRecord {
  id: string;
  ownerId: string;
  kind: 'task' | 'habit' | 'daily_mission' | 'weekly_mission';
  title: string;
  priority: 'alta' | 'media' | 'baja';
  dueDate?: string;
  completed: boolean;
  lastCompletedDate?: string;
  streak?: number;
  xpReward: number;
  notes?: string;
}

export interface XpEventRecord {
  id: string;
  ownerId: string;
  sourceType: string;
  sourceId: string;
  points: number;
  label: string;
}

export interface WorkTripRecord {
  id: string;
  ownerId: string;
  title: string;
  destination?: string;
  date: string;
  endDate?: string;
  budgetReceived: number;
  spentAmount: number;
  pendingActivities?: string;
  pendingReceipts?: string;
  notes?: string;
  status: 'active' | 'closed';
}

export interface WorkExpenseRecord {
  id: string;
  ownerId: string;
  tripId: string;
  concept: string;
  amount: number;
  date: string;
  hasReceipt: boolean;
  notes?: string;
  linkedPersonalTxId?: string;
}

export type MoodType = 'excelente' | 'bien' | 'tranquilo' | 'cansado' | 'estresado' | 'triste';

export interface JournalEntryRecord {
  id: string;
  ownerId: string;
  date: string;
  mood: MoodType;
  title: string;
  content: string;
  reflection?: string;
}

export interface GameRecord {
  id: string;
  ownerId: string;
  title: string;
  platform: string;
  genre?: string;
  status: 'favorito' | 'jugando' | 'pendiente' | 'completado';
  progressPct: number;
  hoursPlayed?: number;
  rating?: number;
  notes?: string;
}

export type NosotrosKind = 'carta' | 'sobre' | 'recuerdo' | 'cupon' | 'plan' | 'fecha' | 'foto';

export interface NosotrosRecord {
  id: string;
  ownerId: string;
  kind: NosotrosKind;
  envelopeKey?: string;
  title: string;
  content: string;
  date?: string;
  photoUrl?: string;
  storagePath?: string;
  redeemed?: boolean;
}

export const DEFAULT_INCOME_CATEGORIES = [
  'Sueldo',
  'Viáticos recibidos',
  'Ventas',
  'Otros ingresos',
];

export const DEFAULT_EXPENSE_CATEGORIES = [
  'Alimentación',
  'Transporte',
  'Entretenimiento',
  'Compras',
  'Servicios',
  'Deudas',
  'Salud',
  'Otros',
];

export const PAYMENT_METHODS = [
  'Efectivo',
  'Débito',
  'Transferencia',
  'Crédito',
  'Otro',
];

export const RECEIVABLE_TYPES = [
  'Préstamo personal',
  'Dinero prestado a conocidos',
  'Venta de teléfono',
  'Venta de automóvil',
  'Venta de objetos',
  'Compras compartidas',
  'Venta a plazos',
  'Otro acuerdo',
];

export const DEBT_TYPES = [
  'Préstamo personal',
  'Familiar o amigo',
  'Automóvil',
  'Teléfono',
  'Compra a plazos',
  'Tarjeta de crédito',
  'Otra obligación',
];

export const PAYMENT_FREQUENCIES = [
  'Pago único',
  'Semanal',
  'Quincenal',
  'Mensual',
  'Personalizado',
];

export const MOTIVATIONAL_QUOTES = [
  'La disciplina silenciosa construye la vida que otros solo planean.',
  'Cada peso bien asignado es un voto por tu tranquilidad futura.',
  'No tienes que resolver todo hoy; solo da el siguiente paso con orden.',
  'El control de tu dinero empieza el día que decides medirlo sin miedo.',
  'La constancia le gana al talento cuando el talento no tiene sistema.',
  'Un mal día no borra tu progreso; respira, ajusta y sigue avanzando.',
  'Las metas grandes se conquistan con misiones pequeñas todos los días.',
  'Protege tu paz, ordena tus números y celebra cada avance real.',
];

export const INTERACTIVE_ENVELOPES = [
  {
    key: 'triste',
    title: 'Ábrelo cuando estés triste',
    subtitle: 'Un espacio para recordar que no estás solo.',
  },
  {
    key: 'extranes',
    title: 'Ábrelo cuando me extrañes',
    subtitle: 'Palabras guardadas para sentirnos cerca.',
  },
  {
    key: 'mal_dia',
    title: 'Ábrelo cuando tengas un mal día',
    subtitle: 'Para bajar el ruido y volver a tu centro.',
  },
  {
    key: 'dudes',
    title: 'Ábrelo cuando dudes de ti',
    subtitle: 'Un recordatorio honesto de todo lo que vales.',
  },
  {
    key: 'cuanto_te_amo',
    title: 'Ábrelo cuando quieras recordar cuánto te amo',
    subtitle: 'Para volver a leerlo las veces que quieras.',
  },
];

export const FINANCIAL_EDUCATION_ITEMS = [
  {
    id: 'org',
    title: 'Organización del dinero',
    summary: 'Separa tu efectivo disponible del dinero que te deben. Solo lo que está en tu cuenta o cartera paga gastos reales.',
    challenge: 'Reto: Registra todos tus movimientos de hoy sin omitir compras pequeñas.',
  },
  {
    id: 'presupuesto',
    title: 'Presupuestos realistas',
    summary: 'Asignar un límite mensual por categoría te avisa antes de quedarte corto. Ajusta tus topes al 75%, 90% y 100%.',
    challenge: 'Reto: Define un presupuesto para Alimentación y Transporte este mes.',
  },
  {
    id: 'ahorro',
    title: 'Págate a ti primero',
    summary: 'Apartar aunque sea el 5% o 10% al recibir un ingreso hace más diferencia que esperar a ver "qué sobra" al final.',
    challenge: 'Reto: Crea una meta de ahorro y haz tu primera aportación simbólica.',
  },
  {
    id: 'impulsivas',
    title: 'Compras impulsivas',
    summary: 'Aplica la regla de las 24 horas: si un antojo no es urgente, espera un día. Si sigue teniendo sentido y entra en presupuesto, adelante.',
    challenge: 'Reto: Anota un gasto que evitaste esta semana y súmalo a tu ahorro.',
  },
  {
    id: 'deudas',
    title: 'Manejo inteligente de deudas',
    summary: 'Un préstamo recibido no es un ingreso extra: sube tu efectivo y tu obligación al mismo tiempo. Prioriza las de mayor interés o urgencia.',
    challenge: 'Reto: Registra tus fechas próximas de pago en "Yo Debo" para evitar atrasos.',
  },
  {
    id: 'plazos',
    title: 'Ventas y compras a plazos',
    summary: 'Cuando vendes algo a plazos, lleva control de anticipo, abonos y saldo pendiente. Así evitas malos entendidos y cobras a tiempo.',
    challenge: 'Reto: Revisa si algún acuerdo en "Me Deben" vence en los próximos 7 días.',
  },
  {
    id: 'emergencia',
    title: 'Fondo de emergencia',
    summary: 'Tu primer escalón es juntar 1 mes de gastos básicos. Después, avanza hacia 3 meses para dormir tranquilo ante cualquier imprevisto.',
    challenge: 'Reto: Define tu meta "Fondo de emergencia" en la pestaña Ahorro.',
  },
];

export const ACHIEVEMENTS = [
  { id: 'first_tx', title: 'Primer movimiento', desc: 'Registra tu primer ingreso o gasto real.', xp: 50 },
  { id: 'first_budget', title: 'Planificador', desc: 'Crea tu primer presupuesto mensual.', xp: 50 },
  { id: 'first_saving', title: 'Semilla de ahorro', desc: 'Crea una meta de ahorro con aportación.', xp: 60 },
  { id: 'first_receivable', title: 'Cuentas claras', desc: 'Registra un acuerdo en Me Deben o Yo Debo.', xp: 50 },
  { id: 'first_goal', title: 'Con rumbo fijo', desc: 'Define tu primera meta personal o laboral.', xp: 50 },
  { id: 'first_journal', title: 'Mente en calma', desc: 'Escribe tu primera entrada en Bienestar.', xp: 50 },
  { id: 'first_game', title: 'Jugador activo', desc: 'Agrega un juego a tu biblioteca Gaming.', xp: 40 },
  { id: 'five_tasks', title: 'Racha productiva', desc: 'Completa al menos 5 tareas o misiones.', xp: 100 },
  { id: 'level_3', title: 'Nivel 3 desbloqueado', desc: 'Alcanza el nivel 3 con acciones reales.', xp: 120 },
];

export function computeLevelFromXp(xp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPct: number;
  rankTitle: string;
} {
  const safeXp = Math.max(0, Math.floor(xp));
  const xpPerLevel = 250;
  const level = Math.floor(safeXp / xpPerLevel) + 1;
  const currentLevelXp = safeXp % xpPerLevel;
  const progressPct = Math.min(100, Math.round((currentLevelXp / xpPerLevel) * 100));
  let rankTitle = 'Iniciado';
  if (level >= 3) rankTitle = 'Estratega';
  if (level >= 6) rankTitle = 'Operador';
  if (level >= 10) rankTitle = 'Maestro';
  if (level >= 15) rankTitle = 'Leyenda';
  return { level, currentLevelXp, nextLevelXp: xpPerLevel, progressPct, rankTitle };
}

export const TRANSACTION_KIND_LABELS: Record<TransactionKind, string> = {
  income: 'Ingreso',
  expense: 'Gasto',
  receivable_payment: 'Cobro recibido (Me deben)',
  debt_payment: 'Abono a deuda (Yo debo)',
  loan_received: 'Préstamo recibido',
  loan_given: 'Préstamo otorgado',
  savings_deposit: 'Aportación a ahorro',
  savings_withdraw: 'Retiro de ahorro',
  adjustment: 'Ajuste de efectivo',
};
