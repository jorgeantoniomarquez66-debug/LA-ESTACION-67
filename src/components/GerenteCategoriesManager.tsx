import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  FolderPlus,
  Layers,
  Pencil,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function GerenteCategoriesManager() {
  const {
    categories,
    products,
    createCategory,
    renameCategory,
    toggleCategoryVisible,
    moveCategoryOrder,
  } = useStore();

  const [newTabName, setNewTabName] = useState('');
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const countByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of products) {
      map.set(p.category, (map.get(p.category) ?? 0) + 1);
    }
    return map;
  }, [products]);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    if (!newTabName.trim()) return;
    setCreating(true);
    try {
      const ok = await createCategory(newTabName);
      if (ok) setNewTabName('');
    } finally {
      setCreating(false);
    }
  }

  async function handleSaveRename(categoryId: string) {
    if (!editingName.trim()) return;
    setBusyId(categoryId);
    try {
      const ok = await renameCategory(categoryId, editingName);
      if (ok) {
        setEditingId(null);
        setEditingName('');
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleMove(categoryId: string, direction: 'up' | 'down') {
    setBusyId(categoryId);
    try {
      await moveCategoryOrder(categoryId, direction);
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggle(categoryId: string) {
    setBusyId(categoryId);
    try {
      await toggleCategoryVisible(categoryId);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="bg-[#FFFDF8] border-2 border-[#D8D1BA] rounded-2xl overflow-hidden">
      <div className="px-6 py-4 bg-[#0A2E17] text-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Layers className="w-5 h-5 text-[#FDE047] shrink-0" aria-hidden="true" />
          <div>
            <h3 className="font-display text-lg font-bold">
              Pestañas de categorías del catálogo
            </h3>
            <p className="text-xs text-white/80">
              Crea nuevas pestañas, renombra las actuales, cambia su orden u ocúltalas para los
              clientes.
            </p>
          </div>
        </div>
        <span className="font-mono text-xs text-[#FDE047] tabular-nums">
          {categories.filter((c) => c.visible).length} visibles / {categories.length} total
        </span>
      </div>

      <div className="p-5 sm:p-6 space-y-5">
        {/* Create New Category Tab Form */}
        <form
          onSubmit={handleCreate}
          className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3 bg-[#FBF8EE] border border-[#E5DEC6] rounded-xl p-4"
        >
          <div className="flex-1 space-y-1">
            <label
              htmlFor="new-category-name"
              className="block text-xs font-bold text-[#0A2E17]"
            >
              Agregar nueva pestaña de categoría
            </label>
            <input
              id="new-category-name"
              type="text"
              maxLength={40}
              value={newTabName}
              onChange={(e) => setNewTabName(e.target.value)}
              placeholder="Ej. Lácteos, Frutas y Verduras, Combos, Recargas..."
              className="w-full min-h-[44px] px-3.5 py-2 bg-white border border-[#D8D1BA] rounded-xl text-sm text-[#0A2E17] focus:border-[#0D7A3A] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={creating || !newTabName.trim()}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#0D7A3A] text-white text-sm font-bold rounded-xl hover:bg-[#0A622E] disabled:opacity-45 transition-colors whitespace-nowrap shrink-0"
          >
            <FolderPlus className="w-4 h-4" aria-hidden="true" />
            {creating ? 'Creando...' : 'Crear pestaña'}
          </button>
        </form>

        {/* Ordered Categories List */}
        <ul className="divide-y divide-[#ECE6D4] border border-[#E7E1CE] rounded-xl overflow-hidden bg-white">
          {categories.map((cat, index) => {
            const isEditing = editingId === cat.id;
            const isBusy = busyId === cat.id;
            const prodCount = countByCategory.get(cat.id) ?? 0;

            return (
              <li
                key={cat.id}
                className={`px-4 py-3 flex flex-wrap items-center justify-between gap-3 ${
                  cat.visible ? '' : 'bg-[#F8F6EE]/80'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <span className="w-7 h-7 rounded-lg bg-[#EFEAD8] text-[#0A2E17] font-mono text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                    {index + 1}
                  </span>

                  {isEditing ? (
                    <div className="flex items-center gap-2 flex-1 min-w-[180px]">
                      <input
                        type="text"
                        maxLength={40}
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            void handleSaveRename(cat.id);
                          } else if (e.key === 'Escape') {
                            setEditingId(null);
                          }
                        }}
                        autoFocus
                        className="flex-1 min-h-[38px] px-3 py-1.5 bg-white border-2 border-[#0D7A3A] rounded-lg text-sm font-bold text-[#0A2E17] focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={isBusy || !editingName.trim()}
                        onClick={() => void handleSaveRename(cat.id)}
                        aria-label="Guardar nombre"
                        className="w-9 h-9 rounded-lg bg-[#0D7A3A] text-white flex items-center justify-center hover:bg-[#0A622E] disabled:opacity-40 shrink-0"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        aria-label="Cancelar edición"
                        className="w-9 h-9 rounded-lg bg-[#EFEAD8] text-[#0A2E17] flex items-center justify-center hover:bg-[#E2DAC2] shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-bold truncate ${
                          cat.visible ? 'text-[#0A2E17]' : 'text-[#5B6B60] line-through'
                        }`}
                      >
                        {cat.name}
                      </p>
                      <p className="text-xs text-[#355340]">
                        <span className="font-mono tabular-nums">{prodCount}</span> producto(s) ·{' '}
                        <span
                          className={
                            cat.visible
                              ? 'text-[#0D7A3A] font-semibold'
                              : 'text-[#B45309] font-semibold'
                          }
                        >
                          {cat.visible ? 'Visible en tienda' : 'Oculta para clientes'}
                        </span>
                      </p>
                    </div>
                  )}
                </div>

                {!isEditing && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={isBusy || index === 0}
                      onClick={() => void handleMove(cat.id, 'up')}
                      aria-label={`Subir ${cat.name}`}
                      title="Subir orden"
                      className="w-9 h-9 rounded-lg border border-[#D8D1BA] bg-[#FFFDF8] text-[#0A2E17] hover:bg-[#FEF3C7] disabled:opacity-35 flex items-center justify-center transition-colors"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      disabled={isBusy || index === categories.length - 1}
                      onClick={() => void handleMove(cat.id, 'down')}
                      aria-label={`Bajar ${cat.name}`}
                      title="Bajar orden"
                      className="w-9 h-9 rounded-lg border border-[#D8D1BA] bg-[#FFFDF8] text-[#0A2E17] hover:bg-[#FEF3C7] disabled:opacity-35 flex items-center justify-center transition-colors"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        setEditingId(cat.id);
                        setEditingName(cat.name);
                      }}
                      className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#EFEAD8] text-[#0A2E17] text-xs font-bold rounded-lg hover:bg-[#FDE047] disabled:opacity-40 transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      Renombrar
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleToggle(cat.id)}
                      className={`min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
                        cat.visible
                          ? 'bg-[#DCFCE7] text-[#0D7A3A] hover:bg-[#FEE2E2] hover:text-[#C81E1E]'
                          : 'bg-[#FEF3C7] text-[#92400E] hover:bg-[#0D7A3A] hover:text-white'
                      }`}
                    >
                      {cat.visible ? (
                        <>
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          Visible
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                          Oculta
                        </>
                      )}
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
