package es.projectops.planning;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/tasks")
public class TaskWorkflowController {
  private final TaskWorkflowService service;

  public TaskWorkflowController(TaskWorkflowService service) {
    this.service = service;
  }

  @PutMapping("/{id}/status")
  public void move(@PathVariable long id, @Valid @RequestBody TaskWorkflowService.Move input) {
    service.move(id, input);
  }
}
