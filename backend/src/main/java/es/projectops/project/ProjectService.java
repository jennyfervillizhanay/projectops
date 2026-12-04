package es.projectops.project;

import es.projectops.shared.DomainRules;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProjectService {
  private final JdbcTemplate db;

  public ProjectService(JdbcTemplate db) {
    this.db = db;
  }

  public record ProjectInput(
      @NotBlank @Size(max = 150) String name,
      @NotNull @Size(max = 5000) String description,
      @Positive long departmentId,
      @Positive long ownerId,
      @Pattern(regexp = "ALTA|MEDIA|BAJA") @NotNull String priority,
      @Pattern(regexp = "PLANIFICADO|EN_CURSO|EN_RIESGO|PAUSADO|FINALIZADO") @NotNull String status,
      @NotNull LocalDate startDate,
      @NotNull LocalDate endDate,
      @NotNull @DecimalMin("0") BigDecimal budget,
      @NotNull @DecimalMin("0") BigDecimal spent,
      int version,
      @Size(max = 100) String program,
      @Size(max = 200) String strategicGoal) {}

  public void access(long id) {
    var auth = SecurityContextHolder.getContext().getAuthentication();
    boolean manager =
        auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_MANAGER"));
    if (manager
        && db.queryForObject(
                "SELECT count(*) FROM projects p JOIN users u ON u.id=p.owner_id WHERE p.id=? AND u.username=?",
                Integer.class,
                id,
                auth.getName())
            == 0)
      throw new org.springframework.security.access.AccessDeniedException(
          "Proyecto fuera de tu responsabilidad");
  }

  public void audit(String action, String entity, long id, String detail) {
    db.update(
        "INSERT INTO audit_log(actor,action,entity,entity_id,detail) VALUES (?,?,?,?,?)",
        SecurityContextHolder.getContext().getAuthentication().getName(),
        action,
        entity,
        id,
        detail);
  }

  @Transactional
  public long save(Long id, ProjectInput p) {
    DomainRules.dates(p.startDate, p.endDate);
    if (id != null) {
      db.queryForList("SELECT id FROM projects WHERE id=? FOR UPDATE", id);
      access(id);
    }
    if (id == null) {
      var auth = SecurityContextHolder.getContext().getAuthentication();
      if (auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_MANAGER"))
          && db.queryForObject("SELECT id FROM users WHERE username=?", Long.class, auth.getName())
              != p.ownerId)
        throw new org.springframework.security.access.AccessDeniedException(
            "El jefe de proyecto solo puede crear proyectos propios");
    }
    if (id != null) {
      int outside =
          db.queryForObject(
              "SELECT count(*) FROM tasks WHERE project_id=? AND (start_date<? OR end_date>?)",
              Integer.class,
              id,
              p.startDate,
              p.endDate);
      if (outside > 0)
        throw new IllegalArgumentException("Hay tareas fuera del nuevo periodo del proyecto.");
      if (db.queryForObject(
              "SELECT count(*) FROM milestones WHERE project_id=? AND (due_date<? OR due_date>?)",
              Integer.class,
              id,
              p.startDate,
              p.endDate)
          > 0) throw new IllegalArgumentException("Hay hitos fuera del nuevo periodo.");
      if (db.queryForObject(
              "SELECT count(*) FROM assignments WHERE project_id=? AND (start_date<? OR end_date>?)",
              Integer.class,
              id,
              p.startDate,
              p.endDate)
          > 0) throw new IllegalArgumentException("Hay asignaciones fuera del nuevo periodo.");
      if (p.status.equals("FINALIZADO")
          && (db.queryForObject(
                      "SELECT count(*) FROM tasks WHERE project_id=? AND progress<100",
                      Integer.class,
                      id)
                  > 0
              || db.queryForObject(
                      "SELECT count(*) FROM milestones WHERE project_id=? AND NOT completed",
                      Integer.class,
                      id)
                  > 0))
        throw new IllegalArgumentException(
            "Completa todas las tareas y los hitos antes de cerrar el proyecto.");
      int n =
          db.update(
              "UPDATE projects SET name=?,description=?,department_id=?,owner_id=?,priority=?,status=?,start_date=?,end_date=?,version=version+1 WHERE id=? AND version=?",
              p.name,
              p.description,
              p.departmentId,
              p.ownerId,
              p.priority,
              p.status,
              p.startDate,
              p.endDate,
              id,
              p.version);
      if (n == 0)
        throw new IllegalArgumentException(
            "El proyecto ha cambiado. Actualiza la página antes de guardar.");
    } else {
      if (p.status.equals("FINALIZADO"))
        throw new IllegalArgumentException("Crea el proyecto antes de cerrarlo.");
      id =
          db.queryForObject(
              "INSERT INTO projects(code,name,description,department_id,owner_id,priority,status,start_date,end_date) VALUES ('PRJ-'||nextval('project_code_seq'),?,?,?,?,?,?,?,?) RETURNING id",
              Long.class,
              p.name,
              p.description,
              p.departmentId,
              p.ownerId,
              p.priority,
              p.status,
              p.startDate,
              p.endDate);
      String[] phases = {
        "Inicio y definición", "Planificación", "Ejecución", "Validación y cierre"
      };
      for (int i = 0; i < 4; i++)
        db.update("INSERT INTO phases(project_id,name,position) VALUES (?,?,?)", id, phases[i], i);
    }
    db.update(
        "INSERT INTO budgets(project_id,budget,spent) VALUES (?,?,?) ON CONFLICT(project_id) DO UPDATE SET budget=EXCLUDED.budget,spent=EXCLUDED.spent",
        id,
        p.budget,
        p.spent);
    db.update(
        "UPDATE projects SET program=COALESCE(?,program),strategic_goal=COALESCE(?,strategic_goal) WHERE id=?",
        p.program,
        p.strategicGoal,
        id);
    audit("GUARDADO", "PROYECTO", id, p.name + " · " + p.status);
    return id;
  }

  @Transactional
  public void baseline(long id, String name) {
    access(id);
    long baseline =
        db.queryForObject(
            "INSERT INTO baselines(project_id,name,budget,start_date,end_date,progress) SELECT p.id,?,b.budget,p.start_date,p.end_date,COALESCE((SELECT sum(progress*effort)/nullif(sum(effort),0) FROM tasks WHERE project_id=?),0) FROM projects p JOIN budgets b ON b.project_id=p.id WHERE p.id=? RETURNING id",
            Long.class,
            name,
            id,
            id);
    db.update(
        "INSERT INTO baseline_tasks SELECT ?,id,start_date,end_date,effort FROM tasks WHERE project_id=?",
        baseline,
        id);
    audit("LÍNEA_BASE", "PROYECTO", id, name);
  }
}
