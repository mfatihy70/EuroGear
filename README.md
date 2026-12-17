# EuroGear

PC hardware marketplace, built twice (classical bundle vs. micro-frontends) with native Web Components + TypeScript.
Read **ARCHITECTURE.md** first, it explains every folder and file.

```bash
docker compose up --build     # db, backend :4000, classical :3001, microfrontend :3002
```

Local development (backend + db in docker, frontends with watch mode):

```bash
docker compose up db backend
npm install && npm run dev
npm run typecheck
```
