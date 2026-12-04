package es.projectops;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestBuilders.formLogin;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.junit.jupiter.api.*;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
@EnabledIfEnvironmentVariable(named = "TEST_DATABASE_URL", matches = ".+")
class ApiIntegrationTest {
  @Autowired MockMvc mvc;
  @Autowired JdbcTemplate db;

  @Value("${app.demo-password}")
  String password;

  String project(String start, String end, String status) {
    return """
 {"name":"Prueba de integración","description":"Datos aislados","departmentId":1,"ownerId":3,"priority":"MEDIA","status":"%s","startDate":"%s","endDate":"%s","budget":10000,"spent":100,"version":0}
 """
        .formatted(status, start, end);
  }

  @Test
  void anonymousCannotRead() throws Exception {
    mvc.perform(get("/api/workspace")).andExpect(status().isUnauthorized());
  }

  @Test
  void realLoginUsesStoredHash() throws Exception {
    mvc.perform(formLogin("/api/login").user("admin").password(password))
        .andExpect(status().isNoContent());
    assertTrue(
        db.queryForObject("SELECT password_hash FROM users WHERE username='admin'", String.class)
            .startsWith("$2a$"));
  }

  @Test
  @WithMockUser(username = "consulta", roles = "VIEWER")
  void viewerCannotWrite() throws Exception {
    mvc.perform(
            post("/api/projects")
                .with(csrf())
                .contentType("application/json")
                .content(project("2026-12-01", "2026-12-20", "PLANIFICADO")))
        .andExpect(status().isForbidden());
  }

  @Test
  @WithMockUser(username = "admin", roles = "ADMIN")
  void csrfIsRequired() throws Exception {
    mvc.perform(
            post("/api/projects")
                .contentType("application/json")
                .content(project("2026-12-01", "2026-12-20", "PLANIFICADO")))
        .andExpect(status().isForbidden());
  }

  @Test
  @WithMockUser(username = "admin", roles = "ADMIN")
  void rejectsInvalidDates() throws Exception {
    mvc.perform(
            post("/api/projects")
                .with(csrf())
                .contentType("application/json")
                .content(project("2026-12-20", "2026-12-01", "PLANIFICADO")))
        .andExpect(status().isBadRequest());
  }

  @Test
  @WithMockUser(username = "manager", roles = "MANAGER")
  void managerCannotEditAnotherOwner() throws Exception {
    mvc.perform(
            put("/api/projects/1")
                .with(csrf())
                .contentType("application/json")
                .content(project("2026-09-01", "2027-03-31", "EN_CURSO")))
        .andExpect(status().isForbidden());
  }

  @Test
  @WithMockUser(username = "admin", roles = "ADMIN")
  void dependencyCycleRejected() throws Exception {
    mvc.perform(
            post("/api/dependencies")
                .with(csrf())
                .contentType("application/json")
                .content("{\"predecessorId\":4,\"successorId\":1}"))
        .andExpect(status().isBadRequest())
        .andExpect(jsonPath("$.message").value("La dependencia crearía un ciclo."));
  }

  @Test
  @WithMockUser(username = "admin", roles = "ADMIN")
  void rejectsOverAllocation() throws Exception {
    mvc.perform(
            post("/api/assignments")
                .with(csrf())
                .contentType("application/json")
                .content(
                    "{\"resourceId\":1,\"projectId\":2,\"hours\":10,\"startDate\":\"2026-12-01\",\"endDate\":\"2026-12-10\",\"allowOverallocation\":false}"))
        .andExpect(status().isBadRequest());
  }

  @Test
  @WithMockUser(username = "pmo", roles = "PMO")
  void explicitOverAllocationIsAudited() throws Exception {
    mvc.perform(
            post("/api/assignments")
                .with(csrf())
                .contentType("application/json")
                .content(
                    "{\"resourceId\":1,\"projectId\":2,\"hours\":10,\"startDate\":\"2026-12-01\",\"endDate\":\"2026-12-10\",\"allowOverallocation\":true}"))
        .andExpect(status().isOk());
    assertTrue(
        db.queryForObject(
                "SELECT count(*) FROM audit_log WHERE action='SOBREASIGNACIÓN_ACEPTADA'",
                Integer.class)
            > 0);
  }

