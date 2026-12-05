export interface VerifiedApifyServer {
  slug: string;
  title: string;
  category: string;
  pricing: string;
  description: string;
  oauthUrl: string;
  standbyUrl: string;
  storeUrl: string;
  tools: readonly string[];
}

export const APIFY_HUB_URL = 'https://craftcamp1.github.io/apify-mcp-servers/';
export const APIFY_HUB_REPO_URL = 'https://github.com/CraftCamp1/apify-mcp-servers';

export const VERIFIED_APIFY_SERVERS: readonly VerifiedApifyServer[] = [
  {
    slug: 'ats-career-jobs-mcp',
    title: 'ATS Jobs Scraper & API — Greenhouse, Lever, Ashby & MCP',
    category: 'Recruiting & Jobs',
    pricing: '$0 start fee · $0.0015/job FREE ($0.0008 GOLD+)',
    description:
      'Scrape live open job postings across Greenhouse, Lever, Ashby, Workable, SmartRecruiters, Recruitee, Teamtailor, and JSON-LD career sites — $0 Actor start fee.',
    oauthUrl: 'https://mcp.apify.com/?tools=salmon_chaparral/ats-career-jobs-mcp',
    standbyUrl: 'https://salmon-chaparral--ats-career-jobs-mcp.apify.actor/mcp',
    storeUrl: 'https://apify.com/salmon_chaparral/ats-career-jobs-mcp',
    tools: ['extract_company_jobs', 'detect_company_ats', 'search_jobs_across_companies'],
  },
  {
    slug: 'domain-contact-tech-enricher',
    title: 'Domain Contact Scraper, Email Hygiene & Tech Stack (MCP)',
    category: 'Lead Gen & Enrichment',
    pricing: '$0 start fee · $0.0025/domain FREE ($0.0012 GOLD+)',
    description:
      'Scrape company domain emails, phones, socials, DNS MX/SPF/DMARC email hygiene, RDAP domain age, and 70+ tech stacks — $0 start fee, unreachable domains free.',
    oauthUrl: 'https://mcp.apify.com/?tools=salmon_chaparral/domain-contact-tech-enricher',
    standbyUrl: 'https://salmon-chaparral--domain-contact-tech-enricher.apify.actor/mcp',
    storeUrl: 'https://apify.com/salmon_chaparral/domain-contact-tech-enricher',
    tools: ['enrich_domain', 'verify_email_hygiene', 'detect_tech_stack'],
  },
  {
    slug: 'shopify-store-intel',
    title: 'Shopify Store Scraper: App Detector, Products & Emails (MCP)',
    category: 'E-commerce',
    pricing: '$0 start fee · $0.003/store FREE ($0.0015 GOLD+)',
    description:
      'Verify Shopify storefronts, detect 130+ installed apps & ad pixels, extract store emails/socials, and export full product catalogs — $0 start fee, non-Shopify free.',
    oauthUrl: 'https://mcp.apify.com/?tools=salmon_chaparral/shopify-store-intel',
    standbyUrl: 'https://salmon-chaparral--shopify-store-intel.apify.actor/mcp',
    storeUrl: 'https://apify.com/salmon_chaparral/shopify-store-intel',
    tools: ['profile_shopify_store', 'detect_shopify_apps', 'extract_shopify_products'],
  },
  {
    slug: 'seo-llms-auditor',
    title: 'llms.txt & AI Crawler Checker: Technical SEO & GEO (MCP)',
    category: 'SEO & AI Readiness',
    pricing: '$0 start fee · $0.004/page FREE ($0.0018 GOLD+)',
    description:
      'Check GPTBot/ClaudeBot/PerplexityBot robots.txt rules, llms.txt soft-404s, XML/gzip sitemaps, JSON-LD, and technical SEO/GEO — $0 Actor start fee.',
    oauthUrl: 'https://mcp.apify.com/?tools=salmon_chaparral/seo-llms-auditor',
    standbyUrl: 'https://salmon-chaparral--seo-llms-auditor.apify.actor/mcp',
    storeUrl: 'https://apify.com/salmon_chaparral/seo-llms-auditor',
    tools: ['audit_page_seo', 'audit_ai_readiness', 'extract_sitemap_urls'],
  },
  {
    slug: 'mobile-app-store-intel',
    title: 'App Store & Google Play Scraper: Reviews, Charts & ASO (MCP)',
    category: 'App Store Analytics',
    pricing: '$0 start fee · $0.0015/app FREE ($0.0006 GOLD+)',
    description:
      'Search Apple App Store and Google Play, track top free/paid/grossing charts, and extract ratings, ASO metadata, and user reviews — $0 Actor start fee.',
    oauthUrl: 'https://mcp.apify.com/?tools=salmon_chaparral/mobile-app-store-intel',
    standbyUrl: 'https://salmon-chaparral--mobile-app-store-intel.apify.actor/mcp',
    storeUrl: 'https://apify.com/salmon_chaparral/mobile-app-store-intel',
    tools: ['search_mobile_apps', 'get_app_profile', 'get_app_reviews', 'get_app_store_charts'],
  },
  {
    slug: 'apify-mcp-all',
    title: 'All 5 Verified Apify MCP Servers ($0 Start Bundle)',
    category: 'All-in-One Bundle',
    pricing: '$0 start fee across all 5 servers · $5/mo free Apify credit',
    description:
      'Single Streamable HTTP OAuth endpoint exposing all 5 live $0-start-fee salmon_chaparral Apify MCP servers.',
    oauthUrl:
      'https://mcp.apify.com/?tools=salmon_chaparral/ats-career-jobs-mcp,salmon_chaparral/domain-contact-tech-enricher,salmon_chaparral/shopify-store-intel,salmon_chaparral/seo-llms-auditor,salmon_chaparral/mobile-app-store-intel',
    standbyUrl:
      'https://mcp.apify.com/?tools=salmon_chaparral/ats-career-jobs-mcp,salmon_chaparral/domain-contact-tech-enricher,salmon_chaparral/shopify-store-intel,salmon_chaparral/seo-llms-auditor,salmon_chaparral/mobile-app-store-intel',
    storeUrl: APIFY_HUB_URL,
    tools: [
      'extract_company_jobs',
      'enrich_domain',
      'profile_shopify_store',
      'audit_page_seo',
      'search_mobile_apps',
    ],
  },
];

