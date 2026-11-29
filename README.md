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
```

## Статус
В каталоге 34 подтверждённые выпущенные демоверсии Steam (проверка GitHub Actions от 30.11.2026). GitHub Actions проверяет тип приложения и дату выхода через Steam Store API, а также выполняет TypeScript-проверку и production build. Репозиторий пока приватный; публичный хостинг ещё не подключён.
