/** Presentation only: map saved activity onto the current Monday–Sunday week. */
export function showStreakExtras(streak: number) {
  return streak >= 3;
}

export function dailyWeek(history: readonly string[], today: string) {
  const date = new Date(`${today}T12:00:00Z`);
  const monday = new Date(date);
  monday.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
  const completed = new Set(history);
  const labels = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(monday);
    day.setUTCDate(monday.getUTCDate() + index);
    const key = day.toISOString().slice(0, 10);
    return {
      day: key,
      label: labels[index] ?? '',
      today: key === today,
      completed: key <= today && completed.has(key),
      future: key > today,
    };
  });
}