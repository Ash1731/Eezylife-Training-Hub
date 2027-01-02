function makeImgLogo(src, alt, fit = 'contain') {
  return function BrandPngLogo() {
    return (
      <img
        src={src}
        alt={alt}
        className={`aa-brand-png${fit === 'cover' ? ' is-cover' : ''}`}
        loading="lazy"
      />
    );
  };
}

const AmazonLogo = makeImgLogo('/logos/amazon.png', 'Amazon');
const FlipkartLogo = makeImgLogo('/logos/flipkart.png', 'Flipkart', 'cover');
const MyntraLogo = makeImgLogo('/logos/myntra.png', 'Myntra');
const MeeshoLogo = makeImgLogo('/logos/meesho.png', 'Meesho', 'cover');
const BlinkitLogo = makeImgLogo('/logos/blinkit.png', 'Blinkit', 'cover');
const ZeptoLogo = makeImgLogo('/logos/zepto.png', 'Zepto', 'cover');
const InstamartLogo = makeImgLogo('/logos/instamart.png', 'Instamart', 'cover');
const BigBasketLogo = makeImgLogo('/logos/bigbasket.png', 'Big Basket', 'cover');
const InstagramLogo = makeImgLogo('/logos/instagram.png', 'Instagram', 'cover');
const FacebookLogo = makeImgLogo('/logos/facebook.png', 'Facebook', 'cover');
const LinkedInLogo = makeImgLogo('/logos/linkedin.png', 'LinkedIn', 'cover');

const JioMartLogo = () => (
  <svg viewBox="0 0 120 40" className="aa-brand-svg" aria-hidden="true">
    <circle cx="32" cy="20" r="14" fill="#E31E24" />
    <text x="32" y="24.5" textAnchor="middle" fill="#FFFFFF" fontFamily="system-ui, sans-serif" fontWeight="900" fontSize="11.5">
      Jio
    </text>
    <text x="69" y="24.5" textAnchor="middle" fill="#E31E24" fontFamily="system-ui, sans-serif" fontWeight="800" fontSize="14.5">
      Mart
    </text>
  </svg>
);

export const DEFAULT_ENABLED_PORTALS = {
  amazon: true,
  flipkart: false,
  myntra: false,
  meesho: false,
  jiomart: false,
  blinkit: true,
  zepto: false,
  instamart: false,
  bigbasket: false,
  instagram: true,
  facebook: true,
  linkedin: false,
};

export const CHANNEL_GROUPS = [
  {
    key: 'ecom',
    title: 'E-Commerce',
    subtitle: 'Marketplaces',
    dotColor: '#f59e0b',
    portals: [
      { id: 'amazon', name: 'Amazon', accent: '#FF9900', tag: '16 Modules · .docx', Logo: AmazonLogo },
      { id: 'flipkart', name: 'Flipkart', accent: '#2874F0', tag: 'Marketplace Audit', Logo: FlipkartLogo },
      { id: 'myntra', name: 'Myntra', accent: '#FF3F6C', tag: 'Fashion Catalog', Logo: MyntraLogo },
      { id: 'meesho', name: 'Meesho', accent: '#570D48', tag: 'Value Commerce', Logo: MeeshoLogo },
      { id: 'jiomart', name: 'JioMart', accent: '#E31E24', tag: 'Retail Network', Logo: JioMartLogo },
    ],
  },
  {
    key: 'quick',
    title: 'Quick Commerce',
    subtitle: '10-minute delivery apps',
    dotColor: '#eab308',
    portals: [
      { id: 'blinkit', name: 'Blinkit', accent: '#EAB308', tag: '9 Modules · .docx', Logo: BlinkitLogo },
      { id: 'zepto', name: 'Zepto', accent: '#6D28D9', tag: 'Dark Store Audit', Logo: ZeptoLogo },
      { id: 'instamart', name: 'Instamart', accent: '#FC8019', tag: 'Quick Commerce', Logo: InstamartLogo },
      { id: 'bigbasket', name: 'Big Basket', accent: '#689F38', tag: 'Grocery Network', Logo: BigBasketLogo },
    ],
  },
  {
    key: 'social',
    title: 'Social Media',
    subtitle: 'Brand & performance channels',
    dotColor: '#9333ea',
    portals: [
      { id: 'instagram', name: 'Instagram', accent: '#DD2A7B', tag: '9 Modules · .docx', Logo: InstagramLogo },
      { id: 'facebook', name: 'Facebook', accent: '#1877F2', tag: '9 Modules · .docx', Logo: FacebookLogo },
      { id: 'linkedin', name: 'LinkedIn', accent: '#0A66C2', tag: 'B2B Brand Presence', Logo: LinkedInLogo },
    ],
  },
];

