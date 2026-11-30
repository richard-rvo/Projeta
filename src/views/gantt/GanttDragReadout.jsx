import React from 'react';
import { formatDateTimeShort } from '../../utils/schedule';

/* ═══════════════════════════════════════════════════════════════
   Leitura ao vivo do arrasto de barra — a caixinha do MS Project.

   Sem ela o planejador soltava a barra "mais ou menos ali" e ia
   conferir nas colunas. Mostra a ponta que está mudando em destaque
   e quanto ela andou em tempo útil.
   ═══════════════════════════════════════════════════════════════ */

const OFFSET = 16;

export default function GanttDragReadout({ preview, formatMinutes }) {
  if (!preview || preview.x == null) return null;

  const { mode, startDate, endDate, deltaMinutes, x, y } = preview;
  const flip = x > window.innerWidth - 240;
  const delta = deltaMinutes
    ? `${deltaMinutes > 0 ? '+' : '−'}${formatMinutes(Math.abs(deltaMinutes))}`
    : 'sem mudança';

  return (
    <div
      className="gantt-drag-readout"
      style={{
        left: flip ? x - OFFSET : x + OFFSET,
        top: y + OFFSET,
        translate: flip ? '-100% 0' : undefined,
      }}
      role="status"
      aria-live="polite"
    >
      <dl>
        <div className={mode === 'move' ? 'is-changing' : ''}>
          <dt>Início</dt>
          <dd>{formatDateTimeShort(startDate)}</dd>
        </div>
        <div className="is-changing">
          <dt>Término</dt>
          <dd>{formatDateTimeShort(endDate)}</dd>
        </div>
      </dl>
      <p className="gantt-drag-readout-delta">
        {mode === 'move' ? 'Mover' : 'Duração'} {delta}
        <span>Esc cancela</span>
      </p>
    </div>
  );
}
