package es.projectops;

import static org.junit.jupiter.api.Assertions.*;

import es.projectops.shared.DomainRules;
import java.time.LocalDate;
import java.util.*;
import org.junit.jupiter.api.Test;

class DomainRulesTest {
  @Test
  void rejectsCycles() {
    assertThrows(
        IllegalArgumentException.class,
        () -> DomainRules.dependency(3, 1, Map.of(1L, List.of(2L), 2L, List.of(3L))));
  }

  @Test
  void acceptsAcyclicGraph() {
    assertDoesNotThrow(() -> DomainRules.dependency(1, 3, Map.of(1L, List.of(2L))));
  }

  @Test
  void rejectsSelfDependency() {
    assertThrows(IllegalArgumentException.class, () -> DomainRules.dependency(1, 1, Map.of()));
  }

  @Test
  void validatesDates() {
    assertThrows(
        IllegalArgumentException.class,
        () -> DomainRules.dates(LocalDate.of(2026, 12, 5), LocalDate.of(2026, 12, 1)));
  }

  @Test
  void progressWeightsEffort() {
    assertEquals(
        25, DomainRules.weightedProgress(List.of(new double[] {100, 20}, new double[] {0, 60})));
    assertEquals(0, DomainRules.weightedProgress(List.of()));
  }

  @Test
  void plannedProgressBoundaries() {
    var start = LocalDate.of(2026, 12, 1);
    var end = LocalDate.of(2026, 12, 10);
    assertEquals(0, DomainRules.planned(start, end, start.minusDays(1)));
    assertEquals(50, DomainRules.planned(start, end, start.plusDays(4)));
    assertEquals(100, DomainRules.planned(start, end, end.plusDays(1)));
  }

  @Test
  void findsOverlappingPeak() {
    var s = LocalDate.of(2026, 12, 1);
    assertEquals(
        48,
        DomainRules.peakLoad(
            List.of(
                new Object[] {s, s.plusDays(3), 32d},
                new Object[] {s.plusDays(2), s.plusDays(6), 16d})));
  }

  @Test
  void doesNotSumNonOverlappingPeriods() {
    var s = LocalDate.of(2026, 12, 1);
    assertEquals(
        32,
        DomainRules.peakLoad(
            List.of(
                new Object[] {s, s.plusDays(3), 32d},
                new Object[] {s.plusDays(4), s.plusDays(6), 16d})));
  }
}
