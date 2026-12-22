import { parse, PySyntaxError } from './python-parse.js'
export { PySyntaxError }
export function start(source) {
  parse(source)
  throw Error('Not ready yet')
}
