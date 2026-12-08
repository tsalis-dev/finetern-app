export function getStudentNextStep(portfolio, modules) {
  const revision = portfolio?.items.find(item => !item.legacy && item.status_verifikasi === 'revision');
  if (revision || portfolio?.summary.revision > 0) {
    return {
      icon: 'folder',
      title: 'Perbaiki karya',
      detail: revision?.title || 'Ada catatan guru yang perlu ditindaklanjuti.',
      action: revision ? 'Buka catatan guru' : 'Buka daftar karya',
      destination: revision ? ['PortfolioDetail', { id: revision.id }] : ['PortofolioTab', { view: 'projects', workStatus: 'revision' }],
    };
  }

  const module = modules?.find(item => item.generation_status === 'ready' && item.progress?.passed === false);
  if (module) {
    return {
      icon: 'book',
      title: 'Lanjutkan belajar',
      detail: module.title,
      action: 'Buka materi',
      destination: ['LearningModule', { id: module.id }],
    };
  }

  if (portfolio?.summary.total === 0) {
    return {
      icon: 'folder',
      title: 'Ajukan karya pertamamu',
      detail: 'Kirim proyek yang pernah kamu kerjakan untuk dinilai guru.',
      action: 'Ajukan karya',
      destination: ['PortfolioForm'],
    };
  }

  return {
    icon: 'search',
    title: 'Jelajahi peluang magang',
    detail: 'Bandingkan syarat lowongan dengan keterampilanmu.',
    action: 'Cari lowongan',
    destination: ['Eksplorasi', { view: 'vacancies' }],
  };
}

export function getStudentReadiness(user, portfolio) {
  const hasProfile = Boolean(user?.profile?.biodata?.trim() || user?.profile?.photo_revision);
  const hasPortfolio = (portfolio?.summary?.total || 0) > 0;
  const hasValidatedSkill = (portfolio?.skills?.length || 0) > 0;
  const completed = (hasProfile ? 1 : 0) + (hasPortfolio ? 1 : 0) + (hasValidatedSkill ? 1 : 0);
  const total = 3;
  const label = completed === 3
    ? 'Siap melamar magang'
    : completed === 2
      ? 'Satu langkah lagi siap magang'
      : completed === 1
        ? 'Lengkapi profil & karya'
        : 'Mulai bangun kesiapan magang';
  return { completed, total, hasProfile, hasPortfolio, hasValidatedSkill, label };
}
