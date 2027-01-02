// Affiliate and referral links get rel="sponsored", which Google asks for on links that can pay.
// Used for links in Markdown (the rehype plugin below) and for product cards (MediaCard.astro).
import { visit } from 'unist-util-visit';

const PROGRAMS = [
  /^https:\/\/(www\.)?amazon\.com\/.*[?&]tag=/,
  /^https:\/\/link\.josemunozmatos\.com\/(notion|setapp|tesla)\b/,
  /^https:\/\/webflow\.grsm\.io\//,
  /^https:\/\/psxid\.figma\.com\//,
  /^https:\/\/www\.make\.com\/en\/register\?pc=/,
  /^https:\/\/click\.linksynergy\.com\//, // Lego
  /^https:\/\/www\.rakuten\.com\/r\//,
];

/** @param {string} url */
export const isAffiliate = (url) => PROGRAMS.some((program) => program.test(url));

export default function rehypeAffiliateLinks() {
  /** @param {import('hast').Root} tree */
  return (tree) => {
    visit(tree, 'element', (node) => {
      if (node.tagName === 'a' && isAffiliate(String(node.properties.href ?? ''))) node.properties.rel = ['sponsored'];
    });
  };
}
