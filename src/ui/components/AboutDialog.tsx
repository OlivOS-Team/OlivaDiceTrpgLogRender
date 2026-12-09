import { useEffect } from 'react'
import packageJson from '../../../package.json'
import logoUrl from '../../assets/logo.png'

interface AboutDialogProps {
  open: boolean
  onClose: () => void
}

export function AboutDialog({ open, onClose }: AboutDialogProps) {
  useEffect(() => {
    if (!open) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="about-overlay" onClick={onClose}>
      <div
        className="about-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="about-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="about-header">
          <img className="about-logo" src={logoUrl} alt="" />
          <div>
            <h2 id="about-title">关于 青果跑团记录着色器</h2>
            <p className="about-tagline">OlivaDice 生态 / 青果核心</p>
          </div>
        </header>

        <div className="about-body">
          <p className="about-product">OlivaDice 生态的 TRPG 日志渲染工具</p>
          <p className="about-version">版本 {packageJson.version}</p>

          <section>
            <h3>归属</h3>
            <p>
              本项目由 OlivOS-Team 维护，是独立的 OlivaDice 生态工具，与 OlivaDice
              本体分开构建和发布。本项目不修改 OlivaDice 源码。OlivaDice、OlivOS
              名称、图标及相关品牌归 OlivOS 项目及其贡献者所有。
            </p>
          </section>

          <section>
            <h3>许可证</h3>
            <p>本项目基于 GNU Affero General Public License v3.0（AGPL-3.0）发布。</p>
          </section>

          <p className="about-link-line">
            <a
              href="https://github.com/OlivOS-Team/OlivaDiceTrpgLogRender"
              target="_blank"
              rel="noreferrer"
            >
              https://github.com/OlivOS-Team/OlivaDiceTrpgLogRender
            </a>
          </p>

          <blockquote className="about-quote">
            世界是属于每一个人的。要创造一个充满逻辑并尊重每一个人的世界。
            <cite>
              ——A. Бабуров, A. Гутнов, И. Лежава и др. «Новый элемент расселения: на пути к новому
              городу» . Москва: Стройиздат, A.D. 1966.
            </cite>
          </blockquote>
        </div>

        <footer className="about-footer">
          <button type="button" className="app-button" onClick={onClose} autoFocus>
            关闭
          </button>
        </footer>
      </div>
    </div>
  )
}
