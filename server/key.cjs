'use strict'
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const readline = require('node:readline')

function validate(value) {
  if (!/^sk-[A-Za-z0-9_-]{16,500}$/.test(value || ''))
    throw Error('Expected an OpenAI API key. Copy the full key without quotes.')
  return value
}

// Only terminal input. Keys in command arguments can appear in history and process lists.
async function promptKey() {
  const input = process.stdin
  if (!input.isTTY || !process.stdout.isTTY) throw Error('Open an interactive terminal or use --env.')
  console.log('Your OpenAI API account is billed when you send an AI question.')
  process.stdout.write('Paste your key (hidden), then press Enter. Ctrl+C cancels. ')
  const wasRaw = input.isRaw
  readline.emitKeypressEvents(input)
  input.setRawMode(true)
  input.resume()
  return new Promise((resolve, reject) => {
    let value = ''
    const end = () => {
      input.removeListener('keypress', press)
      input.setRawMode(wasRaw)
      input.pause()
      process.stdout.write('\n')
    }
    function press(str, k) {
      if (k?.ctrl && ['c', 'd'].includes(k.name)) {
        end()
        reject(Error('Cancelled.'))
        return
      }
      if (['return', 'enter'].includes(k?.name)) {
        end()
        try {
          resolve(validate(value.trim()))
        } catch (e) {
          reject(e)
        }
      } else if (k?.name === 'backspace') value = value.slice(0, -1)
      else if (k?.ctrl && k.name === 'u') value = ''
      else if (str && !k?.ctrl && !k?.meta && /^[\x20-\x7E]+$/.test(str))
        value = (value + str).slice(0, 512)
    }
    input.on('keypress', press)
  })
}

// Only opt-in persistence, outside the checkout. Never use shared or linked files.
function settings(home = os.homedir()) {
  const dir = path.join(home, '.local-waypoint')
  const file = path.join(dir, 'openai.key')
  function safe(target, directory) {
    const st = fs.lstatSync(target, { throwIfNoEntry: false })
    if (!st) return false
    if (
      st.isSymbolicLink() ||
      (directory ? !st.isDirectory() : !st.isFile() || st.nlink !== 1) ||
      (process.platform !== 'win32' && (st.uid !== process.getuid() || st.mode & 0o077))
    )
      throw Error(
        'The saved settings must be private and owned by this user. Try --setup for a session only.',
      )
    return true
  }
  return {
    load() {
      if (!safe(dir, true) || !safe(file, false)) return ''
      return validate(fs.readFileSync(file, 'utf8').trim())
    },
    save(value) {
      validate(value)
      if (!safe(dir, true)) fs.mkdirSync(dir, { mode: 0o700 })
      if (safe(file, false)) throw Error('A key already exists. Use --forget before replacing it.')
      fs.writeFileSync(file, value, { flag: 'wx', mode: 0o600 })
    },
    remove() {
      if (safe(dir, true) && safe(file, false)) fs.unlinkSync(file)
    },
  }
}
module.exports = { validate, promptKey, settings }
