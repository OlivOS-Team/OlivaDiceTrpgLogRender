import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Globe, Info, MessagesSquare, Moon, Sun } from 'lucide-react'
import { FaGithub } from 'react-icons/fa6'
import logoUrl from './assets/logo.png'
import { renderBBCode } from './domain/bbcode'
import { parseLog } from './domain/log-parser'
import type { ParseWorkerRequest, ParseWorkerResponse } from './domain/log-parser/worker-types'
import LogWorker from './domain/log-parser/worker?worker&inline'
import type { LogEntry, Player, RenderOptions, ViewEntry } from './domain/model'
import { transformEntries } from './domain/transform'
import { exportDoc } from './export/doc'
import { renderEchoRgl } from './export/echo'
import { exportTxt } from './export/txt'
import { parseRemoteHash } from './remote/hash'
import { loadRemoteLog } from './remote/log-loader'
import { AboutDialog } from './ui/components/AboutDialog'
import { CodeView } from './ui/components/CodeView'
import { ExportBar } from './ui/components/ExportBar'
import { ImageLightbox } from './ui/components/ImageLightbox'
import { LARGE_LOG_THRESHOLD, LogInput } from './ui/components/LogInput'
import { PageScrollbar } from './ui/components/PageScrollbar'
import { PlayerTable } from './ui/components/PlayerTable'
import { PreviewList } from './ui/components/PreviewList'
import { RemoteStatus } from './ui/components/RemoteStatus'
import { ViewTabs, type ViewMode } from './ui/components/ViewTabs'
import { DOC_STYLES } from './ui/docStyles'
import { buildPreviewElement } from './ui/previewDom'

const STORAGE_KEYS: Record<keyof RenderOptions, string> = {
  viewTime: 'visibility_TIME',
  viewCode: 'visibility_CODE',
  viewOB: 'visibility_OB',
  viewCommand: 'visibility_COMMAND',
  viewImage: 'visibility_IMAGE',
}

const DEFAULT_OPTIONS: RenderOptions = {
  viewTime: true,
  viewCode: false,
  viewOB: false,
  viewCommand: false,
  viewImage: false,
}

const OPTION_ITEMS: Array<{ key: keyof RenderOptions; label: string }> = [
  { key: 'viewImage', label: '在线图片' },
  { key: 'viewCode', label: '框架代码' },
  { key: 'viewOB', label: '场外发言' },
  { key: 'viewTime', label: '发言时间' },
  { key: 'viewCommand', label: '骰指令' },
]

const WORKER_THRESHOLD = 200_000

type Theme = 'light' | 'dark'

const THEME_STORAGE_KEY = 'theme'
const ECHO_VOICE_MARK_KEY = 'echo_add_voice_mark'

function readTheme(): Theme {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY)
    if (stored === 'light' || stored === 'dark') return stored
  } catch {
    // 隐私模式下 localStorage 可能不可用
  }

  return typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'
}

function readVoiceMark(): boolean {
  try {
    const stored = localStorage.getItem(ECHO_VOICE_MARK_KEY)
    return stored == null ? true : Boolean(Number(stored))
  } catch {
    return true
  }
}

interface RemoteInfo {
  fileName: string
  liveTime: number
  createTime: number
}

function readOptions(): RenderOptions {
  const read = (key: keyof RenderOptions): boolean => {
    const stored = localStorage.getItem(STORAGE_KEYS[key])
    return stored == null ? DEFAULT_OPTIONS[key] : Boolean(Number(stored))
  }

  return {
    viewTime: read('viewTime'),
    viewCode: read('viewCode'),
    viewOB: read('viewOB'),
    viewCommand: read('viewCommand'),
    viewImage: read('viewImage'),
  }
}

function confirmBrowserDownload(): boolean {
  const ua = navigator.userAgent
  if (ua.includes('QQ') || ua.includes('MicroMessenger')) {
    return window.confirm('检测到 QQ/微信内置浏览器，下载可能失败。是否继续尝试？')
  }
  return true
}

function stripHtml(content: string): string {
  const element = document.createElement('div')
  element.innerHTML = content
  return element.textContent ?? ''
}

