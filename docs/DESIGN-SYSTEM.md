# MediCore design system

## Product direction

**Calm clinical clarity.** The interface should feel dependable, quiet and legible during a busy shift. Use deep teal for navigation and primary actions, warm amber only for attention, and red only for errors or urgent clinical states. Avoid decorative gradients, sparkle motifs and dense KPI walls.

## Current implementation baseline

The supplied source currently defines these core values in `apps/admin/src/styles.css`:

| Token | Current source value |
|---|---|
| Main page background | `#f5f8f9` |
| Surface | `#ffffff` |
| Secondary surface | `#f8fafb` |
| Primary text | `#172b35` |
| Muted text | `#82929a` |
| Border | `#e8eef0` |
| Primary teal | `#0f766e` |
| Secondary teal | `#0d9488` |
| Sidebar | `#102b32` |
| Base UI font | DM Sans |
| Display treatment | Manrope in the brand mark |
| Standard panel radius | Mostly 8–12px in the existing CSS |
| Transition | 150–220ms in existing navigation styles |

This is a source audit, not a claim that every role screen follows the target system consistently.

## Target design tokens

The following are the design contract for subsequent screen work. Browser verification is still required before marking adoption complete.

| Token | Target |
|---|---|
| Display font | Manrope |
| UI font | Inter, with system sans-serif fallback |
| Spacing grid | 8px base; allow 4px optical adjustments |
| Type scale | 12 / 14 / 16 / 20 / 28 / 36px |
| Minimum body text | 14px |
| Phone form controls | 16px |
| Minimum touch target | 44 × 44px |
| Panel radius | 12px |
| Motion | 200ms ease; respect `prefers-reduced-motion` |
| Focus | Visible high-contrast focus ring |
| Contrast | WCAG AA target for normal text and controls |

### Semantic colors

- Primary: deep teal, `#0f766e`
- Primary hover: darker teal, `#115e59`
- Warm attention: amber, `#b45309`
- Success: green, `#15803d`
- Danger: red, `#b91c1c`
- Neutral: slate text and soft gray surfaces

Color must never be the only way a state is communicated. Pair it with a label or icon.

## Layout and components

1. **App shell:** compact title bar, search, notifications and profile controls; no breadcrumb/caption/title/description stack.
2. **Phone navigation:** fixed bottom bar with four role destinations and More; account for safe-area insets.
3. **Tablet navigation:** compact icon rail.
4. **Desktop navigation:** grouped, collapsible sidebar and slim top bar.
5. **Data lists:** cards/rows below 768px; tables at 768px and above.
6. **Sheets and drawers:** use for filters, quick actions and registration; Escape closes the active layer.
7. **Forms:** one primary action per step; validate inline with red error treatment and a correction hint.
8. **Feedback:** loading skeleton, helpful empty state, error, success and undo where a reversible action exists.
9. **Patient context:** patient identity, allergies and key vitals stay visible during clinical work.
10. **Print:** dedicated print styles for token, prescription, lab report, invoice, receipt, discharge summary and payslip.

## Content principles

- Use plain hospital language and sentence case.
- Show one Demo badge in the shell and one demo notice at login.
- Avoid repeated branch, fictional-data and “updated just now” cards.
- Use one clear primary action on each screen.
- Keep secondary actions in a menu or contextual sheet.
- Empty states explain what is missing and offer one relevant next action.

## Accessibility and responsive acceptance

- 390px phone, 820px tablet and 1440px desktop are the required QA viewports.
- No horizontal overflow or clipped labels.
- Keyboard access to every control; visible focus.
- Escape closes sheets and dialogs.
- Ctrl+K opens global search.
- Reduced-motion preference disables non-essential transitions.
- Validate contrast and touch target dimensions in a real browser.

## Adoption status

The supplied source has responsive styles, role navigation and shared portal components. The target typography, component inventory, role-by-role screen density and accessibility requirements are **not yet proven across all routes in browser testing**. See `CHECKLIST.md` and `QA-REPORT.md` for evidence status.
