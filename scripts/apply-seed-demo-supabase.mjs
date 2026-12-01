/**
 * Importa o conteúdo de scripts/seed-demo.js para o Supabase.
 *
 * Uso seguro:
 *   SEED_USER_ID=<uuid> node scripts/apply-seed-demo-supabase.mjs
 *   SEED_USER_ID=<uuid> SEED_APPLY=1 node scripts/apply-seed-demo-supabase.mjs
 *   SEED_EMAIL=<email>  SEED_APPLY=1 node --env-file=.env.local scripts/apply-seed-demo-supabase.mjs
 *
 * Além de projetos, tarefas e anomalias, grava atas com ações, tarefas de
 * gestão (quadro) com histórico para cada projeto.
 *
 * Requer SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no ambiente.
 * A service role é usada somente neste processo local/server-side.
 * O script nunca apaga dados e aborta se já encontrar um seed importado.
 */

import fs from 'node:fs/promises';
import vm from 'node:vm';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

let userId = process.env.SEED_USER_ID;
const seedEmail = process.env.SEED_EMAIL;
const supabaseUrl = process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const shouldApply = process.env.SEED_APPLY === '1';

if ((!userId && !seedEmail) || !supabaseUrl || !serviceRoleKey) {
  throw new Error('Defina SEED_USER_ID (ou SEED_EMAIL), SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY.');
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

function requireData(result, label) {
  if (result.error) throw new Error(`${label}: ${result.error.message}`);
  return result.data;
}

async function captureLocalSeed() {
  const source = await fs.readFile(new URL('./seed-demo.js', import.meta.url), 'utf8');
  const stores = { projects: new Map(), tasks: new Map(), anomalies: new Map() };

  function transaction(storeNames) {
    let complete;
    let settled = false;
    const tx = {
      objectStore(name) {
        return {
          clear() { stores[name].clear(); },
          put(value) { stores[name].set(value.id, value); },
        };
      },
      set oncomplete(handler) {
        complete = handler;
        if (!settled) {
          settled = true;
          queueMicrotask(() => complete?.());
        }
      },
      set onerror(_handler) {},
    };
    for (const name of storeNames) if (!stores[name]) throw new Error(`Store desconhecido: ${name}`);
    return tx;
  }

  const indexedDB = {
    open() {
      const request = {};
      request.result = { transaction };
      setTimeout(() => request.onsuccess?.({
        target: {
          result: request.result,
        },
      }));
      return request;
    },
  };

  await new Promise((resolve, reject) => {
    try {
      vm.runInNewContext(source, {
        indexedDB,
        location: { reload() {} },
        setTimeout,
        console,
        Date,
      });
      setTimeout(resolve, 20);
    } catch (error) {
      reject(error);
    }
  });

  return {
    projects: [...stores.projects.values()],
    tasks: [...stores.tasks.values()],
    anomalies: [...stores.anomalies.values()],
  };
}

function mapSeedData(seed, workspaceId, ownerId) {
  const ids = new Map();
  const uuidFor = (oldId) => {
    if (!ids.has(oldId)) ids.set(oldId, randomUUID());
    return ids.get(oldId);
  };
  const sourceMetadata = { seedSource: 'scripts/seed-demo.js', seedImportedAt: new Date().toISOString() };

  const projects = seed.projects.map((project) => ({
    id: uuidFor(project.id),
    workspace_id: workspaceId,
    owner_id: ownerId,
    name: project.name,
    description: project.description || '',
    start_date: project.startDate || null,
    end_date: project.endDate || null,
    status: project.status || 'Planejado',
    calendars: project.calendars || [],
    default_calendar_id: project.defaultCalendarId || null,
    calendar_settings: project.calendarSettings || { durationDisplay: 'auto' },
    metadata: { ...(project.metadata || {}), ...sourceMetadata },
  }));

  const tasks = seed.tasks.map((task) => {
    const { id, projectId, dependsOn, startDate, endDate, baselineStart, baselineEnd,
      progress, scheduleMode, calendarId, indentLevel, order, resources, ...metadata } = task;
    return {
      id: uuidFor(id),
      workspace_id: workspaceId,
      project_id: uuidFor(projectId),
      name: task.name || '',
      start_date: startDate || null,
      end_date: endDate || null,
      baseline_start: baselineStart || null,
      baseline_end: baselineEnd || null,
      progress: Number(progress || 0),
      schedule_mode: scheduleMode || 'auto',
      calendar_id: calendarId || null,
      depends_on: Array.isArray(dependsOn)
        ? dependsOn.map((dependency) => ({ ...dependency, id: uuidFor(dependency.id) }))
        : [],
      constraint_type: task.constraintType || null,
      constraint_date: task.constraintDate || null,
      indent_level: indentLevel || 0,
      order_index: order || 0,
      resources: resources || [],
      metadata: { ...metadata, ...sourceMetadata },
    };
  });

  const anomalies = seed.anomalies.map((anomaly) => {
    const { id, projectId, taskId, title, description, status, severity, photos,
      occurredAt, resolvedAt, ...metadata } = anomaly;
    return {
      id: uuidFor(id),
      workspace_id: workspaceId,
      project_id: uuidFor(projectId),
      task_id: taskId ? uuidFor(taskId) : null,
      title: title || '',
      description: description || '',
      status: status || 'aberta',
      severity: severity || null,
      photos: Array.isArray(photos) ? photos : [],
      occurred_at: occurredAt || null,
      resolved_at: resolvedAt || null,
      metadata: { ...metadata, ...sourceMetadata },
    };
  });

  return { projects, tasks, anomalies };
}

if (!userId) {
  for (let page = 1; !userId; page += 1) {
    const { users } = requireData(await supabase.auth.admin.listUsers({ page, perPage: 200 }), 'Busca por e-mail');
    const found = users.find((u) => u.email?.toLowerCase() === seedEmail.toLowerCase());
    if (found) userId = found.id;
    else if (users.length < 200) throw new Error(`Nenhum usuário com o e-mail ${seedEmail}.`);
  }
}

/* ── Atas e gestão diária ─────────────────────────────────────── */

function dayOffset(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function doc(sections) {
  const content = [];
  for (const [heading, items] of sections) {
    content.push({ type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: heading }] });
    content.push({
      type: 'bulletList',
      content: items.map((text) => ({ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] })),
    });
  }
  const text = sections.map(([h, items]) => [h, ...items].join('\n')).join('\n\n');
  return { content: { type: 'doc', content }, text };
}

