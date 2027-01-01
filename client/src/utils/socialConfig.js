// Social Media Account Audit configuration integrated from social-audit.zip
const P = 'Platform:Instagram|Facebook|YouTube|LinkedIn|X';

// [key, title, columns]. A column "Name:a|b" is a dropdown.
export const SOCIAL_SECTIONS = [
  ['profile', 'Profile setup', [P, 'Handle', 'Bio complete:Yes|No', 'Link in bio:Yes|No', 'Verified:Yes|No']],
  ['growth', 'Audience growth', [P, 'Followers now', 'Followers 30 days ago']],
  ['content', 'Content performance (last 30 days)', [P, 'Posts', 'Reels / videos', 'Reach', 'Engagements']],
  ['posts', 'Best and weakest posts', [P, 'Post link or title', 'Result:Best|Weakest', 'Why']],
  ['audience', 'Audience profile', [P, 'Top cities', 'Age group', 'Gender split']],
  ['community', 'Comments and messages', [P, 'Unanswered', 'Average reply time (hours)']],
  ['ads', 'Paid ads', [P, 'Spend (₹)', 'Impressions', 'Clicks', 'Conversions', 'Revenue (₹)']],
  ['influencers', 'Influencer activity', ['Influencer', P, 'Followers', 'Cost (₹)', 'Result']],
  ['competitors', 'Competitor comparison', ['Competitor', P, 'Followers', 'Posts per month']],
];

export function createEmptySocialData() {
  const obj = {};
  SOCIAL_SECTIONS.forEach(([key]) => {
    obj[key] = { rows: [{}], shots: [], remarks: '' };
  });
  return obj;
}

export function computeSocialSummary(data = {}) {
  const num = (v) => parseFloat(String(v ?? '').replace(/[^0-9.-]/g, '')) || 0;
  const nonEmptyRows = (k) =>
    (data[k]?.rows || []).filter(
      (r) => r && typeof r === 'object' && Object.values(r).some((val) => val !== undefined && val !== null && String(val).trim() !== ''),
    );

  const profile = nonEmptyRows('profile');
  const growth = nonEmptyRows('growth');
  const content = nonEmptyRows('content');
  const posts = nonEmptyRows('posts');
  const audience = nonEmptyRows('audience');
  const community = nonEmptyRows('community');
  const ads = nonEmptyRows('ads');
  const influencers = nonEmptyRows('influencers');
  const competitors = nonEmptyRows('competitors');

  const allRows = [profile, growth, content, posts, audience, community, ads, influencers, competitors].flat();
  const platformsReviewed = new Set(allRows.map((r) => r.Platform).filter(Boolean)).size;
  const totalFollowers = growth.reduce((a, r) => a + num(r['Followers now']), 0);
  const totalReach = content.reduce((a, r) => a + num(r.Reach), 0);
  const totalEngagements = content.reduce((a, r) => a + num(r.Engagements), 0);
  const engagementRate = totalReach > 0 ? (totalEngagements / totalReach) * 100 : null;
  const adSpend = ads.reduce((a, r) => a + num(r['Spend (₹)']), 0);
  const adRevenue = ads.reduce((a, r) => a + num(r['Revenue (₹)']), 0);
  const adRoas = adSpend > 0 ? adRevenue / adSpend : null;
  const shotsCount = SOCIAL_SECTIONS.reduce((acc, [k]) => acc + (data[k]?.shots?.length || 0), 0);

  const sectionCounts = {
    profile: profile.length,
    growth: growth.length,
    content: content.length,
    posts: posts.length,
    audience: audience.length,
    community: community.length,
    ads: ads.length,
    influencers: influencers.length,
    competitors: competitors.length,
  };
  const completedModules = Object.values(sectionCounts).filter((c) => c > 0).length;

  return {
    platformsReviewed,
    totalFollowers,
    totalReach,
    totalEngagements,
    engagementRate,
    adSpend,
    adRevenue,
    adRoas,
    shotsCount,
    sectionCounts,
    completedModules,
    totalModules: SOCIAL_SECTIONS.length,
  };
}
