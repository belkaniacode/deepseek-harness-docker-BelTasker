# BelTasker — DeepSeek Harness в Docker

[DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) с моделями Codex через подписку ChatGPT. Harness используется как интерфейс и среда агента: аккаунт и API-ключ DeepSeek не нужны.

Версии: `@deepseek-ai/dsh 0.2.2-rc.5`, сторонний [dsh-plugin-subscriptions 0.9.17](https://github.com/V1ki/dsh-plugin-subscriptions), `pnpm 10.26.2`. Доступ к Codex и лимиты определяет ваш аккаунт ChatGPT; интеграция не официальная от OpenAI.

## Запуск

Требуются Linux, Docker Engine 28+, Docker Compose и Python 3 на хосте. Контейнер работает с UID/GID `1000:1000`. На других платформах запуск не проверен.

```bash
git clone https://github.com/belkaniacode/deepseek-harness-docker-BelTasker.git
cd deepseek-harness-docker-BelTasker
DOCKER_BUILDKIT=0 docker compose build dsh
docker compose up -d --wait
python3 -I docker/open-url.py
```

Откройте напечатанную ссылку: панель доступна на `http://127.0.0.1:3080`. Ссылка содержит штатный токен входа Harness, который меняется при перезапуске; не публикуйте её и логи запуска.

В панели: **Subscriptions → Settings → Codex (ChatGPT) → Log in**. После входа в браузере callback на `localhost:1455` или `1457` автоматически передаётся в контейнер. Выберите модель Codex в чате. Браузер должен работать на том же компьютере; для удалённого доступа нужны SSH-туннели. Токен панели и вход в ChatGPT — разные механизмы.

## Подключить локальный проект

По умолчанию доступен Docker-том `/workspace`. Чтобы подключить backend и frontend как одно рабочее пространство:

```bash
cp compose.override.example.yaml compose.override.yaml
# Укажите существующие абсолютные source-пути в compose.override.yaml.
docker compose up -d --wait
```

Выберите `/projects/app` в Harness. Compose автоматически подключает override; он исключён из Git. Папки доступны на запись: изменения и удаления сразу применяются на хосте, доступные секреты тоже видны агенту. Сначала сохраните резервную копию. Сервисы и инструменты хоста автоматически не подключаются.

## Плагины и сеть

Плагины устанавливаются через интерфейс или CLI:

```bash
docker compose exec dsh /opt/dsh/node_modules/.bin/dsh plugin --profile web add <имя-пакета>
```

Выход в интернет — только через Squid, HTTPS на порт 443 к `auth.openai.com`, `chatgpt.com`, `registry.npmjs.org`, `github.com`, `api.github.com`, `codeload.github.com`, `raw.githubusercontent.com`. Остальные назначения и приватные адреса запрещены. Git по SSH, некоторые release assets, Git LFS и сторонние скачивания не работают. Allowlist задаётся в `docker/squid.conf`; после изменения пересоздайте прокси: `docker compose up -d --no-deps --force-recreate --wait egress`.

Устанавливайте только доверенные плагины: их код получает доступ к файлам и токенам контейнера. Скрипты сборки могут требовать отдельного подтверждения.

## Данные и безопасность

Три сервиса: Harness, один nginx и Squid. Панель и OAuth-порты опубликованы только на loopback. Агент работает без root и capabilities, с read-only корнем, `noexec` для `/tmp` и лимитами ресурсов; Docker socket и домашняя папка хоста не подключаются.

Настройки, история и OAuth-токены хранятся в томе `dsh_data`, рабочие файлы — в `workspace` (имена имеют префикс `deepseek-harness_`). `docker compose down` сохраняет тома; **`docker compose down -v` удаляет их**. Локальные настройки, секреты и состояние агента не должны попадать в Git.

Docker не заменяет VM и не гарантирует безопасность хоста. Harness — experimental developer preview; аудит этой сборки не проводился. Дополнительная телеметрия и выгрузка журнала DeepSeek отключены, но сообщения и результаты инструментов отправляются выбранной модели OpenAI.

## Проверка

```bash
docker compose config --quiet
docker compose exec -T dsh python3 -I - < docker/smoke-test.py
python3 -I docker/web-smoke.py
python3 -I docker/oauth-relay-smoke.py
```

Дополнительно: `docker/pnpm-smoke.py` устанавливает тестовый пакет во временный профиль (запускайте как `smoke-test.py`); `python3 -I docker/oauth-smoke.py` проверяет начало OAuth, но пропускает проверку при существующем аккаунте или активной попытке входа. Тесты не выполняют запрос к модели.
