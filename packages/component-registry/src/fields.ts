type BaseField = {
  key: string
  label: string
  required?: boolean
  description?: string
}

export type StringField = BaseField & {
  type: 'string'
  defaultValue?: string
  multiline?: boolean
}
export type NumberField = BaseField & {
  type: 'number'
  min?: number
  max?: number
  defaultValue?: number
}
export type BooleanField = BaseField & { type: 'boolean'; defaultValue?: boolean }
export type EnumField = BaseField & {
  type: 'enum'
  options: readonly string[]
  defaultValue?: string
}
export type ImageField = BaseField & { type: 'image' }
export type LinkField = BaseField & { type: 'link' }
export type RichTextField = BaseField & { type: 'richtext' }
export type ArrayField = BaseField & { type: 'array'; itemSchema: BuilderField[] }

export type BuilderField =
  | StringField
  | NumberField
  | BooleanField
  | EnumField
  | ImageField
  | LinkField
  | RichTextField
  | ArrayField

export const stringField = (
  key: string,
  label: string,
  opts?: Partial<Omit<StringField, 'type' | 'key' | 'label'>>,
): StringField => ({ type: 'string', key, label, ...opts })

export const numberField = (
  key: string,
  label: string,
  opts?: Partial<Omit<NumberField, 'type' | 'key' | 'label'>>,
): NumberField => ({ type: 'number', key, label, ...opts })

export const booleanField = (key: string, label: string, defaultValue?: boolean): BooleanField => ({
  type: 'boolean',
  key,
  label,
  defaultValue,
})

export const enumField = (
  key: string,
  label: string,
  options: readonly string[],
  defaultValue?: string,
): EnumField => ({ type: 'enum', key, label, options, defaultValue })

export const imageField = (
  key: string,
  label: string,
  opts?: Partial<Omit<ImageField, 'type' | 'key' | 'label'>>,
): ImageField => ({ type: 'image', key, label, ...opts })

export const linkField = (
  key: string,
  label: string,
  opts?: Partial<Omit<LinkField, 'type' | 'key' | 'label'>>,
): LinkField => ({ type: 'link', key, label, ...opts })

export const richtextField = (
  key: string,
  label: string,
  opts?: Partial<Omit<RichTextField, 'type' | 'key' | 'label'>>,
): RichTextField => ({ type: 'richtext', key, label, ...opts })

export const arrayField = (
  key: string,
  label: string,
  itemSchema: BuilderField[],
  opts?: Partial<Omit<ArrayField, 'type' | 'key' | 'label' | 'itemSchema'>>,
): ArrayField => ({ type: 'array', key, label, itemSchema, ...opts })
