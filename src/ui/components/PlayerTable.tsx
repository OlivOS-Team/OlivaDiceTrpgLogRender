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
    <div className="app-card player-table-panel">
      <table className="player-table">
        <thead>
          <tr>
            <th scope="col">玩家名称</th>
            <th scope="col">玩家ID</th>
            <th scope="col">可视</th>
            <th scope="col">颜色选择</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([id, player]) => (
            <tr key={id}>
              <td>
                <input
                  className="player-name-input"
                  value={player.player}
                  aria-label={`玩家名称 ${id}`}
                  onChange={(event) => onChange(id, { player: event.target.value })}
                />
              </td>
              <td className="player-id">{id}</td>
              <td>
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
              </td>
              <td>
                <input
                  type="color"
                  className="player-color"
                  value={player.color}
                  aria-label={`玩家颜色 ${player.player}`}
                  onChange={(event) => onChange(id, { color: event.target.value })}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
