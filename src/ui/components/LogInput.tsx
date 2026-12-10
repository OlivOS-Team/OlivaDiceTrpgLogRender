import { useEffect, useRef, useState } from 'react'

const LARGE_LOG_THRESHOLD = 200_000

export { LARGE_LOG_THRESHOLD }

interface LogInputProps {
  value: string
  onChange: (value: string) => void
  onLayoutChange?: () => void
}

export function LogInput({ value, onChange, onLayoutChange }: LogInputProps) {
  const [editing, setEditing] = useState(() => value.length <= LARGE_LOG_THRESHOLD)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const isLarge = value.length > LARGE_LOG_THRESHOLD

  useEffect(() => {
    onLayoutChange?.()
  }, [editing, onLayoutChange])

  useEffect(() => {
    if (editing && isLarge) {
      textareaRef.current?.focus()
    }
  }, [editing, isLarge])

  if (isLarge && !editing) {
    return (
      <div className="app-card log-input-panel log-input-collapsed">
        <p className="log-input-summary">原始日志已加载：{value.length.toLocaleString()} 字符</p>
        <button
          type="button"
          className="app-button log-input-edit"
          onClick={() => setEditing(true)}
        >
          编辑原始日志
        </button>
      </div>
    )
  }

  return (
    <div className="app-card log-input-panel">
      <textarea
        id="logContent"
        ref={textareaRef}
        className="log-textarea"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="在此粘贴跑团日志……"
        rows={10}
        spellCheck={false}
      />
      {isLarge && (
        <div className="log-input-actions">
          <button type="button" className="app-button" onClick={() => setEditing(false)}>
            收起日志输入
          </button>
        </div>
      )}
    </div>
  )
}
