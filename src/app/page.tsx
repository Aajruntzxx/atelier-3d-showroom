import { fetchCatalogServer } from '@/lib/catalog-server';
import { ShowroomClient } from '@/components/showroom/ShowroomClient';
import { CatalogErrorState } from '@/components/ui/CatalogErrorState';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const result = await fetchCatalogServer();
  if (!result.ok) {
    return <CatalogErrorState error={result.error} />;
  }
  return <ShowroomClient vehicles={result.vehicles} options={result.options} />;
}
