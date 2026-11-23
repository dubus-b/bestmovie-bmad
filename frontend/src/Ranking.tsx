import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { moveFilm, ranking } from './duel'
import type { Film } from './films'
import Poster from './Poster'
import type { Session } from './session'

function Row({ id, rank, film }: { id: number; rank: number; film: Film }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: String(id),
  })
  return (
    <li
      ref={setNodeRef}
      className={`rank-row${isDragging ? ' dragging' : ''}`}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      <span className="rank">{rank}</span>
      <div className="rank-poster">
        <Poster film={film} />
      </div>
      <span className="rank-title">
        {film.title} {film.year ? `(${film.year})` : ''}
      </span>
      <button className="handle" aria-label={`Déplacer ${film.title}`} {...attributes} {...listeners}>
        ⠿
      </button>
    </li>
  )
}

export default function Ranking({
  session,
  onChange,
  onRestart,
}: {
  session: Session
  onChange: (s: Session) => void
  onRestart: () => void
}) {
  const { films, duels, chosen } = session
  const order = session.manualOrder ?? ranking({ count: films.length, duels })
  const partial = duels.length < chosen
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return
    const ids = order.map(String)
    const next = moveFilm(order, ids.indexOf(String(active.id)), ids.indexOf(String(over.id)))
    onChange({ ...session, manualOrder: next, moves: [...session.moves, order] })
  }

  function undoMove() {
    const moves = session.moves
    if (moves.length === 0) return
    const previous = moves[moves.length - 1]
    const rest = moves.slice(0, -1)
    onChange({ ...session, manualOrder: previous, moves: rest })
  }

  return (
    <section>
      <h2>{partial ? 'Classement partiel' : 'Classement complet'}</h2>
      {partial && (
        <p>
          Classement construit avec {duels.length} duel{duels.length > 1 ? 's' : ''} sur {chosen} prévus.
        </p>
      )}
      <button onClick={undoMove} disabled={session.moves.length === 0}>
        Annuler le dernier déplacement
      </button>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={order.map(String)} strategy={verticalListSortingStrategy}>
          <ol className="ranking">
            {order.map((id, i) => (
              <Row key={id} id={id} rank={i + 1} film={films[id]} />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
      {duels.length > 0 && session.manualOrder === null && (
        <button onClick={() => onChange({ ...session, duels: duels.slice(0, -1), phase: 'duels', moves: [] })}>
          Annuler le dernier choix de duel
        </button>
      )}
      <button onClick={onRestart}>Recommencer</button>
    </section>
  )
}
