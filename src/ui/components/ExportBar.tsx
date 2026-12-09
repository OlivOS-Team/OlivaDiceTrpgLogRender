interface ExportBarProps {
  needsRender: boolean
  hasLog: boolean
  onRender: () => void
  onExportTxt: () => void
  onExportDoc: () => void
  onCopy: () => void
}

export function ExportBar({
  needsRender,
  hasLog,
  onRender,
  onExportTxt,
  onExportDoc,
  onCopy,
}: ExportBarProps) {
  return (
    <div className="export-bar">
      <button
        type="button"
        className={`app-button app-button-primary${needsRender ? ' is-pulsing' : ''}`}
        onClick={onRender}
        disabled={!hasLog}
      >
        重新染色
      </button>
      <button type="button" className="app-button" onClick={onExportTxt} disabled={!hasLog}>
        下载原始文件
      </button>
      <button type="button" className="app-button" onClick={onExportDoc} disabled={!hasLog}>
        下载 DOC
      </button>
      <button type="button" className="app-button" onClick={onCopy} disabled={!hasLog}>
        复制结果
      </button>
    </div>
  )
}
