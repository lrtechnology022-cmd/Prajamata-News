import { connection } from "next/server";
import Footer from "@/components/site/Footer";
import Header from "@/components/site/Header";
import Ticker from "@/components/site/Ticker";
import { getSettings, listCategories, publishedArticles } from "@/lib/db";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  await connection();
  const [settings, categories, articles] = await Promise.all([getSettings(), listCategories(), publishedArticles()]);
  const breaking = articles.filter((a) => a.breaking).slice(0, 10);
  const tickerItems = breaking.length ? breaking : articles.slice(0, 6);

  return (
    <>
      <Header settings={settings} categories={categories} />
      <Ticker items={tickerItems} extra={settings.tickerText} />
      <main className="flex-1">{children}</main>
      <Footer settings={settings} categories={categories} />
    </>
  );
}
