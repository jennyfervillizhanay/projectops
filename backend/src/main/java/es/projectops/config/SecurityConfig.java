package es.projectops.config;

import java.util.Map;
import org.springframework.context.annotation.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.*;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {
  @Bean
  LoginRateLimit loginRateLimit() {
    return new LoginRateLimit();
  }

  @Bean
  org.springframework.boot.web.servlet.FilterRegistrationBean<LoginRateLimit> rateLimitRegistration(
      LoginRateLimit filter) {
    var registration = new org.springframework.boot.web.servlet.FilterRegistrationBean<>(filter);
    registration.setEnabled(false);
    return registration;
  }

  @Bean
  PasswordEncoder passwordEncoder() {
    return new BCryptPasswordEncoder(12);
  }

  @Bean
  UserDetailsService userDetailsService(JdbcTemplate db) {
    return username ->
        db
            .query(
                "SELECT username,password_hash,role FROM users WHERE username=?",
                (r, n) ->
                    User.withUsername(r.getString(1))
                        .password(r.getString(2))
                        .roles(r.getString(3))
                        .build(),
                username)
            .stream()
            .findFirst()
            .orElseThrow(() -> new UsernameNotFoundException("Usuario no encontrado"));
  }

  @Bean
  org.springframework.security.core.session.SessionRegistry sessionRegistry() {
    return new org.springframework.security.core.session.SessionRegistryImpl();
  }

  @Bean
  org.springframework.security.web.session.HttpSessionEventPublisher sessionEvents() {
    return new org.springframework.security.web.session.HttpSessionEventPublisher();
  }

  @Bean
  SecurityFilterChain filterChain(HttpSecurity http, LoginRateLimit rateLimit) throws Exception {
    return http.addFilterBefore(
            rateLimit,
            org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter
                .class)
        .authorizeHttpRequests(
            a ->
                a.requestMatchers("/api/csrf", "/api/login", "/actuator/health")
                    .permitAll()
                    .requestMatchers("/api/favorites/**")
                    .authenticated()
                    .requestMatchers("/api/profile", "/api/profile/**")
                    .authenticated()
                    .requestMatchers("/api/admin/**")
                    .hasAnyRole("ADMIN", "PMO")
                    .requestMatchers(org.springframework.http.HttpMethod.PUT, "/api/changes/*")
                    .hasAnyRole("ADMIN", "PMO")
                    .requestMatchers(org.springframework.http.HttpMethod.POST, "/api/**")
                    .hasAnyRole("ADMIN", "PMO", "MANAGER")
                    .requestMatchers(org.springframework.http.HttpMethod.PUT, "/api/**")
                    .hasAnyRole("ADMIN", "PMO", "MANAGER")
                    .requestMatchers(org.springframework.http.HttpMethod.DELETE, "/api/**")
                    .hasAnyRole("ADMIN", "PMO", "MANAGER")
                    .anyRequest()
                    .authenticated())
        .sessionManagement(
            s ->
                s.maximumSessions(-1)
                    .sessionRegistry(sessionRegistry())
                    .expiredSessionStrategy(e -> e.getResponse().sendError(401)))
        .formLogin(
            f ->
                f.loginProcessingUrl("/api/login")
                    .successHandler((q, s, a) -> s.setStatus(204))
                    .failureHandler((q, s, e) -> s.sendError(401)))
        .logout(l -> l.logoutUrl("/api/logout").logoutSuccessHandler((q, s, a) -> s.setStatus(204)))
        .exceptionHandling(e -> e.authenticationEntryPoint((q, s, x) -> s.sendError(401)))
        .headers(
            h ->
                h.contentSecurityPolicy(
                    c -> c.policyDirectives("default-src 'none'; frame-ancestors 'none'")))
        .build();
  }

  @RestController
  static class SessionController {
    @GetMapping("/api/csrf")
    Map<String, String> csrf(CsrfToken token) {
      return Map.of("token", token.getToken(), "header", token.getHeaderName());
    }
  }
}
