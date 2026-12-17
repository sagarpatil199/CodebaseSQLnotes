// Every ```diagram block must use one of these names. Add the name here and register the
// component in src/components/diagrams/registry.tsx when you create a new visual.
export const DIAGRAM_NAMES = [
  'db-architecture',
  'query-order',
  'join-visualizer',
  'join-venn',
  'set-operators',
  'group-by',
  'null-logic',
  'window-frame',
  'transaction-flow',
  'er-diagram',
  'normalization',
  'index-search',
] as const
export type DiagramName = (typeof DIAGRAM_NAMES)[number]
