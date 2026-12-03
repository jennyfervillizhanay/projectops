package es.projectops.resource;

import es.projectops.project.ProjectService;
import es.projectops.shared.DomainRules;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@org.springframework.stereotype.Service
@PreAuthorize("hasAnyRole('ADMIN','PMO','MANAGER')")
public class ResourceService {
  private final JdbcTemplate db;
  private final ProjectService service;

  public ResourceService(JdbcTemplate db, ProjectService service) {
    this.db = db;
    this.service = service;
  }

  public record AssignmentInput(
      @Positive long resourceId,
      @Positive long projectId,
      @NotNull @DecimalMin("0.01") @DecimalMax("168") BigDecimal hours,
      @NotNull LocalDate startDate,
      @NotNull LocalDate endDate,
      boolean allowOverallocation) {}

  @Transactional
  public void create(AssignmentInput a) {
    service.access(a.projectId);
    db.queryForList("SELECT id FROM projects WHERE id=? FOR UPDATE", a.projectId);
    DomainRules.dates(a.startDate, a.endDate);
    if (db.queryForObject(
            "SELECT count(*) FROM projects WHERE id=? AND start_date<=? AND end_date>=? AND status<>'FINALIZADO'",
            Integer.class,
            a.projectId,
            a.startDate,
            a.endDate)
        == 0)
      throw new IllegalArgumentException("La asignación debe estar dentro de un proyecto abierto.");
    double capacity =
        db.queryForObject(
            "SELECT weekly_capacity FROM resources WHERE id=? FOR UPDATE",
            Double.class,
            a.resourceId);
    var periods =
        db.query(
            "SELECT start_date,end_date,hours FROM assignments WHERE resource_id=? AND start_date<=? AND end_date>=?",
            (r, n) ->
                new Object[] {
                  r.getDate(1).toLocalDate(), r.getDate(2).toLocalDate(), r.getDouble(3)
                },
            a.resourceId,
            a.endDate,
            a.startDate);
    periods.add(new Object[] {a.startDate, a.endDate, a.hours.doubleValue()});
    double peak = DomainRules.peakLoad(periods);
    if (peak > capacity && !a.allowOverallocation)
      throw new IllegalArgumentException(
          "Sobreasignación: "
              + peak
              + " h/semana sobre "
              + capacity
              + " h disponibles. Confirma la excepción para continuar.");
    db.update(
        "INSERT INTO assignments(resource_id,project_id,hours,start_date,end_date) VALUES (?,?,?,?,?)",
        a.resourceId,
        a.projectId,
        a.hours,
        a.startDate,
        a.endDate);
    service.audit(
        peak > capacity ? "SOBREASIGNACIÓN_ACEPTADA" : "ASIGNACIÓN",
        "RECURSO",
        a.resourceId,
        a.hours + " h · Proyecto " + a.projectId);
  }

  @Transactional
  public void delete(long id) {
    service.access(
        db.queryForObject("SELECT project_id FROM assignments WHERE id=?", Long.class, id));
    db.update("DELETE FROM assignments WHERE id=?", id);
    service.audit("RETIRAR_ASIGNACIÓN", "ASIGNACIÓN", id, "Asignación retirada");
  }
}
