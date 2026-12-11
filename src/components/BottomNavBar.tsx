import { PackageCheck, ShoppingCart, Store } from 'lucide-react';
import type { ActiveTab } from './TopBar';

interface BottomNavBarProps {
  activeTab: ActiveTab;
  cartItemCount: number;
  onSelectTab: (tab: ActiveTab) => void;
}

export function BottomNavBar({ activeTab, cartItemCount, onSelectTab }: BottomNavBarProps) {
  const isCatalog = activeTab === 'catalogo';
  const isCart = activeTab === 'carrito';
  const isOrders = activeTab === 'pedidos';

  return (
    <nav
      aria-label="Navegación principal móvil"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FFFDF9]/96 backdrop-blur-lg border-t border-[#E5DEC9] shadow-[0_-8px_24px_-10px_rgba(10,46,23,0.12)] pb-safe"
    >
      <div className="max-w-md mx-auto grid grid-cols-3 items-center h-16 px-3 gap-2">
        <button
          type="button"
          onClick={() => onSelectTab('catalogo')}
          aria-current={isCatalog ? 'page' : undefined}
          className={`relative min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl transition-colors ${
            isCatalog
              ? 'text-[#0D7A3A] bg-[#ECFDF5] font-bold'
              : 'text-[#4C6453] font-medium hover:text-[#0A2E17]'
          }`}
        >
          {isCatalog && (
            <span
              aria-hidden="true"
              className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[2.5px] rounded-full bg-[#0E9F4A]"
            />
          )}
          <Store className="w-5 h-5" aria-hidden="true" />
          <span className="text-[11px] leading-none whitespace-nowrap">Catálogo</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('carrito')}
          aria-current={isCart ? 'page' : undefined}
          className={`relative min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl transition-colors ${
            isCart
              ? 'text-[#0D7A3A] bg-[#ECFDF5] font-bold'
              : 'text-[#4C6453] font-medium hover:text-[#0A2E17]'
          }`}
        >
          {isCart && (
            <span
              aria-hidden="true"
              className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[2.5px] rounded-full bg-[#0E9F4A]"
            />
          )}
          <span className="relative inline-flex">
            <ShoppingCart className="w-5 h-5" aria-hidden="true" />
            {cartItemCount > 0 && (
              <span className="absolute -top-2 -right-3 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FDE047] text-[#0A2E17] ring-1 ring-[#0A2E17]/20 font-mono text-[10px] font-bold flex items-center justify-center tabular-nums shadow-xs">
                {cartItemCount}
              </span>
            )}
          </span>
          <span className="text-[11px] leading-none whitespace-nowrap">Carrito</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('pedidos')}
          aria-current={isOrders ? 'page' : undefined}
          className={`relative min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl transition-colors ${
            isOrders
              ? 'text-[#0D7A3A] bg-[#ECFDF5] font-bold'
              : 'text-[#4C6453] font-medium hover:text-[#0A2E17]'
          }`}
        >
          {isOrders && (
            <span
              aria-hidden="true"
              className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[2.5px] rounded-full bg-[#0E9F4A]"
            />
          )}
          <PackageCheck className="w-5 h-5" aria-hidden="true" />
          <span className="text-[11px] leading-none whitespace-nowrap">Mis Pedidos</span>
        </button>
      </div>
    </nav>
  );
}
