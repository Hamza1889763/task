# TaskBoard – 3-Tier Cloud-Native App (CSC418 DevOps Final Lab)

Kanban-style task board: **Nginx frontend → Express REST API → PostgreSQL**.

| Folder | What |
|---|---|
| `frontend/` | HTML/CSS/JS UI, Nginx reverse proxy (`/api` → backend), multi-stage Dockerfile |
| `backend/` | Node.js Express API, `pg` driver, unit/API tests (`npm test`) |
| `database/` | PostgreSQL 16 Dockerfile + `init.sql` (schema + seed data) |
| `docker-compose.yml` | 3 services, shared network `taskboard-net`, volume `pgdata` |
| `.github/workflows/ci-cd.yml` | Build → Test → Docker push → Deploy to Kubernetes |
| `k8s/` | Namespace, Secret, ConfigMap, PVC, Deployments, Services (NodePort 30080) |
| `selenium-tests/` | 7 Selenium WebDriver end-to-end test cases |

## Run with Docker Compose
```
docker compose up -d --build
# open http://localhost:8080
```

## Push images to Docker Hub
```
docker login
$env:DOCKERHUB_USER="<your-dockerhub-username>"
docker compose build
docker compose push
```

## Deploy to Kubernetes (Docker Desktop)
```
(Get-ChildItem k8s\*.yaml) | ForEach-Object { (Get-Content $_) -replace 'DOCKERHUB_USER', $env:DOCKERHUB_USER } | kubectl apply -f -
kubectl -n taskboard get pods
kubectl -n taskboard get svc
# open http://localhost:30080  (or http://<node-ip>:30080)
```

## Selenium tests
```
cd selenium-tests
npm install
$env:BASE_URL="http://localhost:8080"; npm test
```

## API
| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | backend + DB connectivity |
| GET | `/api/tasks` | list tasks |
| GET | `/api/tasks/stats` | counts per column |
| POST | `/api/tasks` | create `{title, description, priority, status}` |
| PUT | `/api/tasks/:id` | update / move |
| DELETE | `/api/tasks/:id` | delete |
