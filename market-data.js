/* ==========================================================================
   Wonderful Indonesia — Regional Market Intelligence Dataset
   Shared by public /data (B2B Market Insights) & /dashboard (Internal Analytics)
   Sources: BPS & Ministry of Tourism Regional Datasets (as of 10 Dec 2026)
   ========================================================================== */

export const MONTHS_2026 = [
  { key: 'jan', short: 'Jan', full: 'January' },
  { key: 'feb', short: 'Feb', full: 'February' },
  { key: 'mar', short: 'Mar', full: 'March' },
  { key: 'apr', short: 'Apr', full: 'April' },
  { key: 'may', short: 'May', full: 'May' },
  { key: 'jun', short: 'Jun', full: 'June' },
  { key: 'jul', short: 'Jul', full: 'July' },
  { key: 'aug', short: 'Aug', full: 'August' },
  { key: 'sep', short: 'Sep', full: 'September' },
  { key: 'oct', short: 'Oct', full: 'October' },
  { key: 'nov', short: 'Nov', full: 'November' },
  { key: 'dec', short: 'Dec', full: 'December' },
];

export const MARKETS_DATA = [
  {
    id: 'australia',
    name: 'Australia',
    code: 'AU',
    eventFilter: 'australia',
    color: '#2563eb',
    darkColor: '#60a5fa',
    arrivals2026: [146107, 107437, 130718, 157960, 155028, 167500, 188254, 171937, 177354, 180240, null, null],
    arrivals2025Total: 1754791,
    los2025: 9.33,
    aspa2025: 1436.81,
    b2bHeadline: 'High-Frequency Long-Stay Leisure & Multi-Island Market',
    b2bBrief:
      'Australia remains Indonesia’s largest regional volume driver with steady year-round air capacity and a 9.33-day average stay—ideal for twin-center itineraries combining Bali with Lombok, Labuan Bajo, or West Sumatra.',
    peakWindow: 'Jul – Oct (Peak 188,254 in Jul)',
    packageFit: '7–10 Nights · Resort, Wellness & Beyond-Bali',
    topGateways2026: [
      { label: 'Ngurah Rai, Bali (Air)', value: 1464566 },
      { label: 'Soekarno-Hatta, Banten (Air)', value: 67146 },
      { label: 'Batam, Kepri (Sea)', value: 11705 },
      { label: 'Tanjung Uban, Kepri (Sea)', value: 8108 },
      { label: 'Kualanamu, North Sumatra (Air)', value: 4755 },
    ],
    topDestinations2026: [
      { label: 'Bali', value: 1469224 },
      { label: 'Jakarta', value: 67223 },
      { label: 'Riau Islands (Kepri)', value: 20358 },
      { label: 'North Sumatra', value: 4755 },
      { label: 'West Sumatra', value: 3132 },
    ],
    b2bHighlights: [
      { title: 'School & Winter Sun Surge', detail: 'Arrivals climb above 167k/month from June through October, peaking at 188,254 in July.' },
      { title: 'Emerging Sumatran & Kepri Demand', detail: 'North Sumatra (+12.1% vs 2025 Jan–Oct) and Riau Islands (+27.9%) show growing interest beyond Bali.' },
      { title: 'Strong Trip Duration', detail: '9.33-day average stay supports multi-stop packages, surf & wellness retreats, and family villas.' },
    ],
  },
  {
    id: 'south-korea',
    name: 'South Korea',
    code: 'KR',
    eventFilter: 'korea',
    color: '#e11d48',
    darkColor: '#fb7185',
    arrivals2026: [45175, 40508, 29763, 34749, 35092, 34894, 47677, 49420, 37047, 40009, null, null],
    arrivals2025Total: null,
    los2025: 7.79,
    aspa2025: 1609.0,
    b2bHeadline: 'Highest-Spending East Asian Market Driven by Experience & Value',
    b2bBrief:
      'South Korean travelers record the highest Average Spending per Arrival ($1,609.00) among all four tracked markets. Demand peaks in July–August and January, aligning strongly with wellness, boutique luxury, and curated local craft experiences.',
    peakWindow: 'Jul – Aug & Jan (Peak 49,420 in Aug)',
    packageFit: '5–8 Nights · Wellness, Honeymoon & Boutique Culture',
    trends2027: [
      { label: 'Pilgra-merch (Exclusive Local Products)', stat: '61%', note: 'Travel specifically for products sold only in-destination (coffee, batik, crafts).' },
      { label: 'Currency Chasers (Value for Money)', stat: '54%', note: 'Switched destinations for stronger exchange-rate purchasing power.' },
      { label: 'Grand Odysseys (Heritage & Architecture)', stat: '44%', note: 'Inspired by iconic architecture (44%) and historical narratives (35%).' },
      { label: 'Signal Severance (Digital Detox)', stat: '35%', note: 'Limit device usage to immerse in nature and local culture.' },
      { label: 'Gym-cation (Fitness & Wellness Stays)', stat: '31%', note: 'Select accommodations for fitness, spa, and active recovery facilities.' },
      { label: 'Multi-mooning (Mini-Honeymoons)', stat: '31%', note: 'Take or consider multiple short-haul honeymoon and anniversary getaways.' },
      { label: 'Sound Bound (Live Local Music)', stat: '24%', note: 'Seek authentic music and cultural performances at distinctive local venues.' },
    ],
    b2bHighlights: [
      { title: 'Beyond-Bali Quiet Luxury', detail: 'Off-the-beaten-path and serene coastal/highland destinations fit the 35% digital-detox preference.' },
      { title: 'High-Spend Honeymoon & Anniversary Fit', detail: '7.79-day LOS + $1,609 spend supports curated villa, spa, and OTA-ready romantic packages.' },
      { title: 'Craft & Coffee Gifting Appeal', detail: '61% seek place-exclusive goods—ideal for artisan workshops, specialty coffee, and batik experiences.' },
    ],
  },
  {
    id: 'japan',
    name: 'Japan',
    code: 'JP',
    eventFilter: 'japan',
    color: '#0d9488',
    darkColor: '#2dd4bf',
    arrivals2026: [21990, 31358, 30244, 28462, 30651, 29702, 34636, 49789, 48177, 33745, null, null],
    arrivals2025Total: null,
    los2025: 6.48,
    aspa2025: 1280.0,
    b2bHeadline: 'Late-Summer Surge & High-Trust Cultural Heritage Market',
    b2bBrief:
      'Japanese arrivals show a sharp +44% seasonal surge in August–September (nearly 50,000 arrivals/month), making early summer trade contracting and direct-flight packaging essential for wholesalers and corporate planners.',
    peakWindow: 'Aug – Sep (Peak 49,789 in Aug)',
    packageFit: '5–7 Nights · Heritage, Wellness, Golf & MICE',
    b2bHighlights: [
      { title: 'Sharp August–September Peak', detail: 'Obon and Silver Week drive 97,966 combined arrivals across Aug–Sep—almost 29% of Jan–Oct volume.' },
      { title: 'Curated Cultural & UNESCO Circuits', detail: '6.48-day average stay pairs naturally with Bali + Yogyakarta (Borobudur/Prambanan) heritage itineraries.' },
      { title: 'Corporate & Quality Hospitality Fit', detail: '$1,280 average spend favors trusted 4–5 star resorts, wellness spas, marine leisure, and incentive groups.' },
    ],
  },
  {
    id: 'new-zealand',
    name: 'New Zealand',
    code: 'NZ',
    eventFilter: 'new-zealand',
    color: '#d97706',
    darkColor: '#fbbf24',
    arrivals2026: [9892, 9186, 11037, 14587, 15112, 18210, 22481, 19595, 18212, 16568, null, null],
    arrivals2025Total: 181081,
    los2025: 10.6,
    aspa2025: 1535.19,
    b2bHeadline: 'Longest-Staying Visitors Across East Asia & Oceania',
    b2bBrief:
      'New Zealand visitors stay an average of 10.60 days—the longest of all four markets—and spend $1,535.19 per arrival, creating strong margins for multi-destination adventure, eco-luxury, and winter-escape packages.',
    peakWindow: 'Jun – Sep (Peak 22,481 in Jul)',
    packageFit: '10–14 Nights · Multi-Island Eco, Surf & Luxury',
    topGateways2026: [
      { label: 'Ngurah Rai, Bali (Air)', value: 142116 },
      { label: 'Soekarno-Hatta, Banten (Air)', value: 5949 },
      { label: 'Tanjung Uban, Kepri (Sea)', value: 1949 },
      { label: 'Batam, Kepri (Sea)', value: 1249 },
      { label: 'Kualanamu, North Sumatra (Air)', value: 607 },
    ],
    topDestinations2026: [
      { label: 'Bali', value: 142488 },
      { label: 'Jakarta', value: 5949 },
      { label: 'Riau Islands (Kepri)', value: 3275 },
      { label: 'North Sumatra', value: 607 },
      { label: 'West Nusa Tenggara (Lombok)', value: 358 },
    ],
    b2bHighlights: [
      { title: '10.60-Day Average Stay (#1)', detail: 'Longest trip duration in the region—ideal for Bali + Lombok, Komodo, or Sumatra nature circuits.' },
      { title: 'Southern Winter Escape (Jun–Sep)', detail: 'Monthly arrivals more than double from Feb (9,186) to July (22,481) during New Zealand winter.' },
      { title: 'High Per-Trip Value ($1,535.19)', detail: 'Second-highest spend per arrival, supporting boutique resorts, dive charters, and guided eco-tours.' },
    ],
  },
];

// Internal-only competitor benchmark (Australia Outbound Arrivals, 2025 vs 2026 P)
// Displayed exclusively inside /dashboard (not on public B2B pages)
export const COMPETITOR_BENCHMARK_AU = [
  { country: 'Indonesia', y2025: 1754791, y2026: 1582535, period2026: 'Jan–Oct 2026' },
  { country: 'Singapore', y2025: 1267428, y2026: 1043580, period2026: 'Jan–Oct 2026' },
  { country: 'Japan', y2025: 1058378, y2026: 873950, period2026: 'Jan–Oct 2026' },
  { country: 'Thailand', y2025: 800403, y2026: 713109, period2026: 'Jan–Nov 2026' },
  { country: 'Vietnam', y2025: 548471, y2026: 542970, period2026: 'Jan–Oct 2026' },
  { country: 'Hong Kong', y2025: 469299, y2026: 426188, period2026: 'Jan–Oct 2026' },
  { country: 'Malaysia', y2025: 496940, y2026: 375518, period2026: 'Jan–Sep 2026' },
  { country: 'Philippines', y2025: 359646, y2026: 155342, period2026: 'Jan–May 2026' },
];
