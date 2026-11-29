export type Game = {
  appId: number;
  name: string;
  kind: "demo" | "free";
  genre: string;
  description: string;
  featured?: boolean;
};

// Only entries confirmed as Steam demos are seeded here. More titles are added
// through the Steam demo search and verified against Steam appdetails at runtime.
export const seedGames: Game[] = [
  {
    appId: 231120,
    name: "Euro Truck Simulator 2 Demo",
    kind: "demo",
    genre: "Симулятор",
    description: "Попробуйте себя в роли дальнобойщика и отправьтесь в путешествие по дорогам Европы.",
    featured: true
  },
  {
    appId: 414700,
    name: "American Truck Simulator Demo",
    kind: "demo",
    genre: "Симулятор",
    description: "Почувствуйте атмосферу дальних поездок по дорогам Соединённых Штатов."
  }
];