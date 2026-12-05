import AsyncStorage from '@react-native-async-storage/async-storage';

const PREFIX = 'finetern_learning_cache_v1:';
const MAX_MODULES = 10;

function keyFor(userId) {
  return PREFIX + String(userId);
}

export async function saveCachedModule(userId, moduleData) {
  if (!userId || !moduleData?.id || moduleData.generation_status !== 'ready' || !moduleData.content) return;
  try {
    const raw = await AsyncStorage.getItem(keyFor(userId));
    const current = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(current) ? current.filter(item => String(item.id) !== String(moduleData.id)) : [];
    const sanitized = {
      id: moduleData.id,
      title: moduleData.title,
      skill_id: moduleData.skill_id,
      nama_skill: moduleData.nama_skill,
      kategori: moduleData.kategori,
      estimated_minutes: moduleData.estimated_minutes,
      generation_status: 'ready',
      source_context: moduleData.source_context || null,
      content: moduleData.content,
      references: moduleData.references || [],
      reference_search_url: moduleData.reference_search_url || null,
      quiz: moduleData.quiz || [],
      last_attempt: moduleData.last_attempt || null,
      cached_at: new Date().toISOString(),
    };
    list.unshift(sanitized);
    await AsyncStorage.setItem(keyFor(userId), JSON.stringify(list.slice(0, MAX_MODULES)));
  } catch {
    // Abaikan gangguan penyimpanan lokal agar tidak mengganggu pembacaan daring.
  }
}

export async function loadCachedModule(userId, moduleId) {
  if (!userId || !moduleId) return null;
  try {
    const raw = await AsyncStorage.getItem(keyFor(userId));
    if (!raw) return null;
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return null;
    return list.find(item => String(item.id) === String(moduleId)) || null;
  } catch {
    return null;
  }
}

export async function clearLearningCache() {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const targets = keys.filter(key => key.startsWith(PREFIX));
    if (targets.length) await AsyncStorage.multiRemove(targets);
  } catch {
    // Tetap lanjutkan proses keluar akun bila cache luring gagal diakses.
  }
}
