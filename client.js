/**
 * Session cost view — Client half.
 *
 * Adds a "Cost" tab beside Chat and Trajectory. The Host half owns the whole-log
 * `sessionCostUsage` projection; this module only applies the public DeepSeek
 * CNY price table and renders per-task rows plus whole-session totals. It never
 * reads credentials or calls the network.
 */
window.__ModuleLoader__.load({
  id: '@luwenjun/dsh-session-cost',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'session-cost'

    const zh = {
      'view.cost': '费用',
      'nav.usage': '本机用量',
      'global.title': '本机用量',
      'global.subtitle': '按 DeepSeek 官方价目估算本机 DSH 会话列表中的模型费用，以人民币显示今日、本周、本月和总额。',
      'global.keyNote': '用量来自本机会话日志；不读取 API Key，也不是 DeepSeek 账号级账单。',
      'global.today': '今日',
      'global.week': '本周',
      'global.month': '本月',
      'global.total': '总额',
      'global.tokens': 'Tokens',
      'global.progress': '已汇总 {loaded} / {total} 个本机会话',
      'global.loadingList': '正在读取会话列表…',
      'global.allDone': '全部会话已汇总',
      'global.noSessions': '本机还没有会话记录。',
      'global.doneUnavailable': '已处理完毕：{loaded} / {total} 个会话已汇总，{unavailable} 个不可用。',
      'global.failed': '{count} 个会话读取失败，未计入合计。',
      'global.retry': '重试失败项',
      'global.unsupported': '{count} 个会话的用量数据暂不可用。',
      'global.unpricedNote': '有未配置人民币单价的模型或供应商；相关 token 未计入费用合计，金额可能偏低。',
      'global.periodNote': '今日/本周/本月按本机时区的自然日、周（周一开始）、月统计，并按每次模型请求的结算事件时间归属。',
      'global.scopeNote': '范围：DSH 会话列表及客户端已保留的子代理会话；Fork 继承的历史用量不在子会话重复计入，原会话已移除时可能不计入。',
      'global.pricingNote': '仅含模型 token 费用；按 DeepSeek 官方价目估算，实际以平台账单为准。',
      'global.historyNote': '打开本页会自动汇总历史会话，离开本页会停止排队；可能需要一些时间。',
      'global.notesTitle': '口径与限制',
      'global.progress.aria': '会话汇总进度',
      'title': '会话费用',
      'subtitle': '按 DeepSeek 官方 API 价目估算当前会话中每次任务与整体的人民币花费。',
      'keyNote': '用量来自当前会话记录；不会读取或显示你的 API Key。',
      'overall': '整体统计',
      'overallCost': '估算费用',
      'overallNote': '仅含当前会话的模型 token 费用，不含子代理、团队或工作流子会话；实际以平台账单为准。',
      'stat.totalTokens': '总 Tokens',
      'stat.input': '输入（缓存未命中）',
      'stat.cacheWrite': '缓存写入',
      'stat.cacheHit': '缓存命中',
      'stat.output': '输出',
      'stat.tasks': '任务轮次',
      'stat.cacheRate': '缓存命中率',
      'section.tasks': '按任务统计',
      'taskCount': '共 {count} 轮',
      'table.aria': '每次任务的 token 用量与人民币估算费用',
      'table.scroll.aria': '任务费用表格，可横向或纵向滚动',
      'table.note': '用量来自服务商回报；未回报用量的任务显示为 —。',
      'sessionOverhead': '会话级',
      'compactionTask': '上下文压缩',
      'loading': '正在读取会话用量数据…',
      'col.task': '任务',
      'col.model': '模型',
      'col.period': '时段',
      'col.input': '输入（未命中）',
      'col.cacheWrite': '缓存写入',
      'col.cacheHit': '缓存命中',
      'col.output': '输出',
      'col.total': 'Tokens 合计',
      'col.cost': '估算费用',
      'col.task.title': '一轮任务及其首条用户消息',
      'col.model.title': '这一轮使用过的模型与供应商',
      'col.period.title': '按每次模型请求的结算事件时间判断高峰或闲时（北京时间）',
      'col.input.title': '未命中缓存的输入 token',
      'col.cacheWrite.title': '写入缓存的提示词 token，按缓存未命中价估算',
      'col.cacheHit.title': '命中缓存的提示词 token',
      'col.output.title': '模型输出的 token',
      'col.total.title': '输入、缓存命中与输出之和',
      'col.cost.title': '按官方人民币价目估算的模型调用费用',
      'turn.label': '第 {turn} 轮',
      'task.noPrompt': '（无文本任务描述）',
      'state.running': '进行中',
      'period.offPeak': '闲时',
      'period.peak': '高峰',
      'period.mixed': '混合时段',
      'unknown': '未知',
      'modelCount': '{count} 个模型',
      'tokens.inputTitle': '未命中输入 {value}',
      'tokens.cacheWriteTitle': '缓存写入 {value}',
      'tokens.cacheHitTitle': '缓存命中 {value}',
      'tokens.outputTitle': '输出 {value}',
      'tokens.totalTitle': '合计 {value} tokens',
      'cost.partialTitle': '存在未配置人民币单价的模型或供应商，费用可能不完整',
      'cost.unpriced': '未计价',
      'banner.unknown': '{count} 项使用了未配置人民币单价的模型或供应商；这些 token 未计入费用合计。',
      'empty': '当前会话还没有任务记录。',
      'tfoot.total': '合计',
      'price.title': '价格说明（人民币 / 百万 tokens）',
      'price.periodNote': '高峰：北京时间工作日 9:00–12:00、14:00–18:00；其余时段为闲时。',
      'price.rateTriplet': '命中 {hit} · 未命中 {miss} · 输出 {output}',
      'price.checkedAt': '价目核对日期：{date}。',
      'price.cacheWriteNote': '缓存写入 token 按缓存未命中价格估算。',
      'price.holidayNote': '未自动识别中国法定节假日，节假日可能仍按工作日时段估算。',
      'price.unknownNote': '未列入官方价目表的模型或非官方供应商不计入费用合计，其 token 用量仍会显示。',
      'price.aliasNote': '别名 deepseek-v4-flash、deepseek-v4-flash-vision-exp 按 deepseek-flash 计价；deepseek-v4-pro-0813 按 deepseek-v4-pro 计价。',
      'price.forkNote': 'Fork 继承的历史用量不计入本会话费用。',
      'price.link': '查看 DeepSeek 官方价目表',
    }

    const en = {
      'view.cost': 'Cost',
      'nav.usage': 'Local usage',
      'global.title': 'Local usage',
      'global.subtitle': 'Estimates local DSH session-list model costs from DeepSeek\'s official price list, showing today, this week, this month, and all time in CNY.',
      'global.keyNote': 'Usage comes from local session logs; API keys are not read, and this is not a DeepSeek account-level bill.',
      'global.today': 'Today',
      'global.week': 'This week',
      'global.month': 'This month',
      'global.total': 'All time',
      'global.tokens': 'Tokens',
      'global.progress': 'Summarized {loaded} of {total} local sessions',
      'global.loadingList': 'Loading session list…',
      'global.allDone': 'All sessions summarized',
      'global.noSessions': 'No local sessions yet.',
      'global.doneUnavailable': 'Finished: {loaded} of {total} sessions summarized; {unavailable} unavailable.',
      'global.failed': 'Sessions that failed to load: {count}. They are excluded from the totals.',
      'global.retry': 'Retry failed',
      'global.unsupported': 'Sessions without available usage data: {count}.',
      'global.unpricedNote': 'Some models or providers have no CNY price; their tokens are excluded and the totals may be low.',
      'global.periodNote': 'Today, this week, and this month use local calendar periods (weeks start Monday) and are bucketed by each model request\'s settlement time.',
      'global.scopeNote': 'Scope: sessions in the DSH session list plus retained subagent sessions. Fork-inherited history is not counted again in the child; if the original session is gone, that history may not be counted.',
      'global.pricingNote': 'Model token fees only; estimated from DeepSeek official pricing. The platform bill remains authoritative.',
      'global.historyNote': 'Opening this page automatically summarizes historical sessions; leaving the page stops queued work. This may take a while.',
      'global.notesTitle': 'Scope and assumptions',
      'global.progress.aria': 'Session summary progress',
      'title': 'Session cost',
      'subtitle': 'Estimates the CNY cost of each task and the whole current session from the DeepSeek official API price list.',
      'keyNote': 'Usage comes from this session\'s log; your API key is never read or shown.',
      'overall': 'Overall',
      'overallCost': 'Estimated cost',
      'overallNote': 'Current-session model token fees only; subagent, team, and workflow child sessions are excluded. The platform bill remains authoritative.',
      'stat.totalTokens': 'Total tokens',
      'stat.input': 'Input (cache miss)',
      'stat.cacheWrite': 'Cache write',
      'stat.cacheHit': 'Cache hit',
      'stat.output': 'Output',
      'stat.tasks': 'Tasks',
      'stat.cacheRate': 'Cache hit rate',
      'section.tasks': 'Cost by task',
      'taskCount': 'Tasks: {count}',
      'table.aria': 'Token usage and estimated CNY cost for each task',
      'table.scroll.aria': 'Task cost table, scrollable horizontally or vertically',
      'table.note': 'Usage comes from provider reports; tasks without a report show —.',
      'sessionOverhead': 'Session-level',
      'compactionTask': 'Context compaction',
      'loading': 'Loading session usage…',
      'col.task': 'Task',
      'col.model': 'Model',
      'col.period': 'Period',
      'col.input': 'Input (miss)',
      'col.cacheWrite': 'Cache write',
      'col.cacheHit': 'Cache hit',
      'col.output': 'Output',
      'col.total': 'Total tokens',
      'col.cost': 'Estimated cost',
      'col.task.title': 'One task and its first user message',
      'col.model.title': 'Models and providers used in this task',
      'col.period.title': 'Peak or off-peak, based on the settlement time of each model request (Beijing time)',
      'col.input.title': 'Uncached input tokens',
      'col.cacheWrite.title': 'Prompt tokens written to cache, estimated at the cache-miss rate',
      'col.cacheHit.title': 'Prompt tokens read from cache',
      'col.output.title': 'Model output tokens',
      'col.total.title': 'Input, cache hit, and output tokens combined',
      'col.cost.title': 'Estimated model call cost under the official CNY price list',
      'turn.label': 'Turn {turn}',
      'task.noPrompt': '(no text prompt)',
      'state.running': 'Running',
      'period.offPeak': 'Off-peak',
      'period.peak': 'Peak',
      'period.mixed': 'Mixed',
      'unknown': 'Unknown',
      'modelCount': '{count} models',
      'tokens.inputTitle': 'Uncached input {value}',
      'tokens.cacheWriteTitle': 'Cache write {value}',
      'tokens.cacheHitTitle': 'Cache hit {value}',
      'tokens.outputTitle': 'Output {value}',
      'tokens.totalTitle': 'Total {value} tokens',
      'cost.partialTitle': 'An unpriced model or provider is present; the cost may be incomplete',
      'cost.unpriced': 'Unpriced',
      'banner.unknown': 'Unpriced models or providers appear in {count} entries; those tokens are excluded from the cost total.',
      'empty': 'No tasks recorded in this session yet.',
      'tfoot.total': 'Total',
      'price.title': 'Pricing (CNY per million tokens)',
      'price.periodNote': 'Peak: weekdays in Beijing time, 9:00–12:00 and 14:00–18:00; all other times use off-peak rates.',
      'price.rateTriplet': 'hit {hit} · miss {miss} · output {output}',
      'price.checkedAt': 'Prices checked {date}.',
      'price.cacheWriteNote': 'Cache-write tokens are estimated at the cache-miss rate.',
      'price.holidayNote': 'Chinese public holidays are not detected automatically and may still be estimated at weekday hours.',
      'price.unknownNote': 'Models absent from the official price list and non-official providers are excluded from the cost total; their token usage is still shown.',
      'price.aliasNote': 'Aliases deepseek-v4-flash and deepseek-v4-flash-vision-exp use deepseek-flash pricing; deepseek-v4-pro-0813 uses deepseek-v4-pro pricing.',
      'price.forkNote': 'Usage inherited from a fork\'s history is not counted in this session\'s cost.',
      'price.link': 'Open the official DeepSeek pricing page',
    }

    // Official DeepSeek API prices checked 2026-12-15, in CNY per million tokens.
    const PRICES = {
      'deepseek-flash': {
        offPeak: { hit: 0.02, miss: 1, output: 4 },
        peak: { hit: 0.04, miss: 2, output: 8 },
      },
      'deepseek-v4-pro': {
        offPeak: { hit: 0.15, miss: 4.5, output: 13.5 },
        peak: { hit: 0.3, miss: 9, output: 27 },
      },
    }
    const MODEL_ALIASES = {
      'deepseek-v4-flash': 'deepseek-flash',
      'deepseek-v4-flash-vision-exp': 'deepseek-flash',
      'deepseek-v4-pro-0813': 'deepseek-v4-pro',
    }
    const RATE_ROWS = [
      { model: 'deepseek-flash', rates: PRICES['deepseek-flash'] },
      { model: 'deepseek-v4-pro', rates: PRICES['deepseek-v4-pro'] },
    ]
    const PRICE_SOURCE = 'https://api-docs.deepseek.com/zh-cn/quick_start/pricing'
    const PRICE_CHECKED_AT = '2026-12-15'
    const OFFICIAL_PROVIDERS = new Set(['deepseek-official', 'deepseek-account'])

    function normalizeModel(model) {
      if (typeof model !== 'string') return ''
      const trimmed = model.trim().toLowerCase()
      if (trimmed === '') return ''
      const slash = trimmed.lastIndexOf('/')
      return slash === -1 ? trimmed : trimmed.slice(slash + 1)
    }

    function normalizeProvider(provider) {
      return typeof provider === 'string' ? provider.trim().toLowerCase() : ''
    }

    function ratesFor(provider, model) {
      const normalizedProvider = normalizeProvider(provider)
      // Only the two official DeepSeek routes share the official CNY price list.
      if (!OFFICIAL_PROVIDERS.has(normalizedProvider)) return null
      const normalizedModel = normalizeModel(model)
      const base = Object.prototype.hasOwnProperty.call(MODEL_ALIASES, normalizedModel)
        ? MODEL_ALIASES[normalizedModel]
        : normalizedModel
      return Object.prototype.hasOwnProperty.call(PRICES, base) ? PRICES[base] : null
    }

    function costOfEntry(entry) {
      const rates = ratesFor(entry.provider, entry.model)
      if (rates === null) return null
      const periodRates = entry.period === 'peak' ? rates.peak : rates.offPeak
      return (
        (entry.inputTokens + entry.cacheWriteTokens) * periodRates.miss
        + entry.cacheReadTokens * periodRates.hit
        + entry.outputTokens * periodRates.output
      ) / 1000000
    }

    function safeCount(value) {
      return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0
    }

    function aggregateTurn(turn) {
      let inputUncached = 0
      let cacheWrite = 0
      let cacheHit = 0
      let output = 0
      let cost = 0
      let unknown = false
      let hasPricedUsage = false
      let hasUsage = false
      const periods = new Set()
      const models = new Set()
      const providers = new Set()
      const routes = new Set()
      const usage = Array.isArray(turn.usage) ? turn.usage : []

      for (const entry of usage) {
        if (entry === null || typeof entry !== 'object') continue
        const inputTokens = safeCount(entry.inputTokens)
        const outputTokens = safeCount(entry.outputTokens)
        const cacheReadTokens = safeCount(entry.cacheReadTokens)
        const cacheWriteTokens = safeCount(entry.cacheWriteTokens)
        hasUsage = true
        inputUncached += inputTokens
        cacheWrite += cacheWriteTokens
        cacheHit += cacheReadTokens
        output += outputTokens
        if (entry.period === 'peak' || entry.period === 'offPeak') periods.add(entry.period)
        const provider = typeof entry.provider === 'string' ? entry.provider.trim() : ''
        const model = typeof entry.model === 'string' ? entry.model.trim() : ''
        if (provider !== '') providers.add(provider)
        if (model !== '') models.add(model)
        if (provider !== '' || model !== '') {
          routes.add(provider !== '' && model !== '' ? `${provider}/${model}` : (model || provider))
        }
        const entryCost = costOfEntry(entry)
        if (entryCost === null) unknown = true
        else {
          hasPricedUsage = true
          cost += entryCost
        }
      }

      if (models.size === 0 && typeof turn.model === 'string' && turn.model.trim() !== '') {
        models.add(turn.model.trim())
      }
      if (providers.size === 0 && typeof turn.provider === 'string' && turn.provider.trim() !== '') {
        providers.add(turn.provider.trim())
      }
      if (routes.size === 0) {
        const provider = typeof turn.provider === 'string' ? turn.provider.trim() : ''
        const model = typeof turn.model === 'string' ? turn.model.trim() : ''
        if (provider !== '' || model !== '') {
          routes.add(provider !== '' && model !== '' ? `${provider}/${model}` : (model || provider))
        }
      }

      return {
        inputUncached,
        cacheWrite,
        cacheHit,
        output,
        inputMiss: inputUncached + cacheWrite,
        totalTokens: inputUncached + cacheWrite + cacheHit + output,
        cost,
        unknown,
        hasPricedUsage,
        hasUsage,
        periods,
        models,
        providers,
        routes,
      }
    }

    function sumAggregates(rows) {
      let inputUncached = 0
      let cacheWrite = 0
      let cacheHit = 0
      let output = 0
      let cost = 0
      let unknownTurns = 0
      let hasPricedUsage = false
      for (const row of rows) {
        const aggregate = row.aggregate
        inputUncached += aggregate.inputUncached
        cacheWrite += aggregate.cacheWrite
        cacheHit += aggregate.cacheHit
        output += aggregate.output
        cost += aggregate.cost
        if (aggregate.unknown) unknownTurns += 1
        if (aggregate.hasPricedUsage) hasPricedUsage = true
      }
      const inputMiss = inputUncached + cacheWrite
      const promptTokens = inputMiss + cacheHit
      return {
        inputUncached,
        cacheWrite,
        cacheHit,
        output,
        inputMiss,
        totalTokens: inputMiss + cacheHit + output,
        cost,
        unknownTurns,
        hasPricedUsage,
        cacheHitRate: promptTokens > 0 ? cacheHit / promptTokens : null,
      }
    }

    function formatTokens(value) {
      if (!Number.isFinite(value)) return '—'
      if (value >= 1000000) return `${(value / 1000000).toFixed(2)}M`
      if (value >= 1000) return `${(value / 1000).toFixed(1)}K`
      return String(Math.round(value))
    }

    function fullTokens(value) {
      if (!Number.isFinite(value)) return '—'
      return Math.round(value).toLocaleString('en-US')
    }

    function formatCny(value) {
      if (!Number.isFinite(value)) return '—'
      const digits = Math.abs(value) > 0 && Math.abs(value) < 0.01 ? 6 : 4
      return `¥${value.toFixed(digits)}`
    }

    function formatYuan(value) {
      const text = Number.isInteger(value)
        ? String(value)
        : value.toFixed(3).replace(/0+$/u, '').replace(/\.$/u, '')
      return `¥${text}`
    }

    function formatPercent(value) {
      return `${(value * 100).toFixed(1)}%`
    }

    function periodText(aggregate, t) {
      if (!aggregate.hasUsage) return '—'
      if (aggregate.periods.size === 1) {
        return aggregate.periods.has('peak') ? t('period.peak') : t('period.offPeak')
      }
      return t('period.mixed')
    }

    function periodBadgeClass(aggregate) {
      if (!aggregate.hasUsage || aggregate.periods.size !== 1) return 'dsh-sc-badge dsh-sc-badge-mixed'
      return aggregate.periods.has('peak')
        ? 'dsh-sc-badge dsh-sc-badge-peak'
        : 'dsh-sc-badge dsh-sc-badge-offpeak'
    }

    function modelText(aggregate, t) {
      if (aggregate.models.size === 0) return t('unknown')
      const names = Array.from(aggregate.models)
      if (names.length <= 2) return names.join(', ')
      return t('modelCount', { count: names.length })
    }

    function turnCostText(aggregate, t) {
      if (!aggregate.hasUsage) return { text: '—', partial: false }
      if (aggregate.unknown && !aggregate.hasPricedUsage) {
        return { text: t('cost.unpriced'), partial: true }
      }
      return {
        text: `${formatCny(aggregate.cost)}${aggregate.unknown ? '*' : ''}`,
        partial: aggregate.unknown,
      }
    }

    function totalCostText(totals, t) {
      if (totals.unknownTurns > 0 && !totals.hasPricedUsage) {
        return { text: t('cost.unpriced'), partial: true }
      }
      return {
        text: `${formatCny(totals.cost)}${totals.unknownTurns > 0 ? '*' : ''}`,
        partial: totals.unknownTurns > 0,
      }
    }

    function dateKeyOfDate(date) {
      const year = String(date.getFullYear())
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      return `${year}-${month}-${day}`
    }

    function periodDateKeys(now) {
      const date = new Date(now)
      const today = dateKeyOfDate(date)
      const mondayOffset = (date.getDay() + 6) % 7
      const week = dateKeyOfDate(new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate() - mondayOffset,
      ))
      const month = dateKeyOfDate(new Date(date.getFullYear(), date.getMonth(), 1))
      return { today, week, month }
    }

    function emptyUsageBucket() {
      return {
        cost: 0,
        totalTokens: 0,
        hasUsage: false,
        unknown: false,
        hasPricedUsage: false,
      }
    }

    function addAggregateToBucket(bucket, aggregate) {
      bucket.cost += aggregate.cost
      bucket.totalTokens += aggregate.totalTokens
      bucket.hasUsage = bucket.hasUsage || aggregate.hasUsage
      bucket.unknown = bucket.unknown || aggregate.unknown
      bucket.hasPricedUsage = bucket.hasPricedUsage || aggregate.hasPricedUsage
    }

    function addAggregateToPeriod(buckets, time, aggregate, now, starts) {
      if (typeof time !== 'number' || !Number.isFinite(time) || time > now) return
      if (time >= starts.today) addAggregateToBucket(buckets.today, aggregate)
      if (time >= starts.week) addAggregateToBucket(buckets.week, aggregate)
      if (time >= starts.month) addAggregateToBucket(buckets.month, aggregate)
    }

    function addAggregateToDatePeriod(buckets, day, aggregate, keys) {
      if (typeof day !== 'string' || day === '' || day > keys.today) return
      if (day === keys.today) addAggregateToBucket(buckets.today, aggregate)
      if (day >= keys.week) addAggregateToBucket(buckets.week, aggregate)
      if (day >= keys.month) addAggregateToBucket(buckets.month, aggregate)
    }

    function periodStarts(now) {
      const date = new Date(now)
      const year = date.getFullYear()
      const monthIndex = date.getMonth()
      const day = date.getDate()
      const today = new Date(year, monthIndex, day).getTime()
      const mondayOffset = (date.getDay() + 6) % 7
      const week = new Date(year, monthIndex, day - mondayOffset).getTime()
      const month = new Date(year, monthIndex, 1).getTime()
      return { today, week, month }
    }

    function computeGlobalUsage(sessionState, now) {
      const byId = sessionState !== null && typeof sessionState === 'object' && sessionState.byId
        ? sessionState.byId
        : {}
      const entries = Object.entries(byId)
      const buckets = {
        today: emptyUsageBucket(),
        week: emptyUsageBucket(),
        month: emptyUsageBucket(),
        total: emptyUsageBucket(),
      }
      const starts = periodStarts(now)
      const dateKeys = periodDateKeys(now)
      const projectionsBySession = sessionState !== null && typeof sessionState === 'object'
        && sessionState.projectionsBySession
        ? sessionState.projectionsBySession
        : {}
      let loaded = 0
      let failed = 0
      let unsupported = 0
      const auto = []
      const failedIds = []

      for (const [id] of entries) {
        const projection = projectionsBySession[id]
        const data = projection?.values?.sessionCostUsage
        if (data === undefined) {
          const state = projection?.state
          if (state === 'error') {
            failed += 1
            failedIds.push(id)
          } else if (state === 'ready' || state === 'migration-required') {
            unsupported += 1
          } else if (state !== 'loading') {
            auto.push(id)
          }
          continue
        }
        loaded += 1
        const daily = data.daily
        if (daily !== null && typeof daily === 'object' && !Array.isArray(daily)) {
          for (const [day, dayEntries] of Object.entries(daily)) {
            if (!Array.isArray(dayEntries)) continue
            for (const entry of dayEntries) {
              const aggregate = aggregateTurn({ usage: [entry] })
              if (!aggregate.hasUsage) continue
              addAggregateToBucket(buckets.total, aggregate)
              addAggregateToDatePeriod(buckets, day, aggregate, dateKeys)
            }
          }
          continue
        }
        const turns = Array.isArray(data.turns) ? data.turns : []
        for (const turn of turns) {
          const aggregate = aggregateTurn(turn)
          if (!aggregate.hasUsage) continue
          addAggregateToBucket(buckets.total, aggregate)
          addAggregateToPeriod(buckets, turn.startTime, aggregate, now, starts)
        }
        const other = Array.isArray(data.otherUsage) ? data.otherUsage : []
        for (const entry of other) {
          const aggregate = aggregateTurn({ usage: [entry] })
          if (!aggregate.hasUsage) continue
          addAggregateToBucket(buckets.total, aggregate)
          addAggregateToPeriod(buckets, entry.time, aggregate, now, starts)
        }
      }

      return {
        total: entries.length,
        loaded,
        failed,
        unsupported,
        auto,
        failedIds,
        buckets,
      }
    }

    function bucketCostText(bucket, t) {
      if (bucket.hasUsage && bucket.unknown && !bucket.hasPricedUsage) {
        return { text: t('cost.unpriced'), partial: true }
      }
      return {
        text: `${formatCny(bucket.cost)}${bucket.unknown ? '*' : ''}`,
        partial: bucket.unknown,
      }
    }

    function createCostLoader(sessions) {
      const queue = []
      const queued = new Set()
      const active = new Set()
      const maxActive = 3
      let stopped = false
      const pump = () => {
        if (stopped) return
        while (active.size < maxActive && queue.length > 0) {
          const id = queue.shift()
          queued.delete(id)
          if (active.has(id)) continue
          active.add(id)
          Promise.resolve()
            .then(() => sessions.refreshProjections(id))
            .catch(() => {})
            .finally(() => {
              active.delete(id)
              pump()
            })
        }
      }
      return {
        load(ids) {
          stopped = false
          for (const id of ids) {
            if (active.has(id) || queued.has(id)) continue
            queued.add(id)
            queue.push(id)
          }
          pump()
        },
        stop() {
          stopped = true
          queue.length = 0
          queued.clear()
        },
      }
    }

    function priceDetails(t) {
      return h('details', { className: 'dsh-sc-price' },
        h('summary', null, t('price.title')),
        h('p', null, t('price.periodNote')),
        h('ul', null, RATE_ROWS.map(row => h('li', { key: row.model },
          h('strong', null, row.model),
          h('br'),
          h('span', null, `${t('period.offPeak')}: ${t('price.rateTriplet', {
            hit: formatYuan(row.rates.offPeak.hit),
            miss: formatYuan(row.rates.offPeak.miss),
            output: formatYuan(row.rates.offPeak.output),
          })}`),
          h('br'),
          h('span', null, `${t('period.peak')}: ${t('price.rateTriplet', {
            hit: formatYuan(row.rates.peak.hit),
            miss: formatYuan(row.rates.peak.miss),
            output: formatYuan(row.rates.peak.output),
          })}`),
        ))),
        h('p', null, t('price.checkedAt', { date: PRICE_CHECKED_AT })),
        h('p', null, t('price.cacheWriteNote')),
        h('p', null, t('price.holidayNote')),
        h('p', null, t('price.unknownNote')),
        h('p', null, t('price.aliasNote')),
        h('p', null, h('a', {
          href: PRICE_SOURCE,
          target: '_blank',
          rel: 'noreferrer',
        }, t('price.link'))),
      )
    }

    function renderHeader(t) {
      return h('header', { className: 'dsh-sc-header' },
        h('h2', null, t('title')),
        h('p', null, t('subtitle')),
        h('p', { className: 'dsh-sc-key-note' }, t('keyNote')),
        h('p', { className: 'dsh-sc-key-note' }, t('price.forkNote')),
      )
    }

    function CostView(props) {
      const t = typeof props.t === 'function' ? props.t : key => key
      const useProjection = props.useProjection
      const data = typeof useProjection === 'function'
        ? useProjection('sessionCostUsage')
        : undefined
      const loading = data === undefined
      const sourceTurns = data !== null && typeof data === 'object' && Array.isArray(data.turns)
        ? data.turns
        : []
      const turns = sourceTurns.slice().sort((left, right) => left.turn - right.turn)
      const sourceOtherUsage = data !== null && typeof data === 'object' && Array.isArray(data.otherUsage)
        ? data.otherUsage
        : []
      const rows = turns.map(turn => ({
        key: `turn:${turn.turn}`,
        label: t('turn.label', { turn: turn.turn }),
        prompt: turn.prompt || t('task.noPrompt'),
        ended: turn.ended,
        aggregate: aggregateTurn(turn),
      }))

      if (sourceOtherUsage.length > 0) {
        rows.push({
          key: 'session-overhead',
          label: t('sessionOverhead'),
          prompt: t('compactionTask'),
          ended: true,
          aggregate: aggregateTurn({
            turn: null,
            ended: true,
            prompt: '',
            provider: '',
            model: '',
            usage: sourceOtherUsage,
          }),
        })
      }

      const totals = sumAggregates(rows)
      const partialTotal = totals.unknownTurns > 0
      const totalCost = totalCostText(totals, t)

      const statItems = [
        {
          key: 'totalTokens',
          label: t('stat.totalTokens'),
          value: formatTokens(totals.totalTokens),
          title: t('tokens.totalTitle', { value: fullTokens(totals.totalTokens) }),
        },
        {
          key: 'input',
          label: t('stat.input'),
          value: formatTokens(totals.inputUncached),
          title: t('tokens.inputTitle', { value: fullTokens(totals.inputUncached) }),
        },
        {
          key: 'cacheWrite',
          label: t('stat.cacheWrite'),
          value: formatTokens(totals.cacheWrite),
          title: t('tokens.cacheWriteTitle', { value: fullTokens(totals.cacheWrite) }),
        },
        {
          key: 'cacheHit',
          label: t('stat.cacheHit'),
          value: formatTokens(totals.cacheHit),
          title: t('tokens.cacheHitTitle', { value: fullTokens(totals.cacheHit) }),
        },
        {
          key: 'output',
          label: t('stat.output'),
          value: formatTokens(totals.output),
          title: t('tokens.outputTitle', { value: fullTokens(totals.output) }),
        },
        {
          key: 'tasks',
          label: t('stat.tasks'),
          value: String(turns.length),
        },
        {
          key: 'cacheRate',
          label: t('stat.cacheRate'),
          value: totals.cacheHitRate === null ? '—' : formatPercent(totals.cacheHitRate),
        },
      ]

      const overview = h('section', { className: 'dsh-sc-overview', 'aria-label': t('overall') },
        h('div', { className: 'dsh-sc-total-card' },
          h('div', { className: 'dsh-sc-eyebrow' }, t('overall')),
          h('div', { className: 'dsh-sc-total-label' }, t('overallCost')),
          h('div', {
            className: 'dsh-sc-total-cost',
            title: totalCost.partial ? t('cost.partialTitle') : undefined,
            'aria-label': totalCost.partial
              ? `${totalCost.text} — ${t('cost.partialTitle')}`
              : undefined,
          }, totalCost.text),
          h('div', { className: 'dsh-sc-total-note' }, t('overallNote')),
        ),
        h('div', { className: 'dsh-sc-stats' }, statItems.map(item => h('div', {
          key: item.key,
          className: 'dsh-sc-stat',
        },
          h('div', { className: 'dsh-sc-stat-label', title: item.title }, item.label),
          h('div', {
            className: 'dsh-sc-stat-value',
            title: item.title,
            'aria-label': item.title,
          }, item.value),
        ))),
      )

      const banner = partialTotal
        ? h('div', { className: 'dsh-sc-banner' }, t('banner.unknown', { count: totals.unknownTurns }))
        : null

      const columns = [
        { key: 'task', label: t('col.task'), title: t('col.task.title') },
        { key: 'model', label: t('col.model'), title: t('col.model.title') },
        { key: 'period', label: t('col.period'), title: t('col.period.title') },
        { key: 'input', label: t('col.input'), title: t('col.input.title'), numeric: true },
        { key: 'cacheWrite', label: t('col.cacheWrite'), title: t('col.cacheWrite.title'), numeric: true },
        { key: 'cacheHit', label: t('col.cacheHit'), title: t('col.cacheHit.title'), numeric: true },
        { key: 'output', label: t('col.output'), title: t('col.output.title'), numeric: true },
        { key: 'total', label: t('col.total'), title: t('col.total.title'), numeric: true },
        { key: 'cost', label: t('col.cost'), title: t('col.cost.title'), numeric: true },
      ]

      const table = h('section', { className: 'dsh-sc-table-card' },
        h('div', { className: 'dsh-sc-section-head' },
          h('h3', null, t('section.tasks')),
          h('span', { className: 'dsh-sc-section-meta' }, t('taskCount', { count: turns.length })),
        ),
        h('div', {
          className: 'dsh-sc-table-wrap',
          role: 'region',
          'aria-label': t('table.scroll.aria'),
          tabIndex: 0,
        },
          h('table', { className: 'dsh-sc-table', 'aria-label': t('table.aria') },
            h('thead', null,
              h('tr', null, columns.map(column => h('th', {
                key: column.key,
                scope: 'col',
                title: column.title,
                className: column.numeric
                  ? (column.key === 'cost' ? 'dsh-sc-num dsh-sc-col-cost' : 'dsh-sc-num')
                  : undefined,
              }, column.label))),
            ),
            h('tbody', null, rows.map(row => {
              const aggregate = row.aggregate
              const model = `${modelText(aggregate, t)}${aggregate.unknown ? '*' : ''}`
              const providers = Array.from(aggregate.providers)
              const routes = Array.from(aggregate.routes)
              const routeTitle = routes.length > 0 ? routes.join(', ') : model
              const modelTitle = aggregate.unknown
                ? `${routeTitle} — ${t('price.unknownNote')}`
                : routeTitle
              const cost = turnCostText(aggregate, t)
              const costLabel = cost.partial ? `${cost.text} — ${t('cost.partialTitle')}` : cost.text
              const inputTitle = aggregate.hasUsage
                ? t('tokens.inputTitle', { value: fullTokens(aggregate.inputUncached) })
                : undefined
              const cacheWriteTitle = aggregate.hasUsage
                ? t('tokens.cacheWriteTitle', { value: fullTokens(aggregate.cacheWrite) })
                : undefined
              const cacheHitTitle = aggregate.hasUsage
                ? t('tokens.cacheHitTitle', { value: fullTokens(aggregate.cacheHit) })
                : undefined
              const outputTitle = aggregate.hasUsage
                ? t('tokens.outputTitle', { value: fullTokens(aggregate.output) })
                : undefined
              const totalTitle = aggregate.hasUsage
                ? t('tokens.totalTitle', { value: fullTokens(aggregate.totalTokens) })
                : undefined
              return h('tr', { key: row.key },
                h('td', null,
                  h('div', { className: 'dsh-sc-task' },
                    h('div', { className: 'dsh-sc-task-title' },
                      h('span', null, row.label),
                      row.ended === false
                        ? h('span', { className: 'dsh-sc-badge dsh-sc-badge-running' }, t('state.running'))
                        : null,
                    ),
                    h('div', {
                      className: 'dsh-sc-task-prompt',
                      title: row.prompt || undefined,
                      'aria-hidden': true,
                    }, row.prompt),
                    h('span', { className: 'dsh-sc-sr-only' }, row.prompt),
                  ),
                ),
                h('td', { title: modelTitle },
                  h('div', { className: 'dsh-sc-model' },
                    h('span', { className: 'dsh-sc-model-name' }, model),
                    providers.length > 0
                      ? h('span', { className: 'dsh-sc-model-provider' }, providers.join(', '))
                      : null,
                  ),
                ),
                h('td', { title: t('col.period.title') },
                  aggregate.hasUsage
                    ? h('span', { className: periodBadgeClass(aggregate) }, periodText(aggregate, t))
                    : '—',
                ),
                h('td', {
                  className: 'dsh-sc-num',
                  title: inputTitle,
                  'aria-label': inputTitle,
                }, aggregate.hasUsage ? formatTokens(aggregate.inputUncached) : '—'),
                h('td', {
                  className: 'dsh-sc-num',
                  title: cacheWriteTitle,
                  'aria-label': cacheWriteTitle,
                }, aggregate.hasUsage ? formatTokens(aggregate.cacheWrite) : '—'),
                h('td', {
                  className: 'dsh-sc-num',
                  title: cacheHitTitle,
                  'aria-label': cacheHitTitle,
                }, aggregate.hasUsage ? formatTokens(aggregate.cacheHit) : '—'),
                h('td', {
                  className: 'dsh-sc-num',
                  title: outputTitle,
                  'aria-label': outputTitle,
                }, aggregate.hasUsage ? formatTokens(aggregate.output) : '—'),
                h('td', {
                  className: 'dsh-sc-num',
                  title: totalTitle,
                  'aria-label': totalTitle,
                }, aggregate.hasUsage ? formatTokens(aggregate.totalTokens) : '—'),
                h('td', {
                  className: [
                    'dsh-sc-num',
                    'dsh-sc-col-cost',
                    cost.partial ? 'dsh-sc-cost-partial' : '',
                  ].filter(Boolean).join(' '),
                  title: cost.partial ? t('cost.partialTitle') : undefined,
                  'aria-label': costLabel,
                }, cost.text),
              )
            })),
            h('tfoot', null,
              h('tr', null,
                h('td', null, t('tfoot.total')),
                h('td', null, ''),
                h('td', null, ''),
                h('td', { className: 'dsh-sc-num' }, formatTokens(totals.inputUncached)),
                h('td', { className: 'dsh-sc-num' }, formatTokens(totals.cacheWrite)),
                h('td', { className: 'dsh-sc-num' }, formatTokens(totals.cacheHit)),
                h('td', { className: 'dsh-sc-num' }, formatTokens(totals.output)),
                h('td', { className: 'dsh-sc-num' }, formatTokens(totals.totalTokens)),
                h('td', {
                  className: [
                    'dsh-sc-num',
                    'dsh-sc-col-cost',
                    totalCost.partial ? 'dsh-sc-cost-partial' : '',
                  ].filter(Boolean).join(' '),
                  title: totalCost.partial ? t('cost.partialTitle') : undefined,
                  'aria-label': totalCost.partial
                    ? `${totalCost.text} — ${t('cost.partialTitle')}`
                    : totalCost.text,
                }, totalCost.text),
              ),
            ),
          ),
        ),
        h('div', { className: 'dsh-sc-table-note' }, t('table.note')),
      )

      const content = loading
        ? h('div', { className: 'dsh-sc-empty' }, t('loading'))
        : rows.length === 0
          ? h('div', { className: 'dsh-sc-empty' }, t('empty'))
          : h(React.Fragment, null, overview, banner, table, priceDetails(t))

      return h('div', {
        className: 'dsh-sc-root',
        'data-conversation-composer-overlay': '',
      },
        h('style', null, STYLES),
        h('div', {
          className: 'dsh-sc-scroll',
          role: 'region',
          'aria-label': t('view.cost'),
          tabIndex: 0,
        },
          h('div', { className: 'dsh-sc-inner' }, renderHeader(t), content),
        ),
      )
    }

    function LocalUsageIcon({ size, active }) {
      const edge = typeof size === 'number' && size > 0 ? size : 16
      return h('svg', {
        width: edge,
        height: edge,
        viewBox: '0 0 16 16',
        fill: 'none',
        'aria-hidden': true,
        style: { display: 'block' },
      },
        h('circle', {
          cx: 8,
          cy: 8,
          r: 5.5,
          stroke: 'currentColor',
          strokeWidth: active ? 1.6 : 1.4,
        }),
        h('path', {
          d: 'M5.8 4.8L8 7.3L10.2 4.8',
          stroke: 'currentColor',
          strokeWidth: 1.2,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
        h('path', {
          d: 'M8 7.3V11.7',
          stroke: 'currentColor',
          strokeWidth: 1.2,
          strokeLinecap: 'round',
        }),
        h('path', {
          d: 'M6.2 8.6H9.8M6.2 10.2H9.8',
          stroke: 'currentColor',
          strokeWidth: 1.2,
          strokeLinecap: 'round',
        }),
      )
    }

    function GlobalUsagePage(props) {
      const t = typeof props.t === 'function'
        ? props.t
        : (typeof props.fallbackT === 'function' ? props.fallbackT : key => key)
      const useSessions = props.useSessions
      const list = typeof useSessions === 'function' ? useSessions(state => state) : undefined
      const createGlobalCostLoader = props.createGlobalCostLoader
      const loader = React.useMemo(
        () => (typeof createGlobalCostLoader === 'function' ? createGlobalCostLoader() : null),
        [createGlobalCostLoader],
      )
      React.useEffect(() => () => {
        if (loader !== null) loader.stop()
      }, [loader])
      const [now, setNow] = React.useState(() => Date.now())
      React.useEffect(() => {
        const timer = setInterval(() => { setNow(Date.now()) }, 60000)
        return () => { clearInterval(timer) }
      }, [])
      const global = React.useMemo(() => computeGlobalUsage(list, now), [list, now])
      const autoKey = global.auto.slice().sort().join('|')
      React.useEffect(() => {
        if (loader !== null && global.auto.length > 0) {
          loader.load(global.auto)
        }
      }, [autoKey, loader])

      const total = global.total
      const loaded = global.loaded
      const failed = global.failed
      const unsupported = global.unsupported
      const unavailable = failed + unsupported
      const resolved = loaded + unavailable
      const unresolved = Math.max(0, total - resolved)
      const progress = total > 0 ? Math.min(100, Math.round((resolved / total) * 100)) : 0
      const listPending = list !== null && typeof list === 'object' && list.phase === 'pending'
      const statusText = listPending && total === 0
        ? t('global.loadingList')
        : total === 0
          ? t('global.noSessions')
          : unresolved > 0
            ? t('global.progress', { loaded, total })
            : unavailable > 0
              ? t('global.doneUnavailable', { loaded, total, unavailable })
              : t('global.allDone')

      const periods = [
        { key: 'today', label: t('global.today'), bucket: global.buckets.today },
        { key: 'week', label: t('global.week'), bucket: global.buckets.week },
        { key: 'month', label: t('global.month'), bucket: global.buckets.month },
        { key: 'total', label: t('global.total'), bucket: global.buckets.total },
      ]
      const cards = periods.map(period => {
        const loadingAmount = (total > 0 && loaded === 0) || (total === 0 && listPending)
        const cost = loadingAmount ? { text: '—', partial: false } : bucketCostText(period.bucket, t)
        const tokens = loadingAmount ? '—' : formatTokens(period.bucket.totalTokens)
        const partialTitle = cost.partial ? t('cost.partialTitle') : undefined
        return h('article', {
          key: period.key,
          className: period.key === 'total' ? 'dsh-gu-card dsh-gu-card-total' : 'dsh-gu-card',
        },
          h('h2', { className: 'dsh-gu-card-label' }, period.label),
          h('div', {
            className: 'dsh-gu-card-amount',
            title: partialTitle,
            'aria-label': cost.partial ? `${cost.text} — ${t('cost.partialTitle')}` : undefined,
          }, cost.text),
          h('div', { className: 'dsh-gu-card-tokens' }, `${t('global.tokens')} ${tokens}`),
        )
      })

      const progressSection = h('section', {
        className: 'dsh-gu-progress-wrap',
        'aria-label': t('global.progress.aria'),
      },
        h('div', { className: 'dsh-gu-progress-head' },
          h('span', { role: 'status', 'aria-live': 'polite' }, statusText),
          h('span', { className: 'dsh-gu-progress-count' }, `${progress}%`),
        ),
        h('div', {
          className: 'dsh-gu-progress-track',
          role: 'progressbar',
          'aria-label': t('global.progress.aria'),
          'aria-valuemin': 0,
          'aria-valuemax': Math.max(1, total),
          'aria-valuenow': resolved,
        },
          h('div', { className: 'dsh-gu-progress-fill', style: { width: `${progress}%` } }),
        ),
        unresolved > 0
          ? h('div', { className: 'dsh-gu-progress-note' }, t('global.historyNote'))
          : null,
      )

      const failure = failed > 0
        ? h('div', { className: 'dsh-gu-banner dsh-gu-banner-warn' },
          h('span', null, t('global.failed', { count: failed })),
          h('button', {
            type: 'button',
            className: 'dsh-gu-button',
            onClick: () => { if (loader !== null) loader.load(global.failedIds) },
          }, t('global.retry')),
        )
        : null

      const unsupportedBanner = unsupported > 0
        ? h('div', { className: 'dsh-gu-banner' }, t('global.unsupported', { count: unsupported }))
        : null

      const unpriced = global.buckets.total.unknown
        ? h('div', { className: 'dsh-gu-banner dsh-gu-banner-warn' }, t('global.unpricedNote'))
        : null

      const notes = h('details', { className: 'dsh-gu-notes' },
        h('summary', null, t('global.notesTitle')),
        h('p', null, t('global.periodNote')),
        h('p', null, t('global.scopeNote')),
        h('p', null, t('global.pricingNote')),
        h('p', null, t('price.checkedAt', { date: PRICE_CHECKED_AT })),
        h('p', null, t('price.cacheWriteNote')),
        h('p', null, t('price.holidayNote')),
        h('p', null, t('price.unknownNote')),
        h('p', null, h('a', {
          href: PRICE_SOURCE,
          target: '_blank',
          rel: 'noreferrer',
        }, t('price.link'))),
      )

      const header = h('header', { className: 'dsh-gu-header' },
        h('h1', null, t('global.title')),
        h('p', null, t('global.subtitle')),
        h('p', { className: 'dsh-gu-key-note' }, t('global.keyNote')),
      )

      return h('div', {
        className: 'dsh-gu-root',
        role: 'region',
        'aria-label': t('global.title'),
        tabIndex: 0,
      },
        h('style', null, GLOBAL_STYLES),
        h('div', { className: 'dsh-gu-inner' },
          header,
          progressSection,
          unpriced,
          h('section', { className: 'dsh-gu-cards' }, cards),
          failure,
          unsupportedBanner,
          notes,
        ),
      )
    }

    const STYLES = `
.dsh-sc-root {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  padding-bottom: calc(var(--dsh-composer-height, 152px) + 8px);
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  line-height: 1.5;
}
.dsh-sc-scroll {
  box-sizing: border-box;
  flex: 1;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  padding: 20px 20px 24px;
}
.dsh-sc-inner {
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-width: 1160px;
  margin: 0 auto;
}
.dsh-sc-header h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  letter-spacing: -0.01em;
}
.dsh-sc-header p {
  margin: 6px 0 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
}
.dsh-sc-header .dsh-sc-key-note {
  margin-top: 4px;
  font-size: 11px;
}
.dsh-sc-overview {
  display: grid;
  grid-template-columns: minmax(220px, 1.05fr) minmax(0, 2fr);
  gap: 12px;
  align-items: stretch;
}
.dsh-sc-total-card {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 16px 18px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: 14px;
  background: var(--dsw-alias-bg-layer-1);
}
.dsh-sc-eyebrow {
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.04em;
}
.dsh-sc-total-label {
  margin-top: 8px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
}
.dsh-sc-total-cost {
  margin-top: 2px;
  color: var(--dsw-alias-brand-primary);
  font-size: 30px;
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
  word-break: break-all;
}
.dsh-sc-total-note {
  margin-top: 8px;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 1.5;
}
.dsh-sc-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(132px, 1fr));
  gap: 12px;
}
.dsh-sc-stat {
  box-sizing: border-box;
  min-width: 0;
  padding: 12px 14px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: 12px;
  background: var(--dsw-alias-bg-layer-2);
}
.dsh-sc-stat-label {
  overflow: hidden;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dsh-sc-stat-value {
  margin-top: 4px;
  overflow: hidden;
  color: var(--dsw-alias-label-primary);
  font-size: 18px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dsh-sc-banner {
  box-sizing: border-box;
  padding: 9px 12px;
  border: 0.5px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 45%, transparent);
  border-radius: 10px;
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 10%, transparent);
  color: var(--dsw-alias-state-warn-primary);
  font-size: 12px;
}
.dsh-sc-section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px 10px;
  border-bottom: 0.5px solid var(--dsw-alias-border-l1);
}
.dsh-sc-section-head h3 {
  margin: 0;
  font-size: 13px;
  font-weight: 600;
}
.dsh-sc-section-meta {
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  white-space: nowrap;
}
.dsh-sc-table-card {
  box-sizing: border-box;
  overflow: hidden;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: 14px;
  background: var(--dsw-alias-bg-layer-1);
}
.dsh-sc-table-wrap {
  max-height: min(62vh, 640px);
  overflow: auto;
}
.dsh-sc-table-wrap:focus-visible {
  outline: 1px solid var(--dsw-alias-brand-primary);
  outline-offset: 2px;
}
.dsh-sc-table {
  width: 100%;
  min-width: 960px;
  border-collapse: collapse;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}
.dsh-sc-table th {
  position: sticky;
  z-index: 2;
  top: 0;
  padding: 8px 10px;
  border-bottom: 0.5px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  font-weight: 500;
  text-align: left;
  white-space: nowrap;
}
.dsh-sc-table td {
  padding: 9px 10px;
  border-bottom: 0.5px solid var(--dsw-alias-border-l1);
  vertical-align: middle;
}
.dsh-sc-table tbody tr:last-child td {
  border-bottom: 0;
}
.dsh-sc-table tfoot td {
  border-top: 0.5px solid var(--dsw-alias-border-l2);
  border-bottom: 0;
  background: var(--dsw-alias-bg-layer-2);
  font-weight: 600;
}
.dsh-sc-table .dsh-sc-num {
  text-align: right;
  white-space: nowrap;
}
.dsh-sc-table .dsh-sc-col-cost {
  position: sticky;
  right: 0;
  z-index: 1;
  background: var(--dsw-alias-bg-layer-1);
  box-shadow: -1px 0 0 var(--dsw-alias-border-l1);
}
.dsh-sc-table th.dsh-sc-col-cost {
  z-index: 3;
  background: var(--dsw-alias-bg-layer-1);
}
.dsh-sc-table tfoot .dsh-sc-col-cost {
  background: var(--dsw-alias-bg-layer-2);
}
.dsh-sc-table-note {
  padding: 8px 14px 10px;
  border-top: 0.5px solid var(--dsw-alias-border-l1);
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 1.5;
}
.dsh-sc-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
.dsh-sc-task {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 170px;
  max-width: 360px;
}
.dsh-sc-task-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
}
.dsh-sc-task-prompt {
  overflow: hidden;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dsh-sc-model {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1px;
  min-width: 120px;
  max-width: 220px;
}
.dsh-sc-model-name,
.dsh-sc-model-provider {
  overflow: hidden;
  max-width: 100%;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dsh-sc-model-provider {
  color: var(--dsw-alias-label-secondary);
  font-size: 10px;
}
.dsh-sc-badge {
  display: inline-flex;
  align-items: center;
  flex: 0 0 auto;
  padding: 1px 6px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 500;
  line-height: 1.5;
  white-space: nowrap;
}
.dsh-sc-badge-running {
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent);
  color: var(--dsw-alias-brand-primary);
}
.dsh-sc-badge-peak {
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 12%, transparent);
  color: var(--dsw-alias-state-warn-primary);
}
.dsh-sc-badge-offpeak {
  background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent);
  color: var(--dsw-alias-state-success-primary);
}
.dsh-sc-badge-mixed {
  background: color-mix(in srgb, var(--dsw-alias-label-secondary) 12%, transparent);
  color: var(--dsw-alias-label-secondary);
}
.dsh-sc-cost-partial {
  color: var(--dsw-alias-state-warn-primary);
}
.dsh-sc-empty {
  box-sizing: border-box;
  padding: 32px 20px;
  border: 0.5px dashed var(--dsw-alias-border-l2);
  border-radius: 14px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-secondary);
  text-align: center;
}
.dsh-sc-price {
  box-sizing: border-box;
  padding: 12px 14px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: 12px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
}
.dsh-sc-price summary {
  color: var(--dsw-alias-label-primary);
  cursor: pointer;
  font-weight: 500;
}
.dsh-sc-price p {
  margin: 8px 0 0;
  line-height: 1.55;
}
.dsh-sc-price ul {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 8px 0 0;
  padding-left: 18px;
  line-height: 1.5;
}
.dsh-sc-price strong {
  color: var(--dsw-alias-label-primary);
  font-weight: 600;
}
.dsh-sc-price a {
  color: var(--dsw-alias-brand-primary);
  text-decoration: underline;
  text-underline-offset: 2px;
}
@media (max-width: 760px) {
  .dsh-sc-scroll { padding: 16px 14px 20px; }
  .dsh-sc-overview { grid-template-columns: minmax(0, 1fr); }
  .dsh-sc-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .dsh-sc-total-cost { font-size: 26px; }
  .dsh-sc-header h2 { font-size: 18px; }
  .dsh-sc-task { max-width: 220px; }
  .dsh-sc-task-prompt { max-width: 220px; }
}
`

    const GLOBAL_STYLES = `
.dsh-gu-root {
  box-sizing: border-box;
  height: 100%;
  min-height: 0;
  overflow-y: auto;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  line-height: 1.5;
  padding: 28px 28px 40px max(28px, var(--dsh-frame-leading-clearance, 0px));
}
[data-platform='darwin'] .dsh-gu-root {
  padding-top: calc(28px + var(--dsh-frame-top-clearance, 0px));
}
.dsh-gu-root:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: -2px;
}
.dsh-gu-inner {
  display: flex;
  flex-direction: column;
  gap: 18px;
  max-width: 1120px;
  margin: 0 auto;
}
.dsh-gu-header h1 {
  margin: 0;
  font-size: 20px;
  line-height: 28px;
  font-weight: 500;
}
.dsh-gu-header p {
  margin: 8px 0 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
  line-height: 1.55;
}
.dsh-gu-header .dsh-gu-key-note {
  margin-top: 4px;
  font-size: 11px;
}
.dsh-gu-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: 12px;
}
.dsh-gu-card {
  box-sizing: border-box;
  min-width: 0;
  padding: 16px 18px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: 14px;
  background: var(--dsw-alias-bg-layer-1);
}
.dsh-gu-card-total {
  border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 45%, var(--dsw-alias-border-l2));
  background: var(--dsw-alias-bg-layer-2);
}
.dsh-gu-card-label {
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  font-weight: 500;
}
.dsh-gu-card-amount {
  margin-top: 6px;
  font-size: 28px;
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
  word-break: break-all;
}
.dsh-gu-card-total .dsh-gu-card-amount {
  color: var(--dsw-alias-brand-primary);
}
.dsh-gu-card-tokens {
  margin-top: 6px;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}
.dsh-gu-progress-wrap {
  box-sizing: border-box;
  padding: 14px 16px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: 12px;
  background: var(--dsw-alias-bg-layer-1);
}
.dsh-gu-progress-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
}
.dsh-gu-progress-count {
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.dsh-gu-progress-track {
  margin-top: 10px;
  height: 6px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-2);
}
.dsh-gu-progress-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--dsw-alias-brand-primary);
}
.dsh-gu-progress-note {
  margin-top: 8px;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 1.5;
}
.dsh-gu-banner {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding: 10px 12px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 1.5;
}
.dsh-gu-banner-warn {
  border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 45%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 10%, transparent);
  color: var(--dsw-alias-state-warn-primary);
}
.dsh-gu-button {
  padding: 5px 10px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  cursor: pointer;
}
.dsh-gu-button:hover {
  background: var(--dsw-alias-bg-layer-2);
}
.dsh-gu-button:focus-visible {
  outline: 1px solid var(--dsw-alias-brand-primary);
  outline-offset: 2px;
}
.dsh-gu-notes {
  box-sizing: border-box;
  padding: 12px 14px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: 12px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
}
.dsh-gu-notes summary {
  color: var(--dsw-alias-label-primary);
  cursor: pointer;
  font-weight: 500;
}
.dsh-gu-notes p {
  margin: 8px 0 0;
  line-height: 1.55;
}
.dsh-gu-notes a {
  color: var(--dsw-alias-brand-primary);
  text-decoration: underline;
  text-underline-offset: 2px;
}
@media (max-width: 760px) {
  .dsh-gu-root {
    padding: 16px 16px 28px max(16px, var(--dsh-frame-leading-clearance, 0px));
  }
  [data-platform='darwin'] .dsh-gu-root {
    padding-top: calc(16px + var(--dsh-frame-top-clearance, 0px));
  }
  .dsh-gu-card-amount { font-size: 24px; }
}
`

    return {
      inject: ['slots', 'locale', 'sessions'],
      apply(ctx) {
        ctx.effect(
          () => ctx.locale.register(NS, { zh, en }),
          'session-cost: dictionaries',
        )
        const t = ctx.locale.bind(NS)
        const createGlobalCostLoader = () => createCostLoader(ctx.sessions)
        ctx.slots.inject('conversation.view', () => ctx.slots.register({
          name: 'conversation.view',
          id: 'session-cost',
          order: 45,
          locale: NS,
          label: () => t('view.cost'),
        }, CostView))
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: 'session-cost',
          order: 20,
          label: () => t('nav.usage'),
        }, LocalUsageIcon))
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: 'session-cost',
          locale: NS,
          inject: () => ({ createGlobalCostLoader, fallbackT: t }),
        }, GlobalUsagePage))
      },
    }
  },
})
