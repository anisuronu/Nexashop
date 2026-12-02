import { SiteHeader } from "../components/site-header";
import { SearchForm } from "./search-form";

export default function VisualSearchPage() {
  return (
    <><SiteHeader /><main className="mx-auto max-w-5xl px-6 py-10 sm:px-10">
      <h1 className="font-serif text-5xl">Find by photo</h1>
      <p className="mt-3 text-[#d3d7c7]">Upload a photo of an item to find in-stock products with similar colours or patterns.</p>
      <SearchForm />
    </main></>
  );
}
