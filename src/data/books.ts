/**
 * Books shown on About. The shelf appears once there is at least one entry.
 */
export interface Book {
  title: string;
  author: string;
  /** Optional, in your own words. */
  note?: string;
  url?: string;
}

export const books: Book[] = [
  // { title: 'Title', author: 'Author', note: 'One line on why it stayed with you.' },
];
