# Orbit Login Manager

A Ly-inspired ASCII login manager for the Cosmos operating environment. The
background is a live particle accretion disk rendered entirely as text — no
canvas, no WebGL, no images.

## Use in Cosmos

```tsx
import { OrbitLoginManager } from "@cosmos/orbit-login-manager";

<OrbitLoginManager
  hostname="cosmos"
  user="cosmos"
  passwordRequired={false}
  verify={async ({ username, password }) => username === "cosmos"}
  onLogin={() => startSession()}
  onPowerOff={() => halt()}
/>
```

The package imports its own scoped CSS (`orbit-` prefix) and expects a SolidJS
1.9+ consumer. It renders at `100%` width and height, so give the mount point a
height.

## Development

```sh
npm install
npm run dev      # http://localhost:5174
npm run build    # library build into dist/
```

## Props

| prop | type | default | notes |
| --- | --- | --- | --- |
| `hostname` | `string` | `cosmos` | shown under the wordmark |
| `user` | `string` | `cosmos` | initial username |
| `passwordRequired` | `boolean` | `false` | require a non-empty password |
| `verify` | `(credentials) => boolean \| Promise<boolean>` | — | return false to reject |
| `onLogin` | `(credentials) => void` | — | called after a successful check |
| `onPowerOff` | `() => void` | — | `Ctrl+Alt+Delete` or the footer button |
| `version` | `string` | `0.1.0` | footer label |

## Animation

`BlackHole` keeps a character grid sized to its container, advects a disk of
particles plus a lensed halo, draws a photon ring around the event horizon, and
pauses whenever the tab is hidden. It renders at 30 fps and honours
`prefers-reduced-motion` with a single static frame.
