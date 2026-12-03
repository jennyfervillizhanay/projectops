ALTER TABLE phases ADD CONSTRAINT phases_id_project_unique UNIQUE(id,project_id);
ALTER TABLE tasks ADD CONSTRAINT tasks_id_project_unique UNIQUE(id,project_id);
ALTER TABLE tasks ADD CONSTRAINT task_phase_project_fk FOREIGN KEY(phase_id,project_id) REFERENCES phases(id,project_id);
ALTER TABLE tasks ADD CONSTRAINT task_parent_project_fk FOREIGN KEY(parent_id,project_id) REFERENCES tasks(id,project_id);
ALTER TABLE tasks ADD CONSTRAINT task_not_own_parent CHECK(parent_id IS NULL OR parent_id<>id);
