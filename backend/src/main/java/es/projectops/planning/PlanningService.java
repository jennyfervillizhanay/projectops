package es.projectops.planning;

import es.projectops.project.ProjectService;
import es.projectops.shared.DomainRules;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@org.springframework.stereotype.Service
@PreAuthorize("hasAnyRole('ADMIN','PMO','MANAGER')")
public class PlanningService {
  private final JdbcTemplate db;
  private final ProjectService service;

  public PlanningService(JdbcTemplate db, ProjectService service) {
    this.db = db;
    this.service = service;
  }

  public record TaskInput(
      @Positive long projectId,
      @Positive long phaseId,
      Long parentId,
      @NotBlank @Size(max = 150) String name,
      @Positive long ownerId,
      @NotNull LocalDate startDate,
      @NotNull LocalDate endDate,
      @Min(0) @Max(100) int progress,
      @NotNull @DecimalMin("0.01") BigDecimal effort,
      @Pattern(regexp = "ALTA|MEDIA|BAJA") String priority) {}

  @Transactional
  public void create(TaskInput t) {
    save(null, t);
  }

  @Transactional
  public void update(long id, TaskInput t) {
    save(id, t);
  }

  private void save(Long id, TaskInput t) {
    service.access(t.projectId);
    db.queryForList("SELECT id FROM projects WHERE id=? FOR UPDATE", t.projectId);
    DomainRules.dates(t.startDate, t.endDate);
    if (db.queryForObject(
            "SELECT count(*) FROM phases f JOIN projects p ON p.id=f.project_id WHERE f.id=? AND p.id=? AND p.start_date<=? AND p.end_date>=? AND p.status<>'FINALIZADO'",
            Integer.class,
            t.phaseId,
            t.projectId,
            t.startDate,
            t.endDate)
        == 0)
      throw new IllegalArgumentException(
          "La fase o las fechas no pertenecen a un proyecto abierto.");
    if (t.parentId != null) {
      if (Objects.equals(id, t.parentId)
          || db.queryForObject(
                  "SELECT count(*) FROM tasks WHERE id=? AND project_id=? AND parent_id IS NULL",
                  Integer.class,
                  t.parentId,
                  t.projectId)
              == 0)
        throw new IllegalArgumentException("El padre EDT debe ser una tarea raíz del proyecto.");
    }
    if (id != null) {
      if (db.queryForObject(
              "SELECT count(*) FROM tasks WHERE id=? AND project_id=?",
              Integer.class,
              id,
              t.projectId)
          == 0) throw new IllegalArgumentException("La tarea no pertenece al proyecto.");
      if (db.queryForObject(
                  "SELECT count(*) FROM dependencies d JOIN tasks t ON t.id=d.predecessor_id WHERE d.successor_id=? AND t.end_date>=?",
                  Integer.class,
                  id,
                  t.startDate)
              > 0
          || db.queryForObject(
                  "SELECT count(*) FROM dependencies d JOIN tasks t ON t.id=d.successor_id WHERE d.predecessor_id=? AND t.start_date<=?",
                  Integer.class,
                  id,
                  t.endDate)
              > 0)
        throw new IllegalArgumentException("Las fechas incumplen una dependencia fin a inicio.");
      if (t.parentId != null
          && db.queryForObject("SELECT count(*) FROM tasks WHERE parent_id=?", Integer.class, id)
              > 0)
        throw new IllegalArgumentException(
            "Una tarea con subtareas debe permanecer en la raíz EDT.");
      db.update(
          "UPDATE tasks SET phase_id=?,parent_id=?,name=?,owner_id=?,start_date=?,end_date=?,progress=?,effort=? WHERE id=?",
          t.phaseId,
          t.parentId,
          t.name,
          t.ownerId,
          t.startDate,
          t.endDate,
          t.progress,
          t.effort,
          id);
    } else {
      id =
          db.queryForObject(
              "INSERT INTO tasks(project_id,phase_id,parent_id,name,owner_id,start_date,end_date,progress,effort) VALUES (?,?,?,?,?,?,?,?,?) RETURNING id",
              Long.class,
              t.projectId,
              t.phaseId,
              t.parentId,
              t.name,
              t.ownerId,
              t.startDate,
              t.endDate,
              t.progress,
              t.effort);
    }
    db.update(
        "UPDATE tasks SET status=CASE WHEN progress=100 THEN 'COMPLETADO' WHEN progress=0 THEN 'PENDIENTE' WHEN status IN ('COMPLETADO','PENDIENTE') THEN 'EN_EJECUCION' ELSE status END,actual_end=CASE WHEN progress=100 THEN actual_end ELSE NULL END WHERE id=?",
        id);
    db.update("UPDATE tasks SET priority=COALESCE(?,priority) WHERE id=?", t.priority, id);
    service.audit(
        "PLANIFICACIÓN",
        "TAREA",
        id,
        t.name + " · " + t.startDate + " / " + t.endDate + " · " + t.progress + " %");
  }

