import { getAllErrors } from '@/lib/content.js';
import ErrorsIndexClient from './ErrorsIndexClient.jsx';

export const metadata = {
  title: 'Error Decoder — CommandAtlas',
  description:
    'Paste terminal errors or browse common CLI, Git, Docker, and Kubernetes failure guides offline.',
};

export default async function ErrorsIndexPage() {
  const staticErrors = await getAllErrors();
  return <ErrorsIndexClient staticErrors={staticErrors} />;
}
