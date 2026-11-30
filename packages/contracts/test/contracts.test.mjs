import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import Ajv2020 from 'ajv/dist/2020.js'
import addFormats from 'ajv-formats'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const schema = JSON.parse(await readFile(join(root, 'schema', 'protocol.schema.json'), 'utf8'))
const ajv = new Ajv2020({ allErrors: true, strict: true })
addFormats(ajv)
const validate = ajv.compile(schema)

async function fixtures(kind) {
  const folder = join(root, 'fixtures', kind)
  return Promise.all((await readdir(folder)).map(async (name) => ({
    name,
    value: JSON.parse(await readFile(join(folder, name), 'utf8')),
  })))
}

test('canonical valid fixtures satisfy protocol schema', async () => {
  for (const fixture of await fixtures('valid')) {
    assert.equal(validate(fixture.value), true, `${fixture.name}: ${ajv.errorsText(validate.errors)}`)
  }
})

test('unsafe or ambiguous fixtures are rejected', async () => {
  for (const fixture of await fixtures('invalid')) {
    assert.equal(validate(fixture.value), false, `${fixture.name} unexpectedly passed`)
  }
})
