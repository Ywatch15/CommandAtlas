import CertificateViewClient from './CertificateViewClient.jsx';

export const metadata = {
  title: 'Course Completion Certificate | CommandAtlas',
  robots: { index: false, follow: false },
};

export default function CertificatePage({ params }) {
  return <CertificateViewClient id={params.id} />;
}
