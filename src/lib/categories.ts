import type { DictKey } from "./i18n";

export type CategoryId =
  | "start"
  | "transport"
  | "hotel"
  | "food"
  | "sightseeing"
  | "activity"
  | "business"
  | "end";

export type Category = {
  id: CategoryId;
  labelKey: DictKey;
  /** CSS custom property holding the category colour. */
  colorVar: string;
  /** Inline SVG path drawn in a 24x24 viewBox. */
  icon: string;
};

export const CATEGORIES: Category[] = [
  {
    id: "start",
    labelKey: "cat.start",
    colorVar: "--cat-start",
    icon: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 4a6 6 0 1 1 0 12 6 6 0 0 1 0-12Zm0 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z",
  },
  {
    id: "transport",
    labelKey: "cat.transport",
    colorVar: "--cat-transport",
    icon: "M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5L21 16Z",
  },
  {
    id: "hotel",
    labelKey: "cat.hotel",
    colorVar: "--cat-hotel",
    icon: "M3 18v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6h-2v-2H5v2H3Zm4-7a2 2 0 1 1 0-4 2 2 0 0 1 0 4Zm4 0V9h8v2h-8Z",
  },
  {
    id: "food",
    labelKey: "cat.food",
    colorVar: "--cat-food",
    icon: "M7 2v8a3 3 0 0 0 2 2.83V22h2V12.83A3 3 0 0 0 13 10V2h-2v7H9V2H7Zm10 0c-1.66 0-3 2.24-3 5v5h2v10h2V2h-1Z",
  },
  {
    id: "sightseeing",
    labelKey: "cat.sightseeing",
    colorVar: "--cat-sightseeing",
    icon: "M12 2 3 7v2h18V7l-9-5Zm-7 9v7H3v2h18v-2h-2v-7h-2v7h-3v-7h-2v7H7v-7H5Z",
  },
  {
    id: "activity",
    labelKey: "cat.activity",
    colorVar: "--cat-activity",
    icon: "M13 2 4 14h6l-1 8 9-12h-6l1-8Z",
  },
  {
    id: "business",
    labelKey: "cat.business",
    colorVar: "--cat-business",
    icon: "M4 7h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Zm5-3h6a1 1 0 0 1 1 1v2H8V5a1 1 0 0 1 1-1Zm-2 8v2h10v-2H7Z",
  },
  {
    id: "end",
    labelKey: "cat.end",
    colorVar: "--cat-end",
    icon: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm3.5 13.1-1.4 1.4L12 14.4l-2.1 2.1-1.4-1.4L10.6 13 8.5 10.9l1.4-1.4L12 11.6l2.1-2.1 1.4 1.4L13.4 13l2.1 2.1Z",
  },
];

const BY_ID = new Map<string, Category>(CATEGORIES.map((c) => [c.id, c]));

export function getCategory(id: string | null | undefined): Category | null {
  if (!id) return null;
  return BY_ID.get(id) ?? null;
}

export function isCategoryId(value: unknown): value is CategoryId {
  return typeof value === "string" && BY_ID.has(value);
}
