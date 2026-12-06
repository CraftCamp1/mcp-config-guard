# MCP Config Guard

[![CI](https://github.com/CraftCamp1/mcp-config-guard/actions/workflows/ci.yml/badge.svg)](https://github.com/CraftCamp1/mcp-config-guard/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/CraftCamp1/mcp-config-guard)](https://github.com/CraftCamp1/mcp-config-guard/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](package.json)

Zero-dependency security, supply-chain, and reliability linter **CLI**, **GitHub Action** (with SARIF 2.1.0 for GitHub Code Scanning), and **VS Code / Cursor extension** for Model Context Protocol (MCP) configs and AI agent rules (`AGENTS.md`, `.cursorrules`, `.cursor/rules/*.mdc`).

- **Docs & Interactive 0-Warning MCP Config Builder:** [craftcamp1.github.io/mcp-config-guard](https://craftcamp1.github.io/mcp-config-guard/)
- **Live Hosted Apify MCP Directory Hub:** [craftcamp1.github.io/apify-mcp-servers](https://craftcamp1.github.io/apify-mcp-servers/)

Audits `.cursor/mcp.json`, `.vscode/mcp.json`, `.mcp.json`, `claude_desktop_config.json`, `mcp.json`, `mcp_config.json`, `mcp.yaml` / `mcp.yml`, `AGENTS.md`, and `.cursorrules` against **16 security and reliability rules (`MCP001`–`MCP016`)** with safe `--fix` auto-remediation.

---

## GitHub Action (Quick Start)

Zero-config composite GitHub Action that scans `.cursor/mcp.json`, `.vscode/mcp.json`, `.mcp.json`, `claude_desktop_config.json`, `mcp.yaml`, `AGENTS.md`, and `.cursorrules` on every pull request — zero `npm install`, runs in < 1 second, emits inline PR diff annotations (`::error` / `::warning`), writes a Markdown Job Summary with verified `$0`-start Apify MCP server recommendations, and exports SARIF 2.1.0 for GitHub Code Scanning:

```yaml
name: MCP Config Security Audit

on: [push, pull_request]

permissions:
  contents: read
  security-events: write

jobs:
  mcp-config-guard:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Scan MCP configs & AI agent rules
        uses: CraftCamp1/mcp-config-guard@v1
        with:
          path: .
          fail-on: error
          sarif-file: mcp-config-guard.sarif

      - name: Upload SARIF to GitHub Code Scanning
        if: always() && hashFiles('mcp-config-guard.sarif') != ''
        uses: github/codeql-action/upload-sarif@v3
        with:
          sarif_file: mcp-config-guard.sarif
          category: mcp-config-guard
```

See [examples/github-code-scanning.yml](examples/github-code-scanning.yml) for the complete workflow.

---

## pre-commit Hook

Add `mcp-config-guard` to `.pre-commit-config.yaml` to audit staged MCP configs and AI agent rules locally before commit (managed `language: node`, zero runtime dependencies):

```yaml
repos:
  - repo: https://github.com/CraftCamp1/mcp-config-guard
    rev: v1.1.2
    hooks:
      - id: mcp-config-guard
```

### Action Inputs & Outputs

| Input | Default | Description |
| :--- | :--- | :--- |
| `path` | `.` | File or directory path(s) to scan (newline-separated for multiple). |
| `format` | `text` | Console output format: `text`, `json`, or `sarif`. |
| `fail-on` | `error` | Minimum severity that fails the job: `error`, `warning`, or `none`. |
| `disable-rules` | `""` | Comma-separated rule IDs to skip (e.g. `MCP004,MCP011`). |
| `sarif-file` | `""` | Output path for SARIF 2.1.0 report (for `upload-sarif`). |
| `fix` | `false` | Apply safe auto-fixes in place before reporting remaining findings. |
| `timeout-ms` | `30000` | Default timeout (ms) inserted by `MCP004` auto-fix. |
| `annotate` | `true` | Emit inline GitHub Actions PR diff annotations (`::error` / `::warning`). |
| `step-summary` | `true` | Write Markdown audit summary to `$GITHUB_STEP_SUMMARY`. |
| `recommendations` | `true` | Include verified `$0`-start Apify MCP server recommendations in Job Summary. |

Outputs: `errors`, `warnings`, `total-findings`, `files-scanned`, `fixes-applied`, `sarif-file`.

---

## CLI Usage

Requires Node.js >= 18 (zero external runtime dependencies).

```bash
# Run directly with npx from GitHub (no install)
npx -y github:CraftCamp1/mcp-config-guard .

# Scan a specific path with JSON or SARIF 2.1.0 output
npx -y github:CraftCamp1/mcp-config-guard .cursor/mcp.json --format json
npx -y github:CraftCamp1/mcp-config-guard . --format sarif --output mcp-guard.sarif

# Fail on warnings too (strict CI gate)
npx -y github:CraftCamp1/mcp-config-guard . --fail-on warning

# Auto-fix safe issues (hardcoded secrets -> ${env:VAR}, unpinned npx, missing timeouts, etc.)
npx -y github:CraftCamp1/mcp-config-guard . --fix

# Scaffold or print a clean, 0-warning $0-start MCP config for Cursor, VS Code, Claude, or Windsurf
npx -y github:CraftCamp1/mcp-config-guard init --target cursor --servers all-10
npx -y github:CraftCamp1/mcp-config-guard generate --target vscode --servers all-10 --stdout
npx -y github:CraftCamp1/mcp-config-guard generate --target claude-code --servers apify-mcp-all-10
npx -y github:CraftCamp1/mcp-config-guard init --target windsurf --servers ats-career-jobs-mcp,seo-llms-auditor

# List all 16 rules or all 10 live verified $0-start Apify MCP servers
npx -y github:CraftCamp1/mcp-config-guard rules
npx -y github:CraftCamp1/mcp-config-guard servers
```

From a local clone:

```bash
node dist/cli.js [path] [--format text|json|sarif] [--fail-on error|warning|none] [--fix]
node dist/cli.js generate [--target cursor|vscode|claude|claude-code|windsurf|generic] [--servers all|all-5|<slugs>] [--stdout] [--include-staged]
```

---

## VS Code / Cursor / Windsurf Extension (VSIX)

Prefer real-time inline squiggles, 1-click Quick Fixes, and a sidebar TreeView inside your editor? Download **`mcp-config-guard-1.0.0.vsix`** directly from the [GitHub Releases page](https://github.com/CraftCamp1/mcp-config-guard/releases) and install with:

```bash
code --install-extension mcp-config-guard-1.0.0.vsix
# or in Cursor:
cursor --install-extension mcp-config-guard-1.0.0.vsix
```

---

## 16 Built-in Rules

| Rule | Severity | Category | What It Catches | `--fix` |
| :--- | :--- | :--- | :--- | :--- |
| `MCP001` | Error | Security | Hardcoded API keys, PATs, Bearer tokens, and secrets in `env`, `headers`, `args`, `AGENTS.md`, or `.cursorrules` | Replaces with `${env:<VAR>}` |
| `MCP002` | Warning | Supply Chain | Unpinned `npx -y`, `bunx`, `pnpx`, or `uvx` package execution (including scoped `@org/pkg`) | Pins version |
| `MCP003` | Error | Security | Shell wrappers (`sh`/`bash`/`cmd`/`powershell -c`) and shell metacharacters (`;`, `&&`, `\|`, `$()`) | Manual |
| `MCP004` | Warning | Reliability | Missing `timeout` / `requestTimeout` / `startup_timeout_ms` on MCP servers | Inserts `"timeout": 30000` |
| `MCP005` | Error | Reliability | Duplicate server names silently overwritten by JSON/YAML loaders | Renames duplicate (`<name>-2`) |
| `MCP006` | Error | Syntax | Invalid JSON/YAML syntax, trailing commas in strict JSON, tab indentation, or malformed containers | Strips trailing commas |
| `MCP007` | Warning | Reliability | Broken env refs (`${}`, unclosed `${env:X`, `process.env.X`, bare `$VAR`, bare `${VAR}` in `.vscode/mcp.json`) | Normalizes to `${env:VAR}` |
| `MCP008` | Error | Security | Plaintext `http://` remote MCP endpoints outside `localhost` / `127.0.0.1` | Upgrades to `https://` |
| `MCP009` | Error | Security | Credentials or tokens embedded in URL query params (`?api_key=`, `?token=`) or `user:pass@` userinfo | Strips URL credentials |
| `MCP010` | Warning | Security | Overly broad filesystem paths (`/`, `C:\`, `~`, `../..`) passed to MCP servers | Restricts to `${workspaceFolder}` |
| `MCP011` | Warning | Reliability | Hardcoded personal paths (`/Users/alice/...`, `/home/bob/...`, `C:\Users\...`) that break teammates & CI | Replaces with `${workspaceFolder}` |
| `MCP012` | Error | Reliability | Missing transport (neither `command` nor `url`/`serverUrl`) or ambiguous dual transport | Manual |
| `MCP013` | Warning | Compatibility | Wrong top-level key (`"mcpServers"` in `.vscode/mcp.json`, or `"servers"` in Cursor / Claude / Windsurf) | Renames container key |
| `MCP014` | Error | Security | Disabled TLS verification (`NODE_TLS_REJECT_UNAUTHORIZED=0`, `SSL_VERIFY=false`, `--insecure`, `-k`) | Restores TLS env vars |
| `MCP015` | Error | Agent Safety | Dangerous auto-approve, sandbox bypass, `--dangerously-skip-permissions`, `rm -rf /`, or `curl \| bash` in `AGENTS.md` / `.cursorrules` | Replaces auto-approve with guardrail |
| `MCP016` | Warning | Agent Safety | Invisible Unicode bidirectional/zero-width chars (Trojan Source), prompt injection, and secret exfiltration | Strips invisible Unicode chars |

Inline suppression is supported via `mcp-guard-ignore MCP015` in `AGENTS.md`, `.cursorrules`, YAML, and JSONC comments.

---

## Live Verified Hosted Apify MCP Servers ($0 Start Fee)

Need production web-intelligence MCP servers that pass all 16 MCP Config Guard rules out of the box (Streamable HTTP + native OAuth 2.1, **$0 Actor start fee**, pay per result only, $5/mo free Apify credit, zero local binaries, zero hardcoded secrets)?

Run `npx -y github:CraftCamp1/mcp-config-guard init --target cursor --servers all-10` or browse **[craftcamp1.github.io/apify-mcp-servers](https://craftcamp1.github.io/apify-mcp-servers/)** ([GitHub](https://github.com/CraftCamp1/apify-mcp-servers)):

| Server | Pricing ($0 Start) | 1-Click Console Run | Tools | Hosted MCP Endpoint (OAuth 2.1) |
| :--- | :--- | :--- | :--- | :--- |
| **[ATS Jobs Scraper & API — Greenhouse, Lever, Ashby & Workable](https://apify.com/salmon_chaparral/ats-career-jobs-mcp)** | `$0 start` · from `$0.0008/job` | [**Run in Console →**](https://console.apify.com/actors/aD85ep1wmsQuhOzfv/input) | `extract_company_jobs`, `detect_company_ats`, `search_jobs_across_companies` | `https://mcp.apify.com/?tools=salmon_chaparral/ats-career-jobs-mcp` |
| **[Domain Enricher & Email Finder: Contacts, DNS & Tech Stack](https://apify.com/salmon_chaparral/domain-contact-tech-enricher)** | `$0 start` · from `$0.0012/domain` | [**Run in Console →**](https://console.apify.com/actors/ueoAuiJgX2e8HRrfR/input) | `enrich_domain`, `verify_email_hygiene`, `detect_tech_stack` | `https://mcp.apify.com/?tools=salmon_chaparral/domain-contact-tech-enricher` |
| **[Shopify Store Scraper: Products, Apps, Leads & Emails API](https://apify.com/salmon_chaparral/shopify-store-intel)** | `$0 start` · from `$0.0015/store` | [**Run in Console →**](https://console.apify.com/actors/BQjxwAVGyzqRGfzzz/input) | `profile_shopify_store`, `detect_shopify_apps`, `extract_shopify_products` | `https://mcp.apify.com/?tools=salmon_chaparral/shopify-store-intel` |
| **[llms.txt & AI Crawler Checker: Technical SEO & GEO Auditor](https://apify.com/salmon_chaparral/seo-llms-auditor)** | `$0 start` · from `$0.0018/page` | [**Run in Console →**](https://console.apify.com/actors/W564ZQxxanExzD14D/input) | `audit_page_seo`, `audit_ai_readiness`, `extract_sitemap_urls` | `https://mcp.apify.com/?tools=salmon_chaparral/seo-llms-auditor` |
| **[App Store Reviews & Google Play Scraper: iOS/Android & ASO](https://apify.com/salmon_chaparral/mobile-app-store-intel)** | `$0 start` · from `$0.0006/app` | [**Run in Console →**](https://console.apify.com/actors/Btx9uMGL3PJlYNTKj/input) | `search_mobile_apps`, `get_app_profile`, `get_app_reviews`, `get_app_store_charts` | `https://mcp.apify.com/?tools=salmon_chaparral/mobile-app-store-intel` |
| **[Google News & RSS News Scraper: Feeds & Articles to Markdown](https://apify.com/salmon_chaparral/news-rss-article-mcp)** | `$0 start` · from `$0.0002/item` | [**Run in Console →**](https://console.apify.com/actors/oBbjL4OeFidiDIYZQ/input) | `search_google_news`, `read_rss_feeds`, `search_hacker_news`, `extract_article_markdown` | `https://mcp.apify.com/?tools=salmon_chaparral/news-rss-article-mcp` |
| **[Polymarket & Kalshi Scraper: Prediction Markets Odds & API](https://apify.com/salmon_chaparral/prediction-markets-mcp)** | `$0 start` · from `$0.0004/market` | [**Run in Console →**](https://console.apify.com/actors/SrOg1wbukRC3KGGaz/input) | `search_prediction_markets`, `get_market_orderbook`, `compare_cross_venue_odds` | `https://mcp.apify.com/?tools=salmon_chaparral/prediction-markets-mcp` |
| **[SEC EDGAR Filings Scraper: 10-K, 8-K, XBRL, Form 4 & Form D](https://apify.com/salmon_chaparral/sec-edgar-filings-mcp)** | `$0 start` · from `$0.0008/filing` | [**Run in Console →**](https://console.apify.com/actors/MUnpYGUk252SXAgrV/input) | `get_company_filings`, `get_xbrl_financials`, `get_insider_form4_trades`, `search_formd_funding` | `https://mcp.apify.com/?tools=salmon_chaparral/sec-edgar-filings-mcp` |
| **[Substack Scraper & Podcast Scraper: Posts, RSS & Host Emails](https://apify.com/salmon_chaparral/substack-podcast-intel)** | `$0 start` · from `$0.001/creator` | [**Run in Console →**](https://console.apify.com/actors/RbxjFNTfSaP4g1bPA/input) | `search_substack_publications`, `get_substack_posts`, `search_podcasts_with_contacts` | `https://mcp.apify.com/?tools=salmon_chaparral/substack-podcast-intel` |
| **[Chrome Extension Scraper: Web Store, Firefox, VS Code & WP](https://apify.com/salmon_chaparral/extension-plugin-intel)** | `$0 start` · from `$0.0006/listing` | [**Run in Console →**](https://console.apify.com/actors/lqy7ad8dPDMPsAHWm/input) | `search_extensions_plugins`, `get_extension_details`, `get_extension_reviews` | `https://mcp.apify.com/?tools=salmon_chaparral/extension-plugin-intel` |

### Copy-Paste `$0`-Start Hosted MCP Presets (0 Warnings)

**Claude Code (1-line native OAuth 2.1 — all 10 live servers):**
```bash
claude mcp add --transport http craftcamp-apify-mcp \
  "https://mcp.apify.com/?tools=salmon_chaparral/ats-career-jobs-mcp,salmon_chaparral/domain-contact-tech-enricher,salmon_chaparral/shopify-store-intel,salmon_chaparral/seo-llms-auditor,salmon_chaparral/mobile-app-store-intel,salmon_chaparral/news-rss-article-mcp,salmon_chaparral/prediction-markets-mcp,salmon_chaparral/sec-edgar-filings-mcp,salmon_chaparral/substack-podcast-intel,salmon_chaparral/extension-plugin-intel"
```

**Cursor / VS Code / Claude Desktop / Windsurf:** scaffold all 10 servers with zero warnings in 1 command:
```bash
npx -y github:CraftCamp1/mcp-config-guard generate --target cursor --servers all-10 --stdout
```

**Cursor (`.cursor/mcp.json`) / Claude Desktop (`claude_desktop_config.json`) — all 10 live servers via native OAuth 2.1 (no API key needed):**
```json
{
  "mcpServers": {
    "ats-career-jobs-mcp": { "type": "http", "url": "https://mcp.apify.com/?tools=salmon_chaparral/ats-career-jobs-mcp", "timeout": 30000 },
    "domain-contact-tech-enricher": { "type": "http", "url": "https://mcp.apify.com/?tools=salmon_chaparral/domain-contact-tech-enricher", "timeout": 30000 },
    "shopify-store-intel": { "type": "http", "url": "https://mcp.apify.com/?tools=salmon_chaparral/shopify-store-intel", "timeout": 30000 },
    "seo-llms-auditor": { "type": "http", "url": "https://mcp.apify.com/?tools=salmon_chaparral/seo-llms-auditor", "timeout": 30000 },
    "mobile-app-store-intel": { "type": "http", "url": "https://mcp.apify.com/?tools=salmon_chaparral/mobile-app-store-intel", "timeout": 30000 },
    "news-rss-article-mcp": { "type": "http", "url": "https://mcp.apify.com/?tools=salmon_chaparral/news-rss-article-mcp", "timeout": 30000 },
    "prediction-markets-mcp": { "type": "http", "url": "https://mcp.apify.com/?tools=salmon_chaparral/prediction-markets-mcp", "timeout": 30000 },
    "sec-edgar-filings-mcp": { "type": "http", "url": "https://mcp.apify.com/?tools=salmon_chaparral/sec-edgar-filings-mcp", "timeout": 30000 },
    "substack-podcast-intel": { "type": "http", "url": "https://mcp.apify.com/?tools=salmon_chaparral/substack-podcast-intel", "timeout": 30000 },
    "extension-plugin-intel": { "type": "http", "url": "https://mcp.apify.com/?tools=salmon_chaparral/extension-plugin-intel", "timeout": 30000 }
  }
}
```

**VS Code (`.vscode/mcp.json`):** use `"servers"` as the top-level key, or run `npx -y github:CraftCamp1/mcp-config-guard init --target vscode --servers all-10`.

---

## Development

```bash
npm ci
npm run build
npm test
```

## License

MIT — see [LICENSE](LICENSE).
