import type { Player } from '../../domain/model'

interface PlayerTableProps {
  players: Record<string, Player>
  onChange: (id: string, patch: Partial<Player>) => void
}

export function PlayerTable({ players, onChange }: PlayerTableProps) {
  const rows = Object.entries(players)

  if (rows.length === 0) {
    return null
  }

  return (
    <div className="app-card player-list-panel">
      <div className="player-cards">
        {rows.map(([id, player]) => (
          <div className="player-card" key={id}>
            <label className="player-field player-field-name">
              <span className="player-field-label">玩家名称</span>
              <input
                className="player-name-input"
                value={player.player}
                aria-label={`玩家名称 ${id}`}
                onChange={(event) => onChange(id, { player: event.target.value })}
              />
            </label>

            <div className="player-field player-field-id">
              <span className="player-field-label">玩家ID</span>
              <span className="player-id">{id}</span>
            </div>

            <div className="player-field player-field-visibility">
              <span className="player-field-label">可视</span>
              <label className="switch">
                <input
                  type="checkbox"
                  className="switch-input"
                  checked={player.visibility}
                  aria-label={`显示玩家 ${player.player}`}
                  onChange={(event) => onChange(id, { visibility: event.target.checked })}
                />
                <span className="switch-track" aria-hidden="true">
                  <span className="switch-thumb" />
                </span>
              </label>
            </div>

            <div className="player-field player-field-color">
              <span className="player-field-label">颜色选择</span>
              <label className="player-color-control">
                <input
                  type="color"
                  className="player-color-input"
                  value={player.color}
                  aria-label={`玩家颜色 ${player.player}`}
                  onChange={(event) => onChange(id, { color: event.target.value })}
                />
                <span
                  className="player-color-swatch"
                  style={{ background: player.color }}
                  aria-hidden="true"
                />
                <span className="player-color-value">{player.color.toUpperCase()}</span>
              </label>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
