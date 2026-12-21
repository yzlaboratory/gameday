import sanitizeHtml from "sanitize-html";
import { optimize, type Config as SvgoConfig } from "svgo";

export const NEWS_SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    "p",
    "h1",
    "h2",
    "h3",
    "strong",
    "em",
    "ul",
    "ol",
    "li",
    "a",
    "blockquote",
    "cite",
    "img",
    "figure",
    "figcaption",
    "aside",
    "span",
    "br",
  ],
  allowedAttributes: {
    a: ["href", "rel", "target"],
    img: ["src", "alt", "width", "height"],
    p: ["class"],
    aside: ["class"],
    span: ["class"],
  },
  allowedClasses: {
    p: ["lead"],
    aside: ["callout", "callout-primary", "callout-accent", "callout-warn"],
    span: ["credit"],
  },
  allowedSchemes: ["http", "https", "mailto"],
  allowedSchemesAppliedToAttributes: ["href", "src"],
  transformTags: {
    a: (tag, attribs) => ({
      tagName: "a",
      attribs: {
        href: attribs.href || "",
        rel: "noopener noreferrer",
        target: attribs.target === "_blank" ? "_blank" : "_self",
      },
    }),
  },
  disallowedTagsMode: "discard",
};

export function sanitizeNewsHtml(dirty: string | null | undefined): string {
  return sanitizeHtml(dirty || "", NEWS_SANITIZE_OPTIONS);
}

export const SVGO_CONFIG = {
  multipass: true,
  plugins: [
    {
      name: "preset-default",
      params: {
        overrides: {
          removeViewBox: false,
        },
      },
    },
    "removeScripts",
    {
      name: "removeAttrs",
      params: {
        attrs: ["(on.*)", "xlink:.*"],
      },
    },
  ],
} as unknown as SvgoConfig;

export function sanitizeSvg(svgString: string): string {
  const prepass = svgString
    .replace(/@import[^;]+;?/gi, "")
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "");
  const result = optimize(prepass, SVGO_CONFIG);
  if (!("data" in result)) throw new Error("SVG sanitization failed");
  return result.data
    .replace(/\s(xlink:[a-z-]+)="[^"]*"/gi, "")
    .replace(/\s(on[a-z]+)="[^"]*"/gi, "");
}
