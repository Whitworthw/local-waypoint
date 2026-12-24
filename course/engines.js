// The scripts that scripts/build.cjs puts in as text. Import them from here, so each is in the app once.
export const reactRuntime = typeof RUNTIME === 'string' ? RUNTIME : ''
export const pythonEngine = typeof PY_ENGINE === 'string' ? PY_ENGINE : ''
