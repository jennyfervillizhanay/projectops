package es.projectops;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestBuilders.formLogin;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.*;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
@EnabledIfEnvironmentVariable(named = "TEST_DATABASE_URL", matches = ".+")
class ProfileIntegrationTest {
  @Autowired MockMvc mvc;
  @Autowired JdbcTemplate db;
  @Autowired PasswordEncoder encoder;

  @Value("${app.demo-password}")
  String password;

  String profile =
      """
      {"firstName":"Lucía","lastName":"Romero","name":"Lucía · Consulta","email":"consulta@example.test","jobTitle":"Analista","departmentId":3,"role":"ADMIN"}
      """;

  @Test
  @WithMockUser(username = "consulta", roles = "VIEWER")
  void viewerEditsOnlyOwnProfileAndCannotElevateRole() throws Exception {
    mvc.perform(put("/api/profile").with(csrf()).contentType("application/json").content(profile))
        .andExpect(status().isNoContent());
    mvc.perform(get("/api/profile"))
        .andExpect(jsonPath("$.name").value("Lucía · Consulta"))
        .andExpect(jsonPath("$.email").value("consulta@example.test"))
        .andExpect(jsonPath("$.role").value("VIEWER"));
    assertEquals(
        "Jennyfer Villizhañay",
        db.queryForObject("SELECT name FROM users WHERE username='admin'", String.class));
    mvc.perform(get("/api/workspace"))
        .andExpect(jsonPath("$.users[3].email").doesNotExist())
        .andExpect(jsonPath("$.users[3].photo").doesNotExist());
  }

  @Test
  @WithMockUser(username = "consulta", roles = "VIEWER")
  void profileRequiresCsrfAndRejectsBadEmail() throws Exception {
    mvc.perform(put("/api/profile").contentType("application/json").content(profile))
        .andExpect(status().isForbidden());
    mvc.perform(
            put("/api/profile")
                .with(csrf())
                .contentType("application/json")
                .content(profile.replace("consulta@example.test", "incorrecto")))
        .andExpect(status().isBadRequest());
  }

  @Test
  @WithMockUser(username = "consulta", roles = "VIEWER")
  void preferencesArePersonalAndPersisted() throws Exception {
    mvc.perform(
            put("/api/profile/preferences")
                .with(csrf())
                .contentType("application/json")
                .content(
                    """
      {"theme":"dark","navCollapsed":true,"navGroups":"[]","milestoneAlerts":false,"changeAlerts":true}
      """))
        .andExpect(status().isNoContent());
    mvc.perform(get("/api/workspace"))
        .andExpect(jsonPath("$.preferences.theme").value("dark"))
        .andExpect(jsonPath("$.preferences.nav_collapsed").value(true))
        .andExpect(jsonPath("$.preferences.milestone_alerts").value(false));
    assertEquals(
        1,
        db.queryForObject(
            "SELECT count(*) FROM user_preferences WHERE theme='dark'", Integer.class));
  }

  @Test
  @WithMockUser(username = "consulta", roles = "VIEWER")
  void adminDirectoryIsRestricted() throws Exception {
    mvc.perform(get("/api/admin/directory")).andExpect(status().isForbidden());
  }

  @Test
  @WithMockUser(username = "admin", roles = "ADMIN")
  void adminDirectoryContainsNoPrivateContactOrHash() throws Exception {
    mvc.perform(get("/api/admin/directory"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.users[0].email").doesNotExist())
        .andExpect(jsonPath("$.users[0].password_hash").doesNotExist());
  }

  @Test
  @WithMockUser(username = "consulta", roles = "VIEWER")
  void photoIsDecodedNormalizedAndDeleted() throws Exception {
    var out = new ByteArrayOutputStream();
    ImageIO.write(new BufferedImage(12, 18, BufferedImage.TYPE_INT_RGB), "PNG", out);
    mvc.perform(
            multipart("/api/profile/photo")
                .file(new MockMultipartFile("file", "avatar.png", "image/png", out.toByteArray()))
                .with(csrf()))
        .andExpect(status().isNoContent());
    byte[] photo =
        mvc.perform(get("/api/profile/photo"))
            .andExpect(status().isOk())
            .andExpect(content().contentType("image/png"))
            .andReturn()
            .getResponse()
            .getContentAsByteArray();
    assertEquals(256, ImageIO.read(new java.io.ByteArrayInputStream(photo)).getWidth());
    mvc.perform(delete("/api/profile/photo").with(csrf())).andExpect(status().isNoContent());
    mvc.perform(get("/api/profile/photo")).andExpect(status().isNotFound());
  }

  @Test
  @WithMockUser(username = "consulta", roles = "VIEWER")
  void photoRejectsSvgFakePngAndOversizedInput() throws Exception {
    for (var file :
        new MockMultipartFile[] {
          new MockMultipartFile(
              "file", "script.svg", "image/svg+xml", "<svg onload='alert(1)'/>".getBytes()),
          new MockMultipartFile("file", "fake.png", "image/png", "executable".getBytes()),
          new MockMultipartFile("file", "huge.png", "image/png", new byte[2 * 1024 * 1024 + 1])
        })
      mvc.perform(multipart("/api/profile/photo").file(file).with(csrf()))
          .andExpect(status().isBadRequest());
    assertNull(
        db.queryForObject("SELECT photo FROM users WHERE username='consulta'", byte[].class));
  }

  @Test
  @WithMockUser(username = "consulta", roles = "VIEWER")
  void passwordRequiresCurrentConfirmationAndByteLimit() throws Exception {
    for (String body :
        new String[] {
          "{\"currentPassword\":\"incorrecta\",\"newPassword\":\"ClaveNuevaSegura2026!\",\"confirmation\":\"ClaveNuevaSegura2026!\"}",
          "{\"currentPassword\":\""
              + password
              + "\",\"newPassword\":\"ClaveNuevaSegura2026!\",\"confirmation\":\"otra\"}"
        })
      mvc.perform(
              put("/api/profile/password")
                  .with(csrf())
                  .contentType("application/json")
                  .content(body))
          .andExpect(status().isBadRequest());
  }

  @Test
  void passwordChangeInvalidatesOtherSessionsAndOldPassword() throws Exception {
    var first =
        (MockHttpSession)
            mvc.perform(formLogin("/api/login").user("consulta").password(password))
                .andReturn()
                .getRequest()
                .getSession(false);
    var second =
        (MockHttpSession)
            mvc.perform(formLogin("/api/login").user("consulta").password(password))
                .andReturn()
                .getRequest()
                .getSession(false);
    String next = "ClaveTemporalAislada2026!";
    mvc.perform(
            put("/api/profile/password")
                .session(first)
                .with(csrf())
                .contentType("application/json")
                .content(
                    "{\"currentPassword\":\""
                        + password
                        + "\",\"newPassword\":\""
                        + next
                        + "\",\"confirmation\":\""
                        + next
                        + "\"}"))
        .andExpect(status().isNoContent());
    assertTrue(
        encoder.matches(
            next,
            db.queryForObject(
                "SELECT password_hash FROM users WHERE username='consulta'", String.class)));
    mvc.perform(get("/api/workspace").session(second)).andExpect(status().isUnauthorized());
    mvc.perform(formLogin("/api/login").user("consulta").password(password))
        .andExpect(status().isUnauthorized());
    mvc.perform(formLogin("/api/login").user("consulta").password(next))
        .andExpect(status().isNoContent());
  }
}
