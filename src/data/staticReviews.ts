import { ApiReviewsResponse, FieldDef, MilestoneDef } from '../types/review';

export const LEVEL_1_MILESTONES: MilestoneDef[] = [
  { id: 'M1', title: 'Founder & Team Registration' },
  { id: 'M2', title: 'Idea & Problem Validation' },
  { id: 'M3', title: 'Startup Pitch & Business Plan' },
  { id: 'M4', title: 'GTM Day 1: Startup Identity & Public Building' },
];

export const LEVEL_1_FIELDS: FieldDef[] = [
  { key: 'founderProfile', label: 'Founder profile (background, experience, role)', milestone: 'M1' },
  { key: 'teamProfiles', label: 'Team members and roles', milestone: 'M1' },
  { key: 'projectCategory', label: 'Project category', milestone: 'M1' },
  { key: 'projectDescription', label: 'Startup/project profile (short description)', milestone: 'M1' },
  { key: 'githubUrl', label: 'GitHub profile or organisation URL', milestone: 'M1' },
  { key: 'linkedinUrl', label: 'Founder LinkedIn URL', milestone: 'M1' },
  { key: 'otherProfileLinks', label: 'Other profile links', milestone: 'M1' },

  { key: 'problemStatement', label: 'Problem statement', milestone: 'M2' },
  { key: 'problemImportance', label: 'Why does this problem matter?', milestone: 'M2' },
  { key: 'targetUsers', label: 'Target users', milestone: 'M2' },
  { key: 'existingAlternatives', label: 'Existing alternatives', milestone: 'M2' },
  { key: 'problemFrequency', label: 'How frequently does the problem occur?', milestone: 'M2' },
  { key: 'problemEvidence', label: 'Evidence of the problem (surveys, interviews or research)', milestone: 'M2' },

  { key: 'pitchDeckUrl', label: 'Pitch deck URL', milestone: 'M3' },
  { key: 'businessPlanUrl', label: 'Business plan URL', milestone: 'M3' },
  { key: 'proposedSolution', label: 'Proposed solution', milestone: 'M3' },
  { key: 'valueProposition', label: 'Value proposition', milestone: 'M3' },
  { key: 'marketResearch', label: 'Market research and TAM/SAM/SOM (with assumptions)', milestone: 'M3' },
  { key: 'competitorAnalysis', label: 'Competitor analysis', milestone: 'M3' },
  { key: 'businessModel', label: 'Business model and monetization', milestone: 'M3' },
  { key: 'whyBlockchain', label: 'Why is blockchain needed?', milestone: 'M3' },
  { key: 'whyMst', label: 'Why MST Blockchain?', milestone: 'M3' },
  { key: 'productRoadmap', label: 'Product roadmap', milestone: 'M3' },
  { key: 'executionPlan', label: 'Initial execution plan', milestone: 'M3' },

  { key: 'socialAccountLinks', label: 'Startup social account links (X, LinkedIn, Instagram…)', milestone: 'M4' },
  { key: 'brandAssetsUrl', label: 'Logo / brand identity URL', milestone: 'M4' },
  {
    key: 'publicPostLinks',
    label: 'Public post links (min 3: introduction, problem & solution, building-on-MST announcement tagging MST Blockchain)',
    milestone: 'M4',
  },
  { key: 'publicRoadmapUrl', label: 'Public build-in-progress roadmap URL', milestone: 'M4' },
  { key: 'communityChannelUrl', label: 'Community channel URL (Discord/Telegram, if any)', milestone: 'M4' },
  { key: 'gtmPlan', label: 'GTM plan', milestone: 'M4' },
];

