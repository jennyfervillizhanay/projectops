package es.projectops.project;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/favorites")
public class FavoriteController {
  private final JdbcTemplate db;

  public FavoriteController(JdbcTemplate db) {
    this.db = db;
  }

  @PostMapping("/{id}")
  public void add(@PathVariable long id, Authentication auth) {
    db.update(
        "INSERT INTO favorites SELECT id,? FROM users WHERE username=? ON CONFLICT DO NOTHING",
        id,
        auth.getName());
  }

  @DeleteMapping("/{id}")
  public void remove(@PathVariable long id, Authentication auth) {
    db.update(
        "DELETE FROM favorites WHERE project_id=? AND user_id=(SELECT id FROM users WHERE username=?)",
        id,
        auth.getName());
  }
}
