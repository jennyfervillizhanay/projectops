package es.projectops.shared;

import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class WorkspaceController {
  private final JdbcTemplate db;

  public WorkspaceController(JdbcTemplate db) {
    this.db = db;
  }

  @GetMapping("/workspace")
  public Map<String, Object> workspace(Authentication auth) {
    Map<String, Object> data = new LinkedHashMap<>();
    data.put(
        "me",
        db.queryForMap(
            "SELECT id,username,name,role,department_id,photo_version,photo IS NOT NULL has_photo FROM users WHERE username=?",
            auth.getName()));
    data.put("users", db.queryForList("SELECT id,name,role,department_id FROM users ORDER BY id"));
    data.put(
        "preferences",
        db.queryForMap(
            "SELECT COALESCE(p.theme,'system') theme,COALESCE(p.nav_collapsed,false) nav_collapsed,COALESCE(p.nav_groups,'[]') nav_groups,COALESCE(p.milestone_alerts,true) milestone_alerts,COALESCE(p.change_alerts,true) change_alerts FROM users u LEFT JOIN user_preferences p ON p.user_id=u.id WHERE u.username=?",
            auth.getName()));
    data.put("departments", db.queryForList("SELECT * FROM departments ORDER BY id"));
    data.put(
        "projects",
        db.queryForList(
            "SELECT p.*,b.budget,b.spent,u.name owner,d.name department,COALESCE((SELECT round(sum(t.progress*t.effort)/nullif(sum(t.effort),0),1) FROM tasks t WHERE t.project_id=p.id),0) progress FROM projects p JOIN budgets b ON b.project_id=p.id JOIN users u ON u.id=p.owner_id JOIN departments d ON d.id=p.department_id ORDER BY p.id"));
    data.put("phases", db.queryForList("SELECT * FROM phases ORDER BY position"));
    data.put(
        "tasks",
        db.queryForList(
            "SELECT t.*,u.name owner FROM tasks t JOIN users u ON u.id=t.owner_id ORDER BY t.start_date,t.id"));
    data.put("dependencies", db.queryForList("SELECT * FROM dependencies"));
    data.put(
        "milestones",
        db.queryForList(
            "SELECT m.*,p.name project FROM milestones m JOIN projects p ON p.id=m.project_id ORDER BY due_date"));
    data.put(
        "resources",
        db.queryForList(
            "SELECT r.*,u.name,u.department_id,d.name department FROM resources r JOIN users u ON u.id=r.user_id JOIN departments d ON d.id=u.department_id ORDER BY r.id"));
    data.put("assignments", db.queryForList("SELECT * FROM assignments ORDER BY id"));
    data.put("raci", db.queryForList("SELECT * FROM raci"));
    data.put("baselines", db.queryForList("SELECT * FROM baselines ORDER BY id DESC"));
    data.put("baselineTasks", db.queryForList("SELECT * FROM baseline_tasks"));
    data.put(
        "changes",
        db.queryForList(
            "SELECT c.*,u.name author FROM change_requests c JOIN users u ON u.id=c.created_by ORDER BY id DESC"));
    data.put("audit", db.queryForList("SELECT * FROM audit_log ORDER BY id DESC LIMIT 200"));
    data.put("reports", db.queryForList("SELECT * FROM status_reports ORDER BY id DESC"));
    data.put(
        "governance",
        db.queryForList(
            "SELECT g.*,u.name owner FROM governance_entries g JOIN users u ON u.id=g.owner_id ORDER BY g.due_date,g.id DESC"));
    data.put(
        "favorites",
        db.queryForList(
            "SELECT project_id FROM favorites WHERE user_id=(SELECT id FROM users WHERE username=?)",
            auth.getName()));
    data.put("today", java.time.LocalDate.now(java.time.ZoneId.of("Europe/Madrid")));
    return data;
  }
}