const MINUTE_SCRIPTS = [
  { template: 'kickoff', title: 'Reunião de kickoff', offset: -40, location: 'Sala de reuniões 2',
    participants: 'Ana Ribeiro (gerente), Carlos Mota (planejamento), Juliana Freitas (segurança), Pedro Lima (contratada)',
    sections: [
      ['Objetivo', ['Alinhar escopo, marcos e responsáveis do projeto.', 'Confirmar a linha de base antes da mobilização.']],
      ['Decisões', ['Reunião de status semanal às terças, 9h.', 'Desvios acima de 5 dias úteis sobem para a diretoria.']],
    ],
    actions: [
      ['Enviar cronograma de mobilização revisado', 'Pedro Lima', -33, 'concluída'],
      ['Validar matriz de riscos com a segurança', 'Juliana Freitas', -30, 'concluída'],
      ['Liberar acesso da contratada ao canteiro', 'Ana Ribeiro', -35, 'cancelada'],
    ] },
  { template: 'status', title: 'Status semanal', offset: -14, location: 'Teams',
    participants: 'Ana Ribeiro, Carlos Mota, Pedro Lima',
    sections: [
      ['Avanço', ['Frentes principais dentro do previsto.', 'Duas atividades com atraso por falta de material.']],
      ['Riscos', ['Entrega de flanges pode atrasar 1 semana.', 'Previsão de chuva na próxima quinzena.']],
    ],
    actions: [
      ['Cobrar fornecedor sobre a entrega dos flanges', 'Carlos Mota', -7, 'aberta'],
      ['Replanejar frente de montagem com recursos extras', 'Pedro Lima', 3, 'aberta'],
    ] },
  { template: 'daily', title: 'Alinhamento diário', offset: -1, location: 'Canteiro — contêiner da obra',
    participants: 'Carlos Mota, Pedro Lima, encarregados',
    sections: [
      ['Ontem', ['Concluída a inspeção da área 3.']],
      ['Hoje', ['Içamento do módulo B, sujeito à liberação da PT.']],
      ['Impedimentos', ['Guindaste reserva indisponível até quinta.']],
    ],
    actions: [
      ['Emitir permissão de trabalho para içamento', 'Juliana Freitas', 0, 'aberta'],
      ['Confirmar disponibilidade do guindaste reserva', 'Carlos Mota', 2, 'aberta'],
    ] },
];

const MGMT_SCRIPTS = [
  ['Aprovar medição de novembro da contratada', 'doing', 'high', -2, null, [['Conferir boletim', true], ['Validar quantitativos', false], ['Enviar ao financeiro', false]]],
  ['Aguardar retorno do fornecedor sobre flanges', 'waiting', 'high', 5, -1, []],
  ['Atualizar matriz de riscos', 'todo', 'normal', 7, null, [['Revisar riscos de clima', false], ['Incluir risco de logística', false]]],
  ['Preparar apresentação para o comitê', 'todo', 'normal', 12, null, []],
  ['Resposta do jurídico sobre aditivo contratual', 'waiting', 'normal', 15, 3, []],
  ['Organizar treinamento de NR-35 da equipe', 'todo', 'low', 20, null, []],
  ['Enviar relatório OPR da semana passada', 'done', 'normal', -6, null, [['Gerar relatório', true], ['Enviar por e-mail', true]]],
  ['Fechar lista de pendências da área 2', 'done', 'low', -10, null, []],
];

