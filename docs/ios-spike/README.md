# Эксперимент локального OpenCode для iOS

**Статус: остановлен на проверке доступности исходников выбранного Bun-порта.
Это не iOS-порт cl0udly и не работающий runtime.**

Цель: iPhone 11 (A13), iOS 18, активный Relaxin / RootHide, TrollStore Lite.
По [relaxin.dev](https://relaxin.dev/) для A13 заявлена поддержка iOS до
18.7.1. Это исправляет первоначальное неверное предположение, основанное
на старом публичном snapshot Relaxin.

## Что проверяется

Возможность воспроизвести путь сборки из
[pi-ios](https://github.com/dannote/pi-ios/blob/8433a703427949c18a2b1ceea06a1a4f8bc65f69/scripts/build-deps.sh).
Версии кандидатов закреплены в
[`sources.json`](../../tools/ios-spike/sources.json).
Для дальнейшего эксперимента выбран OpenCode V2 SDK, а не перенос старого
Android API 1.x без изменений. SDK пока не собран и не запущен.

```sh
node --test tools/ios-spike/preflight.test.mjs
node tools/ios-spike/run.mjs
```

Требуются Node.js 22+ и `gh` с доступом к GitHub. В Actions используется
стандартный токен с `contents: read`. Программа не скачивает и не запускает
сторонние бинарники. Exit 2 означает блокировку по исходникам, а не
успешную сборку. Сетевой сбой или отказ авторизации имеют статус `unknown`,
не интерпретируются как наличие зависимости.

## Наблюдения

Полный вывод локального запуска: [`preflight.json`](preflight.json).

* В полном Git tree выбранного Bun-коммита нет
  `cmake/toolchains/ios-device.cmake`, который нужен скрипту pi-ios.
  Есть simulator toolchain; его наличие не доказывает поддержку устройства.
* `ArtSabintsev/WebKit`, указанный в том же скрипте, недоступен через
  GitHub API (404). Это не доказывает удаление репозитория: он также мог
  стать приватным.
* API Releases pi-ios вернул пустой список: описанные в README готовые
  vendor-библиотеки в этом запросе отсутствуют.

Это ограничения **конкретного воспроизводимого пути**, не доказательство,
что локальный OpenCode на iOS вообще невозможен. Альтернативы:
восстановить полный device toolchain и совместимый JavaScriptCore из
публичных исходников либо выбрать другой проверяемый iOS runtime.
Подстановка macOS/Linux arm64-бинарника не является альтернативой.

## Границы проверки

Workflow `iOS runtime source experiment` выполняет те же тесты и preflight
на macOS, отдельно записывает версию Xcode / iPhoneOS SDK и сохраняет JSON.
Он **не компилирует** Bun или приложение и намеренно завершается с ошибкой
при недоступных предпосылках. Зелёные unit-тесты проверяют только логику
этого ограничителя.

Не проверены: сборка JavaScriptCore/Bun для iPhone, запуск OpenCode,
HTTP health, SSE, сессии, модели, файлы, shell/git в RootHide,
подпись, установка IPA/TIPA и фоновая работа. Не создано ни одного
установочного пакета или GitHub Release.

Оригинальный cl0udly — [mistqkw / almost](https://github.com/mistqkw/cl0udly-mobile),
MIT. Эксперимент не меняет его Android-код, README и авторство.