export function buildClaudeCodeAddCommand(server: VerifiedApifyServer): string {
  return `claude mcp add --transport http ${server.slug} "${server.oauthUrl}"`;
}

export type McpConfigTarget = 'vscode' | 'cursor' | 'claude' | 'windsurf' | 'generic';
export type TransportMode = 'oauth' | 'standby';

export function getContainerKeyForTarget(target: McpConfigTarget): 'servers' | 'mcpServers' {
  return target === 'vscode' ? 'servers' : 'mcpServers';
}

export function getDefaultPathForTarget(target: McpConfigTarget): string {
  switch (target) {
    case 'vscode':
      return '.vscode/mcp.json';
    case 'cursor':
      return '.cursor/mcp.json';
    case 'claude':
      return 'claude_desktop_config.json';
    case 'windsurf':
      return 'mcp_config.json';
    case 'generic':
    default:
      return 'mcp.json';
  }
}

export function buildServerEntry(
  server: VerifiedApifyServer,
  target: McpConfigTarget,
  transport: TransportMode,
  timeoutMs = 30000
): Record<string, unknown> {
  const url = transport === 'standby' ? server.standbyUrl : server.oauthUrl;
  const entry: Record<string, unknown> =
    target === 'windsurf'
      ? {
          serverUrl: url,
          timeout: timeoutMs,
        }
      : {
          type: 'http',
          url,
          timeout: timeoutMs,
        };

  if (transport === 'standby' && server.slug !== 'apify-mcp-all') {
    entry.headers = {
      Authorization: 'Bearer ${env:APIFY_TOKEN}',
    };
  }
  return entry;
}

/**
 * Safely merges a verified Apify MCP server into an existing (or empty) JSON MCP config string.
 * Produces clean, 0-warning JSON compliant with all 16 MCP Config Guard rules.
 */
export function mergeServerIntoJsonConfig(
  existingText: string,
  server: VerifiedApifyServer,
  target: McpConfigTarget,
  transport: TransportMode = 'oauth',
  timeoutMs = 30000
): string {
  const containerKey = getContainerKeyForTarget(target);
  let parsed: Record<string, unknown> = {};

  if (existingText.trim().length > 0) {
    const raw = JSON.parse(existingText) as unknown;
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
      throw new Error('Existing MCP config root must be a JSON object.');
    }
    parsed = { ...(raw as Record<string, unknown>) };
  }

  const existingContainer = parsed[containerKey];
  const serversMap: Record<string, unknown> =
    typeof existingContainer === 'object' && existingContainer !== null && !Array.isArray(existingContainer)
      ? { ...(existingContainer as Record<string, unknown>) }
      : {};

  serversMap[server.slug] = buildServerEntry(server, target, transport, timeoutMs);
  parsed[containerKey] = serversMap;

  return JSON.stringify(parsed, null, 2) + '\n';
}
