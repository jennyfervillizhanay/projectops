package es.projectops.config;

import java.sql.DriverManager;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

/** Operación local explícita, sin endpoint HTTP ni contraseña en argumentos. */
public final class PasswordTool {
  private PasswordTool() {}

  public static void main(String[] args) throws Exception {
    String username = System.getenv("RESET_USER"), password = System.getenv("RESET_PASSWORD");
    if (username == null
        || password == null
        || password.length() < 12
        || password.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72)
      throw new IllegalArgumentException(
          "Define RESET_USER y RESET_PASSWORD (12 caracteres mínimo y 72 bytes máximo).");
    String hash = new BCryptPasswordEncoder(12).encode(password);
    try (var connection =
            DriverManager.getConnection(
                System.getenv("DATABASE_URL"),
                System.getenv().getOrDefault("DATABASE_USER", "projectops"),
                System.getenv("DATABASE_PASSWORD"));
        var statement =
            connection.prepareStatement(
                "UPDATE users SET password_hash=? WHERE username=? RETURNING id")) {
      statement.setString(1, hash);
      statement.setString(2, username);
      try (var rows = statement.executeQuery()) {
        if (!rows.next()) throw new IllegalArgumentException("Usuario no encontrado.");
        try (var audit =
            connection.prepareStatement(
                "INSERT INTO audit_log(actor,action,entity,entity_id,detail) VALUES ('local-operator','RESTABLECER_ACCESO','USUARIO',?,'Contraseña restablecida mediante herramienta local')")) {
          audit.setLong(1, rows.getLong(1));
          audit.executeUpdate();
        }
      }
    }
    System.out.println(
        "Contraseña restablecida. Reinicia la API para invalidar las sesiones anteriores.");
  }
}
