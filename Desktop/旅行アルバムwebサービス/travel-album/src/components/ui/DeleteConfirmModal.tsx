import { Modal } from './Modal';
import { Trash2 } from 'lucide-react';

interface DeleteConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
}

export function DeleteConfirmModal({ open, onClose, onConfirm, title, description }: DeleteConfirmModalProps) {
  return (
    <Modal open={open} onClose={onClose} title={title} width={420}>
      <p className="text-[13px] text-[#7A7065] leading-relaxed mb-6">{description}</p>
      <div className="flex justify-end gap-2.5">
        <button
          onClick={onClose}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 border border-[rgba(200,169,126,0.28)] rounded text-[12px] text-[#D4B896] hover:border-[#C8A97E] hover:text-[#C8A97E] transition-all"
          style={{ fontFamily: "'Lato', sans-serif" }}
        >
          キャンセル
        </button>
        <button
          onClick={() => { onConfirm(); onClose(); }}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#C0392B] rounded text-[12px] font-bold text-white hover:bg-[#E74C3C] transition-all"
          style={{ fontFamily: "'Lato', sans-serif" }}
        >
          <Trash2 size={13} />
          削除する
        </button>
      </div>
    </Modal>
  );
}
