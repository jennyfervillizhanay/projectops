package es.projectops.planning;

import es.projectops.project.ProjectService;
import jakarta.validation.constraints.*;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@PreAuthorize("hasAnyRole('ADMIN','PMO','MANAGER')")
public class TaskWorkflowService {
  private final JdbcTemplate db;
  private final ProjectService projects;

  public TaskWorkflowService(JdbcTemplate db, ProjectService projects) {
    this.db = db;
    this.projects = projects;
  }

  public record Move(
      @NotNull @Pattern(regexp = "PENDIENTE|EN_EJECUCION|EN_REVISION|BLOQUEADO|COMPLETADO")
          String status) {}

  public static void transition(String from, String to) {
    Map<String, Set<String>> allowed =
        Map.of(
            "PENDIENTE",
            Set.of("EN_EJECUCION", "BLOQUEADO"),
            "EN_EJECUCION",
            Set.of("PENDIENTE", "EN_REVISION", "BLOQUEADO", "COMPLETADO"),
            "EN_REVISION",
            Set.of("EN_EJECUCION", "BLOQUEADO", "COMPLETADO"),
            "BLOQUEADO",
            Set.of("PENDIENTE", "EN_EJECUCION"),
            "COMPLETADO",
            Set.of("EN_EJECUCION"));
    if (!from.equals(to) && !allowed.getOrDefault(from, Set.of()).contains(to))
      throw new IllegalArgumentException(
          "Transición no válida. Inicia la tarea antes de completarla.");
  }

  @Transactional
  public void move(long id, Move input) {
    long project = db.queryForObject("SELECT project_id FROM tasks WHERE id=?", Long.class, id);
    projects.access(project);
    String state =
        db.queryForObject(
            "SELECT status FROM projects WHERE id=? FOR UPDATE", String.class, project);
    if (state.equals("FINALIZADO"))
      throw new IllegalArgumentException("Reabre el proyecto antes de modificar sus tareas.");
    String from =
        db.queryForObject("SELECT status FROM tasks WHERE id=? FOR UPDATE", String.class, id);
    transition(from, input.status);
    if (input.status.equals("COMPLETADO")
        && db.queryForObject(
                "SELECT count(*) FROM dependencies d JOIN tasks t ON t.id=d.predecessor_id WHERE d.successor_id=? AND t.progress<100",
                Integer.class,
                id)
            > 0)
      throw new IllegalArgumentException(
          "Completa las actividades predecesoras antes de finalizar esta tarea.");
    db.update(
        "UPDATE tasks SET status=?,progress=CASE WHEN ?='COMPLETADO' THEN 100 WHEN ?='PENDIENTE' THEN 0 ELSE LEAST(progress,99) END,actual_start=CASE WHEN ? IN ('EN_EJECUCION','EN_REVISION','COMPLETADO') THEN COALESCE(actual_start,(NOW() AT TIME ZONE 'Europe/Madrid')::date) ELSE actual_start END,actual_end=CASE WHEN ?='COMPLETADO' THEN (NOW() AT TIME ZONE 'Europe/Madrid')::date ELSE NULL END WHERE id=?",
        input.status,
        input.status,
        input.status,
        input.status,
        input.status,
        id);
    projects.audit("ESTADO_TAREA", "TAREA", id, from + " → " + input.status);
  }
}
