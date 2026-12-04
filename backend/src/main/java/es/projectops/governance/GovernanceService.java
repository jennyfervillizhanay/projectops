package es.projectops.governance;

import es.projectops.project.ProjectService;
import jakarta.validation.constraints.*;
import java.time.LocalDate;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@PreAuthorize("hasAnyRole('ADMIN','PMO','MANAGER')")
public class GovernanceService {
  private final JdbcTemplate db;
  private final ProjectService projects;

  public GovernanceService(JdbcTemplate db, ProjectService projects) {
    this.db = db;
    this.projects = projects;
  }

  public record Entry(
      @Positive long projectId,
      @NotNull @Pattern(regexp = "RIESGO|BLOQUEO|DECISION|COMITE|REVISION") String kind,
      @NotBlank @Size(max = 180) String title,
      @NotBlank @Size(max = 4000) String context,
      @Size(max = 4000) String alternatives,
      @Size(max = 4000) String impact,
      @Positive long ownerId,
      @NotNull LocalDate dueDate,
      @NotNull @Pattern(regexp = "ALTA|MEDIA|BAJA") String severity) {}

  @Transactional
  public void create(Entry e) {
    projects.access(e.projectId);
    db.update(
        "INSERT INTO governance_entries(project_id,kind,title,context,alternatives,impact,owner_id,due_date,severity) VALUES (?,?,?,?,?,?,?,?,?)",
        e.projectId,
        e.kind,
        e.title,
        e.context,
        e.alternatives == null ? "" : e.alternatives,
        e.impact == null ? "" : e.impact,
        e.ownerId,
        e.dueDate,
        e.severity);
    projects.audit(e.kind, "PROYECTO", e.projectId, e.title);
  }

  public record Resolution(
      @NotNull @Pattern(regexp = "RESUELTO|CANCELADO|ABIERTO") String status) {}

  @Transactional
  public void resolve(long id, Resolution resolution) {
    long project =
        db.queryForObject("SELECT project_id FROM governance_entries WHERE id=?", Long.class, id);
    projects.access(project);
    db.update("UPDATE governance_entries SET status=? WHERE id=?", resolution.status, id);
    projects.audit("RESOLUCIÓN", "PROYECTO", project, resolution.status + " · Registro " + id);
  }
}
