# Utsavly Implementation Checklist

| ID | Requirement | Phase | Status |
|---|---|---|---|
| REQ-001 | Monorepo architecture (Next.js + NestJS + PostgreSQL + Prisma + Docker) | Phase 0 | Done |
| REQ-002 | Environment config & `.env.example` without secrets | Phase 0 | Done |
| REQ-003 | Normalized PostgreSQL Prisma schema (24 models, UUIDs, UTC+TZ, soft delete) | Phase 0 | Done |
| REQ-004 | Initial migrations (`20261202145328_init`) & seed data (8 templates, 7 themes, demo events) | Phase 0 | Done |
| REQ-005 | Auth (JWT access/refresh rotation, Argon2 hashing, verification architecture, rate limits) | Phase 0 | Done |
| REQ-006 | CI workflow (`.github/workflows/ci.yml`) & testing harness (Jest, Supertest, Playwright) | Phase 0 | Done |
| REQ-007 | Utsavly Design System (warm ivory, deep maroon/burgundy, muted gold, Cormorant Garamond + Plus Jakarta Sans) | Phase 1 | Done |
| REQ-008 | Public Marketing Website (Home, Features, Templates, How It Works, Pricing, About, Contact, Login, Register) | Phase 1 | Done |
| REQ-009 | Host Dashboard Overview, Event Switcher & Multi-Event Tenant Isolation | Phase 1 | Done |
| REQ-010 | 6-Step Multi-Event Creation Wizard (8 event types, editable wedding function presets) | Phase 1 | Done |
| REQ-011 | Event Functions & Venues Management (chronological schedule, audience groups, Google Maps) | Phase 1 | Done |
| REQ-012 | Visual Invitation Designer (wording, colors, sections, media upload, desktop/mobile live preview, publish/unpublish) | Phase 2 | Done |
| REQ-013 | 7 Distinct Invitation Themes (5 Wedding + Birthday + Anniversary) | Phase 2 | Done |
| REQ-014 | Guest & Household Management (members, groups, CSV import/dedupe/export, encrypted+hashed revocable tokens) | Phase 3 | Done |
| REQ-015 | Invitation Sharing (WhatsApp prefilled link, SMS, Email, Copy, QR code, accurate delivery status) | Phase 3 | Done |
| REQ-016 | Guest Invitation Page (`/invite/[secure-token]`, no login, mobile-first SSR, OG tags, noindex) | Phase 3 | Done |
| REQ-017 | Household RSVP Engine (server capacity enforcement, deadline, reopen, host override + audit, CSV export, live metrics) | Phase 3 | Done |
| REQ-018 | Private Event Planning Checklist (10 default categories, task assignments, overdue, progress, strict guest isolation) | Phase 4 | Done |
| REQ-019 | Gift Wishlist & Atomic Transactional Reservations (`FOR UPDATE`, interested/reserved/pledged, no payment collection) | Phase 4 | Done |
| REQ-020 | Announcements & Notification Provider Abstraction (Console/SMTP Email + WhatsApp-ready `wa.me` / Cloud API stub) | Phase 4 | Done |
| REQ-021 | Granular Collaborator Permissions & Monetization-Ready Configurable Plan Limits (`PlanConfig`) | Phase 4 | Done |
| REQ-022 | Platform Administrator Console (stats, user suspension, event moderation, templates/themes, abuse reports, audit logs) | Phase 4 | Done |
| REQ-023 | Installable PWA (`manifest.webmanifest`, `sw.js`, install prompt, SVG icon, `offline.html`) | Phase 5 | Done |
| REQ-024 | Security Audit, 18 Mandatory Automated Test Scenarios, Accessibility & Responsive Verification | Phase 5 | Done |
| REQ-025 | README, Swagger/OpenAPI docs (`/api/docs`), Deployment Guide & Desktop/Mobile Screenshots | Phase 5 | Done |