export default function App() {
  const [rawText, setRawText] = useState('')
  const [options, setOptions] = useState<RenderOptions>(readOptions)
  const [players, setPlayers] = useState<Record<string, Player>>({})
  const [parsedEntries, setParsedEntries] = useState<LogEntry[]>([])
  const [entries, setEntries] = useState<ViewEntry[]>([])
  const [mode, setMode] = useState<ViewMode>('preview')
  const [addVoiceMark, setAddVoiceMark] = useState(readVoiceMark)
  const [logName, setLogName] = useState('跑团日志')
  const [needRedecode, setNeedRedecode] = useState(true)
  const [needsRender, setNeedsRender] = useState(false)
  const [edited, setEdited] = useState(false)
  const [immersive, setImmersive] = useState(false)
  const [progress, setProgress] = useState<string | null>(null)
  const [progressPercent, setProgressPercent] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showBackToTop, setShowBackToTop] = useState(false)
  const [theme, setTheme] = useState<Theme>(readTheme)
  const [aboutOpen, setAboutOpen] = useState(false)
  const [remote, setRemote] = useState<RemoteInfo | null>(null)
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null)
  const [layoutVersion, setLayoutVersion] = useState(0)
  const [inputEpoch, setInputEpoch] = useState(0)

  const optionsRef = useRef(options)
  const workerRef = useRef<Worker | null>(null)
  const parseRequestIdRef = useRef(0)

  useEffect(() => {
    optionsRef.current = options
  }, [options])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    const root = document.documentElement
    let hideTimer: number | undefined
    let scrollFrame = 0
    let mouseFrame = 0
    let near = false

    const showWhileScrolling = () => {
      if (scrollFrame !== 0) return
      scrollFrame = window.requestAnimationFrame(() => {
        scrollFrame = 0
        root.classList.add('is-scrolling')
        if (hideTimer !== undefined) window.clearTimeout(hideTimer)
        hideTimer = window.setTimeout(() => {
          root.classList.remove('is-scrolling')
          hideTimer = undefined
        }, 700)
      })
    }

    const handleMouseMove = (event: MouseEvent) => {
      if (mouseFrame !== 0) return
      const x = event.clientX
      mouseFrame = window.requestAnimationFrame(() => {
        mouseFrame = 0
        const next = window.innerWidth - x <= 36
        if (next === near) return
        near = next
        root.classList.toggle('is-near', next)
      })
    }

    const handleMouseLeave = () => {
      near = false
      root.classList.remove('is-near')
    }

    window.addEventListener('scroll', showWhileScrolling, { passive: true })
    window.addEventListener('mousemove', handleMouseMove, { passive: true })
    document.addEventListener('mouseleave', handleMouseLeave)

    return () => {
      window.removeEventListener('scroll', showWhileScrolling)
      window.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseleave', handleMouseLeave)
      if (scrollFrame !== 0) window.cancelAnimationFrame(scrollFrame)
      if (mouseFrame !== 0) window.cancelAnimationFrame(mouseFrame)
      if (hideTimer !== undefined) window.clearTimeout(hideTimer)
      root.classList.remove('is-scrolling', 'is-near')
    }
  }, [])

  useEffect(() => {
    if (import.meta.env.MODE === 'test') return

    let worker: Worker
    try {
      worker = new LogWorker()
    } catch {
      return
    }

    workerRef.current = worker
    return () => {
      worker.terminate()
      workerRef.current = null
    }
  }, [])

  const codeText = useMemo(
    () => (mode === 'code' ? renderBBCode(entries, players, options.viewTime) : ''),
    [mode, entries, players, options.viewTime],
  )

  const echoText = useMemo(
    () => (mode === 'rgl' ? renderEchoRgl(entries, players, addVoiceMark) : ''),
    [mode, entries, players, addVoiceMark],
  )

  const parseText = useCallback(
    (
      text: string,
      nextOptions: RenderOptions,
    ): Promise<{
      entries: LogEntry[]
      players: Record<string, Player>
      viewEntries: ViewEntry[]
    }> => {
      const worker = workerRef.current

      if (!worker || text.length < WORKER_THRESHOLD) {
        const parsed = parseLog(text)
        return Promise.resolve({
          entries: parsed.entries,
          players: parsed.players,
          viewEntries: transformEntries(parsed.entries, parsed.players, nextOptions),
        })
      }

      const id = parseRequestIdRef.current + 1
      parseRequestIdRef.current = id

      return new Promise((resolve, reject) => {
        const handleMessage = (event: MessageEvent<ParseWorkerResponse>) => {
          if (event.data.id !== id) return
          worker.removeEventListener('message', handleMessage)
          worker.removeEventListener('error', handleError)
          resolve({
            entries: event.data.entries,
            players: event.data.players,
            viewEntries: event.data.viewEntries,
          })
        }

        const handleError = (event: ErrorEvent) => {
          worker.removeEventListener('message', handleMessage)
          worker.removeEventListener('error', handleError)
          reject(event.error instanceof Error ? event.error : new Error('解析失败'))
        }

        worker.addEventListener('message', handleMessage)
        worker.addEventListener('error', handleError)

        const request: ParseWorkerRequest = { id, text, options: nextOptions }
        worker.postMessage(request)
      })
    },
    [],
  )

  const applyLog = useCallback(
    async (text: string, nextOptions: RenderOptions) => {
      const result = await parseText(text, nextOptions)
      setPlayers(result.players)
      setParsedEntries(result.entries)
      setEntries(result.viewEntries)
      setNeedRedecode(false)
      setNeedsRender(false)
      setMode('preview')
    },
    [parseText],
  )

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)

    try {
      localStorage.setItem(THEME_STORAGE_KEY, next)
    } catch {
      // 隐私模式下 localStorage 可能不可用
    }
  }

  const handleTextChange = (value: string) => {
    setRawText(value)
    setNeedRedecode(true)
    setNeedsRender(true)
  }

  const handleOptionChange = (key: keyof RenderOptions, value: boolean) => {
    setOptions((previous) => ({ ...previous, [key]: value }))
    localStorage.setItem(STORAGE_KEYS[key], String(Number(value)))
    setNeedsRender(true)
  }

  const handleVoiceMarkChange = (value: boolean) => {
    setAddVoiceMark(value)
    try {
      localStorage.setItem(ECHO_VOICE_MARK_KEY, String(Number(value)))
    } catch {
      // 隐私模式下 localStorage 可能不可用
    }
  }

  const handleLogLayoutChange = useCallback(() => {
    setLayoutVersion((value) => value + 1)
  }, [])

  const handlePlayerChange = (id: string, patch: Partial<Player>) => {
    setPlayers((previous) => ({ ...previous, [id]: { ...previous[id], ...patch } }))
    setNeedsRender(true)
  }

  const handleRender = () => {
    if (edited && !window.confirm('你可能编辑了染色文本，重新染色会丢失这些修改。是否继续？')) {
      return
    }

    setEdited(false)
    setProgress('正在进行染色计算中...')
    setProgressPercent(null)
    setError(null)

    window.setTimeout(() => {
      void (async () => {
        try {
          if (needRedecode) {
            const result = await parseText(rawText, optionsRef.current)
            setPlayers(result.players)
            setParsedEntries(result.entries)
            setEntries(result.viewEntries)
            setNeedRedecode(false)
          } else {
            setEntries(transformEntries(parsedEntries, players, optionsRef.current))
          }

          setMode('preview')
          setNeedsRender(false)
          if (rawText.length > LARGE_LOG_THRESHOLD) {
            setInputEpoch((value) => value + 1)
          }
        } catch (renderError) {
          setError(renderError instanceof Error ? renderError.message : String(renderError))
        } finally {
          setProgress(null)
          setProgressPercent(null)
        }
      })()
    }, 20)
  }

  const handleEditEntry = useCallback((index: number, content: string) => {
    setEntries((previous) =>
      previous.map((entry, entryIndex) => (entryIndex === index ? { ...entry, content } : entry)),
    )
    setEdited(true)
  }, [])

  const handleDeleteEntry = useCallback((index: number) => {
    setEntries((previous) => previous.filter((_, entryIndex) => entryIndex !== index))
    setEdited(true)
  }, [])

  const handleExportTxt = () => {
    if (!rawText || !confirmBrowserDownload()) return
    exportTxt(logName, rawText)
  }

  const handleExportDoc = async () => {
    if (entries.length === 0) {
      setError('请先完成染色')
      return
    }
    if (!confirmBrowserDownload()) return

    try {
      const element = buildPreviewElement(entries, players, options)
      const result = await exportDoc(element, logName, DOC_STYLES)
      setToast(
        result.skippedImages > 0
          ? `已导出，但 ${result.skippedImages} 张图片因跨域无法嵌入`
          : 'DOC 已导出',
      )
    } catch (exportError) {
      setError(exportError instanceof Error ? exportError.message : String(exportError))
    }
  }

  const previewText = (): string =>
    entries
      .map((entry) => {
        const player = players[entry.id]
        if (!player) return ''
        const time = options.viewTime ? `${entry.time ?? ''} ` : ''
        const content = options.viewImage ? stripHtml(entry.content) : entry.content
        return `${time}<${player.player}> ${content}`
      })
      .filter(Boolean)
      .join('\n')

  const handleCopy = async () => {
    const text = mode === 'code' ? codeText : mode === 'rgl' ? echoText : previewText()

    try {
      await navigator.clipboard.writeText(text)
      setToast('复制成功')
    } catch {
      const textarea = document.createElement('textarea')
      textarea.value = text
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      textarea.remove()
      setToast('复制成功')
    }
  }

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      const remoteRef = parseRemoteHash(window.location.hash)
      if (!remoteRef) return

      setError(null)
      setProgress('[1/2]正在搜索文件，请稍后....')
      setProgressPercent(null)

      try {
        const log = await loadRemoteLog(remoteRef.file, remoteRef.serverIndex, {
          onProgress: (message, percent) => {
            if (!cancelled) {
              setProgress(message)
              setProgressPercent(percent ?? null)
            }
          },
        })

        if (cancelled) return

        setRawText(log.text)
        setLogName(log.fileName)
        setRemote({
          fileName: log.fileName,
          liveTime: log.liveTime,
          createTime: log.createTime,
        })
        applyLog(log.text, optionsRef.current)
          .then(() => {
            if (!cancelled) {
              setProgress(null)
              setProgressPercent(null)
            }
          })
          .catch((parseError: unknown) => {
            if (!cancelled) {
              setError(parseError instanceof Error ? parseError.message : String(parseError))
              setProgress(null)
              setProgressPercent(null)
            }
          })
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : String(loadError))
          setProgress(null)
          setProgressPercent(null)
        }
      }
    }

    void load()

    const handleHashChange = () => {
      setNeedRedecode(true)
      void load()
    }

    window.addEventListener('hashchange', handleHashChange)
    return () => {
      cancelled = true
      window.removeEventListener('hashchange', handleHashChange)
    }
  }, [applyLog])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'F9') {
        event.preventDefault()
        setImmersive((value) => !value)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3000)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    let visible = false

    const handleScroll = () => {
      const next = window.scrollY > 300
      if (next === visible) return
      visible = next
      setShowBackToTop(next)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <div id="top" className={`app-shell${immersive ? ' app-immersive' : ''}`}>
      <header className="app-header">
        <nav className="app-nav" aria-label="主导航">
          <a
            className="app-nav-brand"
            href={window.location.origin + window.location.pathname}
            target="_blank"
            rel="noreferrer"
            aria-label="青果跑团记录着色器（新标签页打开）"
          >
            <img className="app-logo" src={logoUrl} alt="" />
            <h1 className="app-nav-brand-text">
              <span className="app-nav-brand-accent">青果</span>跑团记录着色器
            </h1>
          </a>
          <div className="app-nav-links">
            <a href="https://dice.trpgwiki.com/" target="_blank" rel="noreferrer" aria-label="主站">
              <Globe size={16} strokeWidth={1.8} aria-hidden="true" />
              <span className="nav-link-text">主站</span>
            </a>
            <a href="https://forum.olivos.run/" target="_blank" rel="noreferrer" aria-label="论坛">
              <MessagesSquare size={16} strokeWidth={1.8} aria-hidden="true" />
              <span className="nav-link-text">论坛</span>
            </a>
            <a
              href="https://github.com/OlivOS-Team/OlivaDiceTrpgLogRender"
              target="_blank"
              rel="noreferrer"
              aria-label="仓库"
            >
              <FaGithub size={16} aria-hidden="true" />
              <span className="nav-link-text">仓库</span>
            </a>
            <button
              type="button"
              className="theme-toggle about-toggle"
              onClick={() => setAboutOpen(true)}
              aria-label="关于本项目"
              title="关于"
            >
              <Info size={18} strokeWidth={1.8} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="theme-toggle"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? '切换到亮色模式' : '切换到暗色模式'}
              aria-pressed={theme === 'dark'}
              title={theme === 'dark' ? '亮色模式' : '暗色模式'}
            >
              {theme === 'dark' ? (
                <Sun size={18} strokeWidth={1.8} aria-hidden="true" />
              ) : (
                <Moon size={18} strokeWidth={1.8} aria-hidden="true" />
              )}
            </button>
          </div>
        </nav>
      </header>

      {!immersive && (
        <section className="app-controls" aria-label="控制区">
          {remote && (
            <RemoteStatus
              liveTime={remote.liveTime}
              createTime={remote.createTime}
              fileName={remote.fileName}
            />
          )}
          <LogInput
            key={`${remote?.fileName ?? 'local'}-${inputEpoch}`}
            value={rawText}
            onChange={handleTextChange}
            onLayoutChange={handleLogLayoutChange}
          />

          <div className="options-row" role="group" aria-label="显示选项">
            {OPTION_ITEMS.map(({ key, label }) => (
              <label key={key} className="option-chip">
                <input
                  type="checkbox"
                  checked={options[key]}
                  aria-label={label}
                  onChange={(event) => handleOptionChange(key, event.target.checked)}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>

          {error && (
            <p className="app-error" role="alert">
              {error}
            </p>
          )}

          <PlayerTable players={players} onChange={handlePlayerChange} />

          <ExportBar
            needsRender={needsRender}
            hasLog={Boolean(rawText)}
            onRender={handleRender}
            onExportTxt={handleExportTxt}
            onExportDoc={() => void handleExportDoc()}
            onCopy={() => void handleCopy()}
          />
        </section>
      )}

      <main className="app-output">
        <ViewTabs mode={mode} onModeChange={setMode} />
        {mode === 'rgl' && (
          <div className="view-submenu" role="group" aria-label="回声工坊选项">
            <label className="option-chip">
              <input
                type="checkbox"
                checked={addVoiceMark}
                aria-label="添加语音合成标记"
                onChange={(event) => handleVoiceMarkChange(event.target.checked)}
              />
              <span>添加语音合成标记</span>
            </label>
          </div>
        )}
        <div className="app-card output-panel">
          <div className={`output-view${mode === 'preview' ? '' : ' is-hidden'}`}>
            {entries.length > 0 ? (
              <PreviewList
                entries={entries}
                players={players}
                viewTime={options.viewTime}
                viewImage={options.viewImage}
                active={mode === 'preview'}
                layoutVersion={layoutVersion}
                immersive={immersive}
                onEdit={handleEditEntry}
                onDelete={handleDeleteEntry}
                onImageClick={setLightboxSrc}
              />
            ) : (
              <p className="output-placeholder">粘贴日志并点击“重新染色”后，这里会显示预览。</p>
            )}
          </div>
          {mode === 'code' && (
            <div className="output-view">
              {entries.length > 0 ? (
                <CodeView text={codeText} />
              ) : (
                <p className="output-placeholder">染色完成后，这里会显示可复制的论坛 BBCode。</p>
              )}
            </div>
          )}
          {mode === 'rgl' && (
            <div className="output-view">
              {entries.length > 0 ? (
                <CodeView text={echoText} />
              ) : (
                <p className="output-placeholder">
                  染色完成后，这里会显示可复制的回声工坊 RGL 文本。
                </p>
              )}
            </div>
          )}
        </div>
      </main>

      {progress && (
        <div className="progress-overlay" role="status" aria-live="polite">
          <div className="progress-dialog">
            <p className="progress-title">当前进程：</p>
            <p className="progress-text">
              {progress}
              {progressPercent !== null && ` ${Math.round(progressPercent)}%`}
            </p>
            <div
              className={`progress-bar${progressPercent !== null ? ' is-determinate' : ''}`}
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPercent !== null ? Math.round(progressPercent) : undefined}
            >
              <div
                className="progress-bar-fill"
                style={progressPercent !== null ? { width: `${progressPercent}%` } : undefined}
              />
            </div>
          </div>
        </div>
      )}

      {showBackToTop && (
        <button
          type="button"
          className="back-to-top"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          回到顶部
        </button>
      )}

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}

      <ImageLightbox src={lightboxSrc} onClose={() => setLightboxSrc(null)} />
      <AboutDialog open={aboutOpen} onClose={() => setAboutOpen(false)} />
      <PageScrollbar />

      <footer className="app-footer">
        <p>仑质 / OlivOS-Team Copyright ©2021-2026 olivos.run</p>
        <button type="button" className="about-link" onClick={() => setAboutOpen(true)}>
          关于
        </button>
      </footer>
    </div>
  )
}