export const PORTAL_LOGOS = Object.fromEntries(
  CHANNEL_GROUPS.flatMap(g => g.portals.map(p => [p.id, p.Logo])),
);

export default function AuditChannelCards({
  selectedPlatform,
  enabledPortals = DEFAULT_ENABLED_PORTALS,
  isAdmin = false,
  togglingPortalId = '',
  onSelectPortal,
  onTogglePortal,
}) {
  return (
    <div className="aa-channels-showcase">
      {CHANNEL_GROUPS.map(group => {
        const liveCount = group.portals.filter(p => Boolean(enabledPortals[p.id])).length;
        return (
          <section key={group.key} className="aa-channel-section-card">
            <div className="aa-channel-section-head">
              <div className="aa-channel-title-wrap">
                <span className="aa-channel-dot" style={{ background: group.dotColor }} />
                <h3>{group.title.toUpperCase()}</h3>
                <span className="aa-channel-sub">{group.subtitle}</span>
              </div>
              <div className="aa-channel-badges">
                <span className="aa-portal-count-pill">
                  {group.portals.length} portals
                </span>
                {liveCount > 0 ? (
                  <span className="aa-portal-live-pill">{liveCount} Working</span>
                ) : (
                  <span className="aa-portal-soon-header-pill">Coming Soon</span>
                )}
              </div>
            </div>

            <div className="aa-portal-grid">
              {group.portals.map(portal => {
                const isLive = Boolean(enabledPortals[portal.id]);
                const isSelected = isLive && selectedPlatform === portal.id;
                const isBusy = togglingPortalId === portal.id;
                const Logo = portal.Logo;
                return (
                  <div
                    key={portal.id}
                    role="button"
                    tabIndex={0}
                    style={{ '--portal-accent': portal.accent || '#7d4a78' }}
                    className={`aa-portal-tile${isLive ? ' is-live' : ' is-soon'}${isSelected ? ' is-selected' : ''}`}
                    onClick={() => onSelectPortal?.({ ...portal, live: isLive }, group)}
                    onKeyDown={e => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectPortal?.({ ...portal, live: isLive }, group);
                      }
                    }}
                  >
                    <div className="aa-portal-top">
                      {isAdmin ? (
                        <button
                          type="button"
                          className={`aa-admin-portal-toggle${isLive ? ' is-on' : ''}`}
                          disabled={isBusy}
                          title={isLive ? `Disable ${portal.name} (mark Coming Soon)` : `Enable ${portal.name} for audit`}
                          onClick={e => {
                            e.stopPropagation();
                            onTogglePortal?.(portal.id, !isLive, portal.name);
                          }}
                        >
                          <span className="aa-toggle-knob" />
                          <span>{isBusy ? '…' : isLive ? 'On' : 'Off'}</span>
                        </button>
                      ) : (
                        <span className="aa-portal-channel-dot" />
                      )}
                      <span className={`aa-portal-status${isLive ? (isSelected ? ' is-active' : ' is-ready') : ' is-coming'}`}>
                        {isSelected ? 'Active' : isLive ? 'Live' : 'Coming Soon'}
                      </span>
                    </div>

                    <div className="aa-portal-logo-stage">
                      <div className="aa-portal-logo-box">
                        <Logo />
                      </div>
                    </div>

                    <div className="aa-portal-info">
                      <span className="aa-portal-name">{portal.name}</span>
                      <span className="aa-portal-subtag">{isLive ? portal.tag : 'Coming Soon'}</span>
                    </div>

                    <div className="aa-portal-foot">
                      {isSelected ? 'Selected ✓' : isLive ? 'Select Portal →' : 'Preview Planned'}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
