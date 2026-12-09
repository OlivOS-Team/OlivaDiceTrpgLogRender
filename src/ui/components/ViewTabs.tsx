export type ViewMode = 'preview' | 'code'

interface ViewTabsProps {
  mode: ViewMode
  onModeChange: (mode: ViewMode) => void
}

export function ViewTabs({ mode, onModeChange }: ViewTabsProps) {
  return (
    <div className="view-tabs" role="tablist" aria-label="输出视图">
      <button
        type="button"
        role="tab"
        aria-selected={mode === 'preview'}
        className={`view-tab${mode === 'preview' ? ' is-active' : ''}`}
        onClick={() => onModeChange('preview')}
      >
        预览染色
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={mode === 'code'}
        className={`view-tab${mode === 'code' ? ' is-active' : ''}`}
        onClick={() => onModeChange('code')}
      >
        论坛代码
      </button>
    </div>
  )
}
