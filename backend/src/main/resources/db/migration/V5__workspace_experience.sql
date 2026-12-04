ALTER TABLE tasks ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE'
    CHECK (status IN ('PENDIENTE','EN_EJECUCION','EN_REVISION','BLOQUEADO','COMPLETADO'));
ALTER TABLE tasks ADD COLUMN priority VARCHAR(10) NOT NULL DEFAULT 'MEDIA' CHECK(priority IN ('ALTA','MEDIA','BAJA'));
ALTER TABLE tasks ADD COLUMN actual_start DATE;
ALTER TABLE tasks ADD COLUMN actual_end DATE;
ALTER TABLE tasks ADD CONSTRAINT actual_dates_valid CHECK(actual_end IS NULL OR (actual_start IS NOT NULL AND actual_end>=actual_start));
UPDATE tasks SET status=CASE WHEN progress=100 THEN 'COMPLETADO' WHEN progress>0 THEN 'EN_EJECUCION' ELSE 'PENDIENTE' END;
ALTER TABLE projects ADD COLUMN strategic_goal VARCHAR(200) NOT NULL DEFAULT 'Eficiencia operativa';
ALTER TABLE projects ADD COLUMN program VARCHAR(100) NOT NULL DEFAULT 'Modernización tecnológica';
CREATE TABLE governance_entries (
    id BIGSERIAL PRIMARY KEY,
    project_id BIGINT NOT NULL REFERENCES projects(id),
    kind VARCHAR(15) NOT NULL CHECK(kind IN ('RIESGO','BLOQUEO','DECISION','COMITE','REVISION')),
    title VARCHAR(180) NOT NULL,
    context TEXT NOT NULL,
    alternatives TEXT NOT NULL DEFAULT '',
    impact TEXT NOT NULL DEFAULT '',
    owner_id BIGINT NOT NULL REFERENCES users(id),
    due_date DATE NOT NULL,
    severity VARCHAR(10) NOT NULL CHECK(severity IN ('ALTA','MEDIA','BAJA')),
    status VARCHAR(15) NOT NULL DEFAULT 'ABIERTO' CHECK(status IN ('ABIERTO','RESUELTO','CANCELADO')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX governance_project_kind_idx ON governance_entries(project_id,kind,status);
CREATE TABLE favorites (
    user_id BIGINT NOT NULL REFERENCES users(id),
    project_id BIGINT NOT NULL REFERENCES projects(id),
    PRIMARY KEY(user_id,project_id)
);
ALTER TABLE change_requests ADD COLUMN scope_impact TEXT NOT NULL DEFAULT '';
ALTER TABLE change_requests ADD COLUMN time_impact INTEGER NOT NULL DEFAULT 0;
ALTER TABLE change_requests ADD COLUMN budget_impact NUMERIC(14,2) NOT NULL DEFAULT 0;
ALTER TABLE change_requests ADD COLUMN owner_id BIGINT REFERENCES users(id);
ALTER TABLE change_requests ADD COLUMN resolution TEXT NOT NULL DEFAULT '';

UPDATE users SET name='Jennyfer Villizhañay' WHERE username='admin' AND name='Elena Martín';
