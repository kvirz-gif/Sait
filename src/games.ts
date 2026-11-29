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
  { appId: 5045420, name: "Palehollow Hospital Demo", kind: "demo", genre: "Хоррор", description: "Исследуйте больницу с мрачной историей." },
  { appId: 5321460, name: "CURE - A Hospital Simulator FREE Demo", kind: "demo", genre: "Симулятор · Стратегия", description: "Управляйте ночным отделением больницы в одиночку или с друзьями." },
  { appId: 5296380, name: "Safe Zone Demo", kind: "demo", genre: "Симулятор · Выживание", description: "Постройте уютное убежище и помогайте выжившим после апокалипсиса." },
  { appId: 5569890, name: "A Game About Digging For Worms Demo", kind: "demo", genre: "Симулятор · Песочница", description: "Копайте сад, ловите червей и улучшайте инструменты." },
  { appId: 5559950, name: "Robolucion: The Sandwich Conspiracy Demo", kind: "demo", genre: "Приключение", description: "Раскройте заговор в комедийном приключении." },
  { appId: 5485500, name: "Carpoli - Car Board Game Demo", kind: "demo", genre: "Настольная игра", description: "Попробуйте настольную игру с автомобильной тематикой." },
  { appId: 5200070, name: "Dynamic Breach Demo", kind: "demo", genre: "Тактический шутер", description: "Командуйте отрядом в тактической операции против сверхъестественных угроз." },
  { appId: 5189490, name: "Free Company Demo", kind: "demo", genre: "RPG · Стратегия", description: "Оцените демоверсию ролевой стратегии." },
  { appId: 5265010, name: "KYC: K stands for Killing Demo", kind: "demo", genre: "Приключение", description: "Попробуйте демоверсию независимого приключения." },
  { appId: 5300460, name: "Medium Rare Demo", kind: "demo", genre: "Выживание · RPG", description: "Пробивайтесь через опасное подземелье в пошаговом приключении." },
  { appId: 4308860, name: "type:def Demo", kind: "demo", genre: "Инди", description: "Небольшая экспериментальная демоверсия." },
  { appId: 5214950, name: "4:12 AM Demo", kind: "demo", genre: "Приключение", description: "Исследуйте атмосферное приключение." },
  { appId: 5183990, name: "Achievements Demo", kind: "demo", genre: "Приключение · Симулятор", description: "Попробуйте независимую демоверсию с достижениями." },
  { appId: 5324260, name: "unknown.exe Demo", kind: "demo", genre: "Инди · Симулятор", description: "Исследуйте необычную инди-демоверсию." },
  { appId: 5153260, name: "Pending Review Demo", kind: "demo", genre: "Инди · Симулятор", description: "Попробуйте демоверсию независимого проекта." },

  // 30 full free-to-play Steam games; runtime and CI both verify type=game and is_free=true.
  { appId: 730, name: "Counter-Strike 2", kind: "free", genre: "Тактический шутер", description: "Соревновательный командный шутер." },
  { appId: 2767030, name: "Marvel Rivals", kind: "free", genre: "Экшен · Командный шутер", description: "Командные сражения с героями вселенной Marvel." },
  { appId: 1172470, name: "Apex Legends", kind: "free", genre: "Королевская битва", description: "Командная королевская битва с уникальными легендами." },
  { appId: 230410, name: "Warframe", kind: "free", genre: "Экшен · RPG", description: "Динамичный кооперативный экшен в научно-фантастической вселенной." },
  { appId: 236390, name: "War Thunder", kind: "free", genre: "Военный симулятор", description: "Сражения на самолётах, танках и кораблях." },
  { appId: 570, name: "Dota 2", kind: "free", genre: "MOBA · Стратегия", description: "Глубокая командная стратегия с сотнями героев." },
  { appId: 1085660, name: "Destiny 2", kind: "free", genre: "Шутер · MMO", description: "Научно-фантастический шутер с кооперативными миссиями." },
  { appId: 438100, name: "VRChat", kind: "free", genre: "Социальная песочница", description: "Общайтесь и исследуйте миры, созданные сообществом." },
  { appId: 2139460, name: "Once Human", kind: "free", genre: "Выживание · Открытый мир", description: "Выживайте в странном постапокалиптическом мире." },
  { appId: 2141910, name: "Magic: The Gathering Arena", kind: "free", genre: "Карточная стратегия", description: "Собирайте колоды и сражайтесь в карточной стратегии." },
  { appId: 3513350, name: "Wuthering Waves", kind: "free", genre: "Экшен · RPG", description: "Исследуйте открытый мир и сражайтесь в динамичной RPG." },
  { appId: 1973530, name: "Limbus Company", kind: "free", genre: "Тактическая RPG", description: "Соберите команду и отправляйтесь в мрачное приключение." },
  { appId: 1449850, name: "Yu-Gi-Oh! Master Duel", kind: "free", genre: "Карточная игра", description: "Сражайтесь в цифровой версии коллекционной карточной игры." },
  { appId: 440, name: "Team Fortress 2", kind: "free", genre: "Командный шутер", description: "Классический командный шутер с разными классами персонажей." },
  { appId: 2073850, name: "THE FINALS", kind: "free", genre: "Шутер · Разрушения", description: "Командные сражения на аренах с разрушаемым окружением." },
  { appId: 578080, name: "PUBG: BATTLEGROUNDS", kind: "free", genre: "Королевская битва", description: "Высаживайтесь на остров и сражайтесь за победу." },
  { appId: 552990, name: "World of Warships", kind: "free", genre: "Морской экшен", description: "Управляйте боевыми кораблями в морских сражениях." },
  { appId: 2357570, name: "Overwatch", kind: "free", genre: "Командный шутер", description: "Командный геройский шутер с уникальными персонажами." },
  { appId: 1284210, name: "Guild Wars 2", kind: "free", genre: "MMORPG", description: "Исследуйте огромный фэнтезийный мир вместе с другими игроками." },
  { appId: 2074920, name: "The First Descendant", kind: "free", genre: "Кооперативный шутер · RPG", description: "Сражайтесь с инопланетными противниками в кооперативе." },
  { appId: 2507950, name: "Delta Force", kind: "free", genre: "Тактический шутер", description: "Масштабные тактические операции и командные бои." },
  { appId: 9900, name: "Star Trek Online", kind: "free", genre: "MMORPG · Космос", description: "Создайте капитана и исследуйте вселенную Star Trek." },
  { appId: 714010, name: "Aimlabs", kind: "free", genre: "Тренировка · Экшен", description: "Тренируйте точность и реакцию в интерактивных упражнениях." },
  { appId: 2707930, name: "Palia", kind: "free", genre: "Приключение · Симулятор жизни", description: "Стройте дом, занимайтесь ремёслами и исследуйте уютный мир." },
  { appId: 291550, name: "Brawlhalla", kind: "free", genre: "Файтинг · Платформер", description: "Быстрые платформенные бои с десятками бойцов." },
  { appId: 238960, name: "Path of Exile", kind: "free", genre: "Action RPG", description: "Исследуйте мрачный мир и создавайте собственную сборку героя." },
  { appId: 24200, name: "DC Universe Online", kind: "free", genre: "MMORPG · Супергерои", description: "Создайте супергероя или злодея во вселенной DC." },
  { appId: 2437170, name: "SMITE 2", kind: "free", genre: "MOBA · Экшен", description: "Сражайтесь богами мифов в командной MOBA." },
  { appId: 2429640, name: "THRONE AND LIBERTY", kind: "free", genre: "MMORPG · Фэнтези", description: "Исследуйте масштабный мир и участвуйте в массовых сражениях." },
  { appId: 99900, name: "Spiral Knights", kind: "free", genre: "Приключение · Кооператив", description: "Исследуйте подземелья и сражайтесь вместе с друзьями." },

  { appId: 225840, name: "Sven Co-op", kind: "free", genre: "Шутер · Кооператив", description: "Проходите кампанию Half-Life вместе с друзьями.", coop: true },
  { appId: 223750, name: "DCS World", kind: "free", genre: "Авиасимулятор · Кооператив", description: "Управляйте военной авиацией и выполняйте задания вместе.", coop: true },
  { appId: 212500, name: "The Lord of the Rings Online", kind: "free", genre: "MMORPG · Кооператив", description: "Исследуйте Средиземье и отправляйтесь в приключения с друзьями.", coop: true },
  { appId: 206480, name: "Dungeons & Dragons Online", kind: "free", genre: "MMORPG · Кооператив", description: "Проходите подземелья и сражайтесь в группе.", coop: true },

  // Additional recently listed Steam demo apps; validated by Steam appdetails in CI.
  { appId: 5214090, name: "Grr Grr Gnomes Demo", kind: "demo", genre: "Приключение · Кооператив", description: "Управляйте маленькими гномами и исследуйте океан вместе с друзьями.", coop: true },
  { appId: 5471710, name: "Dirt Town Demo", kind: "demo", genre: "Физическая песочница", description: "Стройте дороги, перемещайте камни и экспериментируйте с физикой." },
  { appId: 5541510, name: "No Asteroids Demo", kind: "demo", genre: "Инди · Симулятор", description: "Попробуйте демоверсию необычной космической игры." },
  { appId: 5208630, name: "Fart Together Demo", kind: "demo", genre: "Кооператив · Комедия", description: "Играйте с друзьями в комедийной кооперативной демоверсии.", coop: true },
  { appId: 5363350, name: "Mortuus Demo", kind: "demo", genre: "Хоррор · Приключение", description: "Исследуйте мрачный мир в демоверсии хоррора." },
  { appId: 5166840, name: "Character House - Desktop Companion Demo", kind: "demo", genre: "Симулятор · Казуальная", description: "Попробуйте демоверсию настольного компаньона." },
  { appId: 4264980, name: "Quack Hunters Demo", kind: "demo", genre: "Экшен · Кооператив", description: "Охотьтесь на уток в кооперативной демоверсии.", coop: true },
];
