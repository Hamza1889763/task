-- TaskBoard schema + seed data (runs once, on first start of an empty volume)
CREATE TABLE IF NOT EXISTS tasks (
  id          SERIAL PRIMARY KEY,
  title       VARCHAR(120) NOT NULL,
  description TEXT         NOT NULL DEFAULT '',
  status      VARCHAR(20)  NOT NULL DEFAULT 'todo'
              CHECK (status IN ('todo', 'in-progress', 'done')),
  priority    VARCHAR(10)  NOT NULL DEFAULT 'medium'
              CHECK (priority IN ('low', 'medium', 'high')),
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

INSERT INTO tasks (title, description, status, priority) VALUES
  ('Write Dockerfiles',        'Frontend, backend and database images',        'done',        'high'),
  ('Create docker-compose',    'Common network + persistent DB volume',         'done',        'high'),
  ('Set up CI/CD pipeline',    'GitHub Actions: build, test, push, deploy',     'in-progress', 'high'),
  ('Deploy to Kubernetes',     'Deployments, Services, PVC, NodePort',          'in-progress', 'medium'),
  ('Write Selenium tests',     'At least 3 end-to-end UI test cases',           'todo',        'medium'),
  ('Prepare viva',             'Revise Docker, K8s and pipeline concepts',      'todo',        'low');
