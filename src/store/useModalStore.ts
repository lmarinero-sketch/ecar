import { create } from 'zustand';

type ModalType = 'alert' | 'confirm';
export type ToastVariant = 'success' | 'info' | 'warning';

export interface ToastItem {
  id: string;
  title: string;
  message: string;
  variant: ToastVariant;
}

interface ModalState {
  isOpen: boolean;
  type: ModalType;
  title: string;
  message: string;
  resolvePromise: ((value: boolean) => void) | null;
  toasts: ToastItem[];

  showConfirm: (title: string, message: string) => Promise<boolean>;
  showAlert: (title: string, message: string) => Promise<void>;
  showToast: (title: string, message?: string, variant?: ToastVariant) => void;
  dismissToast: (id: string) => void;

  confirm: () => void;
  cancel: () => void;
  close: () => void;
}

const MODAL_BLOCKING_KEYWORDS = [
  'error',
  'atención',
  'atencion',
  'advertencia',
  'no se puede',
  'no se pudo',
  'inválido',
  'invalido',
  'denegado',
  'fallo',
  'cuidado',
  'importante',
  'planilla con pagos',
  'sin stock',
];

export const useModalStore = create<ModalState>((set, get) => ({
  isOpen: false,
  type: 'alert',
  title: '',
  message: '',
  resolvePromise: null,
  toasts: [],

  showToast: (title: string, message = '', variant: ToastVariant = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((state) => ({
      toasts: [...state.toasts.slice(-3), { id, title, message, variant }],
    }));
    setTimeout(() => {
      get().dismissToast(id);
    }, 3400);
  },

  dismissToast: (id: string) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },

  showConfirm: (title: string, message: string) => {
    return new Promise<boolean>((resolve) => {
      set({
        isOpen: true,
        type: 'confirm',
        title,
        message,
        resolvePromise: resolve,
      });
    });
  },

  showAlert: (title: string, message: string) => {
    const lowerTitle = (title || '').toLowerCase();
    const lowerMsg = (message || '').toLowerCase();
    const isBlocking = MODAL_BLOCKING_KEYWORDS.some(
      (kw) => lowerTitle.includes(kw) || lowerMsg.includes('error:')
    );

    if (!isBlocking) {
      const variant: ToastVariant =
        lowerTitle.includes('éxito') ||
        lowerTitle.includes('exito') ||
        lowerTitle.includes('guardad') ||
        lowerTitle.includes('actualizad') ||
        lowerTitle.includes('copiad') ||
        lowerTitle.includes('impreso') ||
        lowerTitle.includes('registrad') ||
        lowerTitle.includes('eliminad')
          ? 'success'
          : 'info';
      get().showToast(title, message, variant);
      return Promise.resolve();
    }

    return new Promise<void>((resolve) => {
      set({
        isOpen: true,
        type: 'alert',
        title,
        message,
        resolvePromise: () => resolve(),
      });
    });
  },

  confirm: () => {
    const { resolvePromise } = get();
    if (resolvePromise) resolvePromise(true);
    get().close();
  },

  cancel: () => {
    const { resolvePromise, type } = get();
    if (resolvePromise && type === 'confirm') resolvePromise(false);
    if (resolvePromise && type === 'alert') resolvePromise(true);
    get().close();
  },

  close: () => {
    set({ isOpen: false, resolvePromise: null });
  },
}));
