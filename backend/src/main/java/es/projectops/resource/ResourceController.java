package es.projectops.resource;

import es.projectops.resource.ResourceService.AssignmentInput;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/assignments")
public class ResourceController {
  private final ResourceService service;

  public ResourceController(ResourceService service) {
    this.service = service;
  }

  @PostMapping
  public void create(@Valid @RequestBody AssignmentInput input) {
    service.create(input);
  }

  @DeleteMapping("/{id}")
  public void delete(@PathVariable long id) {
    service.delete(id);
  }
}
