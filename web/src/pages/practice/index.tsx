import { useState } from 'react'
import { useStoreValue } from '../../store/StoreProvider'
import PracticeLayout from './_layout'
import { CubeStage } from './CubeStage'
import { ChallengePanel } from './ChallengePanel'
import { FormulaPanel } from './FormulaPanel'
import { HistoryPanel } from './HistoryPanel'
import { MovePanel } from './MovePanel'

export default function Workspace() {
  const mode = useStoreValue('mode')
  const puzzle = useStoreValue('puzzle')
  const [expanded, setExpanded] = useState(false)
  return <PracticeLayout expanded={expanded}>
    <CubeStage expanded={expanded} onExpand={setExpanded} />
    <div className="contents" hidden={expanded}>
      <HistoryPanel />
      <div className="tools" key={puzzle.meta.id} hidden={mode === 'challenge'}>
        <MovePanel />
        <FormulaPanel />
      </div>
      {mode === 'challenge' && <ChallengePanel />}
    </div>
  </PracticeLayout>
}
