export interface Niche {
  id: string
  name: string
  aliases: string[]
}

export const NICHES: Niche[] = [
  {
    id: 'wordpress-hosting',
    name: 'WordPress Hosting',
    aliases: ['wordpress hosting', 'wp hosting', 'wordpress host', 'managed wordpress'],
  },
  {
    id: 'woocommerce',
    name: 'WooCommerce',
    aliases: ['woocommerce', 'woo commerce', 'woocommerce hosting', 'woo hosting'],
  },
  {
    id: 'hosting',
    name: 'Hosting',
    aliases: ['web hosting', 'hosting', 'host', 'hosting provider', 'hosting service'],
  },
  {
    id: 'vps',
    name: 'VPS',
    aliases: ['vps', 'vps hosting', 'virtual private server', 'virtual server'],
  },
  {
    id: 'website-builder',
    name: 'Website Builder',
    aliases: ['website builder', 'site builder', 'web builder', 'website maker', 'drag and drop builder'],
  },
  {
    id: 'cloud-hosting',
    name: 'Cloud Hosting',
    aliases: ['cloud hosting', 'cloud host', 'cloud server', 'cloud platform'],
  },
  {
    id: 'agency-hosting',
    name: 'Agency Hosting',
    aliases: ['agency hosting', 'reseller hosting', 'white label hosting', 'agency host'],
  },
  {
    id: 'nodejs-hosting',
    name: 'Node.js App Hosting',
    aliases: ['node.js hosting', 'nodejs hosting', 'node hosting', 'node.js app', 'nodejs app hosting'],
  },
  {
    id: 'ecommerce-builder',
    name: 'E-commerce Website Builder',
    aliases: ['ecommerce website builder', 'e-commerce builder', 'online store builder', 'ecommerce builder', 'shop builder'],
  },
  {
    id: 'nocode-builder',
    name: 'No Code App Builder (Horizons)',
    aliases: ['no code app builder', 'nocode builder', 'no-code builder', 'horizons', 'app builder', 'no code platform'],
  },
  {
    id: 'domains',
    name: 'Domains',
    aliases: ['domains', 'domain name', 'domain registrar', 'domain registration', 'buy domain'],
  },
  {
    id: 'email-marketing',
    name: 'E-mail Marketing Tool',
    aliases: ['email marketing', 'e-mail marketing', 'email marketing tool', 'email marketing software', 'newsletter tool'],
  },
]

export function getNicheById(id: string): Niche | undefined {
  return NICHES.find((n) => n.id === id)
}

export function getNicheKeywords(nicheId: string): string[] {
  const niche = getNicheById(nicheId)
  return niche ? niche.aliases : []
}
