import { BundlePageContent } from '@/components/bundle-page'
export default async function BundlePage({ searchParams }: { searchParams: Promise<{ bono?: string }> }) {
  return <BundlePageContent totalSessions={5} bundleId={(await searchParams).bono} />
}
