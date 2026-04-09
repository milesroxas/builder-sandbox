import type { PrimitiveRenderProps } from './primitive-definition'

const baseProps = (p: PrimitiveRenderProps) => ({
  className: p.className,
  style: p.inlineStyle,
  'data-node-id': p['data-node-id'],
})

export const PageView = (p: PrimitiveRenderProps) => (
  <div {...baseProps(p)} data-primitive="page">
    {p.children}
  </div>
)

export const SectionView = (p: PrimitiveRenderProps) => (
  <section {...baseProps(p)} data-primitive="section">
    {p.children}
  </section>
)

export const ContainerView = (p: PrimitiveRenderProps) => (
  <div {...baseProps(p)} data-primitive="container">
    {p.children}
  </div>
)

export const BoxView = (p: PrimitiveRenderProps) => (
  <div {...baseProps(p)} data-primitive="box">
    {p.children}
  </div>
)

export const StackView = (p: PrimitiveRenderProps) => (
  <div {...baseProps(p)} data-primitive="stack">
    {p.children}
  </div>
)

export const InlineView = (p: PrimitiveRenderProps) => (
  <span {...baseProps(p)} data-primitive="inline">
    {p.children}
  </span>
)

export const GridView = (p: PrimitiveRenderProps) => (
  <div {...baseProps(p)} data-primitive="grid">
    {p.children}
  </div>
)

export const ColumnsView = (p: PrimitiveRenderProps) => (
  <div {...baseProps(p)} data-primitive="columns">
    {p.children}
  </div>
)

export const SpacerView = (p: PrimitiveRenderProps) => (
  <div {...baseProps(p)} data-primitive="spacer" />
)

export const DividerView = (p: PrimitiveRenderProps) => (
  <hr {...baseProps(p)} data-primitive="divider" />
)

export const HeadingView = (p: PrimitiveRenderProps) => {
  const level = Math.min(6, Math.max(1, Number(p.content.level ?? 2))) as 1 | 2 | 3 | 4 | 5 | 6
  const Tag = `h${level}` as const
  return (
    <Tag {...baseProps(p)} data-primitive="heading">
      {String(p.content.text ?? '')}
    </Tag>
  )
}

export const TextView = (p: PrimitiveRenderProps) => (
  <p {...baseProps(p)} data-primitive="text">
    {String(p.content.text ?? '')}
  </p>
)

export const RichTextView = (p: PrimitiveRenderProps) => (
  <div {...baseProps(p)} data-primitive="rich-text">
    {String(p.content.html ?? '')}
  </div>
)

export const ImageView = (p: PrimitiveRenderProps) => (
  <img
    {...baseProps(p)}
    data-primitive="image"
    alt={String(p.content.alt ?? '')}
    src={String(p.content.src ?? '')}
  />
)

export const LinkView = (p: PrimitiveRenderProps) => (
  <a {...baseProps(p)} data-primitive="link" href={String(p.content.href ?? '#')}>
    {p.children}
  </a>
)

export const ButtonView = (p: PrimitiveRenderProps) => (
  <button type="button" {...baseProps(p)} data-primitive="button">
    {String(p.content.label ?? 'Button')}
  </button>
)

export const IconView = (p: PrimitiveRenderProps) => (
  <span {...baseProps(p)} data-primitive="icon" aria-hidden>
    {String(p.content.symbol ?? '•')}
  </span>
)

export const BadgeView = (p: PrimitiveRenderProps) => (
  <span {...baseProps(p)} data-primitive="badge">
    {String(p.content.label ?? '')}
  </span>
)

export const SurfaceView = (p: PrimitiveRenderProps) => (
  <div {...baseProps(p)} data-primitive="surface">
    {p.children}
  </div>
)

export const SlotView = (p: PrimitiveRenderProps) => (
  <div {...baseProps(p)} data-primitive="slot">
    {p.children}
  </div>
)

export const AccordionView = (p: PrimitiveRenderProps) => (
  <div {...baseProps(p)} data-primitive="accordion">
    {p.children}
  </div>
)

export const TabsView = (p: PrimitiveRenderProps) => (
  <div {...baseProps(p)} data-primitive="tabs">
    {p.children}
  </div>
)

export const ListView = (p: PrimitiveRenderProps) => (
  <ul {...baseProps(p)} data-primitive="list">
    {p.children}
  </ul>
)

export const FormFieldView = (p: PrimitiveRenderProps) => (
  <label {...baseProps(p)} data-primitive="form-field">
    <span>{String(p.content.label ?? '')}</span>
    <input type="text" name={String(p.content.name ?? '')} />
  </label>
)
