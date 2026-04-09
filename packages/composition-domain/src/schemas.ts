import { z } from 'zod'

export const NodeIdSchema = z.string().min(1)
export const PageIdSchema = z.string().min(1)
export const AssetIdSchema = z.string().min(1)
export const CompositionIdSchema = z.string().min(1)
export const UserIdSchema = z.string().min(1)
export const SlugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Invalid slug format')

const responsive = <S extends z.ZodTypeAny>(value: S) =>
  z.object({
    base: value.optional(),
    mobile: value.optional(),
    tablet: value.optional(),
    desktop: value.optional(),
    wide: value.optional(),
  })

const rStr = responsive(z.string())
const rBool = responsive(z.boolean())
const rNum = responsive(z.number())

export const StylePropsSchema = z
  .object({
    layout: z
      .object({
        display: rStr,
        direction: rStr,
        justify: rStr,
        align: rStr,
        wrap: rStr,
        gap: rStr,
      })
      .partial()
      .optional(),
    size: z
      .object({
        width: rStr,
        maxWidth: rStr,
        minWidth: rStr,
        height: rStr,
        minHeight: rStr,
        grow: rNum,
        shrink: rNum,
      })
      .partial()
      .optional(),
    space: z
      .object({
        paddingTop: rStr,
        paddingRight: rStr,
        paddingBottom: rStr,
        paddingLeft: rStr,
        marginTop: rStr,
        marginRight: rStr,
        marginBottom: rStr,
        marginLeft: rStr,
      })
      .partial()
      .optional(),
    surface: z
      .object({
        background: rStr,
        borderColor: rStr,
        borderWidth: rStr,
        borderStyle: rStr,
        radius: rStr,
        shadow: rStr,
        opacity: rNum,
      })
      .partial()
      .optional(),
    typography: z
      .object({
        textStyle: rStr,
        textColor: rStr,
        align: rStr,
        lineClamp: rNum,
        decoration: rStr,
      })
      .partial()
      .optional(),
    grid: z
      .object({
        columns: rStr,
        rows: rStr,
        columnGap: rStr,
        rowGap: rStr,
        autoFlow: rStr,
        placeItems: rStr,
      })
      .partial()
      .optional(),
    visibility: z
      .object({
        hidden: rBool,
        overflow: rStr,
        overflowX: rStr,
        overflowY: rStr,
      })
      .partial()
      .optional(),
  })
  .partial()

export type StyleProps = z.infer<typeof StylePropsSchema>

export type PrimitiveNode = {
  id: string
  kind: 'primitive'
  primitive: string
  content?: Record<string, unknown>
  style?: StyleProps
  children?: Node[]
}

export type CodeComponentNode = {
  id: string
  kind: 'code-component'
  componentKey: string
  props: Record<string, unknown>
  styleRegions?: Record<string, StyleProps>
  slots?: Record<string, Array<PrimitiveNode | CodeComponentNode>>
}

export type AssetReferenceNode = {
  id: string
  kind: 'asset-reference'
  assetSlug: string
  overrides?: {
    content?: Record<string, unknown>
    styleRegions?: Record<string, Partial<StyleProps>>
  }
}

export type Node = PrimitiveNode | CodeComponentNode | AssetReferenceNode

type SlotChild = PrimitiveNode | CodeComponentNode

function buildNodeSchemas(): {
  NodeSchema: z.ZodType<Node>
  BuilderASTSchema: z.ZodType<{ schemaVersion: number; rootNode: Node }>
} {
  let NodeSchemaRef!: z.ZodType<Node>

  const SlotChildSchema: z.ZodType<SlotChild> = z.lazy(() =>
    z.union([
      z.object({
        id: NodeIdSchema,
        kind: z.literal('primitive'),
        primitive: z.string(),
        content: z.record(z.unknown()).optional(),
        style: StylePropsSchema.optional(),
        children: z.array(NodeSchemaRef).optional(),
      }),
      z.object({
        id: NodeIdSchema,
        kind: z.literal('code-component'),
        componentKey: z.string(),
        props: z.record(z.unknown()),
        styleRegions: z.record(z.string(), StylePropsSchema).optional(),
        slots: z.record(z.string(), z.array(SlotChildSchema)).optional(),
      }),
    ]),
  )

  const PrimitiveNodeSchema: z.ZodType<PrimitiveNode> = z.lazy(() =>
    z.object({
      id: NodeIdSchema,
      kind: z.literal('primitive'),
      primitive: z.string(),
      content: z.record(z.unknown()).optional(),
      style: StylePropsSchema.optional(),
      children: z.array(NodeSchemaRef).optional(),
    }),
  )

  const CodeComponentNodeSchema: z.ZodType<CodeComponentNode> = z.lazy(() =>
    z.object({
      id: NodeIdSchema,
      kind: z.literal('code-component'),
      componentKey: z.string(),
      props: z.record(z.unknown()),
      styleRegions: z.record(z.string(), StylePropsSchema).optional(),
      slots: z.record(z.string(), z.array(SlotChildSchema)).optional(),
    }),
  )

  const AssetReferenceNodeSchema: z.ZodType<AssetReferenceNode> = z.lazy(() =>
    z.object({
      id: NodeIdSchema,
      kind: z.literal('asset-reference'),
      assetSlug: SlugSchema,
      overrides: z
        .object({
          content: z.record(z.unknown()).optional(),
          styleRegions: z.record(z.string(), StylePropsSchema.partial()).optional(),
        })
        .optional(),
    }),
  )

  NodeSchemaRef = z.lazy(() =>
    z.union([PrimitiveNodeSchema, CodeComponentNodeSchema, AssetReferenceNodeSchema]),
  )

  const BuilderASTSchema = z.object({
    schemaVersion: z.number().int().positive(),
    rootNode: NodeSchemaRef,
  })

  return { NodeSchema: NodeSchemaRef, BuilderASTSchema }
}

const built = buildNodeSchemas()
export const NodeSchema = built.NodeSchema
export const BuilderASTSchema = built.BuilderASTSchema
export type BuilderAST = z.infer<typeof BuilderASTSchema>