function buildManagementData(payload, workspaceId, ownerId) {
  const minutes = [];
  const actions = [];
  const managementTasks = [];
  const events = [];

  payload.projects.forEach((project, projectIndex) => {
    const projectTasks = payload.tasks.filter((t) => t.project_id === project.id && t.indent_level > 0);

    for (const script of MINUTE_SCRIPTS) {
      const minuteId = randomUUID();
      const { content, text } = doc(script.sections);
      minutes.push({
        id: minuteId, workspace_id: workspaceId, project_id: project.id, created_by: ownerId,
        title: `${script.title} — ${project.name}`.slice(0, 200),
        meeting_at: `${dayOffset(script.offset)}T09:00:00`,
        location: script.location, participants: script.participants, template: script.template,
        content, content_text: text,
      });
      script.actions.forEach(([description, owner, due, status], position) => {
        actions.push({
          id: randomUUID(), minute_id: minuteId, project_id: project.id, workspace_id: workspaceId,
          description, owner_name: owner, due_date: dayOffset(due), status, position,
          task_id: projectTasks[(position + projectIndex) % Math.max(1, projectTasks.length)]?.id || null,
        });
      });
    }

    /* Projetos diferentes recebem fatias diferentes do quadro, para os
       contadores e filtros não serem idênticos em todos. */
    const slice = MGMT_SCRIPTS.slice(0, 4 + (projectIndex % 5));
    slice.forEach(([title, status, priority, due, followUp, checklist]) => {
      const taskId = randomUUID();
      managementTasks.push({
        id: taskId, workspace_id: workspaceId, project_id: project.id, created_by: ownerId,
        title, status, priority, due_date: dayOffset(due),
        follow_up_date: followUp === null ? null : dayOffset(followUp),
        description: `Item de gestão do projeto ${project.name}.`,
        checklist: checklist.map(([itemText, done]) => ({ id: randomUUID(), text: itemText, done })),
      });
      events.push({ workspace_id: workspaceId, project_id: project.id, task_id: taskId, created_by: ownerId, kind: 'created', body: 'Tarefa criada.' });
      if (status !== 'todo') {
        events.push({ workspace_id: workspaceId, project_id: project.id, task_id: taskId, created_by: ownerId, kind: 'changed', body: `Status alterado para ${status}.` });
      }
      if (status === 'waiting') {
        events.push({ workspace_id: workspaceId, project_id: project.id, task_id: taskId, created_by: ownerId, kind: 'note', body: 'Cobrado por e-mail; aguardando resposta.' });
      }
    });
  });

  return { minutes, actions, managementTasks, events };
}

const user = requireData(await supabase.auth.admin.getUserById(userId), 'Usuário');
if (!user?.user) throw new Error(`Usuário não encontrado: ${userId}`);

const workspaces = requireData(
  await supabase.from('workspaces').select('id,name,owner_id').eq('owner_id', userId).order('created_at').limit(1),
  'Workspace'
);

let workspace = workspaces[0];
if (!workspace) {
  if (!shouldApply) {
    workspace = { id: '(será criado)', name: 'Projeta', owner_id: userId };
  } else {
    workspace = requireData(
      await supabase.from('workspaces').insert({ name: 'Projeta', owner_id: userId }).select('id,name,owner_id').single(),
      'Criação do workspace'
    );
  }
}

const seed = await captureLocalSeed();
const data = workspace.id === '(será criado)' ? null : mapSeedData(seed, workspace.id, userId);

if (data) {
  const existing = requireData(
    await supabase.from('projects').select('id,name,metadata').eq('workspace_id', workspace.id),
    'Verificação de seed existente'
  );
  if (existing.some((project) => project.metadata?.seedSource === 'scripts/seed-demo.js')) {
    throw new Error('Este seed já foi importado neste workspace. Nenhum dado foi alterado.');
  }
}

console.log(JSON.stringify({
  mode: shouldApply ? 'APPLY' : 'DRY RUN',
  user: { id: user.user.id, email: user.user.email },
  workspace,
  totals: {
    projects: seed.projects.length,
    tasks: seed.tasks.length,
    anomalies: seed.anomalies.length,
  },
}, null, 2));

if (!shouldApply) {
  console.log('Simulação concluída. Para gravar, repita com SEED_APPLY=1.');
  process.exit(0);
}

const payload = data || mapSeedData(seed, workspace.id, userId);
requireData(await supabase.from('projects').insert(payload.projects), 'Importação de projetos');
requireData(await supabase.from('tasks').insert(payload.tasks), 'Importação de tarefas');
requireData(await supabase.from('anomalies').insert(payload.anomalies), 'Importação de anomalias');

const extras = buildManagementData(payload, workspace.id, userId);
requireData(await supabase.from('meeting_minutes').insert(extras.minutes), 'Importação de atas');
requireData(await supabase.from('meeting_actions').insert(extras.actions), 'Importação de ações de ata');
requireData(await supabase.from('management_tasks').insert(extras.managementTasks), 'Importação de tarefas de gestão');
requireData(await supabase.from('management_task_events').insert(extras.events), 'Importação do histórico de gestão');
console.log(`Atas: ${extras.minutes.length} · ações: ${extras.actions.length} · tarefas de gestão: ${extras.managementTasks.length}`);

console.log('Seed importado sem apagar dados existentes.');
