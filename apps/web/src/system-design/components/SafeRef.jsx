import Link from 'next/link';
import { resolveCommandAtlasHref, KIND_META } from '../slugRegistry';

/**
 * Link adapter using next/link.
 * Only ever rendered for slugs that resolveCommandAtlasHref() verified.
 */
export function SdpLink({ href, className, children, title }) {
  return (
    <Link className={className} href={href} title={title}>
      {children}
    </Link>
  );
}

export function UnverifiedPill({ slug, kind }) {
  return (
    <span
      className="sdp-chip sdp-chip--bad"
      aria-disabled="true"
      title={`"${slug}" is not in the CommandAtlas ${KIND_META[kind]?.bucket || kind} inventory, so no link is emitted.`}
    >
      <span className="sdp-pill sdp-pill--warn">Unverified Slug</span>
      <span className="sdp-chip__text">{slug}</span>
    </span>
  );
}

const SPACE_PREFIX = /^(kubectl|docker|git|aws|az|gcloud|helm|terraform|ssh|ansible)-/;
const cliName = (slug) => (SPACE_PREFIX.test(slug) ? slug.replace('-', ' ') : slug);

/** Generic ref chip for task/workflow/visual/sandbox. */
export function RefChip({ kind, slug }) {
  const r = resolveCommandAtlasHref(kind, slug);
  if (!r.ok) return <UnverifiedPill slug={slug} kind={kind} />;
  return (
    <SdpLink
      href={r.href}
      className={`sdp-chip sdp-chip--${kind}`}
      title={`${KIND_META[kind].label}: ${slug}`}
    >
      <span className="sdp-chip__kind">{KIND_META[kind].label}</span>
      <span className="sdp-chip__text">{slug.replace(/^how-/, '').replace(/-/g, ' ')}</span>
    </SdpLink>
  );
}

/** CLI card for a command slug. */
export function CliCard({ slug }) {
  const r = resolveCommandAtlasHref('command', slug);
  if (!r.ok) return <UnverifiedPill slug={slug} kind="command" />;
  return (
    <SdpLink href={r.href} className="sdp-cli" title={`Open /command/${slug}`}>
      <span className="sdp-cli__prompt">$</span>
      <code>{cliName(slug)}</code>
      <span className="sdp-cli__go">man ↗</span>
    </SdpLink>
  );
}

/** Failure badge for an error slug. */
export function FailureBadge({ slug }) {
  const r = resolveCommandAtlasHref('error', slug);
  if (!r.ok) return <UnverifiedPill slug={slug} kind="error" />;
  return (
    <SdpLink href={r.href} className="sdp-fail" title={`Open /error/${slug}`}>
      <span aria-hidden="true">⚠</span>
      <span className="sdp-chip__text">{slug.replace(/^err-/, '')}</span>
    </SdpLink>
  );
}
