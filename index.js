/**
 * Session cost view — Host half.
 *
 * Registers the client-visible `sessionCostUsage` projection: a pure fold over
 * durable usage events that keeps per-Turn route and token buckets, split by
 * DeepSeek peak/off-peak billing period. The browser half applies the official
 * CNY per-million-token price table and renders the view.
 *
 * The fold does not read credentials or call the network. It only derives
 * estimates from the Session log, so its value is reconstructable after reload,
 * fork, and resume.
 */

export const name = 'session-cost-view'
export const inject = ['sessionProjections']

const PROJECTION_KEY = 'sessionCostUsage'
const PERIOD_PEAK = 'peak'
const PERIOD_OFF_PEAK = 'offPeak'
const PERIODS = new Set([PERIOD_PEAK, PERIOD_OFF_PEAK])
const COUNT_KEYS = ['inputTokens', 'outputTokens', 'cacheReadTokens', 'cacheWriteTokens']
const PROMPT_LIMIT = 300

/**
 * Official DeepSeek billing hours: Beijing time, Monday through Friday,
 * 09:00–12:00 and 14:00–18:00. Chinese public holidays are not inferred here;
 * the view labels these figures as estimates.
 */
const SHANGHAI_CLOCK = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Shanghai',
  weekday: 'short',
  hour: '2-digit',
  hourCycle: 'h23',
})

/** @param {number} time Unix epoch milliseconds. @returns {'peak' | 'offPeak'} */
export function billingPeriodAt(time) {
  if (!Number.isFinite(time)) return PERIOD_OFF_PEAK
  const parts = SHANGHAI_CLOCK.formatToParts(new Date(time))
  const weekday = parts.find(part => part.type === 'weekday')?.value ?? ''
  const hour = Number(parts.find(part => part.type === 'hour')?.value ?? '0')
  const workday = weekday !== 'Sat' && weekday !== 'Sun'
  const peakHours = (hour >= 9 && hour < 12) || (hour >= 14 && hour < 18)
  return workday && peakHours ? PERIOD_PEAK : PERIOD_OFF_PEAK
}

