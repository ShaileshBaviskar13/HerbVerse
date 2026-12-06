import type { Schema } from 'mongoose'

export function configureSafeJson(schema: Schema): void {
  schema.set('toJSON', {
    transform: (_document, value) => {
      if (value._id !== undefined && value._id !== null) {
        value.id = value._id.toString()
        Reflect.deleteProperty(value, '_id')
      }
      Reflect.deleteProperty(value, '__v')
      Reflect.deleteProperty(value, 'passwordHash')
      Reflect.deleteProperty(value, 'tokenHash')
      if (Array.isArray(value.options)) {
        for (const option of value.options as Record<string, unknown>[]) {
          if (option._id !== undefined) {
            option.id = String(option._id)
            Reflect.deleteProperty(option, '_id')
          }
          Reflect.deleteProperty(option, 'isCorrect')
        }
      }
      return value
    },
  })
}