  @Test
  @WithMockUser(username = "admin", roles = "ADMIN")
  void baselineCopiesTasks() throws Exception {
    mvc.perform(
            post("/api/projects/1/baseline")
                .with(csrf())
                .contentType("application/json")
                .content("{\"text\":\"Revisión verificada\"}"))
        .andExpect(status().isOk());
    long id =
        db.queryForObject("SELECT id FROM baselines WHERE name='Revisión verificada'", Long.class);
    assertEquals(
        4,
        db.queryForObject(
            "SELECT count(*) FROM baseline_tasks WHERE baseline_id=?", Integer.class, id));
  }

  @Test
  @WithMockUser(username = "admin", roles = "ADMIN")
  void cannotCloseIncompleteProject() throws Exception {
    String p = project("2026-09-01", "2027-03-31", "FINALIZADO");
    mvc.perform(put("/api/projects/1").with(csrf()).contentType("application/json").content(p))
        .andExpect(status().isBadRequest());
  }

  @Test
  @WithMockUser(username = "admin", roles = "ADMIN")
  void taskOutsideProjectRejected() throws Exception {
    mvc.perform(
            post("/api/tasks")
                .with(csrf())
                .contentType("application/json")
                .content(
                    "{\"projectId\":1,\"phaseId\":1,\"name\":\"Inválida\",\"ownerId\":5,\"startDate\":\"2025-01-01\",\"endDate\":\"2025-02-01\",\"progress\":0,\"effort\":40}"))
        .andExpect(status().isBadRequest());
  }

  @Test
  @WithMockUser(username = "admin", roles = "ADMIN")
  void taskDatesRespectDependencies() throws Exception {
    mvc.perform(
            put("/api/tasks/2")
                .with(csrf())
                .contentType("application/json")
                .content(
                    "{\"projectId\":1,\"phaseId\":2,\"name\":\"Arquitectura\",\"ownerId\":5,\"startDate\":\"2026-09-02\",\"endDate\":\"2026-12-01\",\"progress\":20,\"effort\":40}"))
        .andExpect(status().isBadRequest());
  }

  @Test
  @WithMockUser(username = "admin", roles = "ADMIN")
  void workspaceCalculatesWeightedProgress() throws Exception {
    double expected =
        db.queryForObject(
            "SELECT sum(progress*effort)/sum(effort) FROM tasks WHERE project_id=1", Double.class);
    mvc.perform(get("/api/workspace"))
        .andExpect(status().isOk())
        .andExpect(
            jsonPath("$.projects[0].progress").value(org.hamcrest.Matchers.closeTo(expected, 0.1)));
  }

  @Test
  @WithMockUser(username = "manager", roles = "MANAGER")
  void managerCannotApproveChanges() throws Exception {
    mvc.perform(
            put("/api/changes/1")
                .with(csrf())
                .contentType("application/json")
                .content("{\"status\":\"APROBADO\"}"))
        .andExpect(status().isForbidden());
  }

  @Test
  @WithMockUser(username = "pmo", roles = "PMO")
  void createToCloseLifecycle() throws Exception {
    String response =
        mvc.perform(
                post("/api/projects")
                    .with(csrf())
                    .contentType("application/json")
                    .content(project("2026-12-01", "2026-12-20", "PLANIFICADO")))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();
    long id =
        new com.fasterxml.jackson.databind.ObjectMapper().readTree(response).get("id").asLong();
    long phase = db.queryForObject("SELECT min(id) FROM phases WHERE project_id=?", Long.class, id);
    mvc.perform(
            post("/api/tasks")
                .with(csrf())
                .contentType("application/json")
                .content(
                    "{\"projectId\":"
                        + id
                        + ",\"phaseId\":"
                        + phase
                        + ",\"name\":\"Entrega final\",\"ownerId\":3,\"startDate\":\"2026-12-01\",\"endDate\":\"2026-12-20\",\"progress\":100,\"effort\":40}"))
        .andExpect(status().isOk());
    mvc.perform(
            put("/api/projects/" + id)
                .with(csrf())
                .contentType("application/json")
                .content(project("2026-12-01", "2026-12-20", "FINALIZADO")))
        .andExpect(status().isOk());
    assertEquals(
        "FINALIZADO",
        db.queryForObject("SELECT status FROM projects WHERE id=?", String.class, id));
    assertTrue(
        db.queryForObject(
                "SELECT count(*) FROM audit_log WHERE entity='PROYECTO' AND entity_id=?",
                Integer.class,
                id)
            >= 2);
  }

