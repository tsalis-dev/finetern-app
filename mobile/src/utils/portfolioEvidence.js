import { Linking, Platform } from 'react-native';
import { File, Directory, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import api, { API_BASE_URL } from '../api/axiosClient';
import { getToken } from '../store/sessionStorage';

export async function clearProofCache() {
  if (Platform.OS === 'web') return;
  const directory = new Directory(Paths.cache, 'finetern-proofs');
  if (directory.exists) directory.delete();
}

async function openEvidence(detailPath, evidencePath, name, type, onImagePreview) {
  if (Platform.OS === 'web') throw new Error('Buka bukti berkas melalui aplikasi Android atau iOS.');
  const token = await getToken();
  if (!token) throw new Error('Masuk kembali untuk membuka bukti.');
  await api.get(detailPath);
  const extension = ['pdf', 'png', 'jpg'].includes(type) ? type : 'pdf';
  const isImage = extension === 'png' || extension === 'jpg';
  const mimeType = extension === 'pdf' ? 'application/pdf' : extension === 'png' ? 'image/png' : 'image/jpeg';
  if (!isImage || !onImagePreview) {
    if (!await Sharing.isAvailableAsync()) throw new Error('Perangkat belum mendukung pembukaan berkas melalui aplikasi lain.');
  }
  const directory = new Directory(Paths.cache, 'finetern-proofs');
  directory.create({ idempotent: true });
  const file = new File(directory, `${name}-${Date.now()}.${extension}`);
  try {
    await File.downloadFileAsync(API_BASE_URL + evidencePath, file, { headers: { Authorization: 'Bearer ' + token } });
    if (await getToken() !== token) throw new Error('Sesi sudah berubah. Masuk kembali untuk membuka bukti.');
    const shareExternal = async () => {
      if (!await Sharing.isAvailableAsync()) throw new Error('Perangkat belum mendukung pembukaan berkas melalui aplikasi lain.');
      await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: 'Buka bukti dengan aplikasi pilihanmu' });
    };
    if (isImage && onImagePreview) {
      onImagePreview({ uri: file.uri, mimeType, openExternal: shareExternal });
      return;
    }
    await shareExternal();
  } catch (error) {
    if (file.exists) file.delete();
    throw new Error(error.message?.startsWith('Sesi') ? error.message : 'Bukti tidak dapat dibuka. Periksa sesi dan jaringan, lalu coba lagi.');
  }
  // Cache dibersihkan saat logout; jangan hapus sebelum aplikasi pembaca selesai mengakses berkas.
}

export async function openPortfolioEvidence(id, type, eventId, onImagePreview) {
  return openEvidence('/portfolios/' + id, `/portfolios/${id}/evidence${eventId ? '?eventId=' + eventId : ''}`, `karya-${id}-${eventId || 'terbaru'}`, type, onImagePreview);
}
export async function openApplicationEvidence(id, proofId, type, onImagePreview) {
  return openEvidence('/applications/' + id, `/applications/${id}/evidence/${proofId}`, `lamaran-${id}-${proofId}`, type, onImagePreview);
}
export async function openVerificationEvidence(id, type, onImagePreview) {
  return openEvidence('/verification/' + id, `/verification/${id}/evidence`, `verifikasi-${id}`, type, onImagePreview);
}

export async function openProjectLink(url) {
  const parsed = new URL(url);
  if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password) throw new Error('Tautan proyek tidak dapat dibuka.');
  await Linking.openURL(url);
}
