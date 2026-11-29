import type { Game } from "./games";

// Steam Store pages confirm these released applications are demos with online co-op.
// The catalogue still validates every App ID against Steam before using live data.
export const coopDemoGames: Game[] = [
  { appId: 4574260, name: "Oops Unit Demo", kind: "demo", genre: "Экшен · Головоломка · Кооператив", description: "Обезвреживайте бомбы и проходите ловушки командой до шести игроков.", coop: true },
  { appId: 5452680, name: "Counterplayed Demo", kind: "demo", genre: "Roguelite · Экшен · Кооператив", description: "Объединяйтесь в команду до четырёх игроков и переживайте волны машин.", coop: true },
  { appId: 4136630, name: "Emissary One Demo", kind: "demo", genre: "Хоррор · Приключение · Кооператив", description: "Исследуйте опасные локации и выполняйте задания вместе с друзьями.", coop: true },
  { appId: 5507330, name: "Contested Space: Core Defender Demo", kind: "demo", genre: "Стратегия · Tower Defense · Кооператив", description: "Собирайте флот и защищайте ядро в кооперативе до четырёх игроков.", coop: true },
  { appId: 5277570, name: "SLOP Demo", kind: "demo", genre: "Экшен · Приключение · Кооператив", description: "Проверьте кооперативную демоверсию приключения.", coop: true },
  { appId: 5307000, name: "Overarmed Survivors Demo", kind: "demo", genre: "Экшен · Roguelite · Кооператив", description: "Управляйте мехом и сражайтесь с ордами в одиночку или с друзьями.", coop: true },
  { appId: 5246870, name: "We Are So Cooked Demo", kind: "demo", genre: "Кооператив · Симулятор · Комедия", description: "Планируйте ограбление и выкручивайтесь из хаотичных ситуаций вместе.", coop: true },
  { appId: 4112590, name: "SEMO Demo", kind: "demo", genre: "Платформер · Физика · Кооператив", description: "Проводите хрупкого персонажа через физические испытания командой до четырёх игроков.", coop: true }
];
