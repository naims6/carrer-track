---
name: ui-refactor-audit
description: >-
  Use this skill when auditing or cleaning up existing frontend files to remove
  hardcoded colors, raw HTML controls, and cn() visual overrides on shadcn/ui
  components. Provides a repeatable scan-and-migrate workflow.
---

# UI Refactor Audit

Use this workflow when cleaning up existing pages or feature modules so they conform to `frontend-ui-standards`.

## Step-by-Step Workflow

1. **Locate violations in the target folder** (e.g., `src/features/<feature>` or `src/components/`):
   - Search for `cn(` and `className=` on `<Button`, `<Card`, `<Badge`, `<Input`, `<Select`, `<Dialog`.
   - Search for raw `<button`, `<input`, `<select`, `<textarea` tags.
   - Search for hardcoded Tailwind palette classes (`bg-blue-`, `text-gray-`, `border-slate-`, hex colors `#`).
2. **Classify each override:**
   - **Layout-only** (`w-full`, `mt-2`, `shrink-0`): Keep as-is.
   - **Repeated visual pattern** (e.g., pill badge, soft-tinted button, interactive hover card): Promote it into a named `cva` variant inside `src/components/ui/*.tsx`.
   - **Accidental drift** (custom padding, border, shadow, or color that slightly differs from the design system): Delete the override so the component uses the standard `ui/*` variant.
3. **Migrate call sites:**
   - Replace raw HTML controls with `src/components/ui/` primitives.
   - Replace visual `className` overrides with the appropriate `variant` and `size` props.
   - Replace hardcoded colors with semantic tokens from `src/app/globals.css`.
4. **Verify:**
   - Run `pnpm lint` and `pnpm build` to ensure zero TypeScript or ESLint errors.
   - Confirm visual consistency in both light and dark modes.
