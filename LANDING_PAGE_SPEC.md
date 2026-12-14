# Landing Page — Figma Reference Implementation for Codex

## Objective
Extend the existing Next.js banking demonstration with a landing page that closely matches the Figma reference images in the project's `reference/` folder. The screenshots are the design authority. Match their layout, text, navigation, imagery, colours, spacing and responsive behaviour as closely as the available references allow. This specification supersedes earlier speculative layouts, placeholder copy and suggested colour palettes.

This is an interactive demo with fictional data. Keep a clear demo indication, including during sign-in and in the dashboard; do not request real banking credentials or connect real payment services.

## First: inspect the project and references
1. Inspect the existing project, its framework, routes, components, existing login/session flow, dashboard, assets and Supabase integration. Preserve existing functionality, existing admin access and unrelated changes.
2. List and visually inspect **every image** in `reference/`. Identify the landing-page sections, each navigation menu's open state, sign-in selection and each subsequent screen. Images may represent different scroll positions or UI states rather than separate pages.
3. Make an implementation map identifying each screenshot, screen/state, sections, visible words, navigation labels and image assets. Resolve overlapping screenshots as a continuous page. Do not assume the filenames describe the contents.
4. If `reference/` is empty or absent, report the blocker and implement only changes supported by available material; do not invent the design. If text or detail is unreadable, mark it as unverified and ask for the relevant asset or clarification.

## Visual fidelity
- Treat the reference images as the source of truth for section order, grid and alignment, typography, sizes, line breaks, colours, borders, backgrounds, icons, images and interactive states. Reproduce visible text and labels as shown, including navigation and footer. Do not replace them with generic marketing copy.
- Use the actual supplied image assets and fonts when available; inspect `reference/` and existing public assets. If a screenshot contains a design image but no separate asset, use a high-quality crop only if it remains clear and is suitable for the intended use; otherwise identify the missing asset and use a clearly documented temporary placeholder. Do not stretch or distort imagery or embed the entire screenshot as the webpage.
- Create responsive layouts matching any supplied mobile references. If only desktop references exist, faithfully reproduce desktop and make a usable mobile adaptation without claiming it is specified by Figma.
- Build real HTML components, not a screenshot backdrop. Maintain keyboard access, meaningful image alt text, focus styles and appropriate semantic elements.

## Navigation and interactions
- Recreate both navigation levels, labels, ordering, styling, spacing and hover/open states exactly as visible in the references.
- Implement every pictured top-navigation dropdown or mega menu, including headings, links, columns, backgrounds, alignment and separators. Match the shown interaction when evident. Ensure keyboard, pointer and touch support; close with Escape and outside click.
- Reproduce homepage sections and footer as shown. Where functionality outside sign-in is unspecified, implement reasonable local navigation or a small informational state without implying real banking functionality; avoid broken links.
- Do not fabricate unseen pages or claim unshown behaviour is part of the design. Report assumptions.

## Demo sign-in and dashboard integration
- The login button opens the selection screen matching the relevant reference. Each pictured option opens its corresponding reference screen and retains the visual layout and wording.
- Demo inputs should accept arbitrary nonempty sample values and proceed to the existing software/dashboard when the user submits, without validating against real banking credentials. Show a clear demo notice and explicitly instruct users not to enter real credentials or personal identifiers. Do not store or log entered values. If the design requests sensitive credentials or financial identifiers, replace those inputs with clearly labeled fictional demo identifiers while keeping the surrounding layout faithful.
- Discover the current dashboard route and existing demo-session mechanism rather than guessing. Use safe server-side routing and an expiring, restricted demo session if required. Demo access must not provide admin privileges or permit database writes.
- Preserve the separate authenticated admin panel and its current server-side permissions. Never expose Supabase secret keys to browser code, bypass RLS for demo users, or weaken security.

## Technical requirements
- Use the existing Next.js App Router, TypeScript, Tailwind CSS and project conventions. Reuse installed libraries where possible. Integrate into the current application without rebuilding the existing dashboard or Supabase schema.
- Organize navigation, content and asset paths so they are easy to maintain. Use `next/image` where appropriate, optimize supplied assets, and avoid layout shifts.
- Keep all existing demo data, transaction management and dashboard calculations working. No real banking operations, no real payment processing, and no actual external authentication.

## Verification and handoff
1. Run the project and compare the rendered page and each menu and sign-in state with the corresponding files in `reference/` at matching viewport widths. Capture screenshots where possible and correct visible differences in layout, colours, text, assets, and spacing.
2. Test each login choice with arbitrary demo values, verify it reaches the existing software, and verify demo users cannot access admin functionality or write data. Verify navigation and responsive layouts.
3. Run existing lint, typecheck, relevant tests and build; report actual results and any blockers.
4. Report which reference files were matched, any missing images/fonts, unreadable text, unimplemented states and differences that could not be verified. Do not claim exact fidelity unless verified.
