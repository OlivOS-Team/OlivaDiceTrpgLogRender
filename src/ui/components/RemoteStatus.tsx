import { useEffect, useState } from 'react'
import { getRemainingSeconds } from '../../remote/log-loader'

interface RemoteStatusProps {
  liveTime: number
  createTime: number
  fileName: string
}

function remainingFor(liveTime: number, createTime: number): number {
  return getRemainingSeconds(liveTime, createTime, Math.floor(Date.now() / 1000))
}

export function RemoteStatus({ liveTime, createTime, fileName }: RemoteStatusProps) {
  const [remaining, setRemaining] = useState(() => remainingFor(liveTime, createTime))

  useEffect(() => {
    if (liveTime <= 0) return

    const update = () => setRemaining(remainingFor(liveTime, createTime))
    update()
    const timer = window.setInterval(update, 1000)
    return () => window.clearInterval(timer)
  }, [liveTime, createTime])

  if (liveTime <= 0 || !Number.isFinite(remaining)) return null

  if (remaining <= 0) {
    return (
      <p className="remote-status remote-status-expired">
        《{fileName}》存放时间过长，该文件可能将在未来被清理，请及时下载和备份
      </p>
    )
  }

  const days = Math.floor(remaining / 86400)
  const hours = Math.floor((remaining / 3600) % 24)
  const minutes = Math.floor((remaining / 60) % 60)
  const seconds = Math.floor(remaining % 60)

  return (
    <p className="remote-status">
      《{fileName}》被承诺在
      <span className="remote-countdown">
        [{days}天{hours}小时{minutes}分钟{seconds}秒]
      </span>
      内不会被删除，但还是建议及时存储和备份。
    </p>
  )
}
