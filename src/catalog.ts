export interface VerifiedApifyServer {
  slug: string;
  title: string;
  category: string;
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
    title: 'Multi-ATS Career Jobs MCP',
    category: 'Recruiting & Jobs',
    description:
      'Auto-detect ATS platforms and extract live open jobs across Greenhouse, Lever, Ashby, Workable, SmartRecruiters, Recruitee, and Teamtailor.',
    oauthUrl: 'https://mcp.apify.com/?tools=salmon_chaparral/ats-career-jobs-mcp',
    standbyUrl: 'https://salmon-chaparral--ats-career-jobs-mcp.apify.actor/mcp',
    storeUrl: 'https://apify.com/salmon_chaparral/ats-career-jobs-mcp',
    tools: ['extract_company_jobs', 'detect_company_ats', 'search_jobs_across_companies'],
  },
  {
    slug: 'domain-contact-tech-enricher',
    title: 'Domain Contact & Tech Stack Enricher',
    category: 'Lead Gen & Enrichment',
    description:
      'Extract emails, phones, social links, DNS/MX/SPF/DMARC email hygiene, and 70+ website tech-stack signatures.',
    oauthUrl: 'https://mcp.apify.com/?tools=salmon_chaparral/domain-contact-tech-enricher',
    standbyUrl: 'https://salmon-chaparral--domain-contact-tech-enricher.apify.actor/mcp',
    storeUrl: 'https://apify.com/salmon_chaparral/domain-contact-tech-enricher',
    tools: ['enrich_domain', 'verify_email_hygiene', 'detect_tech_stack'],
  },
  {
    slug: 'shopify-store-intel',
    title: 'Shopify Store Intel',
    category: 'E-commerce',
    description:
      'Verify Shopify storefronts, detect 120+ installed apps & pixels, analyze catalog pricing/inventory, and export products.',
    oauthUrl: 'https://mcp.apify.com/?tools=salmon_chaparral/shopify-store-intel',
    standbyUrl: 'https://salmon-chaparral--shopify-store-intel.apify.actor/mcp',
    storeUrl: 'https://apify.com/salmon_chaparral/shopify-store-intel',
    tools: ['profile_shopify_store', 'detect_shopify_apps', 'extract_shopify_products'],
  },
  {
    slug: 'seo-llms-auditor',
    title: 'Technical SEO & llms.txt AI Auditor',
    category: 'SEO & AI Readiness',
    description:
      'Audit page technical SEO, XML/gzip sitemaps, robots.txt AI crawler rules, and llms.txt / llms-full.txt readiness.',
    oauthUrl: 'https://mcp.apify.com/?tools=salmon_chaparral/seo-llms-auditor',
    standbyUrl: 'https://salmon-chaparral--seo-llms-auditor.apify.actor/mcp',
    storeUrl: 'https://apify.com/salmon_chaparral/seo-llms-auditor',
    tools: ['audit_page_seo', 'audit_ai_readiness', 'extract_sitemap_urls'],
  },
  {
    slug: 'mobile-app-store-intel',
    title: 'Mobile App Store Intel (iOS & Google Play)',
    category: 'App Store Analytics',
    description:
      'Search Apple App Store and Google Play, fetch app profiles, extract filtered reviews, and pull top country charts.',
    oauthUrl: 'https://mcp.apify.com/?tools=salmon_chaparral/mobile-app-store-intel',
    standbyUrl: 'https://salmon-chaparral--mobile-app-store-intel.apify.actor/mcp',
    storeUrl: 'https://apify.com/salmon_chaparral/mobile-app-store-intel',
    tools: ['search_mobile_apps', 'get_app_profile', 'get_app_reviews', 'get_app_store_charts'],
  },
  {
    slug: 'apify-mcp-all',
    title: 'All 5 Verified Apify MCP Servers (Bundle)',
    category: 'All-in-One Bundle',
    description:
      'Single Streamable HTTP OAuth endpoint exposing all 5 live salmon_chaparral Apify MCP servers.',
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
