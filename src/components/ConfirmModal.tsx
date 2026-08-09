// 删除自制素材的二次确认。孩子手小容易误触 ×，删掉的是自己画的东西、找不回来，
// 所以这里给一个看图说话的确认框：默认高亮「留着」，「扔掉」放次要位置。
interface ConfirmModalProps {
  title: string
  thumb?: string
  confirmLabel?: string
  cancelLabel?: string
  onConfirm: () => void
  onCancel: () => void
}

export default function ConfirmModal({
  title,
  thumb,
  confirmLabel = '扔掉 🗑️',
  cancelLabel = '留着 💛',
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  return (
    <div className="create-modal" onClick={onCancel}>
      <div className="confirm-panel" onClick={(e) => e.stopPropagation()}>
        {thumb && (
          <div className="confirm-thumb">
            <img src={thumb} alt="" draggable={false} />
          </div>
        )}
        <h3 className="confirm-title">{title}</h3>
        <div className="create-actions">
          {/* 留着放主按钮位：误触时的默认结果应该是「不删」 */}
          <button className="cbtn primary" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button className="cbtn danger" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
