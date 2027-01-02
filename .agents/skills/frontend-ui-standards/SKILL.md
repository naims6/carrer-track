---
name: frontend-ui-standards
description: >-
  Use when creating or updating UI pages, components, modals, themes, or
  shadcn/ui primitives in the frontend app. Enforces globals.css semantic
  tokens, cva variant discipline, and calm, high-craft UI/UX without AI slop.
---

# Frontend UI Standards

Apply these rules to every new page, component, modal, or visual update so the app stays consistent, theme-aware, and free of generic AI-slop styling.

## 1. Semantic Tokens & Color (80 / 15 / 5)

- **80% Neutral Surfaces:** `bg-background` (canvas), `bg-card` (elevated surface), `border-border` (`1px` separation).
- **15% Muted Hierarchy:** `bg-muted`, `bg-secondary`, `text-muted-foreground`.
- **5% Intentional Color:** `bg-primary` / `text-primary` for the main CTA/active state, plus `success`, `warning`, `info`, `destructive` strictly for real state.
- **No hardcoded colors:** Never use `#hex`, `rgb()`, or raw Tailwind scales (`bg-blue-500`, `text-slate-600`, `border-gray-200`) in `src/features/**` or `src/components/**`. Use tokens from `src/app/globals.css` (`bg-header-bg`, `bg-sidebar`, `bg-code-bg`, `border-input`, `ring-ring`).
- **Light & dark parity:** Any new token added to `:root` in `globals.css` must have a `.dark` value and `@theme inline` mapping.
- **Typography:** `font-sans` (`Lato`) for UI/body, `font-serif` (`Roboto Slab`) for deliberate editorial headings, `font-mono` for code/technical values.

## 2. `shadcn/ui` Primitive Discipline

- **No raw HTML controls:** Use `src/components/ui/` primitives (`Button`, `Card`, `Badge`, `Input`, `Select`, `Textarea`, `Dialog`, `Progress`) instead of raw `<button>`, `<input>`, `<select>`, or `<textarea>`.
- **Layout-only `className` at call sites:** On `ui/*` primitives, `className` / `cn()` may only set layout, sizing, or positioning (`w-full`, `mt-4`, `ml-auto`, `shrink-0`, `flex-1`). Never override colors, borders, shadows, radius, font styles, or internal padding at call sites.
- **Extend via `cva` in `src/components/ui/*.tsx`:**
  - `Button`: `variant` (`default`, `soft`, `destructive`, `outline`, `secondary`, `ghost`, `link`, `unstyled`), `size` (`default`, `xs`, `sm`, `lg`, `icon`, `icon-xs`, `icon-sm`, `icon-lg`).
  - `Card`: `variant` (`default`, `interactive`, `muted`, `ghost`, `unstyled`), `padding` (`default`, `compact`, `none`). Use `CardFooter` (`mt-auto`) for bottom-aligned actions.
  - `Badge`: `variant` (`default`, `soft`, `secondary`, `success`, `warning`, `info`, `destructive`, `outline`).
- **One-off exceptions:** Use `variant="unstyled"` or a dedicated feature component instead of overriding a standard primitive.

## 3. High-Craft UI/UX & Anti-Slop Pass

- **Clear focal point:** Each view needs one primary visual anchor and **one** `Button variant="default"` per card, toolbar, or dialog footer (secondary actions use `outline`, `secondary`, `soft`, or `ghost`).
- **Clean cards:** Max 2–3 text levels per card (title, concise meta/description, body). Avoid stacked pill badges, decorative emojis, or crowded icons beside mobile headings.
- **Restrained motion & surfaces:** Prefer crisp `1px` `border-border` separation and fast state transitions (`transition-colors duration-150`). No neon glows, rainbow gradients, fake `backdrop-blur` on opaque cards, or gratuitous bounce/pulse animations.
- **Complete states & responsive rhythm:** Compact mobile outer padding (`px-3 sm:px-5 lg:px-8`), consistent spacing (`space-y-4` / `space-y-6`), visible `focus-visible` rings, and proper loading (skeleton), empty, and error states.

## Verification

- Confirm modified files have no raw Tailwind color scales, hex literals, raw form/button elements, or visual `className` overrides on `ui/*` primitives.
- Run `pnpm lint` and `pnpm build` in `frontend/`.
