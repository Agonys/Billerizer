/** One thing the cat has noticed. */
export interface Finding {
  title: string;
  text: string;
  /** Small figures below, about the same currency. */
  stats: { label: string; value: string }[];
  /** Where to look closer. */
  link?: { label: string; href: string };
}
