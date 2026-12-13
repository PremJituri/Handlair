export type ProductRangeTable = {
  title: string;
  intro?: string;
  columns: string[];
  /** Column indexes holding figures: rendered in tabular numerals without wrapping. */
  numericColumns: number[];
  rows: string[][];
};

export const productRangeTables: Record<string, ProductRangeTable> = {
  "centrifugal-blowers": {
    title: "Range of blowers",
    columns: ["Type", "Capacity (m³/hr)", "Pressure range (mm WG)", "Applications"],
    numericColumns: [1, 2],
    rows: [
      [
        "SISW",
        "200 – 1,50,000",
        "Up to 1200 mm",
        "Exhaust, flour mills, foundries, fume exhaust, steel plants, heating & cooling applications, industrial paint booths, pneumatic conveying, cement plants etc.",
      ],
      [
        "DIDW (Backward curved & backward inclined)",
        "500 – 70,000",
        "Up to 150 mm",
        "Air cooling, ventilation, cabinet type exhaust, spray scrubbers etc.",
      ],
      [
        "DIDW (Limit load)",
        "5,000 – 2,50,000",
        "Up to 150 mm",
        "Air cooling, ventilation, cabinet type exhaust, spray scrubbers etc.",
      ],
    ],
  },
  "axial-flow-fans": {
    title: "Models and sizes",
    intro:
      "Handlair offers axial flow fans with capacity ranging from 1,000 m³/hr up to 1,75,000 m³/hr and pressure up to 80 mm WG. These fans are available in different models and sizes as under.",
    columns: ["Series", "Diameter", "Blades"],
    numericColumns: [1],
    rows: [
      ["HEA series", "300 mm – 1600 mm", "6 fixed pitch blades"],
      ["HMA series", "300 mm – 1600 mm", "7 fixed pitch blades"],
      ["HVP series", "600 mm – 2000 mm", "4 / 6 / 8 variable or fixed pitch blades"],
    ],
  },
};

export function getProductRangeTable(slug: string): ProductRangeTable | undefined {
  return Object.hasOwn(productRangeTables, slug) ? productRangeTables[slug] : undefined;
}
