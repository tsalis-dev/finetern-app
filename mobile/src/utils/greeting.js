export function getTimeGreeting(date = new Date()) {
  const hour = date.getHours();
  if (hour >= 4 && hour < 11) return 'Selamat pagi';
  if (hour >= 11 && hour < 15) return 'Selamat siang';
  if (hour >= 15 && hour < 18) return 'Selamat sore';
  return 'Selamat malam';
}

export function formatPersonalGreeting(fullName, fallback = 'Siswa', date = new Date()) {
  const firstName = typeof fullName === 'string' && fullName.trim()
    ? fullName.trim().split(/\s+/)[0]
    : fallback;
  return `${getTimeGreeting(date)}, ${firstName}.`;
}
