import { declareBuilderComponent, stringField } from '@repo/component-registry'
import type { ReactNode } from 'react'

export function DemoBanner(props: { title: string; content?: ReactNode }): ReactNode {
  return (
    <section data-code-component="demo-banner">
      <h2>{props.title}</h2>
      <div data-slot="content">{props.content}</div>
    </section>
  )
}

declareBuilderComponent(DemoBanner, {
  key: 'demo-banner',
  label: 'Demo Banner',
  category: 'Marketing',
  runtime: 'server',
  propsSchema: [stringField('title', 'Title', { required: true })],
  slots: [
    {
      key: 'content',
      label: 'Content',
      allowedChildKinds: ['primitive', 'code-component'],
    },
  ],
  variants: [{ key: 'default', label: 'Default' }],
})