  public record DependencyInput(@Positive long predecessorId, @Positive long successorId) {}

  @Transactional
  public void dependency(DependencyInput input) {
    var tasks =
        db.queryForList(
            "SELECT id,project_id,start_date,end_date FROM tasks WHERE id IN (?,?) ORDER BY id",
            input.predecessorId,
            input.successorId);
    if (tasks.size() != 2 || !tasks.get(0).get("project_id").equals(tasks.get(1).get("project_id")))
      throw new IllegalArgumentException("Selecciona dos tareas distintas del mismo proyecto.");
    long project = ((Number) tasks.get(0).get("project_id")).longValue();
    service.access(project);
    db.queryForList("SELECT id FROM projects WHERE id=? FOR UPDATE", project);
    Map<Long, List<Long>> graph = new HashMap<>();
    db.query(
        "SELECT predecessor_id,successor_id FROM dependencies",
        (org.springframework.jdbc.core.RowCallbackHandler)
            r -> graph.computeIfAbsent(r.getLong(1), k -> new ArrayList<>()).add(r.getLong(2)));
    DomainRules.dependency(input.predecessorId, input.successorId, graph);
    if (db.queryForObject(
            "SELECT count(*) FROM tasks a,tasks b WHERE a.id=? AND b.id=? AND a.end_date<b.start_date",
            Integer.class,
            input.predecessorId,
            input.successorId)
        == 0)
      throw new IllegalArgumentException(
          "La sucesora debe comenzar después de finalizar la predecesora.");
    db.update("INSERT INTO dependencies VALUES (?,?)", input.predecessorId, input.successorId);
    service.audit(
        "DEPENDENCIA", "PROYECTO", project, input.predecessorId + " → " + input.successorId);
  }

  @Transactional
  public void removeDependency(long predecessorId, long successorId) {
    service.access(
        db.queryForObject("SELECT project_id FROM tasks WHERE id=?", Long.class, predecessorId));
    db.update(
        "DELETE FROM dependencies WHERE predecessor_id=? AND successor_id=?",
        predecessorId,
        successorId);
    service.audit("ELIMINAR_DEPENDENCIA", "TAREA", successorId, "Predecesora " + predecessorId);
  }

  public record MilestoneInput(
      @Positive long projectId,
      @NotBlank @Size(max = 150) String name,
      @NotNull LocalDate dueDate,
      boolean completed) {}

  @Transactional
  public void milestone(MilestoneInput m) {
    service.access(m.projectId);
    checkMilestone(m.projectId, m.dueDate);
    db.update(
        "INSERT INTO milestones(project_id,name,due_date,completed) VALUES (?,?,?,?)",
        m.projectId,
        m.name,
        m.dueDate,
        m.completed);
    service.audit("HITO", "PROYECTO", m.projectId, m.name);
  }

  private void checkMilestone(long project, LocalDate due) {
    db.queryForList("SELECT id FROM projects WHERE id=? FOR UPDATE", project);
    if (db.queryForObject(
            "SELECT count(*) FROM projects WHERE id=? AND start_date<=? AND end_date>=? AND status<>'FINALIZADO'",
            Integer.class,
            project,
            due,
            due)
        == 0)
      throw new IllegalArgumentException(
          "El hito debe estar dentro de las fechas de un proyecto abierto.");
  }

  @Transactional
  public void milestoneUpdate(long id, MilestoneInput m) {
    service.access(m.projectId);
    checkMilestone(m.projectId, m.dueDate);
    if (db.update(
            "UPDATE milestones SET name=?,due_date=?,completed=? WHERE id=? AND project_id=?",
            m.name,
            m.dueDate,
            m.completed,
            id,
            m.projectId)
        != 1) throw new IllegalArgumentException("Hito no encontrado.");
    service.audit("ACTUALIZAR_HITO", "PROYECTO", m.projectId, m.name);
  }

  public record Decision(@Pattern(regexp = "APROBADO|RECHAZADO") @NotNull String status) {}

  @PreAuthorize("hasAnyRole('ADMIN','PMO')")
  @Transactional
  public void decide(long id, Decision input) {
    if (db.update(
            "UPDATE change_requests SET status=?,resolution=CASE WHEN ?='APROBADO' THEN 'Aprobado por PMO. Aplicar el cambio validado desde la planificación.' ELSE 'Solicitud rechazada por PMO.' END WHERE id=? AND status='PENDIENTE'",
            input.status,
            input.status,
            id)
        == 0) throw new IllegalArgumentException("La solicitud ya fue resuelta.");
    service.audit("DECISIÓN_CAMBIO", "CAMBIO", id, input.status);
  }
}
