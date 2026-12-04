package es.projectops.account;

import com.fasterxml.jackson.databind.ObjectMapper;
import es.projectops.project.ProjectService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.awt.image.BufferedImage;
import java.io.*;
import java.util.*;
import javax.imageio.ImageIO;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api")
public class ProfileController {
  private final JdbcTemplate db;
  private final PasswordEncoder passwords;
  private final ProjectService audit;
  private final SessionRegistry sessions;

  public ProfileController(
      JdbcTemplate db, PasswordEncoder passwords, ProjectService audit, SessionRegistry sessions) {
    this.db = db;
    this.passwords = passwords;
    this.audit = audit;
    this.sessions = sessions;
  }

  private long id(Authentication auth) {
    return db.queryForObject("SELECT id FROM users WHERE username=?", Long.class, auth.getName());
  }

  public record ProfileInput(
      @NotBlank @Size(max = 80) String firstName,
      @NotNull @Size(max = 120) String lastName,
      @NotBlank @Size(max = 120) String name,
      @NotNull @Email @Size(max = 254) String email,
      @NotNull @Size(max = 120) String jobTitle,
      @NotNull @Positive Long departmentId) {}

  @GetMapping("/profile")
  public Map<String, Object> profile(Authentication auth, HttpServletRequest request) {
    var p =
        db.queryForMap(
            "SELECT u.id,u.username,u.name,u.first_name,u.last_name,u.email,u.job_title,u.role,u.department_id,d.name department,u.photo_version,u.photo IS NOT NULL has_photo FROM users u LEFT JOIN departments d ON d.id=u.department_id WHERE u.username=?",
            auth.getName());
    var session = request.getSession(false);
    if (session != null)
      p.put(
          "session",
          Map.of(
              "createdAt",
              session.getCreationTime(),
              "timeoutMinutes",
              session.getMaxInactiveInterval() / 60));
    return p;
  }

  @PutMapping("/profile")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  @Transactional
  public void update(Authentication auth, @Valid @RequestBody ProfileInput p) {
    if (db.queryForObject(
            "SELECT count(*) FROM departments WHERE id=?", Integer.class, p.departmentId)
        == 0) throw new IllegalArgumentException("Departamento no válido.");
    long user = id(auth);
    db.update(
        "UPDATE users SET first_name=?,last_name=?,name=?,email=?,job_title=?,department_id=? WHERE id=?",
        p.firstName.strip(),
        p.lastName.strip(),
        p.name.strip(),
        p.email.strip(),
        p.jobTitle.strip(),
        p.departmentId,
        user);
    audit.audit("ACTUALIZAR_PERFIL", "USUARIO", user, "Datos personales actualizados");
  }

  public record PreferencesInput(
      @NotNull @Pattern(regexp = "light|dark|system") String theme,
      boolean navCollapsed,
      @NotNull @Size(max = 500) String navGroups,
      boolean milestoneAlerts,
      boolean changeAlerts) {}

  @PutMapping("/profile/preferences")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void preferences(Authentication auth, @Valid @RequestBody PreferencesInput p)
      throws IOException {
    var groups = new ObjectMapper().readTree(p.navGroups);
    if (!groups.isArray() || groups.size() > 8)
      throw new IllegalArgumentException("Preferencias de navegación no válidas.");
    for (var g : groups)
      if (!g.isTextual() || g.asText().length() > 60)
        throw new IllegalArgumentException("Grupo no válido.");
    db.update(
        "INSERT INTO user_preferences(user_id,theme,nav_collapsed,nav_groups,milestone_alerts,change_alerts) VALUES (?,?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET theme=excluded.theme,nav_collapsed=excluded.nav_collapsed,nav_groups=excluded.nav_groups,milestone_alerts=excluded.milestone_alerts,change_alerts=excluded.change_alerts",
        id(auth),
        p.theme,
        p.navCollapsed,
        p.navGroups,
        p.milestoneAlerts,
        p.changeAlerts);
  }

  @GetMapping("/profile/photo")
  public ResponseEntity<byte[]> photo(Authentication auth) {
    byte[] bytes = db.queryForObject("SELECT photo FROM users WHERE id=?", byte[].class, id(auth));
    return bytes == null
        ? ResponseEntity.notFound().build()
        : ResponseEntity.ok()
            .contentType(MediaType.IMAGE_PNG)
            .cacheControl(CacheControl.noStore())
            .body(bytes);
  }

