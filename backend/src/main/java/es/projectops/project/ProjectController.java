package es.projectops.project;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/projects")
@PreAuthorize("hasAnyRole('ADMIN','PMO','MANAGER')")
public class ProjectController {
  private final ProjectService service;
  private final JdbcTemplate db;

  public ProjectController(ProjectService service, JdbcTemplate db) {
    this.service = service;
    this.db = db;
  }

  @PostMapping
  public Map<String, Long> create(@Valid @RequestBody ProjectService.ProjectInput p) {
    return Map.of("id", service.save(null, p));
  }

  @PutMapping("/{id}")
  public Map<String, Long> update(
      @PathVariable long id, @Valid @RequestBody ProjectService.ProjectInput p) {
    return Map.of("id", service.save(id, p));
  }

  public record TextInput(@NotBlank @Size(max = 4000) String text) {}

  @PostMapping("/{id}/baseline")
  public void baseline(@PathVariable long id, @Valid @RequestBody TextInput input) {
    if (input.text.length() > 100)
      throw new IllegalArgumentException("El nombre no puede superar 100 caracteres.");
    service.baseline(id, input.text);
  }

  public record ChangeInput(
      @NotBlank @Size(max = 180) String title,
      @NotBlank @Size(max = 4000) String reason,
      @Size(max = 4000) String scopeImpact,
      @Min(-3650) @Max(3650) Integer timeImpact,
      @DecimalMin("-999999999") @DecimalMax("999999999") java.math.BigDecimal budgetImpact,
      @Positive Long ownerId) {}

  @PostMapping("/{id}/changes")
  @Transactional
  public void change(
      @PathVariable long id, @Valid @RequestBody ChangeInput input, Authentication auth) {
    service.access(id);
    db.update(
        "INSERT INTO change_requests(project_id,title,reason,created_by,scope_impact,time_impact,budget_impact,owner_id) SELECT ?,?,?,id,?,?,?,? FROM users WHERE username=?",
        id,
        input.title,
        input.reason,
        input.scopeImpact == null ? "" : input.scopeImpact,
        input.timeImpact == null ? 0 : input.timeImpact,
        input.budgetImpact == null ? java.math.BigDecimal.ZERO : input.budgetImpact,
        input.ownerId,
        auth.getName());
    service.audit("SOLICITUD_CAMBIO", "PROYECTO", id, input.title);
  }

  @PostMapping("/{id}/reports")
  @Transactional
  public void report(
      @PathVariable long id, @Valid @RequestBody TextInput input, Authentication auth) {
    service.access(id);
    db.update(
        "INSERT INTO status_reports(project_id,summary,created_by) SELECT ?,?,id FROM users WHERE username=?",
        id,
        input.text,
        auth.getName());
    service.audit("INFORME", "PROYECTO", id, input.text);
  }

  public record RaciInput(
      @Positive long userId, @Pattern(regexp = "R|A|C|I") @NotNull String responsibility) {}

  @PutMapping("/{id}/raci")
  @Transactional
  public void raci(@PathVariable long id, @Valid @RequestBody RaciInput input) {
    service.access(id);
    db.update(
        "INSERT INTO raci VALUES (?,?,?) ON CONFLICT(project_id,user_id) DO UPDATE SET responsibility=EXCLUDED.responsibility",
        id,
        input.userId,
        input.responsibility);
    service.audit("RACI", "PROYECTO", id, input.userId + " · " + input.responsibility);
  }
}
