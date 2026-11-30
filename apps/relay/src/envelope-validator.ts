import { createRequire } from 'node:module'
import type { ErrorObject, ValidateFunction } from 'ajv'
import protocolSchema from '@mindedge/contracts/schema' with { type: 'json' }
import type { EncryptedEnvelope } from '@mindedge/contracts'

const require = createRequire(import.meta.url)
const ajvModule = require('ajv/dist/2020.js') as { default?: AjvConstructor } | AjvConstructor
const formatsModule = require('ajv-formats') as { default?: AddFormats } | AddFormats
const Ajv2020 = ('default' in ajvModule ? ajvModule.default : ajvModule) as AjvConstructor
const addFormats = ('default' in formatsModule ? formatsModule.default : formatsModule) as AddFormats

type AjvConstructor = new (options?: Record<string, unknown>) => { compile(schema: object): ValidateFunction }
type AddFormats = (ajv: { compile(schema: object): ValidateFunction }) => unknown

export class EnvelopeValidator {
  readonly #validate: ValidateFunction

  constructor() {
    const ajv = new Ajv2020({ allErrors: true, strict: true })
    addFormats(ajv)
    this.#validate = ajv.compile(protocolSchema)
  }

  assert(value: unknown): asserts value is EncryptedEnvelope {
    if (!this.#validate(value)) {
      throw new RelayValidationError('Envelope does not satisfy protocol 1.0.', this.#validate.errors ?? [])
    }

    if ((value as EncryptedEnvelope).contract_kind !== 'encrypted_envelope') {
      throw new RelayValidationError('Relay accepts encrypted envelopes only.', [])
    }
  }
}

export class RelayValidationError extends Error {
  constructor(message: string, readonly validationErrors: ErrorObject[]) {
    super(message)
    this.name = 'RelayValidationError'
  }
}
