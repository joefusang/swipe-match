# 0001: Build a PWA, not a native iOS app

- Status: accepted
- Date: 2026-12-09

## Context

The app is for a handful of people, all on iPhones, and it doubles as a public portfolio project. A native app means the Apple Developer Program (£79 a year), TestFlight invites and review delays, and it would shut out any friend on Android.

## Decision

Build a mobile-first Progressive Web App with Next.js, installed to the iPhone home screen from Safari. Keep business logic in plain TypeScript modules under `src/lib/` rather than inside React components, so a future native app (most likely Expo against the same Supabase backend) can reuse it.

## Consequences

- Free to run, deploys in seconds on Vercel, and the README gets a live demo link.
- No App Store, no push notifications, no haptics (iOS Safari has no vibration API).
- iOS gives an installed web app its own storage, separate from Safari. Sign-in therefore uses six-digit codes typed into the app, not magic links that would open in Safari. Invite codes must be typeable for the same reason.
- Offline support is limited until a service worker is added in a later phase.
