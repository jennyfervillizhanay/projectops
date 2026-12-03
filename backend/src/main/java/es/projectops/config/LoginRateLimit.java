package es.projectops.config;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.web.filter.OncePerRequestFilter;

/** Ventana por dirección remota; no confía en cabeceras enviadas por el cliente. */
public class LoginRateLimit extends OncePerRequestFilter {
  private record Window(long start, int count) {}

  private final ConcurrentHashMap<String, Window> windows = new ConcurrentHashMap<>();

  @Override
  protected boolean shouldNotFilter(HttpServletRequest request) {
    return !request.getRequestURI().equals("/api/login") || !request.getMethod().equals("POST");
  }

  @Override
  protected void doFilterInternal(
      HttpServletRequest request, HttpServletResponse response, FilterChain chain)
      throws ServletException, IOException {
    long now = System.currentTimeMillis();
    windows.entrySet().removeIf(e -> now - e.getValue().start > 60000);
    if (windows.size() > 10000) {
      response.sendError(429);
      return;
    }
    Window window =
        windows.compute(
            request.getRemoteAddr(),
            (key, old) ->
                old == null || now - old.start > 60000
                    ? new Window(now, 1)
                    : new Window(old.start, old.count + 1));
    if (window.count > 20) {
      response.setHeader("Retry-After", "60");
      response.sendError(429);
      return;
    }
    chain.doFilter(request, response);
  }
}