  @PostMapping("/profile/photo")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  @Transactional
  public void photo(Authentication auth, @RequestParam("file") MultipartFile file)
      throws IOException {
    if (file.isEmpty()
        || file.getSize() > 2 * 1024 * 1024
        || file.getContentType() == null
        || !Set.of("image/jpeg", "image/png").contains(file.getContentType()))
      throw new IllegalArgumentException("Usa una imagen PNG o JPEG de hasta 2 MB.");
    byte[] safe;
    try (var input = ImageIO.createImageInputStream(file.getInputStream())) {
      var readers = ImageIO.getImageReaders(input);
      if (!readers.hasNext())
        throw new IllegalArgumentException("El archivo no contiene una imagen válida.");
      var reader = readers.next();
      try {
        String format = reader.getFormatName();
        if (!format.equalsIgnoreCase("PNG") && !format.equalsIgnoreCase("JPEG"))
          throw new IllegalArgumentException("Formato no permitido.");
        reader.setInput(input);
        int width = reader.getWidth(0), height = reader.getHeight(0);
        if (width < 1
            || height < 1
            || width > 4096
            || height > 4096
            || (long) width * height > 12_000_000)
          throw new IllegalArgumentException(
              "La fotografía debe tener como máximo 4096 px y 12 megapíxeles.");
        var image = reader.read(0);
        int size = 256;
        var avatar = new BufferedImage(size, size, BufferedImage.TYPE_INT_ARGB);
        var g = avatar.createGraphics();
        g.setRenderingHint(
            java.awt.RenderingHints.KEY_INTERPOLATION,
            java.awt.RenderingHints.VALUE_INTERPOLATION_BICUBIC);
        int side = Math.min(width, height);
        g.drawImage(
            image,
            0,
            0,
            size,
            size,
            (width - side) / 2,
            (height - side) / 2,
            (width + side) / 2,
            (height + side) / 2,
            null);
        g.dispose();
        var output = new ByteArrayOutputStream();
        ImageIO.write(avatar, "PNG", output);
        safe = output.toByteArray();
      } finally {
        reader.dispose();
      }
    } catch (javax.imageio.IIOException e) {
      throw new IllegalArgumentException("La imagen está dañada o no es válida.");
    }
    db.update("UPDATE users SET photo=?,photo_version=photo_version+1 WHERE id=?", safe, id(auth));
    audit.audit("CAMBIAR_FOTO", "USUARIO", id(auth), "Fotografía validada y normalizada");
  }

  @DeleteMapping("/profile/photo")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  @Transactional
  public void removePhoto(Authentication auth) {
    db.update("UPDATE users SET photo=NULL,photo_version=photo_version+1 WHERE id=?", id(auth));
    audit.audit("ELIMINAR_FOTO", "USUARIO", id(auth), "Fotografía eliminada");
  }

  public record PasswordInput(
      @NotBlank @Size(max = 200) String currentPassword,
      @NotBlank @Size(min = 12, max = 72) String newPassword,
      @NotNull String confirmation) {}

  @PutMapping("/profile/password")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  @Transactional
  public void password(
      Authentication auth, @Valid @RequestBody PasswordInput p, HttpServletRequest request) {
    String hash =
        db.queryForObject(
            "SELECT password_hash FROM users WHERE username=? FOR UPDATE",
            String.class,
            auth.getName());
    if (!passwords.matches(p.currentPassword, hash))
      throw new IllegalArgumentException("La contraseña actual no es correcta.");
    if (!p.newPassword.equals(p.confirmation)
        || p.newPassword.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72)
      throw new IllegalArgumentException("La confirmación debe coincidir; máximo 72 bytes.");
    if (passwords.matches(p.newPassword, hash))
      throw new IllegalArgumentException("La nueva contraseña debe ser diferente.");
    db.update(
        "UPDATE users SET password_hash=? WHERE username=?",
        passwords.encode(p.newPassword),
        auth.getName());
    audit.audit(
        "CAMBIAR_CONTRASENA", "USUARIO", id(auth), "Contraseña cambiada; sesiones invalidadas");
    for (Object principal : sessions.getAllPrincipals()) {
      if (principal instanceof UserDetails u && u.getUsername().equals(auth.getName()))
        sessions.getAllSessions(principal, false).forEach(s -> s.expireNow());
    }
    var session = request.getSession(false);
    if (session != null) session.invalidate();
    org.springframework.security.core.context.SecurityContextHolder.clearContext();
  }

  @GetMapping("/admin/directory")
  @PreAuthorize("hasAnyRole('ADMIN','PMO')")
  public Map<String, Object> directory() {
    return Map.of(
        "users",
        db.queryForList("SELECT id,name,username,role,department_id FROM users ORDER BY name"),
        "departments",
        db.queryForList("SELECT id,name FROM departments ORDER BY name"));
  }
}
