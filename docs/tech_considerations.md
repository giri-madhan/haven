# HMS MVP Technical Considerations

## UI Colors & Aesthetics
We are adopting a "Deep Slate" dark mode aesthetic.
- **Backgrounds:** Very dark slate (`bg-background`).
- **Typography:** High-contrast white (`text-foreground`).
- **Semantic Accents:**
  - Emerald (`text-status-success`): Dispensed/Success.
  - Amber (`text-status-warning`): Warning/Low Stock.
  - Rose (`text-status-critical`): Critical/Out of Stock.
- **Glassmorphism:** Applied to sticky headers and modal overlays using `backdrop-filter: blur()`.

## Animations
- **Framer Motion:** All layout transitions utilize Framer Motion spring physics. Avoid linear or ease-in-out easing for spatial changes.
- **Loading States:** No spinners. Utilize Skeleton loaders that match the dimensions of incoming text blocks.
- **Error States:** Forms and cards use a literal "shake" physical animation when operations fail (like optimistic update rollbacks).

## Real-Time Sync & Resilience
- **WebSockets (Socket.io):** Used for propagating queue changes and pharmacy alerts instantly.
- **Fail-safe Reconnection:** On WebSocket reconnection, clients will silently poll REST APIs to rebuild their active queues rather than relying entirely on event replays.
- **Concurrency Locks:** Optimistic/Pessimistic DB row-level locking (`SELECT ... FOR UPDATE`) is heavily enforced during pharmacy checkouts.
- **Authentication:** Devices are shared. "Glass Keypad" requires rapid session swaps using a short-lived user JWT stored in `sessionStorage` or in-memory React context.
