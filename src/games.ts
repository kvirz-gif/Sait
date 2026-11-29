export type Game = {
  appId: number;
  name: string;
  kind: "demo" | "free";
  genre: string;
  description: string;
  featured?: boolean;
};

// Candidate list comes from live Steam store demo pages and curated demo lists.
// Every entry is independently checked against Steam App Details at runtime;
// unavailable or non-demo app IDs are excluded from the visible catalogue.
export const seedGames: Game[] = [
  { appId: 231120, name: "Euro Truck Simulator 2 Demo", kind: "demo", genre: "Симулятор", description: "Путешествуйте по дорогам Европы за рулём грузовика.", featured: true },
  { appId: 441960, name: "American Truck Simulator Demo", kind: "demo", genre: "Симулятор", description: "Почувствуйте атмосферу дальних поездок по дорогам США." },
  { appId: 4682290, name: "Slayblade Demo", kind: "demo", genre: "Экшен · Roguelite", description: "Собирайте детали боевого волчка и побеждайте соперников." },
  { appId: 4245250, name: "VHOLUME Demo", kind: "demo", genre: "Приключение · Платформер", description: "Исследуйте заброшенную столицу в динамичном паркур-платформере." },
  { appId: 4307190, name: "Trees Hate You Demo", kind: "demo", genre: "Приключение", description: "Попробуйте демоверсию приключения, где окружающий мир настроен против вас." },
  { appId: 3803820, name: "Demon Bluff Demo", kind: "demo", genre: "Стратегия · Дедукция", description: "Ищите демонов среди жителей в игре на социальную дедукцию." },
  { appId: 4711490, name: "4:AM Demo", kind: "demo", genre: "Стелс · Приключение", description: "Скрывайтесь от опасностей в мрачном мире, где свет смертелен." },
  { appId: 5455450, name: "Unfree Freesia Demo", kind: "demo", genre: "RPG · Приключение", description: "Расследуйте преступления и выбирайте путь в тёмной истории." },
  { appId: 5085980, name: "After Green Demo", kind: "demo", genre: "Экшен · Roguelite", description: "Стройте оборону и отражайте волны зомби в одиночку или вместе." },
  { appId: 5119440, name: "BOOMER Demo", kind: "demo", genre: "Кооперативный хоррор", description: "Исследуйте жуткие места и передавайте опасный груз друзьям." },
  { appId: 5523210, name: "ZERO VISIBILITY Demo", kind: "demo", genre: "Выживание · Хоррор", description: "Выживайте в туманных пригородах, собирайте ресурсы и укрепляйте базу." },
  { appId: 4658790, name: "F.L.E.E.C.E Demo", kind: "demo", genre: "Головоломка · Платформер", description: "Решайте пространственные головоломки, комбинируя способности персонажей." },
  { appId: 4442860, name: "Imprinted Demo", kind: "demo", genre: "Приключение", description: "Попробуйте сюжетное приключение с необычной атмосферой." },
  { appId: 4680400, name: "The Disappearance of Emily Crowe Demo", kind: "demo", genre: "Психологический хоррор", description: "Раскройте тайну исчезновения в напряжённом стелс-хорроре." },
  { appId: 4224400, name: "Let Me In Demo", kind: "demo", genre: "Хоррор", description: "Исследуйте заброшенный дом и попытайтесь пережить страшную ночь." },
  { appId: 5090020, name: "Offering Demo", kind: "demo", genre: "Крафтинг · Приключение", description: "Экспериментируйте с материалами и создавайте предметы в загадочной тюрьме." },
  { appId: 5152610, name: "AGGRO Demo", kind: "demo", genre: "Стратегия · Выживание", description: "Защищайте деревню, развивайте ферму и переживайте атаки монстров." },
  { appId: 5022210, name: "Granule Demo", kind: "demo", genre: "Физическая песочница", description: "Экспериментируйте с физикой и необычными возможностями песочницы." },
  { appId: 4126500, name: "Dark Stream Demo", kind: "demo", genre: "Хоррор · Приключение", description: "Ведите стрим из дома с привидениями и реагируйте на паранормальные события." },
  { appId: 4109130, name: "Phonopolis Demo", kind: "demo", genre: "Головоломка · Приключение", description: "Исследуйте картонный город в атмосферном приключении от Amanita Design." },
  { appId: 5045420, name: "Palehollow Hospital Demo", kind: "demo", genre: "Хоррор", description: "Исследуйте больницу с мрачной историей." }
];