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
/** Flip to true once Wave-2 Actors (#6-#10) are public on Apify Store. */
exports.WAVE2_LIVE_DEFAULT = false;
exports.VERIFIED_APIFY_SERVERS = [
    {
        slug: 'ats-career-jobs-mcp',
        title: 'ATS Jobs Scraper & API — Greenhouse, Lever, Ashby & MCP',
        category: 'Recruiting & Jobs',
        pricing: '$0 start fee · $0.0015/job FREE ($0.0008 GOLD+)',
        description: 'Scrape live open job postings across Greenhouse, Lever, Ashby, Workable, SmartRecruiters, Recruitee, Teamtailor, and JSON-LD career sites — $0 Actor start fee.',
        oauthUrl: 'https://mcp.apify.com/?tools=salmon_chaparral/ats-career-jobs-mcp',
        standbyUrl: 'https://salmon-chaparral--ats-career-jobs-mcp.apify.actor/mcp',
        storeUrl: 'https://apify.com/salmon_chaparral/ats-career-jobs-mcp',
        tools: ['extract_company_jobs', 'detect_company_ats', 'search_jobs_across_companies'],
        wave: 1,
        status: 'live',
    },
    {
        slug: 'domain-contact-tech-enricher',
        title: 'Domain Contact Scraper, Email Hygiene & Tech Stack (MCP)',
        category: 'Lead Gen & Enrichment',
        pricing: '$0 start fee · $0.0025/domain FREE ($0.0012 GOLD+)',
        description: 'Scrape company domain emails, phones, socials, DNS MX/SPF/DMARC email hygiene, RDAP domain age, and 70+ tech stacks — $0 start fee, unreachable domains free.',
        oauthUrl: 'https://mcp.apify.com/?tools=salmon_chaparral/domain-contact-tech-enricher',
        standbyUrl: 'https://salmon-chaparral--domain-contact-tech-enricher.apify.actor/mcp',
        storeUrl: 'https://apify.com/salmon_chaparral/domain-contact-tech-enricher',
        tools: ['enrich_domain', 'verify_email_hygiene', 'detect_tech_stack'],
        wave: 1,
        status: 'live',
    },
    {
        slug: 'shopify-store-intel',
        title: 'Shopify Store Scraper: App Detector, Products & Emails (MCP)',
        category: 'E-commerce',
        pricing: '$0 start fee · $0.003/store FREE ($0.0015 GOLD+)',
        description: 'Verify Shopify storefronts, detect 130+ installed apps & ad pixels, extract store emails/socials, and export full product catalogs — $0 start fee, non-Shopify free.',
        oauthUrl: 'https://mcp.apify.com/?tools=salmon_chaparral/shopify-store-intel',
        standbyUrl: 'https://salmon-chaparral--shopify-store-intel.apify.actor/mcp',
        storeUrl: 'https://apify.com/salmon_chaparral/shopify-store-intel',
        tools: ['profile_shopify_store', 'detect_shopify_apps', 'extract_shopify_products'],
        wave: 1,
        status: 'live',
    },
    {
        slug: 'seo-llms-auditor',
        title: 'llms.txt & AI Crawler Checker: Technical SEO & GEO (MCP)',
        category: 'SEO & AI Readiness',
        pricing: '$0 start fee · $0.004/page FREE ($0.0018 GOLD+)',
        description: 'Check GPTBot/ClaudeBot/PerplexityBot robots.txt rules, llms.txt soft-404s, XML/gzip sitemaps, JSON-LD, and technical SEO/GEO — $0 Actor start fee.',
        oauthUrl: 'https://mcp.apify.com/?tools=salmon_chaparral/seo-llms-auditor',
        standbyUrl: 'https://salmon-chaparral--seo-llms-auditor.apify.actor/mcp',
        storeUrl: 'https://apify.com/salmon_chaparral/seo-llms-auditor',
        tools: ['audit_page_seo', 'audit_ai_readiness', 'extract_sitemap_urls'],
        wave: 1,
        status: 'live',
    },
    {
        slug: 'mobile-app-store-intel',
        title: 'App Store & Google Play Scraper: Reviews, Charts & ASO (MCP)',
        category: 'App Store Analytics',
        pricing: '$0 start fee · $0.0015/app FREE ($0.0006 GOLD+)',
        description: 'Search Apple App Store and Google Play, track top free/paid/grossing charts, and extract ratings, ASO metadata, and user reviews — $0 Actor start fee.',
        oauthUrl: 'https://mcp.apify.com/?tools=salmon_chaparral/mobile-app-store-intel',
        standbyUrl: 'https://salmon-chaparral--mobile-app-store-intel.apify.actor/mcp',
        storeUrl: 'https://apify.com/salmon_chaparral/mobile-app-store-intel',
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
        title: 'Google News, RSS Feed & Article Markdown Scraper (MCP)',
        category: 'News & Content',
        pricing: '$0 start fee · $0.0005/item FREE ($0.0002 GOLD+)',
        description: 'Search Google News & Hacker News, parse RSS/Atom feeds, and extract clean Markdown articles — $0 Actor start fee.',
        oauthUrl: 'https://mcp.apify.com/?tools=salmon_chaparral/news-rss-article-mcp',
        standbyUrl: 'https://salmon-chaparral--news-rss-article-mcp.apify.actor/mcp',
        storeUrl: 'https://apify.com/salmon_chaparral/news-rss-article-mcp',
        tools: ['search_google_news', 'read_rss_feeds', 'search_hacker_news', 'extract_article_markdown'],
        wave: 2,
        status: 'staged',
    },
    {
        slug: 'prediction-markets-mcp',
        title: 'Polymarket & Kalshi Odds, Orderbook & Arb Scraper (MCP)',
        category: 'Markets & Finance',
        pricing: '$0 start fee · $0.001/market FREE ($0.0004 GOLD+)',
        description: 'Fetch live prediction market odds, L2 orderbooks, cross-venue spreads, and top movers across Polymarket & Kalshi — $0 start fee.',
        oauthUrl: 'https://mcp.apify.com/?tools=salmon_chaparral/prediction-markets-mcp',
        standbyUrl: 'https://salmon-chaparral--prediction-markets-mcp.apify.actor/mcp',
        storeUrl: 'https://apify.com/salmon_chaparral/prediction-markets-mcp',
        tools: ['search_prediction_markets', 'get_market_orderbook', 'compare_cross_venue_odds', 'get_top_movers_and_volume'],
        wave: 2,
        status: 'staged',
    },
    {
        slug: 'sec-edgar-filings-mcp',
        title: 'SEC EDGAR Scraper: 10-K/10-Q, XBRL, Form 4 & Form D (MCP)',
        category: 'Financial Filings',
        pricing: '$0 start fee · $0.002/filing FREE ($0.0008 GOLD+)',
        description: 'Query SEC EDGAR 10-K/10-Q/8-K filings, XBRL financials, insider Form 4 trades, and Form D funding — $0 start fee.',
        oauthUrl: 'https://mcp.apify.com/?tools=salmon_chaparral/sec-edgar-filings-mcp',
        standbyUrl: 'https://salmon-chaparral--sec-edgar-filings-mcp.apify.actor/mcp',
        storeUrl: 'https://apify.com/salmon_chaparral/sec-edgar-filings-mcp',
        tools: ['get_company_filings', 'get_xbrl_financials', 'get_insider_form4_trades', 'search_formd_funding', 'search_sec_filings_fulltext'],
        wave: 2,
        status: 'staged',
    },
    {
        slug: 'substack-podcast-intel',
        title: 'Substack & Apple Podcasts Scraper: Posts, RSS & Emails (MCP)',
        category: 'Media & Creators',
        pricing: '$0 start fee · $0.0025/creator FREE ($0.001 GOLD+)',
        description: 'Extract Substack newsletters/posts and Apple Podcasts metadata, host emails, charts, and reviews — $0 start fee.',
        oauthUrl: 'https://mcp.apify.com/?tools=salmon_chaparral/substack-podcast-intel',
        standbyUrl: 'https://salmon-chaparral--substack-podcast-intel.apify.actor/mcp',
        storeUrl: 'https://apify.com/salmon_chaparral/substack-podcast-intel',
        tools: ['search_substack_publications', 'get_substack_posts', 'search_podcasts_with_contacts', 'get_podcast_reviews_and_charts'],
        wave: 2,
        status: 'staged',
    },
    {
        slug: 'extension-plugin-intel',
        title: 'Chrome, Firefox, VS Code & WP Extension Scraper (MCP)',
        category: 'Marketplace Intel',
        pricing: '$0 start fee · $0.0015/listing FREE ($0.0006 GOLD+)',
        description: 'Profile and compare extensions/plugins across Chrome Web Store, Firefox AMO, VS Code, and WordPress — $0 start fee.',
        oauthUrl: 'https://mcp.apify.com/?tools=salmon_chaparral/extension-plugin-intel',
        standbyUrl: 'https://salmon-chaparral--extension-plugin-intel.apify.actor/mcp',
        storeUrl: 'https://apify.com/salmon_chaparral/extension-plugin-intel',
        tools: ['search_extensions_plugins', 'get_extension_details', 'get_extension_reviews', 'compare_niche_opportunities'],
        wave: 2,
        status: 'staged',
    },
];
exports.WAVE2_BUNDLE_SERVER = {
    slug: 'apify-mcp-all-10',
    title: 'All 10 Apify MCP Servers (Wave 1 Live + Wave 2 Staged Bundle)',
    category: 'All-in-One Bundle',
    pricing: '$0 start fee across all 10 servers · $5/mo free Apify credit',
    description: 'Single Streamable HTTP OAuth endpoint exposing all 5 live Wave-1 + 5 staged Wave-2 salmon_chaparral Apify MCP servers.',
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
    status: 'staged',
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
