import { PublicFooter, PublicHeader } from "@/components/PublicLayout";
import { SearchPage } from "@/components/SearchPage";

export default function HomePage() {
  return (
    <div className="page-shell flex min-h-screen flex-col">
      <PublicHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-4 sm:px-4 sm:py-5">
        <SearchPage />
      </main>
      <PublicFooter />
    </div>
  );
}
