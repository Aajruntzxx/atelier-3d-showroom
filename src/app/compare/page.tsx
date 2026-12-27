import { fetchCatalogServer } from '@/lib/catalog-server';
import { CompareView } from '@/components/ui/CompareView';
import { CatalogErrorState } from '@/components/ui/CatalogErrorState';

export const dynamic = 'force-dynamic';

export default async function ComparePage() {
  const result = await fetchCatalogServer();
  if (!result.ok) {
    return <CatalogErrorState error={result.error} />;
  }
  return <CompareView vehicles={result.vehicles} options={result.options} />;
}
