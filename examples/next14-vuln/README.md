# Next 14 example app (old build)

Minimal App Router project pinned to Next `14.2.3` (React 18.2) to validate the React2Shell scanner against an older Flight/RSC implementation.

## Setup

```bash
cd /home/wd29-pc/dev/inklura-rce/examples/next14-vuln
bun install
```

## Run (port 4000)

```bash
bun run dev
```

## Scan from main app

```bash
curl -s -X POST http://localhost:3000/api/scan \
  -H "Content-Type: application/json" \
  -d '{"url":"http://localhost:4000"}'
```

Port `3000` assumes the main scanner app is already running.


