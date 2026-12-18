export type TrainingEnemyKind = 'alien' | 'zombie'
// variant: an alien of that variation of the Catálogo (a card dragged onto the Pátio); none: a random species' base
export type TrainingSpawnRequest = { kind: TrainingEnemyKind; x: number; y: number; variant?: string }
