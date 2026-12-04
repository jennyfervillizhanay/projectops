package es.projectops.shared;

import java.util.Map;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.*;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;

@RestControllerAdvice
public class ApiErrors {
  @ExceptionHandler(org.springframework.web.multipart.MaxUploadSizeExceededException.class)
  ResponseEntity<?> uploadSize() {
    return ResponseEntity.status(413)
        .body(Map.of("message", "La fotografía supera el límite de 2 MB."));
  }

  @ExceptionHandler(com.fasterxml.jackson.core.JsonProcessingException.class)
  ResponseEntity<?> invalidJson() {
    return ResponseEntity.badRequest()
        .body(Map.of("message", "Formato de preferencias no válido."));
  }

  @ExceptionHandler(IllegalArgumentException.class)
  ResponseEntity<?> invalid(IllegalArgumentException e) {
    return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
  }

  @ExceptionHandler(MethodArgumentNotValidException.class)
  ResponseEntity<?> validation(MethodArgumentNotValidException e) {
    return ResponseEntity.badRequest()
        .body(Map.of("message", "Revisa los campos y las fechas del formulario."));
  }

  @ExceptionHandler(DataIntegrityViolationException.class)
  ResponseEntity<?> integrity() {
    return ResponseEntity.status(409)
        .body(
            Map.of(
                "message",
                "La operación incumple una restricción de datos. Revisa las referencias y los valores."));
  }

  @ExceptionHandler(org.springframework.security.access.AccessDeniedException.class)
  ResponseEntity<?> forbidden() {
    return ResponseEntity.status(403)
        .body(Map.of("message", "No tienes permisos para realizar esta acción."));
  }
}
