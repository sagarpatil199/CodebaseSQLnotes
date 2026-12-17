import { lazy, type ComponentType } from 'react'
import type { DiagramName } from '../../content/diagram-names'

// Each visual is code-split and loaded only on the topic that uses it.
export const DIAGRAMS: Record<DiagramName | string, ComponentType<Record<string, unknown>>> = {
  'db-architecture': lazy(() => import('./DbArchitecture')),
  'query-order': lazy(() => import('./QueryOrder')),
  'join-visualizer': lazy(() => import('./JoinVisualizer')),
  'join-venn': lazy(() => import('./JoinVenn')),
  'set-operators': lazy(() => import('./SetOperators')),
  'group-by': lazy(() => import('./GroupBy')),
  'null-logic': lazy(() => import('./NullLogic')),
  'window-frame': lazy(() => import('./WindowFrame')),
  'transaction-flow': lazy(() => import('./TransactionFlow')),
  'er-diagram': lazy(() => import('./ErDiagram')),
  normalization: lazy(() => import('./Normalization')),
  'index-search': lazy(() => import('./IndexSearch')),
} as Record<string, ComponentType<Record<string, unknown>>>