  @Test
  @WithMockUser(username = "consulta", roles = "VIEWER")
  void personalFavoritesAreAllowedAndIsolated() throws Exception {
    mvc.perform(post("/api/favorites/1").with(csrf())).andExpect(status().isOk());
    assertEquals(
        1,
        db.queryForObject(
            "SELECT count(*) FROM favorites f JOIN users u ON u.id=f.user_id WHERE u.username='consulta' AND f.project_id=1",
            Integer.class));
    assertEquals(
        0,
        db.queryForObject(
            "SELECT count(*) FROM favorites f JOIN users u ON u.id=f.user_id WHERE u.username='admin'",
            Integer.class));
  }

  @Test
  @WithMockUser(username = "pmo", roles = "PMO")
  void governancePersistsAndAudits() throws Exception {
    mvc.perform(
            post("/api/governance")
                .with(csrf())
                .contentType("application/json")
                .content(
                    "{\"projectId\":1,\"kind\":\"DECISION\",\"title\":\"Verificar estrategia\",\"context\":\"Comparar alternativas de migración\",\"alternatives\":\"Gradual o completa\",\"impact\":\"Dos fases\",\"ownerId\":5,\"dueDate\":\"2026-12-10\",\"severity\":\"MEDIA\"}"))
        .andExpect(status().isOk());
    assertEquals(
        1,
        db.queryForObject(
            "SELECT count(*) FROM governance_entries WHERE title='Verificar estrategia'",
            Integer.class));
  }

  @Test
  @WithMockUser(username = "manager", roles = "MANAGER")
  void cannotResolveForeignGovernance() throws Exception {
    long entry =
        db.queryForObject(
            "INSERT INTO governance_entries(project_id,kind,title,context,owner_id,due_date,severity) VALUES (1,'RIESGO','Prueba','Contexto',5,DATE '2026-12-10','MEDIA') RETURNING id",
            Long.class);
    mvc.perform(
            put("/api/governance/" + entry)
                .with(csrf())
                .contentType("application/json")
                .content("{\"status\":\"RESUELTO\"}"))
        .andExpect(status().isForbidden());
  }

  @Test
  @WithMockUser(username = "pmo", roles = "PMO")
  void pendingTaskCannotJumpToCompleted() throws Exception {
    db.update("UPDATE tasks SET status='PENDIENTE',progress=0 WHERE id=1");
    mvc.perform(
            put("/api/tasks/1/status")
                .with(csrf())
                .contentType("application/json")
                .content("{\"status\":\"COMPLETADO\"}"))
        .andExpect(status().isBadRequest());
  }

  @Test
  @WithMockUser(username = "pmo", roles = "PMO")
  void incompletePredecessorBlocksCompletion() throws Exception {
    db.update("UPDATE tasks SET status='EN_EJECUCION',progress=20 WHERE id IN (1,2)");
    mvc.perform(
            put("/api/tasks/2/status")
                .with(csrf())
                .contentType("application/json")
                .content("{\"status\":\"COMPLETADO\"}"))
        .andExpect(status().isBadRequest());
  }

  @Test
  @WithMockUser(username = "pmo", roles = "PMO")
  void validTaskTransitionRecordsActualDates() throws Exception {
    db.update("UPDATE tasks SET status='EN_EJECUCION',progress=20 WHERE id=1");
    mvc.perform(
            put("/api/tasks/1/status")
                .with(csrf())
                .contentType("application/json")
                .content("{\"status\":\"EN_REVISION\"}"))
        .andExpect(status().isOk());
    mvc.perform(
            put("/api/tasks/1/status")
                .with(csrf())
                .contentType("application/json")
                .content("{\"status\":\"COMPLETADO\"}"))
        .andExpect(status().isOk());
    assertEquals(100, db.queryForObject("SELECT progress FROM tasks WHERE id=1", Integer.class));
    assertNotNull(
        db.queryForObject("SELECT actual_end FROM tasks WHERE id=1", java.sql.Date.class));
  }
}
