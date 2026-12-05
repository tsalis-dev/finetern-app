import api from './axiosClient';

const pending = new Map();

export function writeVacancyBookmark(id, bookmarked) {
  if (pending.has(id)) return pending.get(id);
  const url = `/vacancies/${id}/bookmark`;
  const request = (bookmarked ? api.put(url) : api.delete(url))
    .then(({ data }) => data.bookmarked)
    .finally(() => pending.delete(id));
  pending.set(id, request);
  return request;
}

export function settleVacancyBookmarks() {
  return Promise.allSettled(pending.values());
}
