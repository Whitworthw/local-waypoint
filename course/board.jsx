import { Bar } from './shared'
import { Columns3, RotateCcw } from 'lucide-react'

export function SprintBoard({ lesson, moves, update }) {
  const { columns, cards, capacity, board = 'Checkout team' } = lesson
  const points = cards.reduce((n, c, i) => n + (moves[i] === 1 ? c.points || 0 : 0), 0)
  const counts = columns.map((_, n) => moves.filter((x) => x === n).length)
  return (
    <div className="sprintBoard">
      <div className="boardHeading row between">
        <strong className="row">
          <Columns3 size={16} /> {board}
        </strong>
        <button className="row subtle" type="button" onClick={() => update(cards.map(() => 0))}>
          <RotateCcw size={14} />
          Reset board
        </button>
      </div>
      <div className="boardStats" role="status" aria-live="polite">
        {capacity ? (
          <div className={points > capacity ? 'over' : ''}>
            <div className="row between">
              <span>Sprint forecast</span>
              <strong>
                {points} / {capacity} points
              </strong>
            </div>
            <Bar max={capacity} value={Math.min(capacity, points)} />
            {points > capacity && <small>Over capacity by {points - capacity}. Move a ticket back.</small>}
          </div>
        ) : (
          <div className="boardCounts">
            {columns.map((x, i) => (
              <span key={x}>
                {x} <b>{counts[i]}</b>
              </span>
            ))}
          </div>
        )}
      </div>
      {cards.map((card, i) => (
        <label className="sprintCard" key={card.id}>
          <span>
            <strong>{card.id}</strong>
            {card.points ? <small> · {card.points} pts</small> : null}
            <span>{card.title}</span>
          </span>
          <select
            value={moves[i]}
            aria-label={'Move ' + card.id}
            onChange={(e) => update(moves.map((x, j) => (i === j ? Number(e.target.value) : x)))}
          >
            {columns.map((col, n) => (
              <option key={col} value={n}>
                {col}
              </option>
            ))}
          </select>
        </label>
      ))}
    </div>
  )
}
