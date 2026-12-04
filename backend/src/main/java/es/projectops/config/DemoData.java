package es.projectops.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@org.springframework.core.annotation.Order(1)
public class DemoData implements CommandLineRunner {
  private final JdbcTemplate db;
  private final PasswordEncoder encoder;
  private final String password;

  public DemoData(
      JdbcTemplate db, PasswordEncoder encoder, @Value("${app.demo-password}") String password) {
    this.db = db;
    this.encoder = encoder;
    this.password = password;
  }

  @Override
  @Transactional
  public void run(String... args) {
    if (password.length() < 12)
      throw new IllegalStateException("DEMO_PASSWORD debe tener al menos 12 caracteres");
    if (db.queryForObject("SELECT count(*) FROM users", Integer.class) > 0) return;
    String hash = encoder.encode(password);
    String[][] users = {
      {"admin", "Jennyfer Villizhañay", "ADMIN", "1"},
      {"pmo", "Clara Navarro", "PMO", "1"},
      {"manager", "Diego Santos", "MANAGER", "2"},
      {"consulta", "Lucía Romero", "VIEWER", "3"},
      {"ana", "Ana Beltrán", "MANAGER", "1"},
      {"marcos", "Marcos Vidal", "MANAGER", "1"},
      {"sara", "Sara Campos", "MANAGER", "4"},
      {"pablo", "Pablo Ríos", "MANAGER", "3"}
    };
    for (String[] u : users)
      db.update(
          "INSERT INTO users(username,name,password_hash,role,department_id) VALUES (?,?,?,?,?)",
          u[0],
          u[1],
          hash,
          u[2],
          Long.valueOf(u[3]));
    db.update(
        "UPDATE users SET first_name=split_part(name,' ',1),last_name=substring(name from position(' ' in name)+1)");
    String[][] names = {
      {
        "Atlas · Migración cloud",
        "Infraestructura segura y escalable en la nube.",
        "1",
        "5",
        "ALTA",
        "EN_CURSO",
        "2026-09-01",
        "2027-03-31",
        "245000",
        "142800"
      },
      {
        "Nexo · Portal de clientes",
        "Nuevo canal digital de atención y autoservicio.",
        "2",
        "3",
        "ALTA",
        "EN_RIESGO",
        "2026-10-01",
        "2027-02-28",
        "128000",
        "87400"
      },
      {
        "Core · Renovación ERP",
        "Unificación de procesos financieros y operativos.",
        "4",
        "7",
        "ALTA",
        "EN_CURSO",
        "2026-08-03",
        "2027-06-30",
        "380000",
        "168500"
      },
      {
        "Red 360 · Infraestructura",
        "Modernización de conectividad de las sedes.",
        "1",
        "6",
        "MEDIA",
        "EN_CURSO",
        "2026-10-15",
        "2027-01-31",
        "96000",
        "58200"
      },
      {
        "Impulso · Transformación digital",
        "Digitalización de flujos y gestión documental.",
        "3",
        "8",
        "MEDIA",
        "PLANIFICADO",
        "2027-01-04",
        "2027-07-30",
        "175000",
        "0"
      },
      {
        "Faro · Analítica de negocio",
        "Modelo corporativo de indicadores y reporting.",
        "2",
        "3",
        "BAJA",
        "FINALIZADO",
        "2026-06-01",
        "2026-11-20",
        "82000",
        "78500"
      }
    };
    int i = 0;
    for (String[] p : names) {
      long id = ++i;
      db.update(
          "INSERT INTO projects(code,name,description,department_id,owner_id,priority,status,start_date,end_date) VALUES (?,?,?,?,?,?,?,?::date,?::date)",
          "PRJ-00" + id,
          p[0],
          p[1],
          Long.valueOf(p[2]),
          Long.valueOf(p[3]),
          p[4],
          p[5],
          p[6],
          p[7]);
      db.update(
          "INSERT INTO budgets(project_id,budget,spent) VALUES (?,?,?)",
          id,
          new java.math.BigDecimal(p[8]),
          new java.math.BigDecimal(p[9]));
      String[] phases = {
        "Inicio y definición", "Planificación", "Ejecución", "Validación y cierre"
      };
      for (int j = 0; j < 4; j++)
        db.update("INSERT INTO phases(project_id,name,position) VALUES (?,?,?)", id, phases[j], j);
      java.time.LocalDate start = java.time.LocalDate.parse(p[6]),
          end = java.time.LocalDate.parse(p[7]);
      long length = java.time.temporal.ChronoUnit.DAYS.between(start, end);
      String[] tasks = {
        "Definición de alcance",
        "Arquitectura y diseño",
        "Implementación y despliegue",
        "Pruebas y aceptación"
      };
      for (int j = 0; j < 4; j++) {
        var ts = start.plusDays(length * j / 4);
        var te = j == 3 ? end : start.plusDays(length * (j + 1) / 4 - 1);
        int progress = id == 6 ? 100 : id == 5 ? 0 : Math.max(0, 100 - j * 30 - (int) id * 4);
        db.update(
            "INSERT INTO tasks(project_id,phase_id,name,owner_id,start_date,end_date,progress,effort) VALUES (?,?,?,?,?,?,?,?)",
            id,
            (id - 1) * 4 + j + 1,
            tasks[j],
            Long.valueOf(p[3]),
            ts,
            te,
            progress,
            80 + j * 40);
        if (j > 0)
          db.update(
              "INSERT INTO dependencies VALUES (?,?)", (id - 1) * 4 + j, (id - 1) * 4 + j + 1);
      }
      db.update(
          "INSERT INTO milestones(project_id,name,due_date,completed) VALUES (?,?,?,?)",
          id,
          "Aprobación de arquitectura",
          start.plusDays(length / 4),
          id != 5);
      db.update(
          "INSERT INTO milestones(project_id,name,due_date,completed) VALUES (?,?,?,?)",
          id,
          "Entrega y aceptación",
          end,
          id == 6);
      db.update("INSERT INTO raci VALUES (?,?,'A')", id, Long.valueOf(p[3]));
      db.update("INSERT INTO raci VALUES (?,2,'C')", id);
      db.update(
          "INSERT INTO baselines(project_id,name,budget,start_date,end_date,progress) SELECT p.id,'Plan inicial',b.budget,p.start_date,p.end_date,0 FROM projects p JOIN budgets b ON b.project_id=p.id WHERE p.id=?",
          id);
      db.update(
          "INSERT INTO baseline_tasks SELECT ?,id,start_date,end_date,effort FROM tasks WHERE project_id=?",
          id,
          id);
    }
    for (int r = 3; r <= 8; r++)
      db.update(
          "INSERT INTO resources(user_id,speciality,weekly_capacity) VALUES (?,?,40)",
          r,
          new String[] {
                "Desarrollo full stack",
                "Análisis funcional",
                "Arquitectura cloud",
                "Infraestructura",
                "Consultoría ERP",
                "Gestión del cambio"
              }
              [r - 3]);
    for (int a = 1; a <= 6; a++)
      db.update(
          "INSERT INTO assignments(resource_id,project_id,hours,start_date,end_date) VALUES (?,?,?,GREATEST(DATE '2026-11-01',(SELECT start_date FROM projects WHERE id=?)),DATE '2027-01-31')",
          a,
          a == 6 ? 3 : a,
          a == 2 ? 36 : 32,
          a == 6 ? 3 : a);
    db.update(
        "INSERT INTO assignments(resource_id,project_id,hours,start_date,end_date) VALUES (1,4,16,DATE '2026-11-15',DATE '2026-12-31')");
    db.update(
        "INSERT INTO change_requests(project_id,title,reason,created_by) VALUES (2,'Ampliación de pruebas de integración','El proveedor requiere un ciclo adicional de validación.',3)");
    db.update(
        "INSERT INTO audit_log(actor,action,entity,entity_id,detail) VALUES ('pmo','CREACIÓN','PORTAFOLIO',0,'Portafolio sintético de demostración inicializado')");
    db.update(
        "UPDATE tasks SET status=CASE WHEN progress=100 THEN 'COMPLETADO' WHEN progress>0 THEN 'EN_EJECUCION' ELSE 'PENDIENTE' END");
  }
}
