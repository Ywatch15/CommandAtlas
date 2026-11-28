import { notFound } from 'next/navigation';
import StyleguideClient from './StyleguideClient.jsx';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Design System Styleguide — CommandAtlas',
  description: 'Internal component & token verification matrix (excluded from sitemap).',
  robots: {
    index: false,
    follow: false,
  },
};

export default function StyleguidePage() {
  if (process.env.NODE_ENV !== 'development') {
    notFound();
  }
  return <StyleguideClient />;
}
