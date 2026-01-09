import * as cheerio from 'cheerio'

export interface ExtractedContent {
  title: string
  metaDescription: string
  h1: string
  h2List: string[]
  textSnippet: string
  listItemCount: number
  hasAffiliateDisclosure: boolean
  publishedDate: string | null
  updatedDate: string | null
}

export interface ScoringResult {
  score: number
  flags: string[]
  hostingerMention: boolean
  year: number | null
  extracted: ExtractedContent
}

const LISTICLE_KEYWORDS = ['best', 'top', 'recommended', 'review', 'reviews', 'guide', 'comparison', 'compared']
const VS_KEYWORDS = ['vs', 'versus', 'alternatives', 'alternative', 'compared to', 'comparison']
const AFFILIATE_KEYWORDS = ['affiliate', 'commission', 'disclosure', 'sponsored', 'partner', 'earn from qualifying']
const YEARS = [2026, 2025, 2024, 2023]

export function extractContent(html: string): ExtractedContent {
  const $ = cheerio.load(html)

  $('script, style, noscript, iframe').remove()

  const title = $('title').first().text().trim()
  const metaDescription = $('meta[name="description"]').attr('content')?.trim() || ''
  const h1 = $('h1').first().text().trim()

  const h2List: string[] = []
  $('h2').slice(0, 10).each((_, el) => {
    const text = $(el).text().trim()
    if (text) h2List.push(text)
  })

  const bodyText = $('body').text().replace(/\s+/g, ' ').trim()
  const textSnippet = bodyText.substring(0, 2000)

  const listItemCount = $('li').length

  const lowerHtml = html.toLowerCase()
  const hasAffiliateDisclosure = AFFILIATE_KEYWORDS.some((kw) => lowerHtml.includes(kw))

  let publishedDate: string | null = null
  let updatedDate: string | null = null

  const ldJsonScripts = $('script[type="application/ld+json"]')
  ldJsonScripts.each((_, el) => {
    try {
      const json = JSON.parse($(el).html() || '')
      if (json.datePublished) publishedDate = json.datePublished
      if (json.dateModified) updatedDate = json.dateModified
    } catch {
      // Ignore JSON parse errors
    }
  })

  const timePublished = $('time[datetime]').first().attr('datetime')
  if (!publishedDate && timePublished) {
    publishedDate = timePublished
  }

  return {
    title,
    metaDescription,
    h1,
    h2List,
    textSnippet,
    listItemCount,
    hasAffiliateDisclosure,
    publishedDate,
    updatedDate,
  }
}

export function computeScore(
  extracted: ExtractedContent,
  nicheKeywords: string[]
): ScoringResult {
  const flags: string[] = []
  let score = 0

  const combinedText = [
    extracted.title,
    extracted.h1,
    extracted.metaDescription,
    ...extracted.h2List,
    extracted.textSnippet,
  ]
    .join(' ')
    .toLowerCase()

  const titleH1Lower = (extracted.title + ' ' + extracted.h1).toLowerCase()

  const hasListicleIntent = LISTICLE_KEYWORDS.some((kw) => titleH1Lower.includes(kw))
  if (hasListicleIntent) {
    flags.push('TITLE_HAS_LISTICLE')
    score += 35
  }

  const nicheMatches = nicheKeywords.filter((kw) => combinedText.includes(kw.toLowerCase()))
  if (nicheMatches.length > 0) {
    const nicheScore = Math.min(20, nicheMatches.length * 7)
    score += nicheScore
  }

  const hasListStructure = extracted.listItemCount >= 10 || extracted.h2List.length >= 5
  if (hasListStructure) {
    flags.push('HAS_LIST_STRUCTURE')
    score += 15
  }

  let detectedYear: number | null = null
  for (const year of YEARS) {
    if (combinedText.includes(year.toString())) {
      detectedYear = year
      flags.push('HAS_YEAR')
      score += 10
      break
    }
  }

  const hasVsOrAlternatives = VS_KEYWORDS.some((kw) => titleH1Lower.includes(kw))
  if (hasVsOrAlternatives) {
    flags.push('HAS_VS_OR_ALTERNATIVES')
    score += 5
  }

  if (extracted.hasAffiliateDisclosure) {
    flags.push('HAS_AFFILIATE_DISCLOSURE')
    score += 10
  }

  const dateToCheck = extracted.updatedDate || extracted.publishedDate
  if (dateToCheck) {
    const year = new Date(dateToCheck).getFullYear()
    if (year >= 2024) {
      score += 10
    } else if (year >= 2023) {
      score += 5
    }
  }

  score = Math.min(100, score)

  const hostingerMention = combinedText.includes('hostinger')

  return {
    score,
    flags,
    hostingerMention,
    year: detectedYear,
    extracted,
  }
}

export async function fetchAndScore(
  url: string,
  nicheKeywords: string[]
): Promise<ScoringResult> {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 15000)

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
      },
    })

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }

    const html = await response.text()
    const extracted = extractContent(html)
    return computeScore(extracted, nicheKeywords)
  } finally {
    clearTimeout(timeoutId)
  }
}
