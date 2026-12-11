import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  DollarSign,
  Download,
  Flame,
  Plus,
  Printer,
  Receipt,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import {
  EXPENSE_CATEGORY_LABELS,
  formatLps,
  type BusinessExpense,
  type ExpenseCategory,
  type Product,
  type ProductIconKey,
  type SaleRecord,
} from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { saveTextFileCrossPlatform } from '../utils/nativeAndroidFiles';
import { ProductArtwork } from './ProductArtwork';

type PeriodFilter = 'hoy' | 'semana' | 'mes' | 'todo';

const PERIOD_OPTIONS: { id: PeriodFilter; label: string }[] = [
  { id: 'hoy', label: 'Hoy' },
  { id: 'semana', label: 'Esta semana' },
  { id: 'mes', label: 'Este mes' },
  { id: 'todo', label: 'Todo' },
];

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'mercaderia',
  'servicios',
  'alquiler',
  'salarios',
  'transporte',
  'publicidad',
  'otros',
];

const DAY_LABELS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

interface ProductPerformanceRow {
  productId: string;
  name: string;
  iconKey: ProductIconKey;
  photoUrl?: string;
  unitsSold: number;
  revenue: number;
  cost: number;
  netProfit: number;
  marginPct: number;
}

interface GerenteProfitDashboardProps {
  sales: SaleRecord[];
  expenses: BusinessExpense[];
  products: Product[];
  productPhotos: Record<string, string>;
  totalUnitsInStock: number;
  inStockCount: number;
  pendingOrderCount: number;
  lowStockCount: number;
  expiringCount: number;
  onGoToStock: () => void;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getPeriodStartMs(period: PeriodFilter): number {
  if (period === 'todo') return 0;
  const now = new Date();
  if (period === 'hoy') {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  }
  if (period === 'semana') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const mondayOffset = (start.getDay() + 6) % 7;
    start.setDate(start.getDate() - mondayOffset);
    return start.getTime();
  }
  return new Date(now.getFullYear(), now.getMonth(), 1).getTime();
}

function getExpenseTimestampMs(expense: BusinessExpense): number {
  if (expense.date && /^\d{4}-\d{2}-\d{2}$/.test(expense.date)) {
    const [y, m, d] = expense.date.split('-').map(Number);
    return new Date(y, m - 1, d, 12, 0, 0).getTime();
  }
  return expense.createdAtMs;
}

