# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: the **project manager** (gestor de projetos) in industrial maintenance and engineering projects (paradas, revamps, implantações). They open Projeta first thing in the morning to answer two questions: **how are my projects doing, and what is pending today**. They then chase owners on overdue actions.

Secondary: planners working in the Gantt, directors reading the portfolio, field technicians logging anomalies. Desktop first; mobile must work but is not the design driver.

## Product Purpose

Single source for schedule and daily operation of a project: Gantt with business-minute calendars and dependencies, actions (quadro + meeting minutes), anomalies, S-curve, executive reports. Success: a manager knows in ~10 seconds which project needs them and which action is late.

## Positioning

Professional schedule precision (MS Project-grade CPM, calendars, baselines) joined to day-to-day operational follow-up (actions from atas, anomalies) in one workspace.

## Capabilities and Constraints

- React SPA (Vite, Tailwind v4 tokens in `src/styles/tokens.css`), Supabase auth/data with RLS, hosted on Vercel.
- Language: Brazilian Portuguese UI.
- Project health states must be truthful: a completed project is never "Crítico"; a project without schedule is "Sem plano", not critical.
- Actions come from two sources (project board and atas) and must read as one list with origin tag.

## Brand Commitments

- Name **Projeta**, signature "Planejamento com clareza". Tone: preciso, calmo, operacional, confiável.
- Mark and palette in `brand-design/README.md`: Grafite `#1A1A1A`, Laranja Projeta `#FF6A00` (dark `#FF8A3D`), Papel `#F7F7F5`. Text on orange is always graphite.
- User-confirmed direction (2026-11-30): "Grafite" — calm, near-monochrome, Apple-like — keeping the brand orange as the only accent.

## Evidence on Hand

Demo seed data (`scripts/apply-seed-demo-supabase.mjs`): 8 projects, actions, atas, anomalies. No customers or testimonials; do not fabricate any.

## Product Principles

1. Status first, then today's pending work — every screen ranks by that.
2. Color is information: status colors only for status; orange only for brand and primary action.
3. Never cry wolf: health labels must be accurate, or nothing is urgent.
4. One list per concept — no duplicated actions or parallel systems.
5. Density that serves a desktop manager, without clutter.
