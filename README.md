# Steam Freeplay Radar

Независимый русскоязычный каталог бесплатных игр и демоверсий Steam.

## Стек
- React + TypeScript + Vite
- Steam Store App Details API для проверки типа приложения и загрузки карточки игры
- Адаптивный интерфейс без платных конструкторов и внешних UI-библиотек

## Локальный запуск
```bash
npm install
npm run dev
```

## Проверки
```bash
npm run typecheck
npm run build
npm run verify:steam
```

## Публикация
Настроен GitHub Actions workflow для автоматической сборки и публикации в GitHub Pages.
Адрес после включения Pages: https://kvirz-gif.github.io/Sait/

Для бесплатной публикации репозиторий должен быть публичным (или нужен платный тариф GitHub для Pages из приватного репозитория). После изменения видимости проверьте Settings → Pages: Source должен быть GitHub Actions.

## Адреса
- Основной сайт (Cloudflare Workers): https://freeplayradar.kvirz.workers.dev/
- Запасной (GitHub Pages): https://kvirz-gif.github.io/Sait/

## Как устроен каталог
- Игры хранятся в `public/catalog.json`; сайт загружает его один раз и показывает карточки порциями по 60 («Показать ещё»).
- Раз в 10 минут открытая страница проверяет, не обновился ли файл; если нет — повторно ничего не скачивается.
- Файл `src/verified-games.ts` — рабочая копия для роботов-обновщиков (`scripts/`), в код сайта он не вшивается.
- Каталог обновляет GitHub Actions (`refresh-catalog.yml`), проверяя каждую игру через Steam Store API.