function resolveSaleProfitBreakdown(
  sale: SaleRecord,
  productById: Map<string, Product>,
  productByLowerName: Map<string, Product>,
): {
  revenue: number;
  cost: number;
  netProfit: number;
  lines: {
    productId: string;
    name: string;
    qty: number;
    revenue: number;
    cost: number;
    profit: number;
  }[];
} {
  if (
    Array.isArray(sale.itemIds) &&
    sale.itemIds.length > 0 &&
    Array.isArray(sale.itemQuantities) &&
    sale.itemQuantities.length === sale.itemIds.length
  ) {
    const lines = sale.itemIds.map((id, idx) => {
      const prod = productById.get(id);
      const qty = Math.max(1, Number(sale.itemQuantities?.[idx] ?? 1));
      const unitPrice = Number(sale.itemUnitPrices?.[idx] ?? prod?.price ?? 0);
      const unitCost = Number(sale.itemUnitCosts?.[idx] ?? prod?.costPrice ?? 0);
      const lineRev = unitPrice * qty;
      const lineCost = unitCost * qty;
      return {
        productId: id,
        name: sale.itemNames?.[idx] || prod?.name || id,
        qty,
        revenue: lineRev,
        cost: lineCost,
        profit: lineRev - lineCost,
      };
    });

    const lineCostSum = lines.reduce((s, l) => s + l.cost, 0);
    const cost = typeof sale.costTotal === 'number' ? sale.costTotal : lineCostSum;
    const netProfit =
      typeof sale.netProfit === 'number'
        ? sale.netProfit
        : lines.reduce((s, l) => s + l.profit, 0);
    return { revenue: sale.total, cost, netProfit, lines };
  }

  const rawSummary = sale.summary.includes(':')
    ? sale.summary.slice(sale.summary.indexOf(':') + 1)
    : sale.summary;
  const segments = rawSummary.split(',').map((s) => s.trim());
  const parsedLines: {
    productId: string;
    name: string;
    qty: number;
    revenue: number;
    cost: number;
    profit: number;
  }[] = [];

  for (const seg of segments) {
    const match = /^(\d+)x\s+(.+?)(?:\s+\(|$|\s+\+)/i.exec(seg);
    if (!match) continue;
    const qty = Math.max(1, Number(match[1]));
    const label = match[2].trim();
    const matchedProd = productByLowerName.get(label.toLowerCase());
    if (matchedProd) {
      const lineRev = matchedProd.price * qty;
      const lineCost = matchedProd.costPrice * qty;
      parsedLines.push({
        productId: matchedProd.id,
        name: matchedProd.name,
        qty,
        revenue: lineRev,
        cost: lineCost,
        profit: lineRev - lineCost,
      });
    }
  }

  if (parsedLines.length > 0) {
    const cost = parsedLines.reduce((s, l) => s + l.cost, 0);
    const revSum = parsedLines.reduce((s, l) => s + l.revenue, 0);
    return { revenue: sale.total, cost, netProfit: revSum - cost, lines: parsedLines };
  }

  const fallbackCost = typeof sale.costTotal === 'number' ? sale.costTotal : 0;
  const fallbackProfit =
    typeof sale.netProfit === 'number' ? sale.netProfit : sale.total - fallbackCost;
  return { revenue: sale.total, cost: fallbackCost, netProfit: fallbackProfit, lines: [] };
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function GerenteProfitDashboard({
  sales,
  expenses,
  products,
  productPhotos,
  totalUnitsInStock,
  inStockCount,
  pendingOrderCount,
  lowStockCount,
  expiringCount,
  onGoToStock,
}: GerenteProfitDashboardProps) {
  const { addExpense, deleteExpense, notify } = useStore();
  const [period, setPeriod] = useState<PeriodFilter>('mes');
  const [showPrintModal, setShowPrintModal] = useState(false);

  // Add Operating Expense Form State
  const [concept, setConcept] = useState('');
  const [expenseCategory, setExpenseCategory] = useState<ExpenseCategory>('servicios');
  const [amount, setAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState(getTodayIso);
  const [notes, setNotes] = useState('');
  const [savingExpense, setSavingExpense] = useState(false);
  const [deletingExpenseId, setDeletingExpenseId] = useState<string | null>(null);

  const productMaps = useMemo(() => {
    const byId = new Map<string, Product>();
    const byLowerName = new Map<string, Product>();
    for (const p of products) {
      byId.set(p.id, p);
      byLowerName.set(p.name.toLowerCase(), p);
    }
    return { byId, byLowerName };
  }, [products]);

  const analytics = useMemo(() => {
    const startMs = getPeriodStartMs(period);
    const filteredSales = sales.filter((s) => s.createdAtMs >= startMs);
    const filteredExpenses = expenses.filter((e) => getExpenseTimestampMs(e) >= startMs);

    let totalRevenue = 0;
    let totalCost = 0;
    let grossProductProfit = 0;
    let totalUnitsSold = 0;
    const byDay = [0, 0, 0, 0, 0, 0, 0];
    const profitBySaleId = new Map<string, number>();
    const perfMap = new Map<string, ProductPerformanceRow>();

    for (const sale of filteredSales) {
      const breakdown = resolveSaleProfitBreakdown(
        sale,
        productMaps.byId,
        productMaps.byLowerName,
      );
      totalRevenue += breakdown.revenue;
      totalCost += breakdown.cost;
      grossProductProfit += breakdown.netProfit;
      totalUnitsSold += sale.itemCount;
      profitBySaleId.set(sale.id, breakdown.netProfit);

      const d = new Date(sale.createdAtMs);
      const dayIdx = (d.getDay() + 6) % 7;
      byDay[dayIdx] += breakdown.revenue;

      for (const line of breakdown.lines) {
        const existing = perfMap.get(line.productId);
        const prod = productMaps.byId.get(line.productId);
        if (existing) {
          existing.unitsSold += line.qty;
          existing.revenue += line.revenue;
          existing.cost += line.cost;
          existing.netProfit += line.profit;
        } else {
          perfMap.set(line.productId, {
            productId: line.productId,
            name: prod?.name || line.name,
            iconKey: prod?.iconKey || 'generico',
            photoUrl: productPhotos[line.productId],
            unitsSold: line.qty,
            revenue: line.revenue,
            cost: line.cost,
            netProfit: line.profit,
            marginPct: 0,
          });
        }
      }
    }

    let totalExpenses = 0;
    const expensesByCategory = new Map<ExpenseCategory, number>();
    for (const exp of filteredExpenses) {
      totalExpenses += exp.amount;
      expensesByCategory.set(
        exp.category,
        (expensesByCategory.get(exp.category) ?? 0) + exp.amount,
      );
    }

    const expenseBreakdown = Array.from(expensesByCategory.entries())
      .map(([cat, total]) => ({
        category: cat,
        label: EXPENSE_CATEGORY_LABELS[cat],
        total: Math.round(total * 100) / 100,
        sharePct: totalExpenses > 0 ? Math.round((total / totalExpenses) * 100) : 0,
      }))
      .sort((a, b) => b.total - a.total);

    const realOperatingProfit = Math.round((grossProductProfit - totalExpenses) * 100) / 100;
    const realMarginPct =
      totalRevenue > 0 ? Math.round((realOperatingProfit / totalRevenue) * 100) : 0;
    const grossMarginPct =
      totalRevenue > 0 ? Math.round((grossProductProfit / totalRevenue) * 100) : 0;
    const avgTicket =
      filteredSales.length > 0
        ? Math.round((totalRevenue / filteredSales.length) * 100) / 100
        : 0;
    const expenseRatioPct =
      totalRevenue > 0 ? Math.round((totalExpenses / totalRevenue) * 100) : 0;

    const perfList: ProductPerformanceRow[] = Array.from(perfMap.values()).map((row) => ({
      ...row,
      marginPct: row.revenue > 0 ? Math.round((row.netProfit / row.revenue) * 100) : 0,
    }));

    const topByUnits = [...perfList].sort(
      (a, b) => b.unitsSold - a.unitsSold || b.netProfit - a.netProfit,
    );
    const topByProfit = [...perfList].sort(
      (a, b) => b.netProfit - a.netProfit || b.unitsSold - a.unitsSold,
    );

    return {
      filteredSales,
      filteredExpenses,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      totalCost: Math.round(totalCost * 100) / 100,
      grossProductProfit: Math.round(grossProductProfit * 100) / 100,
      totalExpenses: Math.round(totalExpenses * 100) / 100,
      realOperatingProfit,
      realMarginPct,
      grossMarginPct,
      avgTicket,
      expenseRatioPct,
      totalUnitsSold,
      byDay,
      maxDay: Math.max(...byDay, 1),
      topByUnits,
      topByProfit,
      starProduct: topByProfit[0] ?? null,
      profitBySaleId,
      expenseBreakdown,
    };
  }, [sales, expenses, period, productMaps, productPhotos]);

  const totalAlerts = lowStockCount + expiringCount;
  const activePeriodLabel = PERIOD_OPTIONS.find((o) => o.id === period)?.label ?? 'Este mes';

  async function handleAddExpense(event: FormEvent) {
    event.preventDefault();
    if (!concept.trim() || !amount.trim()) return;
    setSavingExpense(true);
    try {
      const ok = await addExpense({
        concept,
        category: expenseCategory,
        amount: Number(amount),
        date: expenseDate,
        notes,
      });
      if (ok) {
        setConcept('');
        setAmount('');
        setNotes('');
        setExpenseDate(getTodayIso());
      }
    } finally {
      setSavingExpense(false);
    }
  }

  async function handleDeleteExpense(expenseId: string) {
    setDeletingExpenseId(expenseId);
    try {
      await deleteExpense(expenseId);
    } finally {
      setDeletingExpenseId(null);
    }
  }

  function handleExportCsv() {
    const rows: (string | number)[][] = [
      ['Pulpería La Estación 67 — Resumen Financiero Ejecutivo'],
      ['Periodo', activePeriodLabel],
      ['Fecha de exportación', new Date().toLocaleString('es-HN')],
      [],
      ['RESUMEN FINANCIERO', 'MONTO (LPS)'],
      ['Ingresos por ventas', analytics.totalRevenue],
      ['Costo de mercadería vendida', analytics.totalCost],
      ['Ganancia bruta de productos', analytics.grossProductProfit],
      ['Gastos operativos', analytics.totalExpenses],
      ['UTILIDAD REAL (BALANCE NETO)', analytics.realOperatingProfit],
      ['Margen real (%)', `${analytics.realMarginPct}%`],
      ['Cantidad de ventas', analytics.filteredSales.length],
      ['Unidades vendidas', analytics.totalUnitsSold],
      [],
      ['DESGLOSE DE GASTOS OPERATIVOS', 'CATEGORÍA', 'FECHA', 'MONTO (LPS)', 'NOTAS'],
      ...analytics.filteredExpenses.map((e) => [
        e.concept,
        EXPENSE_CATEGORY_LABELS[e.category],
        e.date,
        e.amount,
        e.notes,
      ]),
      [],
      ['TOP PRODUCTOS POR GANANCIA', 'UNIDADES', 'VENTAS (LPS)', 'GANANCIA (LPS)', 'MARGEN (%)'],
      ...analytics.topByProfit.map((row) => [
        row.name,
        row.unitsSold,
        Math.round(row.revenue * 100) / 100,
        Math.round(row.netProfit * 100) / 100,
        `${row.marginPct}%`,
      ]),
    ];

    const csvString =
      '\uFEFF' + rows.map((r) => r.map((cell) => escapeCsvCell(cell)).join(',')).join('\r\n');
    const fileName = `resumen-financiero-estacion67-${period}-${getTodayIso()}.csv`;
    const result = saveTextFileCrossPlatform(fileName, csvString, 'text/csv');
    if (result.ok) {
      notify(
        'success',
        'Resumen CSV guardado',
        result.savedPath ? `Guardado en ${result.savedPath}` : `Periodo: ${activePeriodLabel}`,
      );
    } else {
      notify('error', 'No se pudo exportar', result.error || 'Intenta nuevamente.');
    }
  }

  return (
    <div className="space-y-6">
      {/* Critical Inventory Alerts Banner */}
      {totalAlerts > 0 && (
        <div className="bg-[#FEF08A] border-2 border-[#EAB308]/55 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm sm:text-base font-bold text-[#0A2E17]">
                Tienes {lowStockCount} alerta(s) de stock bajo y {expiringCount} producto(s) por
                vencer
              </p>
              <p className="text-xs text-[#4A3712]">
                Revisa y repone tu inventario desde la pestaña Inventario y Categorías.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onGoToStock}
            className="min-h-[42px] px-4 py-2 bg-[#0D7A3A] text-white text-xs sm:text-sm font-bold rounded-xl hover:bg-[#0A622E] transition-colors whitespace-nowrap shrink-0"
          >
            Ir a Inventario
          </button>
        </div>
      )}

      {/* Executive Finance Header + Period Switcher + Export Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0A2E17]">
            Finanzas Ejecutivas y Utilidad Real
          </h2>
          <p className="text-xs sm:text-sm text-[#355340]">
            Control integral de ventas, costos, gastos operativos y balance real ·{' '}
            <span className="font-mono font-bold tabular-nums">
              {analytics.filteredSales.length} venta(s)
            </span>{' '}
            ·{' '}
            <span className="font-mono font-bold tabular-nums">
              {analytics.filteredExpenses.length} gasto(s)
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="tablist"
            aria-label="Filtrar periodo financiero"
            className="surface-card inline-flex items-center gap-1 p-1 rounded-xl"
          >
            {PERIOD_OPTIONS.map((opt) => {
              const active = period === opt.id;
              return (
                <button
                  key={opt.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setPeriod(opt.id)}
                  className={`min-h-[38px] px-3 py-1.5 text-xs sm:text-sm font-bold rounded-lg transition-all whitespace-nowrap ${
                    active
                      ? 'btn-emerald text-white'
                      : 'text-[#0A2E17] hover:bg-[#FAF7F0]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 bg-[#0A2E17] text-[#FDE047] ring-1 ring-[#FDE047]/30 text-xs sm:text-sm font-bold rounded-xl hover:bg-[#134E29] transition-colors whitespace-nowrap shadow-xs"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            Exportar CSV
          </button>

          <button
            type="button"
            onClick={() => setShowPrintModal(true)}
            className="surface-card min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 text-[#0A2E17] text-xs sm:text-sm font-bold rounded-xl hover:border-[#0E9F4A]/50 transition-colors whitespace-nowrap"
          >
            <Printer className="w-4 h-4 text-[#0D7A3A]" aria-hidden="true" />
            Resumen PDF
          </button>
        </div>
      </div>

      {/* 4 Premium Executive KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Utilidad Real (Primary Hero Card) */}
        <div
          className={`relative overflow-hidden rounded-3xl p-5 flex flex-col justify-between gap-2 text-white shadow-[0_16px_34px_-14px_rgba(6,36,18,0.45)] ${
            analytics.realOperatingProfit < 0
              ? 'bg-gradient-to-br from-[#7F1D1D] to-[#B91C1C] ring-1 ring-[#FCA5A5]/35'
              : 'bg-gradient-to-br from-[#061D0F] via-[#0A2E17] to-[#0E592C] ring-1 ring-[#FDE047]/35'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#DCFCE7]">
              Utilidad real ({activePeriodLabel})
            </span>
            {analytics.realOperatingProfit < 0 ? (
              <TrendingDown className="w-4 h-4 text-[#FECACA] shrink-0" aria-hidden="true" />
            ) : (
              <Wallet className="w-4 h-4 text-[#FDE047] shrink-0" aria-hidden="true" />
            )}
          </div>
          <p
            className={`font-mono text-3xl font-bold tabular-nums leading-tight ${
              analytics.realOperatingProfit < 0 ? 'text-[#FECACA]' : 'text-[#FDE047]'
            }`}
          >
            {analytics.realOperatingProfit >= 0 ? '+' : ''}
            {formatLps(analytics.realOperatingProfit)}
          </p>
          <p className="text-xs text-white/85">
            Margen real:{' '}
            <strong className="font-mono text-white tabular-nums">
              {analytics.realMarginPct}%
            </strong>{' '}
            · Bruta menos gastos
          </p>
          <div
            aria-hidden="true"
            className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#FDE047] via-[#FACC15]/40 to-transparent"
          />
        </div>

        {/* KPI 2: Ingresos por Ventas */}
        <div className="surface-card rounded-3xl p-5 flex flex-col justify-between gap-2 relative overflow-hidden">
          <div aria-hidden="true" className="absolute top-0 left-0 right-0 h-1 bg-[#EAB308]" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#3A5643]">Ingresos por ventas</span>
            <DollarSign className="w-4 h-4 text-[#0D7A3A] shrink-0" aria-hidden="true" />
          </div>
          <p className="font-mono text-2xl sm:text-3xl font-bold text-[#0A2E17] tabular-nums leading-tight">
            {formatLps(analytics.totalRevenue)}
          </p>
          <p className="text-xs text-[#3A5643]">
            Ticket prom.{' '}
            <strong className="font-mono tabular-nums">{formatLps(analytics.avgTicket)}</strong> ·{' '}
            <strong className="font-mono tabular-nums">{analytics.totalUnitsSold} u.</strong>
          </p>
        </div>

        {/* KPI 3: Ganancia Bruta de Productos */}
        <div className="surface-card rounded-3xl p-5 flex flex-col justify-between gap-2 relative overflow-hidden">
          <div aria-hidden="true" className="absolute top-0 left-0 right-0 h-1 bg-[#0E9F4A]" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#0D7A3A]">Ganancia bruta ventas</span>
            <TrendingUp className="w-4 h-4 text-[#0D7A3A] shrink-0" aria-hidden="true" />
          </div>
          <p className="font-mono text-2xl sm:text-3xl font-bold text-[#0D7A3A] tabular-nums leading-tight">
            {analytics.grossProductProfit >= 0 ? '+' : ''}
            {formatLps(analytics.grossProductProfit)}
          </p>
          <p className="text-xs text-[#3A5643]">
            Costo mercadería:{' '}
            <strong className="font-mono tabular-nums">{formatLps(analytics.totalCost)}</strong> (
            {analytics.grossMarginPct}%)
          </p>
        </div>

        {/* KPI 4: Gastos Operativos */}
        <div className="surface-card rounded-3xl p-5 flex flex-col justify-between gap-2 relative overflow-hidden">
          <div aria-hidden="true" className="absolute top-0 left-0 right-0 h-1 bg-[#C81E1E]" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#C81E1E]">Gastos operativos</span>
            <Receipt className="w-4 h-4 text-[#C81E1E] shrink-0" aria-hidden="true" />
          </div>
          <p className="font-mono text-2xl sm:text-3xl font-bold text-[#C81E1E] tabular-nums leading-tight">
            -{formatLps(analytics.totalExpenses)}
          </p>
          <p className="text-xs text-[#3A5643]">
            <strong className="font-mono tabular-nums">
              {analytics.filteredExpenses.length}
            </strong>{' '}
            egreso(s) ·{' '}
            <strong className="font-mono tabular-nums">{analytics.expenseRatioPct}%</strong> de
            ventas
          </p>
        </div>
      </section>

      {/* Operating Expenses Module: Quick Entry + Breakdown & Ledger */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Register Operating Expense Form */}
        <div className="lg:col-span-5 surface-card rounded-3xl overflow-hidden">
          <div className="px-5 py-4 bg-gradient-to-r from-[#08351A] via-[#0D6B33] to-[#0E9F4A] text-white flex items-center gap-2 border-b border-[#FDE047]/35">
            <Plus className="w-5 h-5 text-[#FDE047]" aria-hidden="true" />
            <div>
              <h3 className="font-display text-lg font-bold">Registrar gasto operativo</h3>
              <p className="text-xs text-[#FEF08A]">
                Se descuenta automáticamente para calcular tu utilidad real
              </p>
            </div>
          </div>

          <form onSubmit={handleAddExpense} className="p-5 space-y-3.5">
            <div className="space-y-1">
              <label htmlFor="exp-concept" className="block text-xs font-bold text-[#0A2E17]">
                Concepto del gasto *
              </label>
              <input
                id="exp-concept"
                type="text"
                required
                maxLength={100}
                value={concept}
                onChange={(e) => setConcept(e.target.value)}
                placeholder="Ej. Recibo de luz ENEE, Flete proveedor, Bolsas..."
                className="w-full min-h-[42px] px-3.5 py-2 bg-white border border-[#D8D1BA] rounded-xl text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="exp-cat" className="block text-xs font-bold text-[#0A2E17]">
                  Rubro
                </label>
                <select
                  id="exp-cat"
                  value={expenseCategory}
                  onChange={(e) => setExpenseCategory(e.target.value as ExpenseCategory)}
                  className="w-full min-h-[42px] px-3 py-2 bg-white border border-[#D8D1BA] rounded-xl text-sm"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {EXPENSE_CATEGORY_LABELS[c]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="exp-amount" className="block text-xs font-bold text-[#0A2E17]">
                  Monto (Lps) *
                </label>
                <input
                  id="exp-amount"
                  type="number"
                  required
                  min={0.01}
                  max={500000}
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="450"
                  className="w-full min-h-[42px] px-3.5 py-2 bg-white border border-[#D8D1BA] rounded-xl font-mono text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="exp-date" className="block text-xs font-bold text-[#0A2E17]">
                  Fecha del gasto
                </label>
                <input
                  id="exp-date"
                  type="date"
                  required
                  value={expenseDate}
                  onChange={(e) => setExpenseDate(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 bg-white border border-[#D8D1BA] rounded-xl font-mono text-sm"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="exp-notes" className="block text-xs font-bold text-[#0A2E17]">
                  Nota (opcional)
                </label>
                <input
                  id="exp-notes"
                  type="text"
                  maxLength={200}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Factura o detalle..."
                  className="w-full min-h-[42px] px-3.5 py-2 bg-white border border-[#D8D1BA] rounded-xl text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingExpense || !concept.trim() || !amount.trim()}
              className="btn-emerald w-full min-h-[44px] py-2.5 px-4 text-white text-sm font-bold rounded-xl disabled:opacity-45"
            >
              {savingExpense ? 'Registrando gasto...' : 'Guardar gasto operativo'}
            </button>
          </form>
        </div>

        {/* Right: Expenses Breakdown & Ledger */}
        <div className="lg:col-span-7 surface-card rounded-3xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E7E1CE] bg-[#FBF8EE] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Receipt className="w-5 h-5 text-[#C81E1E]" aria-hidden="true" />
              <h3 className="font-display text-lg font-bold text-[#0A2E17]">
                Libro de gastos operativos ({activePeriodLabel})
              </h3>
            </div>
            <span className="font-mono text-xs font-bold text-[#C81E1E] tabular-nums">
              Total: -{formatLps(analytics.totalExpenses)}
            </span>
          </div>

          {/* Expense Breakdown Bars */}
          {analytics.expenseBreakdown.length > 0 && (
            <div className="px-5 py-4 border-b border-[#ECE6D4] space-y-2.5 bg-white">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#355340]">
                Distribución por rubro
              </p>
              <div className="space-y-2">
                {analytics.expenseBreakdown.map((item) => (
                  <div key={item.category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#0A2E17]">{item.label}</span>
                      <span className="font-mono font-bold text-[#355340] tabular-nums">
                        {formatLps(item.total)} ({item.sharePct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#EFEAD8] overflow-hidden">
                      <div
                        className="h-full bg-[#C81E1E] rounded-full"
                        style={{ width: `${Math.max(4, item.sharePct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Expense Entries List */}
          {analytics.filteredExpenses.length === 0 ? (
            <p className="p-5 text-sm text-[#355340]">
              No hay gastos registrados en «{activePeriodLabel}». Registra tus pagos de servicios,
              fletes o compras a la izquierda para conocer tu utilidad real exacta.
            </p>
          ) : (
            <ul className="divide-y divide-[#ECE6D4] max-h-[340px] overflow-y-auto">
              {analytics.filteredExpenses.map((exp) => (
                <li
                  key={exp.id}
                  className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-[#FEF9E7]/50"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0A2E17] truncate">{exp.concept}</p>
                    <p className="text-xs text-[#355340] truncate">
                      {EXPENSE_CATEGORY_LABELS[exp.category]} ·{' '}
                      <span className="font-mono tabular-nums">{exp.date}</span>
                      {exp.notes ? ` · ${exp.notes}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-sm font-bold text-[#C81E1E] tabular-nums">
                      -{formatLps(exp.amount)}
                    </span>
                    <button
                      type="button"
                      disabled={deletingExpenseId === exp.id}
                      onClick={() => void handleDeleteExpense(exp.id)}
                      aria-label={`Eliminar gasto ${exp.concept}`}
                      className="w-8 h-8 rounded-lg text-[#5B6B60] hover:bg-[#FEE2E2] hover:text-[#C81E1E] disabled:opacity-40 flex items-center justify-center transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Spotlight Card: #1 Most Profitable Product */}
      {analytics.starProduct ? (
        <section className="bg-gradient-to-r from-[#FFFBEB] via-[#FEF9C3]/85 to-[#FFFDF9] border border-[#EAB308]/45 rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_10px_28px_-14px_rgba(180,83,9,0.22)]">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-16 h-16 rounded-2xl bg-white ring-1 ring-[#EAB308]/35 flex items-center justify-center overflow-hidden shrink-0 shadow-xs">
              <ProductArtwork
                iconKey={analytics.starProduct.iconKey}
                photoUrl={analytics.starProduct.photoUrl}
                alt={analytics.starProduct.name}
                className={analytics.starProduct.photoUrl ? 'w-16 h-16' : 'w-12 h-12'}
              />
            </div>
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0D7A3A]">
                <Award className="w-4 h-4 text-[#B45309]" aria-hidden="true" />
                Producto #1 que genera más ganancia ({activePeriodLabel})
              </div>
              <h3 className="font-display text-xl sm:text-2xl font-bold text-[#0A2E17] truncate mt-0.5">
                {analytics.starProduct.name}
              </h3>
              <p className="text-xs sm:text-sm text-[#4A3712] mt-0.5">
                <span className="font-mono font-bold tabular-nums">
                  {analytics.starProduct.unitsSold} u.
                </span>{' '}
                vendidas · Ventas{' '}
                <span className="font-mono font-bold tabular-nums">
                  {formatLps(analytics.starProduct.revenue)}
                </span>{' '}
                · Margen{' '}
                <span className="font-mono font-bold tabular-nums">
                  {analytics.starProduct.marginPct}%
                </span>
              </p>
            </div>
          </div>

          <div className="sm:text-right bg-gradient-to-br from-[#08351A] to-[#0D7A3A] text-white rounded-2xl px-5 py-3.5 shrink-0 ring-1 ring-[#FDE047]/35 shadow-sm">
            <p className="text-[11px] font-semibold text-[#DCFCE7]">
              Ganancia generada
            </p>
            <p className="font-mono text-2xl font-bold text-[#FDE047] tabular-nums">
              +{formatLps(analytics.starProduct.netProfit)}
            </p>
            <p className="text-[11px] text-white/90 font-mono tabular-nums">
              +
              {formatLps(
                Math.round(
                  (analytics.starProduct.netProfit / Math.max(1, analytics.starProduct.unitsSold)) *
                    100,
                ) / 100,
              )}{' '}
              por unidad
            </p>
          </div>
        </section>
      ) : (
        <section className="surface-card rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="font-display text-lg font-bold text-[#0A2E17]">
              Sin ventas registradas en «{activePeriodLabel}»
            </p>
            <p className="text-xs sm:text-sm text-[#3A5643]">
              Cobra en Panel Vendedor POS o entrega un pedido para ver aquí tu producto #1 en
              ganancias y los rankings.
            </p>
          </div>
          {period !== 'todo' && sales.length > 0 && (
            <button
              type="button"
              onClick={() => setPeriod('todo')}
              className="btn-emerald min-h-[40px] px-4 py-2 text-white text-xs font-bold rounded-xl whitespace-nowrap shrink-0"
            >
              Ver todo el historial
            </button>
          )}
        </section>
      )}

      {/* Side-by-Side Rankings: Most Sold & Most Profitable */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className="surface-card rounded-3xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E7E1CE] bg-[#FBF8EE] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Flame className="w-5 h-5 text-[#C81E1E]" aria-hidden="true" />
              <h3 className="font-display text-lg font-bold text-[#0A2E17]">
                Productos más vendidos
              </h3>
            </div>
            <span className="text-xs font-bold text-[#355340]">Por unidades</span>
          </div>

          {analytics.topByUnits.length === 0 ? (
            <p className="p-5 text-sm text-[#355340]">
              Todavía no hay unidades vendidas en este periodo.
            </p>
          ) : (
            <ul className="divide-y divide-[#ECE6D4]">
              {analytics.topByUnits.slice(0, 8).map((row, index) => (
                <li
                  key={row.productId}
                  className="px-5 py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-lg font-mono text-xs font-bold flex items-center justify-center shrink-0 tabular-nums ${
                        index === 0
                          ? 'bg-[#FDE047] text-[#0A2E17]'
                          : 'bg-[#EFEAD8] text-[#355340]'
                      }`}
                    >
                      {index + 1}
                    </span>
                    <div className="w-10 h-10 rounded-lg bg-[#FEF9E7] flex items-center justify-center overflow-hidden shrink-0">
                      <ProductArtwork
                        iconKey={row.iconKey}
                        photoUrl={row.photoUrl}
                        alt={row.name}
                        className={row.photoUrl ? 'w-10 h-10' : 'w-8 h-8'}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#0A2E17] truncate">{row.name}</p>
                      <p className="text-xs text-[#355340] font-mono tabular-nums">
                        Ventas {formatLps(row.revenue)} · Ganancia{' '}
                        <span className="text-[#0D7A3A] font-bold">
                          +{formatLps(row.netProfit)}
                        </span>
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-base font-bold text-[#0A2E17] tabular-nums">
                      {row.unitsSold} u.
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="surface-card rounded-3xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#0D7A3A]/15 bg-[#ECFDF5] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-[#0D7A3A]" aria-hidden="true" />
              <h3 className="font-display text-lg font-bold text-[#0A2E17]">
                Los que generan más ganancias
              </h3>
            </div>
            <span className="text-xs font-bold text-[#0D7A3A]">Ganancia bruta</span>
          </div>

          {analytics.topByProfit.length === 0 ? (
            <p className="p-5 text-sm text-[#355340]">
              Todavía no hay ganancias calculadas en este periodo.
            </p>
          ) : (
            <ul className="divide-y divide-[#ECE6D4]">
              {analytics.topByProfit.slice(0, 8).map((row, index) => (
                <li
                  key={row.productId}
                  className="px-5 py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-lg font-mono text-xs font-bold flex items-center justify-center shrink-0 tabular-nums ${
                        index === 0
                          ? 'bg-[#0D7A3A] text-[#FDE047]'
                          : 'bg-[#DCFCE7] text-[#0D7A3A]'
                      }`}
                    >
                      {index + 1}
                    </span>
                    <div className="w-10 h-10 rounded-lg bg-[#FEF9E7] flex items-center justify-center overflow-hidden shrink-0">
                      <ProductArtwork
                        iconKey={row.iconKey}
                        photoUrl={row.photoUrl}
                        alt={row.name}
                        className={row.photoUrl ? 'w-10 h-10' : 'w-8 h-8'}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#0A2E17] truncate">{row.name}</p>
                      <p className="text-xs text-[#355340] font-mono tabular-nums">
                        {row.unitsSold} u. vendidas · Margen {row.marginPct}%
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`font-mono text-base font-bold tabular-nums ${
                        row.netProfit < 0 ? 'text-[#C81E1E]' : 'text-[#0D7A3A]'
                      }`}
                    >
                      {row.netProfit >= 0 ? '+' : ''}
                      {formatLps(row.netProfit)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Weekly Sales Chart + Quick Inventory Pulse */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 surface-card rounded-3xl p-6 flex flex-col justify-between gap-5">
          <div className="flex items-baseline justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold text-[#0A2E17]">
                Ventas por día de la semana ({activePeriodLabel})
              </h3>
              <p className="text-xs text-[#3A5643] mt-0.5">
                Total combinado de Caja POS local y pedidos entregados
              </p>
            </div>
            <span className="font-mono text-xs font-bold text-[#0D7A3A] tabular-nums">
              {formatLps(analytics.totalRevenue)}
            </span>
          </div>

          <div className="grid grid-cols-7 gap-2.5 sm:gap-4 items-end h-36 pt-2">
            {DAY_LABELS.map((label, idx) => {
              const val = analytics.byDay[idx];
              const heightPct =
                val > 0 ? Math.max(16, Math.round((val / analytics.maxDay) * 100)) : 12;
              return (
                <div key={label} className="h-full flex flex-col items-center justify-end gap-2">
                  <div className="w-full flex-1 flex items-end justify-center">
                    <div
                      title={`${label}: ${formatLps(val)}`}
                      className="w-full max-w-[44px] rounded-t-xl overflow-hidden flex border border-[#0A2E17]/10 shadow-xs"
                      style={{ height: `${heightPct}%` }}
                    >
                      <div
                        className={`w-1/2 h-full ${val > 0 ? 'bg-[#0D7A3A]' : 'bg-[#D9F99D]'}`}
                      />
                      <div
                        className={`w-1/2 h-full ${val > 0 ? 'bg-[#FDE047]' : 'bg-[#FEF3C7]'}`}
                      />
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[#0A2E17]">{label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 bg-gradient-to-br from-[#061D0F] via-[#0A2E17] to-[#114324] text-white rounded-3xl p-6 flex flex-col justify-between gap-4 ring-1 ring-[#FDE047]/30 shadow-[0_14px_30px_-14px_rgba(6,36,18,0.45)]">
          <div>
            <h3 className="font-display text-lg font-bold text-[#FDE047]">Pulso del inventario</h3>
            <p className="text-xs text-white/80 mt-0.5">
              Estado actual de tu mercadería en tienda
            </p>
          </div>
          <div className="space-y-2.5">
            <div className="bg-white/10 ring-1 ring-white/10 rounded-2xl px-4 py-3 flex items-center justify-between">
              <span className="text-xs text-white/85">Unidades en inventario</span>
              <span className="font-mono text-lg font-bold text-[#FDE047] tabular-nums">
                {totalUnitsInStock}
              </span>
            </div>
            <div className="bg-white/10 ring-1 ring-white/10 rounded-2xl px-4 py-3 flex items-center justify-between">
              <span className="text-xs text-white/85">Productos con buen stock</span>
              <span className="font-mono text-lg font-bold text-[#BBF7D0] tabular-nums">
                {inStockCount}
              </span>
            </div>
            <div className="bg-white/10 ring-1 ring-white/10 rounded-2xl px-4 py-3 flex items-center justify-between">
              <span className="text-xs text-white/85">Pedidos pendientes</span>
              <span className="font-mono text-lg font-bold text-white tabular-nums">
                {pendingOrderCount}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Filtered Sales Ledger */}
      <section className="surface-card rounded-3xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E7E1CE] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-[#0D7A3A]" aria-hidden="true" />
            <h3 className="font-display text-lg font-bold text-[#0A2E17]">
              Historial de ventas ({activePeriodLabel})
            </h3>
          </div>
          <span className="font-mono text-xs font-bold text-[#0D7A3A] tabular-nums">
            Ganancia bruta: {analytics.grossProductProfit >= 0 ? '+' : ''}
            {formatLps(analytics.grossProductProfit)}
          </span>
        </div>

        {analytics.filteredSales.length === 0 ? (
          <p className="p-6 text-sm text-[#355340]">
            Aún no hay ventas en este periodo. Cobra en Panel Vendedor POS o marca un pedido como
            entregado para verlo aquí.
          </p>
        ) : (
          <ul className="divide-y divide-[#ECE6D4]">
            {analytics.filteredSales.slice(0, 20).map((sale) => {
              const saleProfit = analytics.profitBySaleId.get(sale.id) ?? 0;
              return (
                <li
                  key={sale.id}
                  className="px-6 py-3.5 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0A2E17] truncate">{sale.summary}</p>
                    <p className="text-xs text-[#355340]">
                      {sale.channel === 'caja_local'
                        ? 'POS Local'
                        : sale.channel === 'cerveza'
                          ? 'Apartado cerveza'
                          : 'Delivery'}
                      {' · '}
                      <span className="font-mono tabular-nums">{sale.itemCount} u.</span>
                      {' · '}
                      {new Date(sale.createdAtMs).toLocaleString('es-HN', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-sm font-bold text-[#0A2E17] tabular-nums">
                      {formatLps(sale.total)}
                    </p>
                    <p
                      className={`font-mono text-xs font-bold tabular-nums ${
                        saleProfit < 0 ? 'text-[#C81E1E]' : 'text-[#0D7A3A]'
                      }`}
                    >
                      Ganancia {saleProfit >= 0 ? '+' : ''}
                      {formatLps(saleProfit)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Printable Executive Financial Summary Modal */}
      {showPrintModal && (
        <div
          className="fixed inset-0 z-50 bg-[#0A2E17]/65 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Resumen financiero imprimible"
          onClick={() => setShowPrintModal(false)}
        >
          <div
            className="w-full max-w-2xl bg-white border-2 border-[#0A2E17] rounded-2xl shadow-2xl overflow-hidden my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-[#0A2E17] text-white flex items-center justify-between gap-4 print:hidden">
              <div>
                <h3 className="font-display text-lg font-bold text-[#FDE047]">
                  Resumen Ejecutivo Imprimible
                </h3>
                <p className="text-xs text-white/80">
                  Usa «Imprimir / Guardar PDF» para guardar tu reporte contable
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPrintModal(false)}
                aria-label="Cerrar resumen"
                className="w-9 h-9 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto text-[#0A2E17]">
              <div className="border-b-2 border-[#0A2E17] pb-3 flex items-baseline justify-between gap-4">
                <div>
                  <h4 className="font-display text-xl font-bold">Pulpería La Estación 67</h4>
                  <p className="text-xs text-[#355340]">
                    Barrio Naco, Cortés · Reporte Financiero ({activePeriodLabel})
                  </p>
                </div>
                <span className="font-mono text-xs text-[#355340]">
                  {new Date().toLocaleDateString('es-HN')}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="border border-[#D8D1BA] rounded-xl p-3">
                  <p className="text-xs text-[#355340]">Ingresos por ventas</p>
                  <p className="font-mono text-lg font-bold tabular-nums">
                    {formatLps(analytics.totalRevenue)}
                  </p>
                </div>
                <div className="border border-[#D8D1BA] rounded-xl p-3">
                  <p className="text-xs text-[#355340]">Costo de mercadería</p>
                  <p className="font-mono text-lg font-bold tabular-nums">
                    {formatLps(analytics.totalCost)}
                  </p>
                </div>
                <div className="border border-[#D8D1BA] rounded-xl p-3">
                  <p className="text-xs text-[#355340]">Ganancia bruta de productos</p>
                  <p className="font-mono text-lg font-bold text-[#0D7A3A] tabular-nums">
                    +{formatLps(analytics.grossProductProfit)}
                  </p>
                </div>
                <div className="border border-[#D8D1BA] rounded-xl p-3">
                  <p className="text-xs text-[#355340]">Gastos operativos</p>
                  <p className="font-mono text-lg font-bold text-[#C81E1E] tabular-nums">
                    -{formatLps(analytics.totalExpenses)}
                  </p>
                </div>
              </div>

              <div className="bg-[#ECFDF5] border-2 border-[#0D7A3A] rounded-xl p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#0D7A3A]">
                    Utilidad Real (Balance Neto)
                  </p>
                  <p className="text-xs text-[#355340]">
                    Margen real: {analytics.realMarginPct}% · {analytics.filteredSales.length}{' '}
                    ventas
                  </p>
                </div>
                <p
                  className={`font-mono text-2xl font-bold tabular-nums ${
                    analytics.realOperatingProfit < 0 ? 'text-[#C81E1E]' : 'text-[#0D7A3A]'
                  }`}
                >
                  {analytics.realOperatingProfit >= 0 ? '+' : ''}
                  {formatLps(analytics.realOperatingProfit)}
                </p>
              </div>

              {analytics.expenseBreakdown.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#355340]">
                    Gastos por rubro
                  </p>
                  <div className="divide-y divide-[#ECE6D4] border border-[#E5DEC6] rounded-xl text-xs">
                    {analytics.expenseBreakdown.map((item) => (
                      <div
                        key={item.category}
                        className="px-3.5 py-2 flex items-center justify-between"
                      >
                        <span className="font-semibold">{item.label}</span>
                        <span className="font-mono font-bold tabular-nums">
                          {formatLps(item.total)} ({item.sharePct}%)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {analytics.topByProfit.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#355340]">
                    Top 5 productos más rentables
                  </p>
                  <div className="divide-y divide-[#ECE6D4] border border-[#E5DEC6] rounded-xl text-xs">
                    {analytics.topByProfit.slice(0, 5).map((row, idx) => (
                      <div
                        key={row.productId}
                        className="px-3.5 py-2 flex items-center justify-between gap-2"
                      >
                        <span className="font-semibold truncate">
                          {idx + 1}. {row.name} ({row.unitsSold} u.)
                        </span>
                        <span className="font-mono font-bold text-[#0D7A3A] tabular-nums shrink-0">
                          +{formatLps(row.netProfit)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-4 bg-[#FBF8EE] border-t border-[#E5DEC6] flex flex-wrap items-center justify-end gap-2 print:hidden">
              <button
                type="button"
                onClick={handleExportCsv}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-[#D8D1BA] text-[#0A2E17] text-xs font-bold rounded-xl hover:bg-[#FEF3C7]"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                Descargar CSV
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-5 py-2 bg-[#0D7A3A] text-white text-xs sm:text-sm font-bold rounded-xl hover:bg-[#0A622E]"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                Imprimir / Guardar PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
