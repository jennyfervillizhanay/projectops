package es.projectops.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
@Order(2)
public class GovernanceDemoData implements CommandLineRunner {
  private final JdbcTemplate db;

  public GovernanceDemoData(JdbcTemplate db) {
    this.db = db;
  }

  public void run(String... args) {
    if (db.queryForObject("SELECT count(*) FROM governance_entries", Integer.class) > 0) return;
    String[][] entries = {
      {
        "PRJ-001",
        "RIESGO",
        "Disponibilidad del proveedor cloud",
        "La ventana de migración depende de la confirmación del proveedor.",
        "ALTA",
        "2026-12-15"
      },
      {
        "PRJ-002",
        "BLOQUEO",
        "Acceso pendiente al entorno de integración",
        "Solicitar al proveedor las credenciales de servicio del entorno de pruebas.",
        "ALTA",
        "2026-12-08"
      },
      {
        "PRJ-003",
        "DECISION",
        "Validar la estrategia de despliegue ERP",
        "Comparar implantación gradual frente a una migración completa.",
        "MEDIA",
        "2026-12-10"
      },
      {
        "PRJ-001",
        "COMITE",
        "Comité de seguimiento cloud",
        "Revisar el avance de los servicios y aprobar la próxima ventana de migración.",
        "MEDIA",
        "2026-12-17"
      },
      {
        "PRJ-004",
        "REVISION",
        "Revisión de conectividad de sedes",
        "Comprobar los resultados de las pruebas y los criterios de aceptación.",
        "MEDIA",
        "2026-12-11"
      }
    };
    for (String[] e : entries)
      db.update(
          "INSERT INTO governance_entries(project_id,kind,title,context,owner_id,due_date,severity) SELECT id,?,?,?,owner_id,?::date,? FROM projects WHERE code=?",
          e[1],
          e[2],
          e[3],
          e[5],
          e[4],
          e[0]);
  }
}
