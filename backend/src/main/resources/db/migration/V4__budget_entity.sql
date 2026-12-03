CREATE TABLE budgets (
    project_id BIGINT PRIMARY KEY REFERENCES projects(id),
    budget NUMERIC(14,2) NOT NULL CHECK(budget>=0),
    spent NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK(spent>=0)
);
INSERT INTO budgets(project_id,budget,spent) SELECT id,budget,spent FROM projects;
ALTER TABLE projects DROP COLUMN budget;
ALTER TABLE projects DROP COLUMN spent;