export const STATIC_REVIEWS_RESPONSE: ApiReviewsResponse = {
  reviews: [
    {
      id: '6b0e5b97879f6cece8d8fd46',
      founderName: 'Ada Lovelace',
      founderEmail: 'ada11@example.com',
      teamName: 'Team Rocket',
      projectName: 'Kranti',
      pendingLevels: [
        {
          levelId: 1,
          name: 'Genesis',
          title: 'Level 1 — Genesis',
          submittedAt: '2026-12-01T05:49:01.866Z',
          milestones: LEVEL_1_MILESTONES,
          fields: LEVEL_1_FIELDS,
          data: {
            founderProfile:
              '8 years building distributed settlement systems and open-source developer tooling. Previously led platform engineering at a fintech payments startup.',
            teamProfiles:
              'Ada Lovelace (Founder & Protocol Architect) · Rohan Mehta (Full-Stack & Smart Contracts) · Elena Cruz (Product & Growth)',
            projectCategory: 'FinTech & Supply Chain Settlement',
            projectDescription:
              'Kranti provides verifiable invoice factoring and milestone-based escrow for small manufacturers working with overseas suppliers.',
            githubUrl: 'https://github.com/team-rocket-kranti',
            linkedinUrl: 'https://linkedin.com/in/adalovelace-builder',
            otherProfileLinks: 'https://builders-site-two.vercel.app',
            problemStatement:
              'Small component manufacturers wait 60 to 90 days for cross-border invoice settlement and face high factoring fees when trying to unlock working capital.',
            problemImportance:
              'Delayed working capital forces SMEs to turn down larger purchase orders or take expensive short-term credit lines.',
            targetUsers:
              'Export-focused SME manufacturers ($1M–$15M annual revenue) and regional trade finance cooperatives.',
            existingAlternatives:
              'Traditional bank letters of credit, manual invoice discounting brokers, and offline escrow agents.',
            problemFrequency:
              'Every shipment cycle — typically 4 to 12 times per month per supplier.',
            problemEvidence:
              'Conducted 28 structured interviews with textile and electronics exporters in Pune and Surat; 22 cited 45+ day cash-flow delays as their top operational bottleneck.',
            pitchDeckUrl: 'https://example.com/kranti/pitch-deck',
            businessPlanUrl: 'https://example.com/kranti/business-plan',
            proposedSolution:
              'Tokenized invoice milestones backed by verified shipping receipts, enabling instant fractional liquidity pools and automated settlement.',
            valueProposition:
              'Cuts settlement time from 60 days to under 24 hours while lowering factoring fees from 4.5% to 1.2%.',
            marketResearch:
              'TAM: $2.6T global trade finance gap · SAM: $180B South & Southeast Asia SME export factoring · SOM: $120M annualized invoice volume in Year 1.',
            competitorAnalysis:
              'Unlike legacy trade finance portals that require manual paperwork and 2-week underwriting, Kranti verifies shipping milestones programmatically.',
            businessModel:
              '0.8% platform settlement fee per funded invoice + $199/month enterprise dashboard subscription for buyers.',
            whyBlockchain:
              'Provides an immutable, shared audit trail across buyer, supplier, logistics carrier, and liquidity providers without a single custodian.',
            whyMst:
              'MST Blockchain offers deterministic finality, low transaction overhead for frequent milestone updates, and native ecosystem support for builders.',
            productRoadmap:
              'Month 1: Milestone escrow contracts & invoice upload flow · Month 2: Carrier webhook verification · Month 3: Pilot with 5 exporters.',
            executionPlan:
              'Complete testnet audit by week 4, onboard 5 design-partner manufacturers from our interview cohort, and launch closed beta.',
            socialAccountLinks: 'https://x.com/krantiprotocol',
            brandAssetsUrl: 'https://example.com/kranti/brand-kit',
            publicPostLinks:
              'https://x.com/krantiprotocol/status/1001\nhttps://x.com/krantiprotocol/status/1002\nhttps://x.com/krantiprotocol/status/1003',
            publicRoadmapUrl: 'https://example.com/kranti/public-roadmap',
            communityChannelUrl: 'https://t.me/krantiprotocol',
            gtmPlan:
              'Direct founder outreach to 40 export association members, weekly build-in-public updates on X, and co-hosted workshops with logistics partners.',
          },
        },
      ],
    },
    {
      id: '6b0e5b97879f6cece8d8fd47',
      founderName: 'Maya Lin',
      founderEmail: 'maya@ledgerpulse.io',
      teamName: 'LedgerPulse Labs',
      projectName: 'LedgerPulse',
      pendingLevels: [
        {
          levelId: 1,
          name: 'Genesis',
          title: 'Level 1 — Genesis',
          submittedAt: '2026-11-29T16:40:00.000Z',
          milestones: LEVEL_1_MILESTONES,
          fields: LEVEL_1_FIELDS,
          data: {
            founderProfile:
              'Former staff backend engineer in treasury automation; CPA and systems architect focused on verifiable accounting.',
            teamProfiles:
              'Maya Lin (CEO & Backend) · Jason Wu (Frontend & Data Visualization)',
            projectCategory: 'FinTech & Treasury Ops',
            projectDescription:
              'Continuous multi-wallet and bank reconciliation with cryptographic audit proofs for Web3 and hybrid SaaS finance teams.',
            githubUrl: 'https://github.com/ledgerpulse-labs',
            linkedinUrl: 'https://linkedin.com/in/mayalin-fintech',
            otherProfileLinks: 'https://ledgerpulse.io',
            problemStatement:
              'Startups operating across fiat bank accounts and on-chain treasuries spend 20+ hours each month manually matching transactions before board reporting.',
            problemImportance:
              'Misstated runway and uncategorized gas or vendor transfers delay audits and fundraising due diligence.',
            targetUsers: 'Seed to Series B startup CFOs, controllers, and crypto-native operations teams.',
            existingAlternatives: 'Manual CSV exports into QuickBooks, spreadsheets, and legacy crypto tax trackers.',
            problemFrequency: 'Daily bookkeeping and weekly/monthly close cycles.',
            problemEvidence:
              'Surveyed 35 startup finance leads; 82% use two or more disconnected spreadsheets to reconcile treasury balances.',
            pitchDeckUrl: 'https://example.com/ledgerpulse/deck',
            businessPlanUrl: 'https://example.com/ledgerpulse/plan',
            proposedSolution:
              'Automated rule engine that syncs MST wallet events, Stripe payouts, and Mercury accounts into a single verifiable ledger.',
            valueProposition: 'Reduces monthly close from 4 days to 2 hours with audit-ready proof hashes.',
            marketResearch: 'TAM: $14B accounting automation · SAM: $1.8B hybrid Web3/SaaS finance teams · SOM: 500 paying teams in 18 months.',
            competitorAnalysis: 'Existing crypto subledgers lack deep SaaS ARR/burn metrics; LedgerPulse unifies both.',
            businessModel: 'Tiered SaaS subscription: $149/mo Starter, $499/mo Growth.',
            whyBlockchain: 'Anchored reconciliation snapshots let auditors verify ledger integrity without exposing raw customer PII.',
            whyMst: 'Fast block confirmations and low-cost state anchoring make daily proof checkpoints economical.',
            productRoadmap: 'Q1: MST indexer + Mercury connector · Q2: Automated board pack PDF & auditor view.',
            executionPlan: 'Ship MVP connector in 3 weeks and run closed beta with 10 accelerator cohort startups.',
            socialAccountLinks: 'https://x.com/ledgerpulse',
            brandAssetsUrl: 'https://example.com/ledgerpulse/brand',
            publicPostLinks:
              'https://x.com/ledgerpulse/status/201\nhttps://x.com/ledgerpulse/status/202\nhttps://x.com/ledgerpulse/status/203',
            publicRoadmapUrl: 'https://example.com/ledgerpulse/roadmap',
            communityChannelUrl: 'https://discord.gg/ledgerpulse',
            gtmPlan: 'Partner with startup fractional CFO firms and publish open-source reconciliation templates.',
          },
        },
      ],
    },
    {
      id: '6b0e5b97879f6cece8d8fd48',
      founderName: 'Daniel Park',
      founderEmail: 'daniel@tracekit.dev',
      teamName: 'TraceKit Collective',
      projectName: 'TraceKit',
      pendingLevels: [
        {
          levelId: 1,
          name: 'Genesis',
          title: 'Level 1 — Genesis',
          submittedAt: '2026-11-28T11:15:00.000Z',
          milestones: LEVEL_1_MILESTONES,
          fields: LEVEL_1_FIELDS,
          data: {
            founderProfile: 'Developer tools engineer with 6 years building CI/CD observability plugins.',
            teamProfiles: 'Daniel Park (Founder & Core CLI) · Priya Nair (Web Dashboard)',
            projectCategory: 'Developer Tools',
            projectDescription:
              'Verifiable build provenance and deployment attestation checks integrated directly into GitHub pull requests.',
            githubUrl: 'https://github.com/tracekit-dev',
            linkedinUrl: 'https://linkedin.com/in/danielpark-dev',
            otherProfileLinks: 'https://tracekit.dev',
            problemStatement:
              'Engineering teams lack lightweight cryptographic proof that production artifacts match reviewed pull requests.',
            problemImportance: 'Supply-chain tampering and unverified hotfixes create compliance gaps for growing SaaS teams.',
            targetUsers: 'DevOps and platform engineering teams at 10–200 person software companies.',
            existingAlternatives: 'Heavy enterprise security suites or manual release checklists.',
            problemFrequency: 'On every production release or pull request merge.',
            problemEvidence: '19 engineering managers interviewed confirmed SOC2 release-attestation takes 1+ day per audit.',
            pitchDeckUrl: 'https://example.com/tracekit/deck',
            businessPlanUrl: 'https://example.com/tracekit/plan',
            proposedSolution: 'A 10-line GitHub Action that hashes build artifacts and records immutable attestation receipts.',
            valueProposition: 'Zero-config release provenance in under 60 seconds.',
            marketResearch: 'TAM: $9.2B DevSecOps · SAM: $1.1B mid-market CI compliance · SOM: 1,200 active repositories.',
            competitorAnalysis: 'Lighter and faster to adopt than enterprise binary authorization platforms.',
            businessModel: 'Free for open-source; $49/mo per team for private repositories.',
            whyBlockchain: 'Tamper-evident public timestamping of release hashes independent of CI vendor logs.',
            whyMst: 'Sub-second confirmation and predictable gas costs for high-frequency CI pipelines.',
            productRoadmap: 'Phase 1: GitHub Action + attestation explorer · Phase 2: GitLab & Docker registry support.',
            executionPlan: 'Publish CLI on npm, onboard 15 beta engineering teams, collect feedback.',
            socialAccountLinks: 'https://x.com/tracekitdev',
            brandAssetsUrl: 'https://example.com/tracekit/assets',
            publicPostLinks:
              'https://x.com/tracekitdev/status/301\nhttps://x.com/tracekitdev/status/302\nhttps://x.com/tracekitdev/status/303',
            publicRoadmapUrl: 'https://example.com/tracekit/roadmap',
            communityChannelUrl: 'https://discord.gg/tracekit',
            gtmPlan: 'Technical blog posts, GitHub Marketplace listing, and developer community demos.',
          },
        },
      ],
    },
    {
      id: '6b0e5b97879f6cece8d8fd49',
      founderName: 'Sora Takahashi',
      founderEmail: 'sora@fieldgrid.energy',
      teamName: 'FieldGrid',
      projectName: 'FieldGrid',
      pendingLevels: [],
      reviewedLevels: [
        {
          levelId: 1,
          name: 'Genesis',
          title: 'Level 1 — Genesis',
          submittedAt: '2026-11-24T09:20:00.000Z',
          milestones: LEVEL_1_MILESTONES,
          fields: LEVEL_1_FIELDS,
          data: {
            founderProfile: 'Clean energy systems engineer specializing in microgrid telemetry and DER verification.',
            teamProfiles: 'Sora Takahashi (Founder & Systems) · Liam Patel (IoT Firmware)',
            projectCategory: 'Climate & Energy',
            projectDescription:
              'Verifiable renewable energy generation certificates for community solar cooperatives.',
            githubUrl: 'https://github.com/fieldgrid-energy',
            linkedinUrl: 'https://linkedin.com/in/soratakahashi',
            otherProfileLinks: 'https://fieldgrid.energy',
            problemStatement:
              'Small solar microgrids cannot easily issue auditable green energy credits due to high registry certification costs.',
            problemImportance: 'Local clean energy operators miss 15–20% of potential revenue without verifiable credit issuance.',
            targetUsers: 'Community solar operators and commercial rooftop fleet owners.',
            existingAlternatives: 'Manual quarterly meter audits through centralized brokers.',
            problemFrequency: 'Continuous hourly/daily energy generation cycles.',
            problemEvidence: 'Pilot agreements signed with 3 regional solar cooperatives representing 4.2 MW capacity.',
            pitchDeckUrl: 'https://example.com/fieldgrid/deck',
            businessPlanUrl: 'https://example.com/fieldgrid/plan',
            proposedSolution: 'Automated inverter telemetry signing that mints fractional verifiable energy credits.',
            valueProposition: 'Cuts credit issuance overhead by 80% for installations under 5 MW.',
            marketResearch: 'TAM: $18B voluntary carbon & REC market · SAM: $2.4B distributed solar · SOM: 50 MW onboarded.',
            competitorAnalysis: 'Purpose-built for sub-5MW installations ignored by legacy registries.',
            businessModel: '2% issuance fee on verified credit settlements.',
            whyBlockchain: 'Prevents double-counting of renewable megawatt-hours across regional buyers.',
            whyMst: 'Energy-efficient consensus aligned with climate-tech sustainability goals.',
            productRoadmap: 'Q1: Inverter adapter live · Q2: Automated buyer marketplace.',
            executionPlan: 'Deploy firmware bridges across 3 pilot sites and verify settlement reports.',
            socialAccountLinks: 'https://x.com/fieldgridenergy',
            brandAssetsUrl: 'https://example.com/fieldgrid/brand',
            publicPostLinks:
              'https://x.com/fieldgridenergy/status/401\nhttps://x.com/fieldgridenergy/status/402\nhttps://x.com/fieldgridenergy/status/403',
            publicRoadmapUrl: 'https://example.com/fieldgrid/roadmap',
            communityChannelUrl: 'https://t.me/fieldgrid',
            gtmPlan: 'Direct partnerships with solar EPC installers and regional sustainability buyers.',
          },
        },
      ],
    },
    {
      id: '6b0e5b97879f6cece8d8fd50',
      founderName: 'Claire Dubois',
      founderEmail: 'claire@certistamp.org',
      teamName: 'CertiStamp',
      projectName: 'CertiStamp',
      pendingLevels: [],
      reviewedLevels: [
        {
          levelId: 1,
          name: 'Genesis',
          title: 'Level 1 — Genesis',
          submittedAt: '2026-11-20T14:10:00.000Z',
          milestones: LEVEL_1_MILESTONES,
          fields: LEVEL_1_FIELDS,
          data: {
            founderProfile: 'EdTech product manager with 7 years leading university credentialing platforms.',
            teamProfiles: 'Claire Dubois (Product & Partnerships) · Noah Kim (Engineering)',
            projectCategory: 'Credentials & Identity',
            projectDescription:
              'Instant employer-verifiable micro-credentials and bootcamp completion certificates.',
            githubUrl: 'https://github.com/certistamp-org',
            linkedinUrl: 'https://linkedin.com/in/clairedubois',
            otherProfileLinks: 'https://certistamp.org',
            problemStatement:
              'Technical bootcamps and training academies spend weeks answering manual employer verification emails.',
            problemImportance: 'Graduates lose momentum in hiring pipelines when background verification stalls.',
            targetUsers: 'Coding academies, technical certification bodies, and HR screening teams.',
            existingAlternatives: 'PDF certificates that are easy to forge and require email verification.',
            problemFrequency: 'Thousands of graduate verifications per cohort.',
            problemEvidence: '14 training providers confirmed 6+ hours/week spent on manual verification requests.',
            pitchDeckUrl: 'https://example.com/certistamp/deck',
            businessPlanUrl: 'https://example.com/certistamp/plan',
            proposedSolution: 'One-click shareable verification links backed by issuer-signed credential hashes.',
            valueProposition: 'Instant zero-friction verification for employers without needing a crypto wallet.',
            marketResearch: 'TAM: $4.5B digital credentialing · SAM: $600M technical bootcamps · SOM: 120 institutions.',
            competitorAnalysis: 'Web-first verification UX that hides blockchain complexity from HR teams.',
            businessModel: '$99/month per issuing organization.',
            whyBlockchain: 'Credentials remain independently verifiable even if the issuing academy changes software vendors.',
            whyMst: 'Low-cost batch issuance and fast public verification lookups.',
            productRoadmap: 'Q1: CSV batch issuer · Q2: LinkedIn one-click badge export.',
            executionPlan: 'Onboard 5 regional tech academies from pilot waitlist.',
            socialAccountLinks: 'https://x.com/certistamp',
            brandAssetsUrl: 'https://example.com/certistamp/brand',
            publicPostLinks:
              'https://x.com/certistamp/status/501\nhttps://x.com/certistamp/status/502\nhttps://x.com/certistamp/status/503',
            publicRoadmapUrl: 'https://example.com/certistamp/roadmap',
            communityChannelUrl: 'https://discord.gg/certistamp',
            gtmPlan: 'Outbound partnerships with accelerator programs and developer bootcamps.',
          },
        },
      ],
    },
  ],
};
