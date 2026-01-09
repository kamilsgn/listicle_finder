export interface SerpResult {
  url: string
  title: string
  snippet: string
  position: number
}

export interface SerpSearchOptions {
  locationCode?: number
  languageCode?: string
  depth?: number
}

const DATAFORSEO_API_URL = 'https://api.dataforseo.com/v3/serp/google/organic/live/advanced'

function getCredentials(): { login: string; password: string } {
  const login = process.env.DATAFORSEO_LOGIN
  const password = process.env.DATAFORSEO_PASSWORD

  if (!login || !password) {
    throw new Error('DATAFORSEO_LOGIN and DATAFORSEO_PASSWORD environment variables must be set')
  }

  return { login, password }
}

export async function serpSearch(
  query: string,
  options: SerpSearchOptions = {}
): Promise<SerpResult[]> {
  const { login, password } = getCredentials()
  const { locationCode = 2840, languageCode = 'en', depth = 10 } = options

  const payload = [
    {
      keyword: query,
      location_code: locationCode,
      language_code: languageCode,
      depth,
      device: 'desktop',
    },
  ]

  const response = await fetch(DATAFORSEO_API_URL, {
    method: 'POST',
    headers: {
      'Authorization': 'Basic ' + Buffer.from(`${login}:${password}`).toString('base64'),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    const text = await response.text()
    throw new Error(`DataForSEO API error: ${response.status} - ${text}`)
  }

  const data = await response.json()

  if (data.status_code !== 20000) {
    throw new Error(`DataForSEO API error: ${data.status_message}`)
  }

  const results: SerpResult[] = []

  if (data.tasks && data.tasks.length > 0) {
    const task = data.tasks[0]
    if (task.result && task.result.length > 0) {
      const items = task.result[0].items || []
      for (const item of items) {
        if (item.type === 'organic' && item.url) {
          results.push({
            url: item.url,
            title: item.title || '',
            snippet: item.description || '',
            position: item.rank_absolute || 0,
          })
        }
      }
    }
  }

  return results.slice(0, depth)
}

export function buildSearchQuery(
  domain: string,
  nicheKeywords: string[],
  yearFilter: string[]
): string {
  const listicleModifiers = ['best', 'top', 'recommended', 'vs', 'alternatives', 'review']
  const modifierPart = `("${listicleModifiers.join('" OR "')}")`
  const nichePart = nicheKeywords.length > 0 ? `("${nicheKeywords.slice(0, 3).join('" OR "')}")` : ''
  const yearPart = yearFilter.length > 0 ? `(${yearFilter.join(' OR ')})` : ''

  let query = `site:${domain} ${modifierPart}`
  if (nichePart) query += ` ${nichePart}`
  if (yearPart) query += ` ${yearPart}`

  return query
}
