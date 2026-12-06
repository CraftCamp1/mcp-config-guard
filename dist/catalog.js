"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WAVE2_BUNDLE_SERVER = exports.STAGED_WAVE2_APIFY_SERVERS = exports.VERIFIED_APIFY_SERVERS = exports.WAVE2_LIVE_DEFAULT = exports.APIFY_HUB_REPO_URL = exports.APIFY_HUB_URL = void 0;
exports.getCatalogServers = getCatalogServers;
exports.buildClaudeCodeAddCommand = buildClaudeCodeAddCommand;
exports.getContainerKeyForTarget = getContainerKeyForTarget;
exports.getDefaultPathForTarget = getDefaultPathForTarget;
exports.buildServerEntry = buildServerEntry;
exports.mergeServerIntoJsonConfig = mergeServerIntoJsonConfig;
exports.APIFY_HUB_URL = 'https://craftcamp1.github.io/apify-mcp-servers/';
exports.APIFY_HUB_REPO_URL = 'https://github.com/CraftCamp1/apify-mcp-servers';
/** Wave-2 Actors (#6-#10) are live & public on Apify Store alongside Wave-1 (#1-#5). */
exports.WAVE2_LIVE_DEFAULT = true;
exports.VERIFIED_APIFY_SERVERS = [
    {
        slug: 'ats-career-jobs-mcp',
        title: 'ATS Jobs Scraper & API — Greenhouse, Lever, Ashby & Workable',
        category: 'Recruiting & Jobs',
        storeCategories: ['JOBS', 'DEVELOPER_TOOLS', 'AUTOMATION'],
        pricing: '$0 start fee · $0.0015/job FREE ($0.0008 GOLD+)',
        description: 'Scrape live open jobs from Greenhouse, Lever, Ashby, Workable, SmartRecruiters, Recruitee, Teamtailor & JSON-LD — auto-detects ATS with no API key. $0 start, $1.50/1K jobs.',
        oauthUrl: 'https://mcp.apify.com/?tools=salmon_chaparral/ats-career-jobs-mcp',
        standbyUrl: 'https://salmon-chaparral--ats-career-jobs-mcp.apify.actor/mcp',
        storeUrl: 'https://apify.com/salmon_chaparral/ats-career-jobs-mcp',
        consoleUrl: 'https://console.apify.com/actors/aD85ep1wmsQuhOzfv/input',
        tools: ['extract_company_jobs', 'detect_company_ats', 'search_jobs_across_companies'],
        wave: 1,
        status: 'live',
    },
    {
        slug: 'domain-contact-tech-enricher',
        title: 'Domain & Company Enricher: Emails, Phones, DNS & Tech',
        category: 'Lead Gen & Enrichment',
        storeCategories: ['LEAD_GENERATION', 'BUSINESS', 'SEO_TOOLS'],
        pricing: '$0 start fee · $0.0025/domain FREE ($0.0012 GOLD+)',
        description: 'Bulk domain & lead enrichment: extract B2B emails, phones, social links, DNS MX/SPF/DMARC deliverability hygiene & 70+ tech stack signals — no API key. $0 start, $2.50/1K domains.',
        oauthUrl: 'https://mcp.apify.com/?tools=salmon_chaparral/domain-contact-tech-enricher',
        standbyUrl: 'https://salmon-chaparral--domain-contact-tech-enricher.apify.actor/mcp',
        storeUrl: 'https://apify.com/salmon_chaparral/domain-contact-tech-enricher',
        consoleUrl: 'https://console.apify.com/actors/ueoAuiJgX2e8HRrfR/input',
        tools: ['enrich_domain', 'verify_email_hygiene', 'detect_tech_stack'],
        wave: 1,
        status: 'live',
    },
    {
        slug: 'shopify-store-intel',
        title: 'Shopify Store Leads Scraper: Products, Apps, Emails & API',
        category: 'E-commerce',
        storeCategories: ['ECOMMERCE', 'LEAD_GENERATION', 'AUTOMATION'],
        pricing: '$0 start fee · $0.003/store FREE ($0.0015 GOLD+)',
        description: 'Scrape any Shopify store for B2B leads, product catalogs, variant prices, inventory, store emails & 130+ installed Shopify apps & pixels — no API key. $0 start, $0.50/1K products.',
        oauthUrl: 'https://mcp.apify.com/?tools=salmon_chaparral/shopify-store-intel',
        standbyUrl: 'https://salmon-chaparral--shopify-store-intel.apify.actor/mcp',
        storeUrl: 'https://apify.com/salmon_chaparral/shopify-store-intel',
        consoleUrl: 'https://console.apify.com/actors/BQjxwAVGyzqRGfzzz/input',
        tools: ['profile_shopify_store', 'detect_shopify_apps', 'extract_shopify_products'],
        wave: 1,
        status: 'live',
    },
    {
        slug: 'seo-llms-auditor',
        title: 'llms.txt & AI Crawler Checker: GPTBot, ClaudeBot, Readiness',
        category: 'SEO & AI Readiness',
        storeCategories: ['SEO_TOOLS', 'AI', 'DEVELOPER_TOOLS'],
        pricing: '$0 start fee · $0.004/page FREE ($0.0018 GOLD+)',
        description: 'Check GPTBot, ClaudeBot, PerplexityBot & OAI-SearchBot access and bulk-audit llms.txt, robots.txt, XML sitemaps, canonicals & JSON-LD for SEO, GEO & AEO — no API key. $0 start, $4/1K pages.',
        oauthUrl: 'https://mcp.apify.com/?tools=salmon_chaparral/seo-llms-auditor',
        standbyUrl: 'https://salmon-chaparral--seo-llms-auditor.apify.actor/mcp',
        storeUrl: 'https://apify.com/salmon_chaparral/seo-llms-auditor',
        consoleUrl: 'https://console.apify.com/actors/W564ZQxxanExzD14D/input',
        tools: ['audit_page_seo', 'audit_ai_readiness', 'extract_sitemap_urls'],
        wave: 1,
        status: 'live',
    },
    {
        slug: 'mobile-app-store-intel',
        title: 'App Store Reviews & Google Play Scraper: iOS/Android & ASO',
        category: 'App Store Analytics',
        storeCategories: ['DEVELOPER_TOOLS', 'LEAD_GENERATION', 'SEO_TOOLS'],
        pricing: '$0 start fee · $0.0015/app FREE ($0.0006 GOLD+)',
        description: 'Scrape Apple App Store & Google Play apps, ASO keyword rankings, top free/paid/grossing charts, metadata, ratings & user reviews — no API key. $0 start, $0.20/1K reviews.',
        oauthUrl: 'https://mcp.apify.com/?tools=salmon_chaparral/mobile-app-store-intel',
        standbyUrl: 'https://salmon-chaparral--mobile-app-store-intel.apify.actor/mcp',
        storeUrl: 'https://apify.com/salmon_chaparral/mobile-app-store-intel',
        consoleUrl: 'https://console.apify.com/actors/Btx9uMGL3PJlYNTKj/input',
        tools: ['search_mobile_apps', 'get_app_profile', 'get_app_reviews', 'get_app_store_charts'],
        wave: 1,
        status: 'live',
    },
    {
        slug: 'apify-mcp-all',
        title: 'All 5 Verified Apify MCP Servers ($0 Start Bundle)',
        category: 'All-in-One Bundle',
        pricing: '$0 start fee across all 5 servers · $5/mo free Apify credit',
        description: 'Single Streamable HTTP OAuth endpoint exposing all 5 live $0-start-fee salmon_chaparral Apify MCP servers.',
        oauthUrl: 'https://mcp.apify.com/?tools=salmon_chaparral/ats-career-jobs-mcp,salmon_chaparral/domain-contact-tech-enricher,salmon_chaparral/shopify-store-intel,salmon_chaparral/seo-llms-auditor,salmon_chaparral/mobile-app-store-intel',
        standbyUrl: 'https://mcp.apify.com/?tools=salmon_chaparral/ats-career-jobs-mcp,salmon_chaparral/domain-contact-tech-enricher,salmon_chaparral/shopify-store-intel,salmon_chaparral/seo-llms-auditor,salmon_chaparral/mobile-app-store-intel',
        storeUrl: exports.APIFY_HUB_URL,
        consoleUrl: exports.APIFY_HUB_URL,
        tools: [
            'extract_company_jobs',
            'enrich_domain',
            'profile_shopify_store',
            'audit_page_seo',
            'search_mobile_apps',
        ],
        wave: 1,
        status: 'live',
    },
];
exports.STAGED_WAVE2_APIFY_SERVERS = [
    {
        slug: 'news-rss-article-mcp',
        title: 'Google News & RSS News Scraper: Feeds & Articles to Markdown',
        category: 'News & Content',
        storeCategories: ['NEWS', 'SEO_TOOLS', 'AUTOMATION'],
        pricing: '$0 start fee · $0.0005/item FREE ($0.0002 GOLD+)',
        description: 'Scrape Google News by keyword, aggregate RSS/Atom/JSON feeds, search Hacker News & extract clean full-text Markdown article bodies — no API key. $0 start, $0.50/1K news items.',
        oauthUrl: 'https://mcp.apify.com/?tools=salmon_chaparral/news-rss-article-mcp',
        standbyUrl: 'https://salmon-chaparral--news-rss-article-mcp.apify.actor/mcp',
        storeUrl: 'https://apify.com/salmon_chaparral/news-rss-article-mcp',
        consoleUrl: 'https://console.apify.com/actors/oBbjL4OeFidiDIYZQ/input',
        tools: ['search_google_news', 'read_rss_feeds', 'search_hacker_news', 'extract_article_markdown'],
        wave: 2,
        status: 'live',
    },
    {
        slug: 'prediction-markets-mcp',
        title: 'Polymarket & Kalshi Scraper: Prediction Markets Odds & API',
        category: 'Markets & Finance',
        storeCategories: ['DEVELOPER_TOOLS', 'AUTOMATION', 'NEWS'],
        pricing: '$0 start fee · $0.001/market FREE ($0.0004 GOLD+)',
        description: 'Get live prediction market odds from Polymarket, Kalshi, Manifold & Metaculus — YES/NO prices, implied probability, L2 orderbooks & arbitrage spreads, no API key. $0 start, $1.00/1K markets.',
        oauthUrl: 'https://mcp.apify.com/?tools=salmon_chaparral/prediction-markets-mcp',
        standbyUrl: 'https://salmon-chaparral--prediction-markets-mcp.apify.actor/mcp',
        storeUrl: 'https://apify.com/salmon_chaparral/prediction-markets-mcp',
        consoleUrl: 'https://console.apify.com/actors/SrOg1wbukRC3KGGaz/input',
        tools: ['search_prediction_markets', 'get_market_orderbook', 'compare_cross_venue_odds', 'get_top_movers_and_volume'],
        wave: 2,
        status: 'live',
    },
    {
        slug: 'sec-edgar-filings-mcp',
        title: 'SEC EDGAR Filings Scraper: 10-K, 8-K, XBRL, Form 4 & Form D',
        category: 'Financial Filings',
        storeCategories: ['BUSINESS', 'LEAD_GENERATION', 'DEVELOPER_TOOLS'],
        pricing: '$0 start fee · $0.002/filing FREE ($0.0008 GOLD+)',
        description: 'Scrape official SEC EDGAR 10-K, 10-Q & 8-K filings, normalized XBRL financial statements, Form 4 insider trades & Form D startup funding leads — no API key. $0 start, $2.00/1K filings.',
        oauthUrl: 'https://mcp.apify.com/?tools=salmon_chaparral/sec-edgar-filings-mcp',
        standbyUrl: 'https://salmon-chaparral--sec-edgar-filings-mcp.apify.actor/mcp',
        storeUrl: 'https://apify.com/salmon_chaparral/sec-edgar-filings-mcp',
        consoleUrl: 'https://console.apify.com/actors/MUnpYGUk252SXAgrV/input',
        tools: ['get_company_filings', 'get_xbrl_financials', 'get_insider_form4_trades', 'search_formd_funding', 'search_sec_filings_fulltext'],
        wave: 2,
        status: 'live',
    },
    {
        slug: 'substack-podcast-intel',
        title: 'Substack Scraper & Podcast Scraper: Posts, RSS & Host Emails',
        category: 'Media & Creators',
        storeCategories: ['NEWS', 'SOCIAL_MEDIA', 'LEAD_GENERATION'],
        pricing: '$0 start fee · $0.0025/creator FREE ($0.001 GOLD+)',
        description: 'Scrape Substack newsletters & full Markdown posts plus Apple Podcasts top charts, listener reviews, RSS episodes & verified podcast host contact emails — no API key. $0 start, $0.80/1K posts.',
        oauthUrl: 'https://mcp.apify.com/?tools=salmon_chaparral/substack-podcast-intel',
        standbyUrl: 'https://salmon-chaparral--substack-podcast-intel.apify.actor/mcp',
        storeUrl: 'https://apify.com/salmon_chaparral/substack-podcast-intel',
        consoleUrl: 'https://console.apify.com/actors/RbxjFNTfSaP4g1bPA/input',
        tools: ['search_substack_publications', 'get_substack_posts', 'search_podcasts_with_contacts', 'get_podcast_reviews_and_charts'],
        wave: 2,
        status: 'live',
    },
    {
        slug: 'extension-plugin-intel',
        title: 'Chrome Extension Scraper: Web Store, Firefox, VS Code & WP',
        category: 'Marketplace Intel',
        storeCategories: ['DEVELOPER_TOOLS', 'AUTOMATION', 'ECOMMERCE'],
        pricing: '$0 start fee · $0.0015/listing FREE ($0.0006 GOLD+)',
        description: 'Scrape Chrome Web Store extensions, Firefox Add-ons (AMO), VS Code Marketplace & WordPress.org plugins: user counts, ratings, versions & user reviews — no API key. $0 start, $0.30/1K reviews.',
        oauthUrl: 'https://mcp.apify.com/?tools=salmon_chaparral/extension-plugin-intel',
        standbyUrl: 'https://salmon-chaparral--extension-plugin-intel.apify.actor/mcp',
        storeUrl: 'https://apify.com/salmon_chaparral/extension-plugin-intel',
        consoleUrl: 'https://console.apify.com/actors/lqy7ad8dPDMPsAHWm/input',
        tools: ['search_extensions_plugins', 'get_extension_details', 'get_extension_reviews', 'compare_niche_opportunities'],
        wave: 2,
        status: 'live',
    },
];
exports.WAVE2_BUNDLE_SERVER = {
    slug: 'apify-mcp-all-10',
    title: 'All 10 Verified Apify MCP Servers (Wave 1 + Wave 2 $0 Start Bundle)',
    category: 'All-in-One Bundle',
    pricing: '$0 start fee across all 10 servers · $5/mo free Apify credit',
    description: 'Single Streamable HTTP OAuth endpoint exposing all 10 live Wave-1 & Wave-2 salmon_chaparral Apify MCP servers.',
    oauthUrl: 'https://mcp.apify.com/?tools=' +
        [
            ...exports.VERIFIED_APIFY_SERVERS.filter((s) => s.slug !== 'apify-mcp-all'),
            ...exports.STAGED_WAVE2_APIFY_SERVERS,
        ]
            .map((s) => `salmon_chaparral/${s.slug}`)
            .join(','),
    standbyUrl: 'https://mcp.apify.com/?tools=' +
        [
            ...exports.VERIFIED_APIFY_SERVERS.filter((s) => s.slug !== 'apify-mcp-all'),
            ...exports.STAGED_WAVE2_APIFY_SERVERS,
        ]
            .map((s) => `salmon_chaparral/${s.slug}`)
            .join(','),
    storeUrl: exports.APIFY_HUB_URL,
    consoleUrl: exports.APIFY_HUB_URL,
    tools: [
        'extract_company_jobs',
        'enrich_domain',
        'profile_shopify_store',
        'audit_page_seo',
        'search_mobile_apps',
        'search_google_news',
        'search_prediction_markets',
        'get_company_filings',
        'search_substack_publications',
        'search_extensions_plugins',
    ],
    wave: 2,
    status: 'live',
};
function getCatalogServers(options = {}) {
    const includeStaged = options.includeStaged ?? exports.WAVE2_LIVE_DEFAULT;
    if (!includeStaged) {
        return exports.VERIFIED_APIFY_SERVERS;
    }
    return [...exports.VERIFIED_APIFY_SERVERS, ...exports.STAGED_WAVE2_APIFY_SERVERS, exports.WAVE2_BUNDLE_SERVER];
}
function buildClaudeCodeAddCommand(server, transport = 'oauth') {
    const isBundle = server.slug === 'apify-mcp-all' || server.slug === 'apify-mcp-all-10';
    const url = transport === 'standby' && !isBundle ? server.standbyUrl : server.oauthUrl;
    const authFlag = transport === 'standby' && !isBundle ? ' --header "Authorization: Bearer $APIFY_TOKEN"' : '';
    return `claude mcp add --transport http ${server.slug}${authFlag} "${url}"`;
}
function getContainerKeyForTarget(target) {
    return target === 'vscode' ? 'servers' : 'mcpServers';
}
function getDefaultPathForTarget(target) {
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
function buildServerEntry(server, target, transport, timeoutMs = 30000) {
    const url = transport === 'standby' ? server.standbyUrl : server.oauthUrl;
    const entry = target === 'windsurf'
        ? {
            serverUrl: url,
            timeout: timeoutMs,
        }
        : {
            type: 'http',
            url,
            timeout: timeoutMs,
        };
    if (transport === 'standby' && server.slug !== 'apify-mcp-all' && server.slug !== 'apify-mcp-all-10') {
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
function mergeServerIntoJsonConfig(existingText, server, target, transport = 'oauth', timeoutMs = 30000) {
    const containerKey = getContainerKeyForTarget(target);
    let parsed = {};
    if (existingText.trim().length > 0) {
        const raw = JSON.parse(existingText);
        if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
            throw new Error('Existing MCP config root must be a JSON object.');
        }
        parsed = { ...raw };
    }
    const existingContainer = parsed[containerKey];
    const serversMap = typeof existingContainer === 'object' && existingContainer !== null && !Array.isArray(existingContainer)
        ? { ...existingContainer }
        : {};
    serversMap[server.slug] = buildServerEntry(server, target, transport, timeoutMs);
    parsed[containerKey] = serversMap;
    return JSON.stringify(parsed, null, 2) + '\n';
}
