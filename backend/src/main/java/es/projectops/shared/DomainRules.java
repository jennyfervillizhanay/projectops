package es.projectops.shared;

import java.time.LocalDate;
import java.util.*;

public final class DomainRules {
  private DomainRules() {}

  public static void dates(LocalDate start, LocalDate end) {
    if (start == null || end == null || end.isBefore(start))
      throw new IllegalArgumentException("La fecha final debe ser igual o posterior al inicio.");
  }

  public static void dependency(long from, long to, Map<Long, List<Long>> graph) {
    if (from == to) throw new IllegalArgumentException("Una tarea no puede depender de sí misma.");
    Set<Long> seen = new HashSet<>();
    Deque<Long> queue = new ArrayDeque<>();
    queue.add(to);
    while (!queue.isEmpty()) {
      long n = queue.removeFirst();
      if (n == from) throw new IllegalArgumentException("La dependencia crearía un ciclo.");
      if (seen.add(n)) queue.addAll(graph.getOrDefault(n, List.of()));
    }
  }

  public static double weightedProgress(List<double[]> tasks) {
    double effort = tasks.stream().mapToDouble(t -> t[1]).sum();
    return effort == 0 ? 0 : tasks.stream().mapToDouble(t -> t[0] * t[1]).sum() / effort;
  }

  public static double planned(LocalDate start, LocalDate end, LocalDate date) {
    if (date.isBefore(start)) return 0;
    if (!date.isBefore(end)) return 100;
    return 100.0
        * (java.time.temporal.ChronoUnit.DAYS.between(start, date) + 1)
        / (java.time.temporal.ChronoUnit.DAYS.between(start, end) + 1);
  }

  public static double peakLoad(List<Object[]> assignments) {
    TreeMap<LocalDate, Double> events = new TreeMap<>();
    for (Object[] a : assignments) {
      events.merge((LocalDate) a[0], (Double) a[2], Double::sum);
      events.merge(((LocalDate) a[1]).plusDays(1), -(Double) a[2], Double::sum);
    }
    double load = 0, peak = 0;
    for (double delta : events.values()) {
      load += delta;
      peak = Math.max(peak, load);
    }
    return peak;
  }
}
