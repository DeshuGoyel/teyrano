export type Faq = { q: string; a: string };

export type SeoGuide = {
  slug: string;
  keyword: string;
  title: string;
  description: string;
  h1: string;
  answer: string;
  sections: { heading: string; body: string }[];
  stats: { label: string; value: string }[];
  faqs: Faq[];
  related: string[];
};
