import ReactMarkdown from "react-markdown";
import { Quote } from "lucide-react";
import { createSlugger } from "@/lib/headings";
import RevealOnScroll from "@/components/RevealOnScroll";

function getNodeText(node) {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(getNodeText).join("");
  if (node && typeof node === "object" && node.props?.children) {
    return getNodeText(node.props.children);
  }
  return "";
}

export default function ArticleBody({ content, animate = true }) {
  const slugify = createSlugger();

  return (
    <div className="prose-article">
      <ReactMarkdown
        components={{
          h2: ({ children }) => {
            const id = slugify(getNodeText(children));
            return (
              <RevealOnScroll variant="fade-up" disabled={!animate}>
                <h2 id={id}>{children}</h2>
              </RevealOnScroll>
            );
          },
          h3: ({ children }) => {
            const id = slugify(getNodeText(children));
            return (
              <RevealOnScroll variant="fade-up" disabled={!animate}>
                <h3 id={id}>{children}</h3>
              </RevealOnScroll>
            );
          },
          blockquote: ({ children }) => (
            <RevealOnScroll variant="slide-left" disabled={!animate}>
              <blockquote className="relative my-8 rounded-r-xl border-l-4 border-brand-primary bg-brand-surfaceLow p-5 sm:p-6">
                <Quote
                  size={28}
                  className="pointer-events-none absolute left-4 top-4 text-brand-primary/15"
                  aria-hidden="true"
                />
                <div className="relative z-10 pl-6 text-sm italic leading-relaxed text-brand-ink sm:text-[15px] [&>p]:mb-0 [&>p]:text-inherit [&>p]:leading-relaxed">
                  {children}
                </div>
              </blockquote>
            </RevealOnScroll>
          ),
          img: ({ src, alt }) => {
            if (!src) return null;
            return (
              <RevealOnScroll variant="image" disabled={!animate}>
                <figure className="my-8">
                  <div className="overflow-hidden rounded-2xl bg-brand-surfaceContainer shadow-md">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={src}
                      alt={alt || "Gambar artikel"}
                      loading="lazy"
                      className="w-full object-cover"
                    />
                  </div>
                  {alt && (
                    <figcaption className="mt-2.5 text-center text-xs italic text-brand-secondary">
                      {alt}
                    </figcaption>
                  )}
                </figure>
              </RevealOnScroll>
            );
          },
          a: ({ href, children }) => {
            const isExternal = href && /^https?:\/\//i.test(href);
            return (
              <a
                href={href}
                target={isExternal ? "_blank" : undefined}
                rel={isExternal ? "noopener noreferrer" : undefined}
              >
                {children}
              </a>
            );
          },
        }}
      >
        {content || ""}
      </ReactMarkdown>
    </div>
  );
}
