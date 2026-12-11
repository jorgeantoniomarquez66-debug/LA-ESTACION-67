import { ArrowRight, BarChart3, Clock, MapPin, ScanBarcode, ShoppingBag } from 'lucide-react';

export type AppPortal = 'selector' | 'cliente' | 'vendedor' | 'gerente';

interface RoleSelectorLandingProps {
  onSelectRole: (role: 'cliente' | 'vendedor' | 'gerente') => void;
}

export function RoleSelectorLanding({ onSelectRole }: RoleSelectorLandingProps) {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F0] text-[#0A2E17]">
      {/* Refined Brand Header with Gold Hairline Accent */}
      <header className="header-emerald text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-4">
          <div className="inline-flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/10 ring-1 ring-[#FDE047]/45 flex items-center justify-center shrink-0 shadow-xs">
              <svg viewBox="0 0 38 38" className="w-8 h-8" fill="none" aria-hidden="true">
                <path
                  d="M7 16h24v15a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V16Z"
                  fill="#FFFDF5"
                  stroke="#0A2E17"
                  strokeWidth="2.2"
                />
                <path
                  d="M5 16 8.5 7h21L33 16c0 2.2-1.8 3.5-3.5 3.5S26 18.2 26 16c0 2.2-1.8 3.5-3.5 3.5S19 18.2 19 16c0 2.2-1.8 3.5-3.5 3.5S12 18.2 12 16c0 2.2-1.8 3.5-3.5 3.5S5 18.2 5 16Z"
                  fill="#FDE047"
                  stroke="#0A2E17"
                  strokeWidth="2.1"
                  strokeLinejoin="round"
                />
                <path d="M13 7h5l-0.8 9h-5L13 7Z M25 7h-5l0.8 9h5L25 7Z" fill="#C81E1E" />
                <rect
                  x="15"
                  y="23"
                  width="8"
                  height="10"
                  rx="1.5"
                  fill="#0E9F4A"
                  stroke="#0A2E17"
                  strokeWidth="2"
                />
              </svg>
            </div>
            <p className="font-display text-lg sm:text-xl font-bold tracking-tight truncate">
              <span className="text-[#FDE047]">Pulpería</span> La Estación 67
            </p>
          </div>

          <div className="hidden sm:flex items-center gap-4 text-xs font-medium text-white/90 shrink-0">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <MapPin className="w-3.5 h-3.5 text-[#FDE047]" aria-hidden="true" />
              Barrio Naco, Cortés
            </span>
            <span aria-hidden="true" className="text-white/35">
              ·
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <Clock className="w-3.5 h-3.5 text-[#FDE047]" aria-hidden="true" />
              6:00 AM – 12:00 PM
            </span>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 flex flex-col justify-center space-y-8">
        {/* Sleek Emerald & Gold Hero Showcase */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#072312] via-[#0B3D1F] to-[#0E6D35] text-white p-7 sm:p-10 shadow-[0_20px_48px_-18px_rgba(6,32,16,0.48)] ring-1 ring-[#FDE047]/30">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#FDE047]/12 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-1/3 w-64 h-64 rounded-full bg-[#0E9F4A]/25 blur-3xl"
          />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold text-[#FDE047]">
                <span>Barrio Naco, Cortés</span>
                <span aria-hidden="true" className="text-white/35">
                  ·
                </span>
                <span className="text-white/85">Tienda Digital, Caja POS y Gerencia</span>
              </div>

              <h1 className="font-display text-3xl sm:text-5xl font-bold leading-[1.08] tracking-tight text-white">
                Elige tu espacio de{' '}
                <span className="text-[#FDE047]">acceso</span>
              </h1>

              <p className="text-sm sm:text-base text-white/85 leading-relaxed max-w-xl">
                Cada perfil cuenta con su entorno dedicado para comprar con comodidad, cobrar en
                mostrador al instante o administrar finanzas e inventario con precisión.
              </p>
            </div>

            <div className="flex items-center gap-3 text-xs text-white/80 lg:text-right shrink-0 border-t lg:border-t-0 lg:border-l border-white/15 pt-4 lg:pt-0 lg:pl-6">
              <div className="space-y-0.5">
                <p className="font-semibold text-[#FDE047]">Horario diario</p>
                <p className="font-mono tabular-nums text-white/95">6:00 AM – 12:00 PM</p>
                <p className="text-white/70">Envíos en moto en Barrio Naco</p>
              </div>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="absolute bottom-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#FDE047] via-[#FACC15] to-[#C81E1E]"
          />
        </section>

        {/* Three Finely Framed Role Cards */}
        <section aria-label="Perfiles disponibles" className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
          {/* 1. CLIENTE */}
          <button
            type="button"
            onClick={() => onSelectRole('cliente')}
            className="group surface-card-interactive text-left rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-7 hover:-translate-y-0.5 relative overflow-hidden"
          >
            <div
              aria-hidden="true"
              className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#0E9F4A] to-[#34D399]"
            />

            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#ECFDF5] to-[#D1FAE5] ring-1 ring-[#0E9F4A]/20 text-[#0D7A3A] flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                  <ShoppingBag className="w-7 h-7" aria-hidden="true" />
                </div>
                <span className="text-xs font-semibold text-[#0D7A3A]">Tienda y Pedidos</span>
              </div>

              <div className="space-y-2">
                <h2 className="font-display text-2xl font-bold text-[#0A2E17]">Cliente</h2>
                <p className="text-sm text-[#3A5643] leading-relaxed">
                  Explora el catálogo con fotos y precios actualizados, agrega al carrito y recibe
                  tu pedido en moto directo en casa.
                </p>
              </div>
            </div>

            <div className="btn-emerald w-full min-h-[48px] px-4 py-3 text-white text-sm font-bold rounded-xl inline-flex items-center justify-between">
              <span>Entrar al Catálogo</span>
              <ArrowRight
                className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </div>
          </button>

          {/* 2. VENDEDOR LOCAL */}
          <button
            type="button"
            onClick={() => onSelectRole('vendedor')}
            className="group surface-card-interactive text-left rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-7 hover:-translate-y-0.5 relative overflow-hidden"
          >
            <div
              aria-hidden="true"
              className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#EAB308] to-[#FDE047]"
            />

            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#FEFCE8] to-[#FEF08A] ring-1 ring-[#CA8A04]/25 text-[#92400E] flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                  <ScanBarcode className="w-7 h-7" aria-hidden="true" />
                </div>
                <span className="text-xs font-semibold text-[#A16207]">Caja y Entregas</span>
              </div>

              <div className="space-y-2">
                <h2 className="font-display text-2xl font-bold text-[#0A2E17]">Vendedor Local</h2>
                <p className="text-sm text-[#3A5643] leading-relaxed">
                  Punto de venta POS con escáner de códigos, impresión térmica de 80mm, entregas en
                  moto e historial por cliente.
                </p>
              </div>
            </div>

            <div className="btn-gold w-full min-h-[48px] px-4 py-3 text-[#0A2E17] text-sm font-bold rounded-xl inline-flex items-center justify-between">
              <span>Abrir Caja POS</span>
              <ArrowRight
                className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </div>
          </button>

          {/* 3. GERENTE */}
          <button
            type="button"
            onClick={() => onSelectRole('gerente')}
            className="group surface-card-interactive text-left rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-7 hover:-translate-y-0.5 relative overflow-hidden"
          >
            <div
              aria-hidden="true"
              className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#C81E1E] to-[#EF4444]"
            />

            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#FEF2F2] to-[#FEE2E2] ring-1 ring-[#C81E1E]/20 text-[#C81E1E] flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                  <BarChart3 className="w-7 h-7" aria-hidden="true" />
                </div>
                <span className="text-xs font-semibold text-[#C81E1E]">Solo Propietario</span>
              </div>

              <div className="space-y-2">
                <h2 className="font-display text-2xl font-bold text-[#0A2E17]">Gerente</h2>
                <p className="text-sm text-[#3A5643] leading-relaxed">
                  Finanzas y utilidad real, inventario con alertas de vencimiento, anuncios
                  promocionales, envíos y control de equipo.
                </p>
              </div>
            </div>

            <div className="w-full min-h-[48px] px-4 py-3 bg-gradient-to-b from-[#DC2626] to-[#B91C1C] group-hover:brightness-105 text-white text-sm font-bold rounded-xl inline-flex items-center justify-between shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_4px_12px_-4px_rgba(185,28,28,0.45)] transition-all">
              <span>Entrar a Gerencia</span>
              <ArrowRight
                className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </div>
          </button>
        </section>
      </main>
    </div>
  );
}
