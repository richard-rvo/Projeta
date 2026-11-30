import React from 'react';
import { ArrowRight, CalendarDays, Layers3, UsersRound } from 'lucide-react';

const FEATURES = [
  { icon: CalendarDays, title: 'Calendário que calcula', text: 'Turnos, horas úteis e duração em um mesmo idioma de projeto.' },
  { icon: Layers3, title: 'Plano em movimento', text: 'Gantt, dependências e tarefas conectados em uma única visão.' },
  { icon: UsersRound, title: 'Equipe no mesmo lugar', text: 'Um workspace para toda a equipe acompanhar cada decisão.' },
];

/* Recorte do cronograma: as mesmas cores de estado do produto, linha
   de base em fantasma e o "hoje" em tinta neutra — nada pintado de
   laranja só para enfeitar. Valores em % da janela de 08:00 a 17:00. */
const ROWS = [
  { name: 'Preparação de campo', state: 'Concluída', tone: 'done', base: [0, 22], bar: [0, 24], progress: 100 },
  { name: 'Bloqueio e liberação', state: 'No prazo', tone: 'on-track', base: [20, 48], bar: [22, 50], progress: 60 },
  { name: 'Troca do redutor', state: 'Atrasada', tone: 'late', base: [44, 70], bar: [50, 82], progress: 25 },
  { name: 'Inspeção final', state: 'Planejada', tone: 'not-started', base: [70, 86], bar: [82, 94], progress: 0 },
];
const TODAY = 46;

const BAR = {
  done: 'bg-sched-done',
  'on-track': 'bg-sched-on-track',
  late: 'bg-sched-late',
  'not-started': 'bg-sched-not-started',
};
const TRACK = {
  done: 'bg-sched-done-soft',
  'on-track': 'bg-sched-on-track-soft',
  late: 'bg-sched-late-soft',
  'not-started': 'bg-sched-not-started-soft',
};
const INK = {
  done: 'text-sched-done-ink',
  'on-track': 'text-sched-on-track-ink',
  late: 'text-sched-late-ink',
  'not-started': 'text-text-2',
};

function ScheduleSlice() {
  return (
    <figure
      aria-label="Exemplo de cronograma de uma parada de manutenção"
      className="overflow-hidden rounded-[14px] border border-line-strong bg-surface-1 shadow-elev-4"
    >
      <div className="flex items-baseline justify-between border-b border-line px-5 py-4">
        <p className="text-sm font-semibold">Parada de manutenção · Turno A</p>
        <p className="text-xs tabular-nums text-text-2">Ter, 12 nov</p>
      </div>
      <div className="grid grid-cols-[minmax(0,8.5rem)_1fr] sm:grid-cols-[minmax(0,11rem)_1fr]">
        <div className="border-r border-line">
          <div className="h-8 border-b border-line" />
          {ROWS.map((row) => (
            <div key={row.name} className="flex h-14 flex-col justify-center border-b border-line px-4 last:border-0 sm:px-5">
              <span className="truncate text-xs font-medium text-text-1">{row.name}</span>
              <span className={`text-xs ${INK[row.tone]}`}>{row.state}</span>
            </div>
          ))}
        </div>
        <div className="relative">
          <div className="flex h-8 items-center justify-between border-b border-line px-3 text-xs tabular-nums text-text-2">
            <span>08:00</span><span className="hidden sm:inline">11:00</span><span className="hidden sm:inline">14:00</span><span>17:00</span>
          </div>
          {ROWS.map((row) => (
            <div key={row.name} className="relative h-14 border-b border-line last:border-0">
              <div
                className="absolute top-[34px] h-1 rounded-full bg-sched-baseline/50"
                style={{ left: `${row.base[0]}%`, width: `${row.base[1] - row.base[0]}%` }}
              />
              <div
                className={`absolute top-[14px] h-4 overflow-hidden rounded-[4px] ${TRACK[row.tone]}`}
                style={{ left: `${row.bar[0]}%`, width: `${row.bar[1] - row.bar[0]}%` }}
              >
                <div className={`h-full ${BAR[row.tone]}`} style={{ width: `${row.progress}%` }} />
              </div>
            </div>
          ))}
          <div className="pointer-events-none absolute inset-y-0 w-px bg-text-1/40" style={{ left: `${TODAY}%` }} />
        </div>
      </div>
      <figcaption className="flex flex-wrap gap-x-5 gap-y-1 border-t border-line px-5 py-3 text-xs text-text-2">
        <span className="flex items-center gap-1.5"><span className="h-1 w-4 rounded-full bg-sched-baseline/50" />Linha de base</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-px bg-text-1/40" />Agora</span>
        <span className="ml-auto tabular-nums">Horas úteis hoje: 07:30 de 08:00</span>
      </figcaption>
    </figure>
  );
}

export default function PublicLanding({ onStart }) {
  return (
    <main className="min-h-screen overflow-hidden bg-surface-0 text-text-1">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-10">
        <div className="flex items-center gap-3">
          <img src="/logo-premium.svg" alt="" className="size-9 rounded-[10px] object-cover shadow-elev-1" />
          <span className="text-sm font-semibold tracking-[0.18em]">PROJETA</span>
        </div>
        <button
          type="button"
          onClick={onStart}
          className="rounded-[var(--radius-control)] px-3 py-2 text-sm font-medium text-text-2 transition hover:bg-surface-3 hover:text-text-1"
        >
          Já tenho conta
        </button>
      </header>

      <section className="mx-auto grid max-w-7xl items-center gap-14 px-6 pb-20 pt-10 lg:grid-cols-[0.85fr_1.15fr] lg:px-10 lg:pb-28 lg:pt-16">
        <div className="max-w-xl">
          <h1 className="text-balance text-5xl font-semibold leading-[1.02] tracking-[-0.035em] sm:text-6xl">
            O plano inteiro. No ritmo real da equipe.
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-8 text-text-2">
            Projeta transforma calendário, tarefas e decisões em um cronograma confiável quando o projeto começa a mudar.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-3">
            <button
              type="button"
              onClick={onStart}
              className="inline-flex items-center gap-2.5 rounded-[var(--radius-control)] bg-brand px-6 py-3.5 text-sm font-semibold text-primary-foreground shadow-elev-2 transition hover:bg-brand-hover"
            >
              Entrar com convite <ArrowRight className="size-4" />
            </button>
            <p className="max-w-56 text-xs leading-5 text-text-2">
              O acesso é por convite: quem administra o workspace envia o seu.
            </p>
          </div>
        </div>
        <ScheduleSlice />
      </section>

      <section className="mx-auto grid max-w-7xl gap-10 border-t border-line px-6 py-12 lg:grid-cols-3 lg:px-10">
        {FEATURES.map(({ icon: Icon, title, text }) => (
          <div key={title}>
            <Icon className="mb-4 size-5 text-text-2" strokeWidth={1.6} />
            <h2 className="text-sm font-semibold">{title}</h2>
            <p className="mt-2 max-w-xs text-sm leading-6 text-text-2">{text}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