/** Local calendar date key for a settlement event; the client uses the same local timezone. */
function dateKeyOf(time) {
  const date = new Date(time)
  const year = String(date.getFullYear())
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const isCount = value => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
const isTurnNumber = value => isCount(value)

function bucketsFromUsage(usage) {
  if (usage === null || typeof usage !== 'object') return null
  const inputTokens = usage.inputTokens
  const outputTokens = usage.outputTokens
  const cacheReadTokens = usage.cacheReadTokens ?? 0
  const cacheWriteTokens = usage.cacheWriteTokens ?? 0
  if (!isCount(inputTokens) || !isCount(outputTokens)
    || !isCount(cacheReadTokens) || !isCount(cacheWriteTokens)) return null
  return { inputTokens, outputTokens, cacheReadTokens, cacheWriteTokens }
}

function addBuckets(left, right) {
  return {
    inputTokens: left.inputTokens + right.inputTokens,
    outputTokens: left.outputTokens + right.outputTokens,
    cacheReadTokens: left.cacheReadTokens + right.cacheReadTokens,
    cacheWriteTokens: left.cacheWriteTokens + right.cacheWriteTokens,
  }
}

function subtractBuckets(left, right) {
  return {
    inputTokens: Math.max(0, left.inputTokens - right.inputTokens),
    outputTokens: Math.max(0, left.outputTokens - right.outputTokens),
    cacheReadTokens: Math.max(0, left.cacheReadTokens - right.cacheReadTokens),
    cacheWriteTokens: Math.max(0, left.cacheWriteTokens - right.cacheWriteTokens),
  }
}

function isZeroBuckets(buckets) {
  return COUNT_KEYS.every(key => buckets[key] === 0)
}

function entryKey(provider, model, period) {
  return `${provider}\u0000${model}\u0000${period}`
}

function addUsageEntry(entries, entry) {
  const key = entryKey(entry.provider, entry.model, entry.period)
  const index = entries.findIndex(candidate =>
    entryKey(candidate.provider, candidate.model, candidate.period) === key)
  if (index === -1) {
    return isZeroBuckets(entry) ? entries : [...entries, entry]
  }
  const sum = addBuckets(entries[index], entry)
  if (isZeroBuckets(sum)) return entries.filter((_, position) => position !== index)
  const next = entries.slice()
  next[index] = { ...entries[index], ...sum }
  return next
}

/** Append a session-level entry that keeps its own event time for period totals. */
function appendTimedUsageEntry(entries, entry) {
  return isZeroBuckets(entry) ? entries : [...entries, entry]
}

function subtractUsageEntry(entries, previous) {
  const key = entryKey(previous.provider, previous.model, previous.period)
  const index = entries.findIndex(candidate =>
    entryKey(candidate.provider, candidate.model, candidate.period) === key)
  if (index === -1) return entries
  const difference = subtractBuckets(entries[index], previous.buckets)
  if (isZeroBuckets(difference)) return entries.filter((_, position) => position !== index)
  const next = entries.slice()
  next[index] = { ...entries[index], ...difference }
  return next
}

function addDailyUsage(daily, day, entry) {
  const current = Array.isArray(daily[day]) ? daily[day] : []
  const next = addUsageEntry(current, entry)
  return next === current ? daily : { ...daily, [day]: next }
}

function subtractDailyUsage(daily, day, previous) {
  const current = Array.isArray(daily[day]) ? daily[day] : []
  const next = subtractUsageEntry(current, previous)
  if (next === current) return daily
  if (next.length === 0) {
    const nextDaily = { ...daily }
    delete nextDaily[day]
    return nextDaily
  }
  return { ...daily, [day]: next }
}

function streamUsage(stream) {
  if (!Array.isArray(stream)) return undefined
  let found
  for (const record of stream) {
    if (record !== null && typeof record === 'object'
      && record.type === 'chunk' && record.chunk !== null && typeof record.chunk === 'object'
      && record.chunk.type === 'usage') {
      found = record.chunk.usage
    }
  }
  return found
}

function usageOfEvent(event) {
  if (event.type === 'assistant/message' && event.data.usage !== undefined) {
    return event.data.usage
  }
  return streamUsage(event.data.stream)
}

function routeOfEvent(event) {
  let provider
  let model
  if (event.type === 'assistant/message') {
    provider = event.data.message?.source?.provider
    model = event.data.message?.source?.model
  } else if (event.type === 'request/header') {
    provider = event.data.header?.config?.provider
    model = event.data.header?.config?.model
  } else {
    return null
  }
  const knownProvider = typeof provider === 'string' ? provider : ''
  const knownModel = typeof model === 'string' ? model : ''
  if (knownProvider === '' && knownModel === '') return null
  return { provider: knownProvider, model: knownModel }
}

function promptText(message) {
  const content = message?.content
  if (!Array.isArray(content)) return ''
  const parts = []
  for (const block of content) {
    if (typeof block === 'string') parts.push(block)
    else if (block !== null && typeof block === 'object'
      && block.type === 'text' && typeof block.text === 'string') {
      parts.push(block.text)
    }
  }
  const text = parts.join(' ').replace(/\s+/g, ' ').trim()
  return text.length > PROMPT_LIMIT ? `${text.slice(0, PROMPT_LIMIT - 1)}…` : text
}

function createTurn(turn, startTime) {
  return {
    turn,
    startTime: Number.isFinite(startTime) ? startTime : null,
    endTime: null,
    ended: false,
    prompt: '',
    provider: '',
    model: '',
    usage: [],
    lastStep: null,
  }
}

function findTurnIndex(state, turn) {
  return state.turns.findIndex(candidate => candidate.turn === turn)
}

function replaceTurn(state, index, turn) {
  if (index === -1) return { ...state, turns: [...state.turns, turn] }
  const turns = state.turns.slice()
  turns[index] = turn
  return { ...state, turns }
}

function onTurnStart(state, event) {
  const turn = event.data.turn
  if (!isTurnNumber(turn)) return state
  const index = findTurnIndex(state, turn)
  if (index === -1) {
    return {
      ...state,
      currentTurn: turn,
      turns: [...state.turns, createTurn(turn, event.time)],
    }
  }
  const current = state.turns[index]
  let turns = state.turns
  if (current.startTime === null) {
    turns = state.turns.slice()
    turns[index] = { ...current, startTime: event.time }
  }
  if (state.currentTurn === turn && turns === state.turns) return state
  return { ...state, currentTurn: turn, turns }
}

function onTurnEnd(state, event) {
  const turn = event.data.turn
  if (!isTurnNumber(turn)) return state
  const index = findTurnIndex(state, turn)
  if (index === -1) {
    const created = { ...createTurn(turn, null), ended: true, endTime: event.time }
    return {
      ...state,
      currentTurn: state.currentTurn === null ? turn : state.currentTurn,
      turns: [...state.turns, created],
    }
  }
  const current = state.turns[index]
  if (current.ended && current.endTime === event.time) return state
  return replaceTurn(state, index, { ...current, ended: true, endTime: event.time })
}

function onUserMessage(state, event) {
  if (state.currentTurn === null) return state
  if (event.data?.source?.kind !== 'user') return state
  const index = findTurnIndex(state, state.currentTurn)
  if (index === -1) return state
  const current = state.turns[index]
  if (current.prompt !== '') return state
  const text = promptText(event.data)
  if (text === '') return state
  return replaceTurn(state, index, { ...current, prompt: text })
}

function onRequestHeader(state, event) {
  if (state.currentTurn === null) return state
  const route = routeOfEvent(event)
  if (route === null) return state
  const index = findTurnIndex(state, state.currentTurn)
  if (index === -1) return state
  const current = state.turns[index]
  const provider = route.provider === '' ? current.provider : route.provider
  const model = route.model === '' ? current.model : route.model
  if (provider === current.provider && model === current.model) return state
  return replaceTurn(state, index, { ...current, provider, model })
}

function onAssistantSettlement(state, event) {
  const turnNumber = event.data.turn
  if (!isTurnNumber(turnNumber)) return state
  const route = routeOfEvent(event)
  const rawUsage = usageOfEvent(event)
  const buckets = rawUsage === undefined ? null : bucketsFromUsage(rawUsage)
  const step = event.data.step
  const usable = buckets !== null && isTurnNumber(step)
  if (route === null && !usable) return state

  const index = findTurnIndex(state, turnNumber)
  const current = index === -1 ? createTurn(turnNumber, event.time) : state.turns[index]
  let next = current

  if (route !== null) {
    const provider = route.provider === '' ? current.provider : route.provider
    const model = route.model === '' ? current.model : route.model
    if (provider !== current.provider || model !== current.model) {
      next = { ...next, provider, model }
    }
  }

  let daily = state.daily
  if (usable) {
    const period = billingPeriodAt(event.time)
    const day = dateKeyOf(event.time)
    const provider = next.provider
    const model = next.model
    const previous = next.lastStep !== null && next.lastStep.step === step
      ? next.lastStep
      : null
    let usage = next.usage
    if (previous !== null) {
      usage = subtractUsageEntry(usage, previous)
      daily = subtractDailyUsage(daily, previous.day, previous)
    }
    const entry = { provider, model, period, ...buckets }
    usage = addUsageEntry(usage, entry)
    daily = addDailyUsage(daily, day, entry)
    next = {
      ...next,
      usage,
      lastStep: { step, day, provider, model, period, buckets },
    }
  }

  if (next === current && index !== -1) return state
  const updated = replaceTurn(state, index, next)
  const withDaily = daily === state.daily ? updated : { ...updated, daily }
  return state.currentTurn === null ? { ...withDaily, currentTurn: turnNumber } : withDaily
}

function onRetryStarted(state, event) {
  const turnNumber = event.data.turn
  const step = event.data.step
  if (!isTurnNumber(turnNumber) || !isTurnNumber(step)) return state
  const index = findTurnIndex(state, turnNumber)
  if (index === -1) return state
  const current = state.turns[index]
  if (current.lastStep === null || current.lastStep.step !== step) return state
  return replaceTurn(state, index, { ...current, lastStep: null })
}

function onCompactionStart(state, event) {
  const compactionId = event.data.compactionId
  const turn = event.data.turn
  if (typeof compactionId !== 'string' || compactionId === '') return state
  if (turn !== null && !isTurnNumber(turn)) return state
  if (Object.hasOwn(state.compactions, compactionId) && state.compactions[compactionId] === turn) {
    return state
  }
  return {
    ...state,
    compactions: { ...state.compactions, [compactionId]: turn },
  }
}

/**
 * Summarization calls are billable even though they never settle as an
 * assistant message. A numbered compaction is attributed to its open Turn; a
 * standalone manual compaction between Turns is kept in session-level usage.
 */
function onCompactionSummary(state, event) {
  const compactionId = event.data.compactionId
  const provider = event.data.provider
  const model = event.data.model
  if (typeof compactionId !== 'string' || compactionId === ''
    || typeof provider !== 'string' || typeof model !== 'string') return state
  const buckets = event.data.usage === undefined
    ? null
    : bucketsFromUsage(event.data.usage)
  if (buckets === null) return state

  const period = billingPeriodAt(event.time)
  const day = dateKeyOf(event.time)
  const entry = { provider, model, period, ...buckets }
  const daily = addDailyUsage(state.daily, day, entry)
  const turnNumber = Object.hasOwn(state.compactions, compactionId)
    ? state.compactions[compactionId]
    : null

  if (turnNumber === null) {
    const otherUsage = appendTimedUsageEntry(state.otherUsage, { time: event.time, ...entry })
    if (otherUsage === state.otherUsage && daily === state.daily) return state
    return { ...state, otherUsage, daily }
  }

  const index = findTurnIndex(state, turnNumber)
  const current = index === -1 ? createTurn(turnNumber, null) : state.turns[index]
  const usage = addUsageEntry(current.usage, entry)
  if (usage === current.usage && daily === state.daily) return state
  const updated = replaceTurn(state, index, { ...current, usage })
  return daily === state.daily ? updated : { ...updated, daily }
}

function onCompactionEnd(state, event) {
  const compactionId = event.data.compactionId
  if (typeof compactionId !== 'string' || compactionId === ''
    || !Object.hasOwn(state.compactions, compactionId)) return state
  const compactions = { ...state.compactions }
  delete compactions[compactionId]
  return { ...state, compactions }
}

/**
 * Pure projection transition.
 * @param {object} state current projection state.
 * @param {object} event committed Session event.
 * @returns {object} the next state, or the same reference when unrelated.
 */
function applyTransition(state, event) {
  // Forked logs carry the ancestor prefix for replay, but those requests were
  // billed to the ancestor. Count only usage after the child's inherited cut.
  if (event.seq < state.skipBefore) return state
  switch (event.type) {
    case 'turn/start':
      return onTurnStart(state, event)
    case 'turn/end':
      return onTurnEnd(state, event)
    case 'user/message':
      return onUserMessage(state, event)
    case 'request/header':
      return onRequestHeader(state, event)
    case 'assistant/message':
    case 'assistant/attempt':
      return onAssistantSettlement(state, event)
    case 'llm/retry-started':
      return onRetryStarted(state, event)
    case 'compaction/start':
      return onCompactionStart(state, event)
    case 'compaction/summary':
      return onCompactionSummary(state, event)
    case 'compaction/end':
      return onCompactionEnd(state, event)
    default:
      return state
  }
}

function toView(state) {
  return {
    turns: state.turns
      .slice()
      .sort((left, right) => left.turn - right.turn)
      .map(turn => ({
        turn: turn.turn,
        startTime: turn.startTime,
        endTime: turn.endTime,
        ended: turn.ended,
        prompt: turn.prompt,
        provider: turn.provider,
        model: turn.model,
        usage: turn.usage.map(entry => ({ ...entry })),
      })),
    otherUsage: state.otherUsage.map(entry => ({ ...entry })),
    daily: Object.fromEntries(
      Object.entries(state.daily).map(([day, entries]) => [
        day,
        entries.map(entry => ({ ...entry })),
      ]),
    ),
  }
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function parseTime(value) {
  if (value === null) return null
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new TypeError('sessionCostUsage: invalid timestamp')
  }
  return value
}

function parseCounts(value) {
  if (!isPlainObject(value)) throw new TypeError('sessionCostUsage: invalid token bucket')
  const buckets = {}
  for (const key of COUNT_KEYS) {
    if (!isCount(value[key])) throw new TypeError(`sessionCostUsage: invalid ${key}`)
    buckets[key] = value[key]
  }
  return buckets
}

function parseUsageEntry(value) {
  if (!isPlainObject(value)) throw new TypeError('sessionCostUsage: invalid usage entry')
  if (typeof value.provider !== 'string' || typeof value.model !== 'string') {
    throw new TypeError('sessionCostUsage: invalid usage route')
  }
  if (!PERIODS.has(value.period)) throw new TypeError('sessionCostUsage: invalid billing period')
  return {
    provider: value.provider,
    model: value.model,
    period: value.period,
    ...parseCounts(value),
  }
}

function parseTimedUsageEntry(value) {
  const entry = parseUsageEntry(value)
  if (typeof value.time !== 'number' || !Number.isFinite(value.time) || value.time < 0) {
    throw new TypeError('sessionCostUsage: invalid usage time')
  }
  return { time: value.time, ...entry }
}

function parseLastStep(value) {
  if (value === null) return null
  if (!isPlainObject(value)) throw new TypeError('sessionCostUsage: invalid lastStep')
  if (!isTurnNumber(value.step)
    || typeof value.day !== 'string' || value.day === ''
    || typeof value.provider !== 'string' || typeof value.model !== 'string'
    || !PERIODS.has(value.period)) {
    throw new TypeError('sessionCostUsage: invalid lastStep metadata')
  }
  return {
    step: value.step,
    day: value.day,
    provider: value.provider,
    model: value.model,
    period: value.period,
    buckets: parseCounts(value.buckets),
  }
}

function parseTurn(value) {
  if (!isPlainObject(value) || !isTurnNumber(value.turn)) {
    throw new TypeError('sessionCostUsage: invalid turn')
  }
  if (typeof value.ended !== 'boolean'
    || typeof value.prompt !== 'string'
    || typeof value.provider !== 'string'
    || typeof value.model !== 'string'
    || !Array.isArray(value.usage)) {
    throw new TypeError('sessionCostUsage: invalid turn fields')
  }
  return {
    turn: value.turn,
    startTime: parseTime(value.startTime),
    endTime: parseTime(value.endTime),
    ended: value.ended,
    prompt: value.prompt,
    provider: value.provider,
    model: value.model,
    usage: value.usage.map(parseUsageEntry),
    lastStep: parseLastStep(value.lastStep),
  }
}

function parseCompactions(value) {
  if (!isPlainObject(value)) throw new TypeError('sessionCostUsage: invalid compactions')
  const compactions = {}
  for (const [compactionId, turn] of Object.entries(value)) {
    if (compactionId === '' || (turn !== null && !isTurnNumber(turn))) {
      throw new TypeError('sessionCostUsage: invalid compaction entry')
    }
    compactions[compactionId] = turn
  }
  return compactions
}

function parseDaily(value) {
  if (!isPlainObject(value)) throw new TypeError('sessionCostUsage: invalid daily usage')
  const daily = {}
  for (const [day, entries] of Object.entries(value)) {
    if (!/^\d{4}-\d{2}-\d{2}$/u.test(day) || !Array.isArray(entries)) {
      throw new TypeError('sessionCostUsage: invalid daily entry')
    }
    daily[day] = entries.map(parseUsageEntry)
  }
  return daily
}

function parseState(value) {
  if (!isPlainObject(value) || !Array.isArray(value.turns)
    || !Array.isArray(value.otherUsage)) {
    throw new TypeError('sessionCostUsage: invalid projection state')
  }
  if (!isCount(value.skipBefore)) {
    throw new TypeError('sessionCostUsage: invalid inherited-event cut')
  }
  const currentTurn = value.currentTurn === null || value.currentTurn === undefined
    ? null
    : value.currentTurn
  if (currentTurn !== null && !isTurnNumber(currentTurn)) {
    throw new TypeError('sessionCostUsage: invalid currentTurn')
  }
  return {
    skipBefore: value.skipBefore,
    currentTurn,
    turns: value.turns.map(parseTurn),
    compactions: parseCompactions(value.compactions),
    otherUsage: value.otherUsage.map(parseTimedUsageEntry),
    daily: parseDaily(value.daily),
  }
}

const stateSchema = { parse: parseState }
const viewSchema = {
  parse(value) {
    if (!isPlainObject(value) || !Array.isArray(value.turns)
      || !Array.isArray(value.otherUsage) || !isPlainObject(value.daily)) {
      throw new TypeError('sessionCostUsage: invalid view')
    }
    return value
  },
}

/** `sessionCostUsage` unit registered on `ctx.sessionProjections`. */
export const sessionCostProjectionDefinition = {
  key: PROJECTION_KEY,
  stateVersion: 4,
  stateSchema,
  init: (_header, inheritedEventCount) => ({
    skipBefore: Number.isSafeInteger(inheritedEventCount) && inheritedEventCount > 0
      ? inheritedEventCount
      : 0,
    currentTurn: null,
    turns: [],
    compactions: {},
    otherUsage: [],
    daily: {},
  }),
  apply: applyTransition,
  wire: {
    viewSchema,
    view: toView,
    summary: false,
  },
}

/**
 * Register the unit; the registration is an effect on this plugin's fiber, so
 * unloading removes the key.
 * @param {import('@deepseek-ai/cordis').Context} ctx Host context.
 * @returns {Promise<void>} when the registration is ready.
 */
export async function apply(ctx) {
  await ctx.sessionProjections.register(sessionCostProjectionDefinition)
}
