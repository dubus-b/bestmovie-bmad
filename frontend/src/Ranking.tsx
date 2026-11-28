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
import { useState } from 'react'
import { download, importDuration, renderImages } from './exportImages'
import { recordExport } from './metrics'
import type { Film } from './films'
import Poster from './Poster'
import Provisional from './Provisional'
import { moveFilm } from './ranking/budget'
import { gameOf, step } from './ranking/mergeSort'
import { orderForExport, provisoire, topFlopReady } from './ranking/provisional'
import { maxDuels, type Session } from './session'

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
  const { films, journal, chosen } = session
  const game = gameOf(films.length, session.seed, journal)
  const current = step(game)
  const complete = current.done
  const order = complete ? (session.manualOrder ?? [...current.ranking]) : orderForExport(game)
  const canExport = complete || topFlopReady(game)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState(false)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!complete || !over || active.id === over.id) return
    const ids = order.map(String)
    const next = moveFilm(order, ids.indexOf(String(active.id)), ids.indexOf(String(over.id)))
    onChange({ ...session, manualOrder: next, moves: [...session.moves, order] })
  }

  async function exportImages() {
    setExporting(true)
    setExportError(false)
    try {
      const { top, flop } = await renderImages(films, order)
      download(top, 'top.png')
      download(flop, 'flop.png')
      recordExport(session.id, importDuration(session.importedAt, Date.now()), films.length)
    } catch {
      setExportError(true)
    } finally {
      setExporting(false)
    }
  }

  function undoMove() {
    const moves = session.moves
    if (moves.length === 0) return
    const previous = moves[moves.length - 1]
    const rest = moves.slice(0, -1)
    onChange({ ...session, manualOrder: previous, moves: rest })
  }

  const resume = () => onChange({ ...session, phase: 'duels', chosen: maxDuels(session) })

  return (
    <section>
      <h2>{complete ? 'Classement complet' : 'Classement partiel'}</h2>
      {!complete && (
        <p>
          Classement construit avec {journal.length} duel{journal.length > 1 ? 's' : ''} sur {chosen} prévus : certains
          films n'ont qu'une fourchette de rangs.
        </p>
      )}
      <div className="actions">
        {complete ? (
          <button className="ghost" onClick={undoMove} disabled={session.moves.length === 0}>
            Annuler le dernier déplacement
          </button>
        ) : (
          <button className="primary" onClick={resume}>Reprendre les duels</button>
        )}
        <span className="spacer" />
        <button className="primary" onClick={() => void exportImages()} disabled={exporting || !canExport}>
          {exporting ? 'Export en cours…' : 'Exporter les images'}
        </button>
      </div>
      {!canExport && (
        <p role="note">
          L'export attend que le top 10 et le flop 10 soient déterminés : continue les duels pour les départager.
        </p>
      )}
      {exportError && (
        <p role="alert" className="error">
          Export impossible, réessaie.
        </p>
      )}
      {complete ? (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={order.map(String)} strategy={verticalListSortingStrategy}>
            <ol className="ranking">
              {order.map((id, i) => (
                <Row key={id} id={id} rank={i + 1} film={films[id]} />
              ))}
            </ol>
          </SortableContext>
        </DndContext>
      ) : (
        <Provisional films={films} provisoire={provisoire(game)} />
      )}
      <div className="actions">
        {complete && journal.length > 0 && session.manualOrder === null && (
          <button
            className="ghost"
            onClick={() => onChange({ ...session, journal: journal.slice(0, -1), phase: 'duels', moves: [] })}
          >
            Annuler le dernier choix de duel
          </button>
        )}
        <button className="ghost" onClick={onRestart}>Recommencer</button>
      </div>
    </section>
  )
}
