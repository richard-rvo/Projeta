import React, { useContext, useState } from 'react';
import { AppContext } from '@/context/AppContext';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useManagement } from '@/features/management/ManagementContext';
import { attentionForTask, localDate } from '@/features/management/model';
import {
  LayoutGrid,
  CalendarCheck2,
  FileBarChart,
  Settings,
  ShieldCheck,
  Sun,
  Moon,
  Pin,
  PinOff,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'pageToday', icon: CalendarCheck2, label: 'Hoje', badge: 'overdue' },
  { id: 'pagePortfolio', icon: LayoutGrid, label: 'Projetos' },
  { id: 'pageReports', icon: FileBarChart, label: 'Relatórios' },
  { id: 'pageSettings', icon: Settings, label: 'Configurações' },
];

const ADMIN_ITEM = { id: 'pageAdmin', icon: ShieldCheck, label: 'Administração' };

const RAIL_W = 68;
const RAIL_W_OPEN = 224;

/**
 * Trilho de navegação global.
 *
 * Fica em 64px e SOBREPÕE o conteúdo ao expandir, em vez de empurrá-lo:
 * reflow a cada passada de mouse é exatamente o tipo de instabilidade
 * que a referência Apple não tem. Fixar o trilho reserva a largura de
 * verdade no layout.
 */
export default function AppRail() {
  const { state, navigate, toggleRailPinned, setTheme } =
    useContext(AppContext);
  const [hovered, setHovered] = useState(false);

  const pinned = state.railPinned;
  const open = pinned || hovered;

  const isDark = state.theme === 'dark';
  /* Dentro de um projeto, "Projetos" fica aceso: o projeto mora lá, e as
     views dele estão nas abas do TopBar — o trilho é só o nível global. */
  const activeId =
    state.activePage === 'pageProjectWorkspace' ? 'pagePortfolio' : state.activePage;

  const navItems = state.auth?.isPlatformAdmin
    ? [...NAV_ITEMS, ADMIN_ITEM]
    : NAV_ITEMS;

  /* O badge de "Hoje" é o mesmo número de "ações atrasadas" da tela. */
  const management = useManagement();
  const cutoff = localDate();
  const liveProjects = new Set((state.projects || []).map((p) => p.id));
  const overdue = (management?.tasks || []).filter((t) => liveProjects.has(t.projectId) && attentionForTask(t, cutoff) === 'Atrasada').length;
  const badgeFor = (key) => (key === 'overdue' ? overdue : 0);

  return (
    <div
      className="relative shrink-0 transition-[width] duration-200 ease-[cubic-bezier(0.2,0,0,1)]"
      style={{ width: pinned ? RAIL_W_OPEN : RAIL_W }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <aside
        className={cn(
          'absolute inset-y-0 left-0 z-40 flex flex-col overflow-hidden',
          'border-r border-line bg-surface-1',
          'transition-[width,box-shadow] duration-200 ease-[cubic-bezier(0.2,0,0,1)]'
        )}
        style={{
          width: open ? RAIL_W_OPEN : RAIL_W,
          boxShadow: open && !pinned ? 'var(--elev-3)' : 'none',
        }}
      >
        <div className="flex h-16 shrink-0 items-center gap-3 px-4">
          <img
            src="/logo-premium.svg"
            alt="RV"
            className="size-9 shrink-0 rounded-[10px] object-contain shadow-elev-1"
          />
          <div
            className={cn(
              'flex min-w-0 flex-col whitespace-nowrap',
              'transition-opacity duration-150',
              open ? 'opacity-100' : 'opacity-0'
            )}
          >
            <span className="text-read font-semibold tracking-tight text-text-1">Projeta</span>
            <span className="text-micro text-text-3">RV Planejamento</span>
          </div>
        </div>

        {/* ── Navegação global ─────────────────────────────────── */}
        <nav className="flex flex-col gap-0.5 px-3 pt-2" aria-label="Navegação principal">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeId === item.id;
            const badge = badgeFor(item.badge);
            return (
              <Button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                aria-label={!open ? item.label : undefined}
                title={!open ? item.label : undefined}
                variant={isActive ? 'navActive' : 'nav'}
                className="relative h-10 w-full justify-start gap-3 px-2.5"
              >
                <span className="relative grid size-5 shrink-0 place-items-center">
                  <Icon />
                  {/* Colapsado, o badge vira um ponto sobre o ícone */}
                  {badge > 0 && !open && (
                    <span className="absolute -right-1 -top-1 size-2 rounded-full bg-sched-late ring-2 ring-surface-1" />
                  )}
                </span>
                <span
                  className={cn(
                    'flex-1 whitespace-nowrap text-left text-body font-medium',
                    'transition-opacity duration-150',
                    open ? 'opacity-100' : 'opacity-0'
                  )}
                >
                  {item.label}
                </span>
                {badge > 0 && open && (
                  <Badge variant="destructive" className="ml-auto">
                    {badge > 99 ? '99+' : badge}
                  </Badge>
                )}
              </Button>
            );
          })}
        </nav>

        <div className="flex-1" />

        {/* ── Preferências ─────────────────────────────────────── */}
        <div className="flex flex-col gap-0.5 border-t border-line px-3 py-2">
          <RailAction
            open={open}
            icon={isDark ? Sun : Moon}
            label={isDark ? 'Tema claro' : 'Tema escuro'}
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
          />
          <RailAction
            open={open}
            icon={pinned ? PinOff : Pin}
            label={pinned ? 'Soltar menu' : 'Fixar menu'}
            onClick={toggleRailPinned}
          />
        </div>

      </aside>
    </div>
  );
}

function RailAction({ open, icon: Icon, label, onClick }) {
  return (
    <Button
      type="button"
      onClick={onClick}
      title={open ? undefined : label}
      aria-label={!open ? label : undefined}
      variant="nav"
      className="h-9 w-full justify-start gap-3 px-2.5"
    >
      <span className="grid size-5 shrink-0 place-items-center">
        <Icon />
      </span>
      <span
        className={cn(
          'flex-1 whitespace-nowrap text-left text-small transition-opacity duration-150',
          open ? 'opacity-100' : 'opacity-0'
        )}
      >
        {label}
      </span>
    </Button>
  );
}
