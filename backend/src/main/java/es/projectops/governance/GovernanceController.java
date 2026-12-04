package es.projectops.governance;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/governance")
public class GovernanceController {
  private final GovernanceService service;

  public GovernanceController(GovernanceService service) {
    this.service = service;
  }

  @PostMapping
  public void create(@Valid @RequestBody GovernanceService.Entry input) {
    service.create(input);
  }

  @PutMapping("/{id}")
  public void resolve(
      @PathVariable long id, @Valid @RequestBody GovernanceService.Resolution input) {
    service.resolve(id, input);
  }
}
