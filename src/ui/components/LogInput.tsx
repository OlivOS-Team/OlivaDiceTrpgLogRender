interface LogInputProps {
  value: string
  onChange: (value: string) => void
}

export function LogInput({ value, onChange }: LogInputProps) {
  return (
    <div className="app-card log-input-panel">
      <textarea
        id="logContent"
        className="log-textarea"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="在此粘贴跑团日志……"
        rows={10}
        spellCheck={false}
      />
    </div>
  )
}
