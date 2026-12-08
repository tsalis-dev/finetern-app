import { create } from 'zustand';
import { hapticNotify } from '../utils/haptics';

let hideTimer = null;
let sequence = 0;

export const useToastStore = create((set) => ({
  toast: null,
  show: (message, options = {}) => {
    const text = typeof message === 'string' ? message.trim() : '';
    if (!text) return;
    if (hideTimer) {
      clearTimeout(hideTimer);
      hideTimer = null;
    }
    const id = ++sequence;
    const tone = options.tone || 'info';
    const duration = typeof options.duration === 'number' ? options.duration : 2600;
    if (options.haptic !== false) {
      if (tone === 'success') hapticNotify('success');
      else if (tone === 'error') hapticNotify('error');
    }
    set({ toast: { id, message: text, tone } });
    if (duration > 0) {
      hideTimer = setTimeout(() => {
        hideTimer = null;
        set((state) => (state.toast?.id === id ? { toast: null } : state));
      }, duration);
    }
  },
  hide: () => {
    if (hideTimer) {
      clearTimeout(hideTimer);
      hideTimer = null;
    }
    set({ toast: null });
  },
}));

export function showToast(message, options) {
  useToastStore.getState().show(message, options);
}

export function hideToast() {
  useToastStore.getState().hide();
}
