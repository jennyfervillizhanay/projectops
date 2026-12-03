package es.projectops.planning;

import es.projectops.planning.PlanningService.*;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class PlanningController {
  private final PlanningService service;

  public PlanningController(PlanningService service) {
    this.service = service;
  }

  @PostMapping("/tasks")
  public void create(@Valid @RequestBody TaskInput input) {
    service.create(input);
  }

  @PutMapping("/tasks/{id}")
  public void update(@PathVariable long id, @Valid @RequestBody TaskInput input) {
    service.update(id, input);
  }

  @PostMapping("/dependencies")
  public void dependency(@Valid @RequestBody DependencyInput input) {
    service.dependency(input);
  }

  @DeleteMapping("/dependencies")
  public void removeDependency(@RequestParam long predecessorId, @RequestParam long successorId) {
    service.removeDependency(predecessorId, successorId);
  }

  @PostMapping("/milestones")
  public void milestone(@Valid @RequestBody MilestoneInput input) {
    service.milestone(input);
  }

  @PutMapping("/milestones/{id}")
  public void milestoneUpdate(@PathVariable long id, @Valid @RequestBody MilestoneInput input) {
    service.milestoneUpdate(id, input);
  }

  @PutMapping("/changes/{id}")
  public void decide(@PathVariable long id, @Valid @RequestBody Decision input) {
    service.decide(id, input);
  }
}
