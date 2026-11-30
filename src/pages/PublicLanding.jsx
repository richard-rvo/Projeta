import React from 'react';
import { ArrowRight } from 'lucide-react';

const FEATURES = [
  { title: 'Calendário que calcula', text: 'Turnos, horas úteis e duração em um mesmo idioma de projeto.' },
  { title: 'Plano em movimento', text: 'Gantt, dependências e tarefas conectados em uma única visão.' },
  { title: 'Equipe no mesmo lugar', text: 'Um workspace para toda a equipe acompanhar cada decisão.' },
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
          {ROWS.map((row, i) => (
            <div key={row.name} className="relative h-14 border-b border-line last:border-0">
              <div
                className="absolute top-[34px] h-1 rounded-full bg-sched-baseline/50"
                style={{ left: `${row.base[0]}%`, width: `${row.base[1] - row.base[0]}%` }}
              />
              <div
                className={`landing-bar absolute top-[14px] h-4 overflow-hidden rounded-[4px] ${TRACK[row.tone]}`}
                style={{ left: `${row.bar[0]}%`, width: `${row.bar[1] - row.bar[0]}%`, '--i': i }}
              >
                <div className={`h-full ${BAR[row.tone]}`} style={{ width: `${row.progress}%` }} />
              </div>
            </div>
          ))}
          <div className="landing-now pointer-events-none absolute inset-y-0 w-px bg-text-1/40" style={{ left: `${TODAY}%` }} />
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

function Mark({ className }) {
  return (
    <svg viewBox="0 0 256 256" className={className} aria-hidden="true">
      <path fillRule="evenodd" fill="currentColor" d="M56 48H140A56 56 0 0 1 140 160H96V184H56Z M96 88H140A16 16 0 0 1 140 120H96Z" />
      <rect x="56" y="196" width="96" height="16" rx="8" className="fill-brand" />
    </svg>
  );
}

function StartButton({ onStart, className = '' }) {
  return (
    <button
      type="button"
      onClick={onStart}
      className={`landing-cta inline-flex items-center gap-2.5 rounded-[var(--radius-control)] bg-brand px-6 py-3.5 text-sm font-semibold text-primary-foreground shadow-elev-2 hover:bg-brand-hover ${className}`}
    >
      Entrar com convite <ArrowRight className="size-4" />
    </button>
  );
}

export default function PublicLanding({ onStart }) {
  return (
    <main className="landing min-h-screen overflow-hidden bg-surface-0 text-text-1">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-10">
        <a href="/" className="flex items-center gap-2.5 rounded-[var(--radius-control)]" aria-label="Projeta">
          <Mark className="size-8 text-text-1" />
          <span className="landing-display text-xl">Projeta</span>
        </a>
        <button
          type="button"
          onClick={onStart}
          className="rounded-[var(--radius-control)] px-3 py-2 text-sm font-medium text-text-2 transition-colors hover:bg-surface-3 hover:text-text-1"
        >
          Já tenho conta
        </button>
      </header>

      <section className="mx-auto grid max-w-7xl items-center gap-14 px-6 pb-20 pt-10 lg:grid-cols-[0.9fr_1.1fr] lg:px-10 lg:pb-28 lg:pt-20">
        <div className="max-w-xl">
          <h1 className="landing-display landing-rise text-balance text-[clamp(2.75rem,6vw,4.75rem)] leading-[0.98]">
            O plano inteiro. No ritmo real da equipe.
          </h1>
          <div className="landing-rule mt-8 h-2 w-28 rounded-full bg-brand" aria-hidden="true" />
          <p className="landing-rise mt-8 max-w-lg text-lg leading-8 text-text-2" style={{ animationDelay: '120ms' }}>
            Projeta transforma calendário, tarefas e decisões em um cronograma confiável quando o projeto começa a mudar.
          </p>
          <div className="landing-rise mt-9 flex flex-wrap items-center gap-x-5 gap-y-3" style={{ animationDelay: '200ms' }}>
            <StartButton onStart={onStart} />
            <p className="max-w-56 text-xs leading-5 text-text-2">
              O acesso é por convite: quem administra o workspace envia o seu.
            </p>
          </div>
        </div>
        <ScheduleSlice />
      </section>

      <section className="mx-auto max-w-7xl px-6 pb-24 lg:px-10">
        <ol className="relative grid gap-12 border-t border-line pt-12 lg:grid-cols-3 lg:gap-10">
          {FEATURES.map(({ title, text }, i) => (
            <li key={title} className="relative">
              <span
                className="absolute -top-[51px] left-0 h-[3px] rounded-full bg-text-1"
                style={{ width: `${40 + i * 20}%` }}
                aria-hidden="true"
              />
              <h2 className="landing-display text-2xl leading-tight">{title}</h2>
              <p className="mt-3 max-w-xs text-[15px] leading-7 text-text-2">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-text-1 text-surface-0">
        <div className="mx-auto flex max-w-7xl flex-col gap-10 px-6 py-20 lg:flex-row lg:items-end lg:justify-between lg:px-10">
          <div className="flex items-center gap-6">
            <Mark className="hidden size-20 shrink-0 text-surface-0 sm:block" />
            <p className="landing-display max-w-xl text-balance text-4xl leading-[1.05]">
              Planejamento com clareza.
            </p>
          </div>
          <StartButton onStart={onStart} className="self-start lg:self-auto" />
        </div>
      </section>
    </main>
  );
}
