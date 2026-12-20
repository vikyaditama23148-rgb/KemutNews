import SectionHeading from "./SectionHeading";
import NewsCard from "./NewsCard";
import RevealOnScroll from "./RevealOnScroll";

export default function CategorySection({ title, articles, href }) {
  if (!articles || articles.length === 0) return null;

  return (
    <section className="w-full">
      <SectionHeading title={title} href={href} />
      <div className="grid gap-px bg-brand-outlineVariant/30 lg:grid-cols-3">
        {articles.slice(0, 3).map((article, idx) => (
          <RevealOnScroll key={article.slug} variant="stagger" delay={(idx % 3) * 100}>
            <NewsCard article={article} />
          </RevealOnScroll>
        ))}
      </div>
    </section>
  );
}