window.__ModuleLoader__.load({
  id: 'dsh-plugin-beltasker',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useEffect, useRef, useState, useSyncExternalStore } = React;
    const ns = 'local.project-kanban';
    const view = 'local-project-kanban';
    const statuses = ['todo', 'in_progress', 'done', 'blocked', 'error'];
    const defaultMaxAgents = 5;
    const maxAgentLimit = 40;
    const validMaxAgents = value => Number.isInteger(value) && value >= 1 && value <= maxAgentLimit;
    const cardMaxAgents = card => validMaxAgents(card?.maxAgents) ? card.maxAgents : defaultMaxAgents;
    const imageTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
    const imageAccept = imageTypes.join(',');
    const imageMaxCount = 4;
    const MiB = 1024 * 1024;
    const imageMaxFile = 4 * MiB;
    const imageMaxTotal = 8 * MiB;
    const fileDrag = e => Array.from(e.dataTransfer?.types ?? []).includes('Files');
    const skillImportCount = 50;
    const skillImportBytes = 64 * 1024;

    async function readSkillFiles(files, signal) {
      const entries = [];
      const failures = [];
      const decoder = new TextDecoder('utf-8', { fatal: true });
      for (const file of files) {
        signal.throwIfAborted();
        const name = file.name;
        let code;
        if (!/\.md$/i.test(name) || !file.size) code = 'BAD_SKILL_FILE';
        else if (file.size > skillImportBytes) code = 'SKILL_FILE_TOO_LARGE';
        else {
          try { entries.push({ name, text: decoder.decode(await file.arrayBuffer()) }); }
          catch { code = 'SKILL_READ_FAILED'; }
        }
        if (code) failures.push({ name, code });
      }
      return { entries, failures };
    }

    function bindFileDrop(field, current, setOverFiles) {
      const doc = field.ownerDocument;
      const win = doc.defaultView;
      if (!win) return;
      const reset = () => setOverFiles(false);
      const route = event => {
        if (!fileDrag(event) && !(event.type === 'drop' && event.dataTransfer?.files.length)) return;
        if (!field.isConnected || field.closest('[hidden], [inert]') || field.checkVisibility?.({ visibilityProperty: true }) === false) { reset(); return; }
        const modal = [...doc.querySelectorAll('dialog:modal')].at(-1);
        if (modal && !modal.contains(field)) { reset(); return; }
        const path = event.composedPath();
        const inside = path.includes(field);
        // Multiple boards can be open. Only the form under the pointer handles its drop.
        if (!inside && path.some(node => node.matches?.('[data-lpk-file-drop]'))) { reset(); return; }
        // Chat listens in the document bubble phase. Claim OS file drags from
        // their first enter, even if they cross the board before the image field.
        event.stopPropagation();
        if (event.type === 'dragleave') {
          if (!(event.relatedTarget instanceof win.Node) || !field.contains(event.relatedTarget)) reset();
          return;
        }
        event.preventDefault();
        const { disabled, addFiles } = current.current;
        const accepts = inside && !disabled;
        if (event.type === 'drop') {
          reset();
          if (accepts) addFiles([...event.dataTransfer.files]);
        } else {
          event.dataTransfer.dropEffect = accepts ? 'copy' : 'none';
          setOverFiles(accepts);
        }
      };
      const events = ['dragenter', 'dragover', 'dragleave', 'drop'];
      for (const type of events) win.addEventListener(type, route, true);
      win.addEventListener('dragend', reset);
      win.addEventListener('blur', reset);
      return () => {
        for (const type of events) win.removeEventListener(type, route, true);
        win.removeEventListener('dragend', reset);
        win.removeEventListener('blur', reset);
      };
    }
    const encodeImage = (file, signal) => new Promise((resolve, reject) => {
      signal.throwIfAborted();
      const reader = new FileReader();
      const cancel = () => reader.abort();
      signal.addEventListener('abort', cancel, { once: true });
      reader.onloadend = () => signal.removeEventListener('abort', cancel);
      reader.onload = () => resolve({ mediaType: file.type, data: String(reader.result).split(',', 2)[1], ...(file.name ? { name: file.name.slice(0, 180) } : {}) });
      reader.onerror = reader.onabort = () => reject(new Error('Cannot read image'));
      reader.readAsDataURL(file);
    });
    const en = {
      tab: 'Kanban', title: 'BelTasker',
      todo: 'To do', in_progress: 'In progress', blocked: 'Blocked', done: 'Done', error: 'Error',
      stop: 'Stop task', stopping: 'Stopping…', stopped: 'Stop requested.', stopUnavailable: 'This run can no longer be stopped from the board. Check its current state in the session.', previousNote: 'Previous note',
      add: 'New task', cardTitle: 'Title', description: 'Task description', note: 'Progress, blocker or result',
      chooseImages: 'Choose images', dropImages: 'Drop image files into the description.', imageFormats: 'PNG, JPEG, WebP or GIF · up to 4 images, 4 MiB each and 8 MiB total.',
      removeImage: 'Remove', unnamedImage: 'Image', attachedImages: 'Images ({count})', loadingImages: 'Loading images…', readingImages: 'Reading image files…', previewFailed: 'Could not load the image preview.',
      badImages: 'Select valid PNG, JPEG, WebP or GIF files.', imageLimit: 'Use up to 4 images, no more than 4 MiB each and 8 MiB total.', imageRead: 'Could not read the file. Choose it again.', imageQuota: 'Kanban image storage for this profile is full.', imageUnavailable: 'Image validation is unavailable. Try again later.', modelNoImages: 'The current model does not accept images. Select a model with image support and restart.',
      status: 'Status', save: 'Save', cancel: 'Cancel', refresh: 'Refresh', edit: 'Edit',
      send: 'Run', restart: 'Restart', recoveryHint: 'The request could not be found in the session queue.', queued: 'Queued', unconfirmed: 'Submission unconfirmed', unavailable: 'This card is not ready to run. Check its current status.', boardWorking: 'Tasks are running', sending: 'Submitting…',
      notTracked: 'Run not tracked', startRequired: 'Use Run to start this card.', stuck: 'Resolve the blocker before restarting.', legacy: 'This run is not tracked. Check the owning session.',
      failed: 'The run did not finish.', ambiguous: 'Could not confirm submission. Check the card and session before retrying.', active: 'This card is already queued or running.',
      'failure.prompt_rejected': 'DSH did not accept the request.', 'failure.not_delivered': 'The unconfirmed submission was cleared.', 'failure.discarded': 'The request was removed from the queue.', 'failure.interrupted': 'The run was interrupted.', 'failure.error': 'The session ended with an error.', 'failure.aborted': 'The run was stopped.', 'failure.blocked': 'The session could not start or continue.', 'failure.max_tokens': 'The model reached its response limit.', 'failure.forked': 'This session branched before reporting a result.', 'failure.unfinished': 'The agent stopped without recording a result.',
      close: 'Close', draftConflict: 'Your draft is kept. Review the current card and apply your draft to its latest version, or cancel.', applyDraft: 'Use latest version',
      loading: 'Loading board…', busy: 'Saving…', emptyColumn: 'No cards',
      empty: 'Add a card, then select Run in the session that should handle it.',
      firstOnly: 'Start the first card, or move this one to the top.', priorityPending: 'Waiting for the previous card to start.', orderSaved: 'Card order saved.',
      count: '{done} done · {remaining} remaining', updated: 'Updated: {date}', saved: 'Card saved.',
      refreshFailed: 'The board could not be refreshed.', conflict: 'This card changed elsewhere. Review the current card before editing it again.',
      claimed: 'Another session is already working on this card.', mine: 'This session', other: 'Another session',
      request: 'Work on Kanban card {id} for this project. Use project_kanban get to read it. If already done or claimed by another session, leave it unchanged and tell me. Otherwise claim it with status in_progress using its current revision before working. When verified, set done with a brief result; if blocked, set blocked with the reason. Do not mark unfinished work done.',
    };
    const ru = {
      tab: 'Канбан', title: 'BelTasker',
      todo: 'К выполнению', in_progress: 'В работе', blocked: 'Заблокировано', done: 'Готово', error: 'Ошибка',
      stop: 'Остановить задачу', stopping: 'Останавливаем…', stopped: 'Запрос на остановку отправлен.', stopUnavailable: 'Этот запуск нельзя остановить с доски. Проверьте его состояние в сессии.', previousNote: 'Предыдущая запись',
      add: 'Новая задача', cardTitle: 'Название', description: 'Описание задачи', note: 'Ход работы, причина блокировки или результат',
      chooseImages: 'Выбрать картинки', dropImages: 'Перетащите файлы картинок в описание.', imageFormats: 'PNG, JPEG, WebP или GIF · до 4 картинок, 4 МиБ на файл и 8 МиБ суммарно.',
      removeImage: 'Убрать', unnamedImage: 'Картинка', attachedImages: 'Картинки ({count})', loadingImages: 'Загрузка картинок…', readingImages: 'Читаем файлы…', previewFailed: 'Не удалось загрузить превью.',
      badImages: 'Выберите корректные файлы PNG, JPEG, WebP или GIF.', imageLimit: 'Можно добавить до 4 картинок: не более 4 МиБ на файл и 8 МиБ суммарно.', imageRead: 'Не удалось прочитать файл. Выберите его заново.', imageQuota: 'Хранилище картинок Канбана в этом профиле заполнено.', imageUnavailable: 'Проверка картинок недоступна. Попробуйте позже.', modelNoImages: 'Текущая модель не принимает картинки. Выберите модель с поддержкой изображений и перезапустите задачу.',
      status: 'Статус', save: 'Сохранить', cancel: 'Отмена', refresh: 'Обновить', edit: 'Редактировать',
      send: 'Запустить', restart: 'Перезапустить', recoveryHint: 'Запрос не найден в очереди сессии.', queued: 'В очереди', unconfirmed: 'Отправка не подтверждена', unavailable: 'Карточку нельзя запустить в этом статусе. Проверьте её текущее состояние.', boardWorking: 'Есть задачи в работе', sending: 'Отправляем…',
      notTracked: 'Запуск не отслеживается', startRequired: 'Запустите карточку кнопкой запуска.', stuck: 'Устраните причину блокировки перед перезапуском.', legacy: 'Запуск не отслеживается. Проверьте сессию-исполнителя.',
      failed: 'Запуск не завершился.', ambiguous: 'Не удалось подтвердить отправку. Перед повтором проверьте карточку и сессию.', active: 'Карточка уже в очереди или в работе.',
      'failure.prompt_rejected': 'DSH не принял запрос.', 'failure.not_delivered': 'Неподтверждённая отправка сброшена.', 'failure.discarded': 'Запрос убрали из очереди.', 'failure.interrupted': 'Работа прервалась.', 'failure.error': 'Сессия завершилась с ошибкой.', 'failure.aborted': 'Работа остановлена.', 'failure.blocked': 'Сессия не смогла начать или продолжить работу.', 'failure.max_tokens': 'Модель достигла лимита ответа.', 'failure.forked': 'Сессия была разветвлена до записи результата.', 'failure.unfinished': 'Агент завершил работу, не записав результат.',
      close: 'Закрыть', draftConflict: 'Черновик сохранён. Проверьте текущую карточку и примените черновик к новой версии или отмените правки.', applyDraft: 'Применить к новой версии',
      loading: 'Загрузка доски…', busy: 'Сохранение…', emptyColumn: 'Нет карточек',
      empty: 'Добавьте карточку и нажмите «Запустить» в той сессии, где нужно выполнить задачу.',
      firstOnly: 'Сначала запустите верхнюю карточку или переместите эту наверх.', priorityPending: 'Ждём начала предыдущей задачи.', orderSaved: 'Порядок карточек сохранён.',
      count: 'Готово: {done} · Осталось: {remaining}', updated: 'Изменено: {date}', saved: 'Карточка сохранена.',
      refreshFailed: 'Не удалось обновить доску.', conflict: 'Карточка изменилась в другой сессии. Проверьте текущее состояние и повторите изменение.',
      claimed: 'Над карточкой уже работает другая сессия.', mine: 'Эта сессия', other: 'Другая сессия',
      request: 'Выполни задачу из карточки канбана {id} этого проекта. Прочитай её через project_kanban get. Если она готова или занята другой сессией, ничего не меняй и сообщи мне. Иначе перед работой возьми её в работу (in_progress) с текущей ревизией. После проверки отметь done и кратко запиши результат. Если работа заблокирована, поставь blocked с причиной. Не отмечай незавершённое как готовое.',
    };
    const zh = {
      tab: '看板', title: 'BelTasker',
      todo: '待处理', in_progress: '进行中', blocked: '受阻', done: '已完成', error: '错误',
      stop: '停止任务', stopping: '正在停止…', stopped: '已发送停止请求。', stopUnavailable: '无法从看板停止此运行，请在会话中检查其状态。', previousNote: '上一次记录',
      add: '新建任务', cardTitle: '标题', description: '任务描述', note: '进展、阻塞原因或结果',
      chooseImages: '选择图片', dropImages: '将图片文件拖到任务描述中。', imageFormats: 'PNG、JPEG、WebP 或 GIF · 最多 4 张，每张 4 MiB，总计 8 MiB。',
      removeImage: '移除', unnamedImage: '图片', attachedImages: '图片（{count}）', loadingImages: '正在加载图片…', readingImages: '正在读取文件…', previewFailed: '无法加载图片预览。',
      badImages: '请选择有效的 PNG、JPEG、WebP 或 GIF 文件。', imageLimit: '最多可添加 4 张图片，每张不超过 4 MiB，总计不超过 8 MiB。', imageRead: '无法读取文件，请重新选择。', imageQuota: '此配置的看板图片存储已满。', imageUnavailable: '暂时无法验证图片，请稍后重试。', modelNoImages: '当前模型不支持图片。请选择支持图片的模型，然后重新运行。',
      status: '状态', save: '保存', cancel: '取消', refresh: '刷新', edit: '编辑',
      send: '运行', restart: '重新运行', recoveryHint: '未在会话队列中找到请求。', queued: '排队中', unconfirmed: '提交未确认', unavailable: '卡片当前状态不可运行，请检查状态。', boardWorking: '有任务正在运行', sending: '正在提交…',
      notTracked: '未跟踪运行', startRequired: '请点击运行以启动此卡片。', stuck: '请先解决阻塞，再重新运行。', legacy: '此运行未被跟踪，请检查执行任务的会话。',
      failed: '运行尚未完成。', ambiguous: '无法确认提交结果。请先检查卡片和会话。', active: '此卡片正在排队或运行。',
      'failure.prompt_rejected': 'DSH 未接受请求。', 'failure.not_delivered': '未确认的提交已清除。', 'failure.discarded': '请求已从队列中移除。', 'failure.interrupted': '运行已中断。', 'failure.error': '会话因错误结束。', 'failure.aborted': '运行已停止。', 'failure.blocked': '会话无法开始或继续。', 'failure.max_tokens': '模型已达到回复限制。', 'failure.forked': '会话在记录结果前已分支。', 'failure.unfinished': '智能体停止时未记录结果。',
      close: '关闭', draftConflict: '草稿仍然保留。请查看当前卡片，再将草稿应用到最新版本，或取消修改。', applyDraft: '应用到最新版本',
      loading: '正在加载看板…', busy: '正在保存…', emptyColumn: '没有卡片',
      empty: '新建卡片后，在应处理任务的会话中点击「运行」。',
      firstOnly: '请先运行第一张卡片，或将此卡片移到顶部。', priorityPending: '正在等待上一张卡片开始。', orderSaved: '卡片顺序已保存。', count: '已完成：{done} · 剩余：{remaining}', updated: '更新时间：{date}', saved: '卡片已保存。',
      refreshFailed: '无法刷新看板。', conflict: '卡片已被修改。请查看当前状态后重试。',
      claimed: '另一会话正在处理此卡片。', mine: '此会话', other: '其他会话',
      request: en.request,
    };

    Object.assign(en, {
      skillsTitle: 'Skills', kindLabel: 'Type', task: 'Task', research: 'Research', skillLabel: 'Skill', noSkill: 'No skill', missingSkill: 'Unavailable skill',
      skillName: 'Skill name', instructions: 'Instructions', addSkill: 'Add skill', skillSaved: 'Skill added.', skillHelp: 'Text instructions shared by Kanban boards in this profile. They do not install plugins or grant permissions.',
      resultTitle: 'Research result', reviewed: 'Result confirmed', confirmResult: 'Confirm result', followUp: 'Draft task from result',
      skillLimit: 'This profile already has 50 Kanban skills.', badSkill: 'Enter a name and instructions within the length limits.', skillUnavailable: 'Kanban skills are unavailable. Refresh and try again.',
      researchNoteRequired: 'Save a result in the card before marking it done.', reviewUnavailable: 'This research result is no longer available for confirmation.',
      researchPrompt: 'This is a research task. Investigate and report findings without changing project files or settings. Before marking done, record a fresh, concise result in the card note, including key findings and a proposed next step if relevant.',
      skillPrompt: 'Use these user-selected Kanban instructions for this task only, within the task scope and existing permissions:',
    });
    Object.assign(ru, {
      skillsTitle: 'Навыки', kindLabel: 'Тип', task: 'Задача', research: 'Исследование', skillLabel: 'Навык', noSkill: 'Без навыка', missingSkill: 'Навык недоступен',
      skillName: 'Название навыка', instructions: 'Инструкция', addSkill: 'Добавить навык', skillSaved: 'Навык добавлен.', skillHelp: 'Текстовые инструкции доступны на всех досках Канбана этого профиля. Они не устанавливают плагины и не дают дополнительных разрешений.',
      resultTitle: 'Результат исследования', reviewed: 'Результат подтверждён', confirmResult: 'Подтвердить результат', followUp: 'Сформировать задачу',
      skillLimit: 'В этом профиле уже 50 навыков Канбана.', badSkill: 'Укажите название и инструкцию допустимой длины.', skillUnavailable: 'Навыки Канбана недоступны. Обновите доску и попробуйте снова.',
      researchNoteRequired: 'Запишите результат в карточку, прежде чем отмечать её готовой.', reviewUnavailable: 'Этот результат исследования больше нельзя подтвердить.',
      researchPrompt: 'Это исследовательская задача. Собери информацию и изложи выводы, не меняя файлы и настройки проекта. Перед переводом в done запиши новый краткий результат в поле note: основные выводы и, если уместно, следующий шаг.',
      skillPrompt: 'Примени выбранную пользователем инструкцию Канбана только к этой задаче, в рамках её цели и уже выданных разрешений:',
    });
    Object.assign(zh, {
      skillsTitle: '技能', kindLabel: '类型', task: '任务', research: '调研', skillLabel: '技能', noSkill: '不使用技能', missingSkill: '技能不可用',
      skillName: '技能名称', instructions: '说明', addSkill: '添加技能', skillSaved: '技能已添加。', skillHelp: '文本说明在此配置中的看板之间共享，不安装插件，也不授予额外权限。',
      resultTitle: '调研结果', reviewed: '结果已确认', confirmResult: '确认结果', followUp: '根据结果拟定任务',
      skillLimit: '此配置已有 50 个看板技能。', badSkill: '请输入符合长度限制的名称和说明。', skillUnavailable: '看板技能不可用，请刷新后重试。',
      researchNoteRequired: '标记完成前，请在卡片中保存调研结果。', reviewUnavailable: '此调研结果已无法确认。',
      researchPrompt: '这是一项调研任务。调查并报告结论，不要更改项目文件或设置。标记完成前，请在卡片备注中记录新的简明结果及适用的后续步骤。',
      skillPrompt: '仅在本任务范围和现有权限内使用以下由用户选择的看板说明：',
    });

    Object.assign(en, { aiFactoryOriginals: 'AI Factory 2.x', aiFactorySkills: 'AI Factory adaptations', customSkills: 'Custom skills', addSkill: 'Add custom skill', adaptationHelp: 'Written for DSH, inspired by AI Factory.' });
    Object.assign(ru, { aiFactoryOriginals: 'AI Factory 2.x', aiFactorySkills: 'Адаптации AI Factory', customSkills: 'Собственные навыки', addSkill: 'Добавить свой навык', adaptationHelp: 'Написаны для DSH по мотивам AI Factory.' });
    Object.assign(zh, { aiFactoryOriginals: 'AI Factory 2.x', aiFactorySkills: 'AI Factory 改编技能', customSkills: '自定义技能', addSkill: '添加自定义技能', adaptationHelp: '受 AI Factory 启发，为 DSH 编写。' });
    Object.assign(en, { copyReason: 'Copy full reason', reasonCopied: 'Copied', cardNote: 'Card note', copyReasonFailed: 'Clipboard unavailable. Copy the text below manually.' });
    Object.assign(ru, { copyReason: 'Скопировать полную причину', reasonCopied: 'Скопировано', cardNote: 'Заметка карточки', copyReasonFailed: 'Буфер обмена недоступен. Скопируйте текст ниже вручную.' });
    Object.assign(zh, { copyReason: '复制完整原因', reasonCopied: '已复制', cardNote: '卡片备注', copyReasonFailed: '剪贴板不可用，请手动复制下方文本。' });
    Object.assign(en, {
      importSkills: 'Import Markdown files', dropSkills: 'Drop .md files here or choose several at once.', importSkillHelp: 'Only text is imported. Use trusted instructions; scripts and linked files are not imported.',
      importReading: 'Reading Markdown files…', importSummary: 'Imported: {count} · Skipped: {skipped}', importLimit: 'Choose up to 50 Markdown files at a time.',
      importBadFile: 'Expected a non-empty .md file.', importLarge: 'File is larger than 64 KiB.', importReadFailed: 'Could not read the file as UTF-8.',
      importBadHeader: 'Invalid skill frontmatter.', importBadSkill: 'Invalid name or empty instructions.', importDuplicate: 'This skill is already in the catalog.',
      importStorageError: 'Could not save this skill.',
    });
    Object.assign(ru, {
      importSkills: 'Импортировать Markdown', dropSkills: 'Перетащите сюда файлы .md или выберите сразу несколько.', importSkillHelp: 'Импортируется только текст. Выбирайте доверенные инструкции: скрипты и связанные файлы не загружаются.',
      importReading: 'Читаем файлы Markdown…', importSummary: 'Импортировано: {count} · Пропущено: {skipped}', importLimit: 'За один раз можно выбрать до 50 файлов Markdown.',
      importBadFile: 'Нужен непустой файл .md.', importLarge: 'Файл больше 64 КиБ.', importReadFailed: 'Не удалось прочитать файл как UTF-8.',
      importBadHeader: 'Некорректный заголовок навыка.', importBadSkill: 'Недопустимое название или пустая инструкция.', importDuplicate: 'Этот навык уже есть в списке.',
      importStorageError: 'Не удалось сохранить навык.',
    });
    Object.assign(zh, {
      importSkills: '导入 Markdown', dropSkills: '将 .md 文件拖到这里，或一次选择多个文件。', importSkillHelp: '仅导入文本。请使用可信指令；脚本和关联文件不会导入。',
      importReading: '正在读取 Markdown 文件…', importSummary: '已导入：{count} · 已跳过：{skipped}', importLimit: '一次最多选择 50 个 Markdown 文件。',
      importBadFile: '请选择非空的 .md 文件。', importLarge: '文件超过 64 KiB。', importReadFailed: '无法以 UTF-8 读取该文件。',
      importBadHeader: '技能头部无效。', importBadSkill: '名称无效或指令为空。', importDuplicate: '此技能已在目录中。',
      importStorageError: '无法保存此技能。',
    });
    Object.assign(en, {
      maxAgents: 'Local agent limit', maxAgentsHelp: 'Lead plus local DSH subagents working concurrently. Enter a whole number from 1 to 40 (default: 5). External agents are not included.',
      agentLimitPrompt: 'Local DSH agent limit for this task: {max}, including yourself. Delegate only when slots are available; excess parallel child turns are rejected, not queued.',
      maxAgentsInvalid: 'Enter a whole number from 1 to 40.', agentsLimit: 'Agents: max {max}',
      agentsCount: 'Agents: {active}/{max}', agentsPending: 'Agents: …/{max}', agentsUnknown: 'Agents: —/{max}',
      agentsLimitHint: 'Limit: {max} agents including the lead.', agentsCountHint: '{active} active agents of {max} allowed, including the lead.',
      agentsPendingHint: 'Waiting for the task to start. Limit: {max} agents including the lead.',
      agentsUnknownHint: 'The active agent count is unavailable. Limit: {max} agents including the lead.',
    });
    Object.assign(ru, {
      maxAgents: 'Лимит локальных агентов', maxAgentsHelp: 'Ведущий и локальные субагенты DSH, работающие одновременно. Целое число от 1 до 40 (по умолчанию 5). Внешние агенты не учитываются.',
      agentLimitPrompt: 'Лимит локальных агентов DSH для задачи: {max}, включая тебя. Делегируй только при наличии свободных мест: лишние параллельные запуски не ставятся в очередь.',
      maxAgentsInvalid: 'Введите целое число от 1 до 40.', agentsLimit: 'Агенты: до {max}',
      agentsCount: 'Агенты: {active}/{max}', agentsPending: 'Агенты: …/{max}', agentsUnknown: 'Агенты: —/{max}',
      agentsLimitHint: 'Лимит: {max} агентов, включая ведущего.', agentsCountHint: 'Активных агентов: {active} из {max} допустимых, включая ведущего.',
      agentsPendingHint: 'Ожидает запуска. Лимит: {max} агентов, включая ведущего.',
      agentsUnknownHint: 'Число активных агентов недоступно. Лимит: {max}, включая ведущего.',
    });
    Object.assign(zh, {
      maxAgents: '本地智能体上限', maxAgentsHelp: '同时工作的主智能体和本地 DSH 子智能体。请输入 1 至 40 之间的整数（默认 5）。不含外部智能体。',
      agentLimitPrompt: '此任务的本地 DSH 智能体上限为 {max}（含你自己）。仅在有空位时委派；超出的并行运行不会排队。',
      maxAgentsInvalid: '请输入 1 至 40 之间的整数。', agentsLimit: '智能体：最多 {max} 个',
      agentsCount: '智能体：{active}/{max}', agentsPending: '智能体：…/{max}', agentsUnknown: '智能体：—/{max}',
      agentsLimitHint: '上限：{max} 个智能体（含主智能体）。', agentsCountHint: '当前活跃 {active} 个智能体，上限 {max} 个（含主智能体）。',
      agentsPendingHint: '等待任务启动。上限：{max} 个智能体（含主智能体）。',
      agentsUnknownHint: '无法获取活跃智能体的数量。上限：{max} 个（含主智能体）。',
    });
    en.manageSkills = 'Manage skills';
    ru.manageSkills = 'Управление навыками';
    zh.manageSkills = '管理技能';
    Object.assign(en, {
      compact: 'Clear context', compactTitle: 'Compress context?', compactConfirm: 'Compress context',
      compactHelp: 'Summarize older messages in this session? Saved history and files are kept.',
      compactIdle: 'Wait until this session finishes working, then try again.', compactUnavailable: 'The native /compact command is unavailable in this session.',
      compactWorking: 'Compressing context…', compactEmpty: 'No older history to compress yet.',
      compactFailed: 'The /compact command reported an error. Check the conversation for the resulting state.', compactUnknown: 'Could not confirm the result. Check the conversation before retrying.',
    });
    Object.assign(ru, {
      compact: 'Очистить контекст', compactTitle: 'Сжать контекст?', compactConfirm: 'Сжать контекст',
      compactHelp: 'Старая переписка этой сессии станет кратким резюме. История и файлы сохранятся.',
      compactIdle: 'Дождитесь завершения работы в этой сессии и повторите.', compactUnavailable: 'Штатная команда /compact недоступна в этой сессии.',
      compactWorking: 'Сжимаем контекст…', compactEmpty: 'Пока нет старой переписки для сжатия.',
      compactFailed: 'Команда /compact завершилась с ошибкой. Проверьте результат в переписке.', compactUnknown: 'Не удалось подтвердить результат. Перед повтором проверьте переписку.',
    });
    Object.assign(zh, {
      compact: '清理上下文', compactTitle: '压缩上下文？', compactConfirm: '压缩上下文',
      compactHelp: '将当前会话的较早消息整理为简短摘要。历史记录和文件会保留。',
      compactIdle: '请等待当前会话完成工作后重试。', compactUnavailable: '当前会话中无法使用原生 /compact 命令。',
      compactWorking: '正在压缩上下文…', compactEmpty: '暂时没有可压缩的较早历史。',
      compactFailed: '/compact 命令报告错误。请在会话中检查最终状态。', compactUnknown: '无法确认结果，请先检查会话再重试。',
    });
    const skillGroup = skill => skill.source === 'ai-factory-original' ? 'aiFactoryOriginals'
      : skill.source === 'ai-factory' ? null : 'customSkills';
    const skillGroups = ['aiFactoryOriginals', 'customSkills'];
    Object.assign(en, { aiFactoryHelp: 'Original skills. Some workflows require project setup or tools not available in DSH.', legacySkill: 'Previously selected skill' });
    Object.assign(ru, { aiFactoryHelp: 'Оригинальные навыки. Для некоторых сценариев нужны настройка проекта или инструменты, которых нет в DSH.', legacySkill: 'Ранее выбранный навык' });
    Object.assign(zh, { aiFactoryHelp: '原版技能。部分流程需要项目配置或 DSH 未提供的工具。', legacySkill: '之前选择的技能' });

    const css = `
      /* The full-width board does not use the surrounding transcript's resize strips. */
      [data-conversation-content]:has([data-lpk-view]) > [data-width-handle] {display:none}
      .lpk,.lpk-launch,.lpk-dialog {
        --lpk-base:var(--dsw-alias-bg-base);
        --lpk-raised:color-mix(in srgb,var(--dsw-static-deepseek-100) 17%,var(--dsw-alias-bg-layer-1));
        --lpk-hover:color-mix(in srgb,var(--dsw-static-deepseek-200) 36%,var(--dsw-alias-bg-layer-2));
        --lpk-ink:var(--dsw-alias-label-primary);
        --lpk-muted:var(--dsw-alias-label-secondary);
        --lpk-line:var(--dsw-alias-border-l1);
        --lpk-edge:var(--dsw-alias-border-l2);
        --lpk-mint:color-mix(in srgb,var(--dsw-static-green-400) 74%,var(--dsw-static-blue-400));
        --lpk-periwinkle:color-mix(in srgb,var(--dsw-static-deepseek-400) 76%,var(--dsw-static-violet-400));
        --lpk-accent-color:var(--dsw-static-blue-600);
        --lpk-success:color-mix(in srgb,var(--dsw-alias-state-success-primary) 61%,var(--dsw-static-green-900));
        --lpk-primary:linear-gradient(112deg,var(--lpk-mint),var(--lpk-periwinkle));
        --lpk-primary-ink:var(--dsw-static-neutral-bluish-1000);
        --lpk-primary-shadow:0 3px 14px color-mix(in srgb,var(--lpk-mint) 26%,transparent);
        --lpk-dots:color-mix(in srgb,var(--lpk-ink) 15%,transparent);
        --lpk-field:color-mix(in srgb,var(--dsw-static-deepseek-100) 36%,var(--dsw-alias-bg-base));
        --lpk-field-edge:color-mix(in srgb,var(--lpk-ink) 48%,var(--lpk-field));
        --lpk-danger:var(--dsw-alias-state-error-primary);
        --lpk-shadow:color-mix(in srgb,var(--dsw-alias-bg-overlay) 18%,transparent);
        --lpk-focus:2px solid var(--lpk-accent-color);
        --lpk-sheen:color-mix(in srgb,var(--lpk-ink) 4%,transparent);
        --lpk-wash:color-mix(in srgb,var(--lpk-accent-color) 8%,var(--lpk-raised));
      }
      body[data-ds-dark-theme] :is(.lpk,.lpk-launch,.lpk-dialog) {
        --lpk-base:color-mix(in srgb,var(--dsw-static-neutral-bluish-1000) 88%,var(--dsw-static-deepseek-900));
        --lpk-raised:color-mix(in srgb,var(--lpk-base) 70%,var(--dsw-static-deepseek-900));
        --lpk-hover:color-mix(in srgb,var(--lpk-base) 45%,var(--dsw-static-deepseek-900));
        --lpk-edge:color-mix(in srgb,var(--dsw-alias-border-l2) 76%,var(--lpk-periwinkle));
        --lpk-field:color-mix(in srgb,var(--lpk-base) 84%,var(--dsw-static-deepseek-900));
        --lpk-accent-color:var(--lpk-periwinkle);
        --lpk-success:var(--lpk-mint);
      }
      .lpk {box-sizing:border-box; width:100%; min-width:0; height:100%; overflow:auto; padding:clamp(14px,3vw,32px) clamp(12px,3vw,32px) 32px; color:var(--lpk-ink); background:var(--lpk-base); font:inherit}
      section.lpk {
        background:radial-gradient(circle,var(--lpk-dots) .8px,transparent 1.3px) center top / 23px 23px,
          radial-gradient(ellipse at 9% 0%,color-mix(in srgb,var(--lpk-mint) 13%,transparent),transparent 66%) top / 100% 34rem no-repeat,
          radial-gradient(ellipse at 96% 0%,color-mix(in srgb,var(--lpk-periwinkle) 17%,transparent),transparent 70%) top / 100% 30rem no-repeat,
          var(--lpk-base);
      }
      .lpk * {box-sizing:border-box}
      .lpk h2,.lpk h3,.lpk h4,.lpk p {margin:0}
      .lpk h2 {font-size:clamp(25px,3vw,34px); line-height:1.2; letter-spacing:-.04em; font-weight:760; overflow-wrap:anywhere}
      @supports (background-clip:text) {
        body[data-ds-dark-theme] .lpk-head-title h2 {background:var(--lpk-primary); background-clip:text; color:transparent}
      }
      .lpk h3,.lpk h4 {font-size:14px; line-height:1.4; font-weight:670}
      .lpk p {line-height:1.55; overflow-wrap:anywhere}
      .lpk-actions,.lpk-colhead,.lpk-meta {display:flex; align-items:center; gap:8px; flex-wrap:wrap}
      .lpk-head {display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px 14px; margin-bottom:14px; padding:12px clamp(10px,2vw,18px);
        border:1px solid color-mix(in srgb,var(--lpk-periwinkle) 21%,var(--lpk-line)); border-radius:19px;
        background:linear-gradient(115deg,color-mix(in srgb,var(--lpk-mint) 14%,var(--lpk-raised)),var(--lpk-raised) 50%,color-mix(in srgb,var(--lpk-periwinkle) 12%,var(--lpk-raised)));
        box-shadow:inset 0 1px var(--lpk-sheen),0 4px 14px var(--lpk-shadow)}
      .lpk-head-title {display:flex; align-items:center; flex-wrap:wrap; gap:4px 8px; min-inline-size:0}
      .lpk-matrix {position:absolute; z-index:-1; inset:0 0 auto; block-size:min(100%,48rem); overflow:hidden; pointer-events:none; user-select:none;
        color:var(--lpk-success); background:radial-gradient(ellipse at 63% 0%,color-mix(in srgb,var(--lpk-success) 8%,transparent),transparent 72%);
        mask-image:linear-gradient(180deg,transparent 1%,black 10%,black 56%,transparent 100%)}
      .lpk-matrix-lane {position:absolute; inset-block:0; inset-inline-start:var(--lpk-stream-left); inline-size:14px}
      .lpk-matrix-stream {position:absolute; inset-inline:0; inset-block-start:var(--lpk-stream-rest); opacity:.20;
        font:600 11px/16px ui-monospace,SFMono-Regular,Consolas,monospace; text-align:center; white-space:pre;
        mask-image:linear-gradient(180deg,transparent,black 93%)}
      .lpk-matrix-head {color:color-mix(in srgb,var(--lpk-success) 72%,var(--lpk-ink))}
      @media (prefers-reduced-motion:no-preference) {
        .lpk-matrix-lane {animation:lpk-matrix-flow var(--lpk-stream-speed) linear var(--lpk-stream-phase) infinite}
        .lpk-matrix-stream {inset-block-start:auto; inset-block-end:100%}
      }
      /* The trail starts and finishes outside the clipped layer, so loops don't jump. */
      @keyframes lpk-matrix-flow {to {transform:translateY(calc(100% + var(--lpk-stream-length)))}}
      @media (forced-colors:active) {.lpk-matrix {display:none}}
      .lpk-brand-mark,.lpk-coder {display:block; flex:none}
      .lpk-brand-mark {color:var(--lpk-accent-color)}
      .lpk-brand-beam {display:none; stroke:var(--dsw-static-blue-950); stroke-dasharray:13 87}
      .lpk-brand-beam-inner {stroke-dasharray:19 81}
      body[data-ds-dark-theme] .lpk-brand-beam {stroke:color-mix(in srgb,var(--lpk-mint) 25%,var(--dsw-static-neutral-bluish-00))}
      body[data-ds-dark-theme] .lpk-brand-beam-inner {stroke:color-mix(in srgb,var(--lpk-periwinkle) 27%,var(--dsw-static-neutral-bluish-00))}
      .lpk-coder {
        --lpk-coder-ink:color-mix(in srgb,var(--dsw-alias-label-primary) 82%,var(--dsw-alias-bg-base));
        --lpk-coder-face:color-mix(in srgb,var(--dsw-static-neutral-bluish-00) 74%,var(--dsw-alias-state-warn-primary));
        --lpk-coder-blue:var(--lpk-periwinkle)}
      .lpk-visually-hidden {position:absolute; inline-size:1px; block-size:1px; padding:0; margin:-1px; overflow:hidden; clip-path:inset(50%); white-space:nowrap; border:0}
      @media (prefers-reduced-motion:no-preference) {
        .lpk-brand-beam {display:inline; animation:lpk-brand-trace 2.8s linear infinite}
        .lpk-brand-beam-inner {animation-duration:1.75s; animation-delay:var(--lpk-trace-delay)}
        .lpk-coder-hand {animation:lpk-coder-type .32s ease-in-out infinite}
        .lpk-coder-hand-back {animation-delay:-.16s}
        .lpk-coder-head {animation:lpk-coder-nod 1.8s ease-in-out infinite}
        .lpk-coder-code {animation:lpk-coder-code 1.8s ease-in-out infinite}
        .lpk-coder-idle-head {animation:lpk-coder-look 4.8s ease-in-out}
        .lpk-coder-idle-eyes {animation:lpk-coder-glance 4.8s ease-in-out}
      }
      @media (forced-colors:active) {
        .lpk-brand-mark {color:CanvasText}
        .lpk-brand-beam {display:none}
      }
      @keyframes lpk-brand-trace {to {stroke-dashoffset:-100}}
      @keyframes lpk-coder-look {0%,45%,100% {transform:translateX(0)} 20%,30% {transform:translateX(-1px)} 66%,80% {transform:translateX(1px)}}
      @keyframes lpk-coder-glance {0%,45%,100% {transform:translateX(0)} 16%,32% {transform:translateX(-1px)} 62%,82% {transform:translateX(1px)}}
      @keyframes lpk-coder-type {0%,100% {transform:translateY(0)} 45% {transform:translateY(-1.5px)} 72% {transform:translateY(.25px)}}
      @keyframes lpk-coder-nod {0%,100% {transform:translate(0,0)} 45% {transform:translate(.6px,.55px)} 72% {transform:translate(.25px,0)}}
      @keyframes lpk-coder-code {0%,100% {opacity:.72} 50% {opacity:1}}
      .lpk-head .lpk-actions {justify-content:flex-end; margin-inline-start:auto}
      .lpk-head button.lpk-new-task {min-block-size:36px; padding-inline:16px}
      .lpk button:is(.lpk-new-task,.lpk-accent) {border-radius:999px; border-color:transparent;
        color:var(--lpk-primary-ink); background:var(--lpk-primary); box-shadow:var(--lpk-primary-shadow); font-weight:730}
      .lpk button:is(.lpk-new-task,.lpk-accent):hover:not(:disabled) {background:
        linear-gradient(var(--lpk-sheen),var(--lpk-sheen)),var(--lpk-primary); box-shadow:0 4px 18px color-mix(in srgb,var(--lpk-mint) 42%,transparent)}
      .lpk button:is(.lpk-new-task,.lpk-accent):active:not(:disabled) {box-shadow:inset 0 2px 6px var(--lpk-shadow)}
      .lpk-actions {justify-content:center}
      .lpk-secondary {color:var(--lpk-muted); font-size:12px}
      .lpk-board-summary {display:flex; align-items:center; flex-wrap:wrap; gap:4px 12px}
      .lpk .lpk-board-summary button.lpk-manage-skills {border-color:transparent; color:var(--lpk-ink);
        background:var(--lpk-raised); box-shadow:none; text-decoration:underline; text-underline-offset:3px}
      .lpk .lpk-board-summary button.lpk-manage-skills:hover:not(:disabled) {background:var(--lpk-hover)}
      @media (pointer:coarse) {.lpk .lpk-board-summary button.lpk-manage-skills {min-block-size:44px}}
      .lpk-compact-control {margin-inline-start:auto; max-inline-size:100%}
      .lpk .lpk-compact-button {display:inline-flex; align-items:center; gap:7px; min-block-size:34px; font-size:12px}
      .lpk-compact-button svg {flex:none; color:var(--lpk-periwinkle)}
      .lpk-compact-progress {display:inline-flex; align-items:center; gap:8px; margin-inline-start:8px}
      .lpk-compact-feedback {margin-block:6px 0; max-inline-size:42ch; overflow-wrap:anywhere; font-size:12px}
      .lpk-spinner {display:inline-block; flex:none; inline-size:15px; block-size:15px; border:2px solid currentColor; border-inline-end-color:transparent; border-radius:50%}
      @media (prefers-reduced-motion:no-preference) {.lpk-spinner {animation:lpk-spin .8s linear infinite}}
      @keyframes lpk-spin {to {transform:rotate(360deg)}}
      @media (pointer:coarse) {.lpk .lpk-compact-button {min-block-size:44px}}
      .lpk-board-count {display:inline-flex; max-inline-size:100%; align-items:center; gap:7px; padding:4px 10px; border:1px solid var(--lpk-line);
        border-radius:999px; background:var(--lpk-raised); font-variant-numeric:tabular-nums}
      .lpk-board-count::before {content:''; flex:none; inline-size:5px; block-size:5px; border-radius:50%; background:var(--lpk-success)}
      .lpk-grid {display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); gap:12px; align-items:start; margin-top:14px; min-width:0}
      .lpk-col {display:grid; container-type:inline-size; gap:9px; padding:9px; min-width:0; border-radius:16px; min-height:110px;
        background:color-mix(in srgb,var(--lpk-raised) 86%,var(--lpk-base)); border:1px solid var(--lpk-line); box-shadow:inset 0 1px var(--lpk-sheen),0 4px 12px var(--lpk-shadow)}
      .lpk-col[data-over=true] {border-color:var(--lpk-accent-color); outline:1px solid var(--lpk-accent-color); outline-offset:-2px}
      .lpk-colhead {min-height:32px; gap:6px; padding:5px 7px; overflow-wrap:anywhere; border-radius:9px;
        background:color-mix(in srgb,var(--lpk-status) 10%,var(--lpk-raised))}
      .lpk-colhead h3 {min-inline-size:0}
      .lpk-colhead::before {content:''; display:block; width:7px; height:7px; border-radius:50%; background:var(--lpk-status)}
      .lpk-col[data-status=todo] {--lpk-status:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 52%,var(--dsw-alias-state-idle-primary))}
      .lpk-col[data-status=in_progress] {--lpk-status:var(--lpk-accent-color)}
      .lpk-col[data-status=blocked] {--lpk-status:color-mix(in srgb,var(--dsw-static-amber-500) 78%,var(--lpk-danger))}
      .lpk-col[data-status=error] {--lpk-status:var(--lpk-danger); --lpk-tint:10%}
      .lpk-col[data-status=done] {--lpk-status:var(--lpk-success)}
      .lpk-count {margin-inline-start:auto; padding:2px 6px; border:1px solid var(--lpk-line); border-radius:7px; background:var(--lpk-base);
        color:var(--lpk-muted); font:600 11px/1.35 ui-monospace,monospace; text-align:center; min-inline-size:23px}
      .lpk-card,.lpk-form {display:grid; gap:10px; min-width:0; border:1px solid var(--lpk-line); background:var(--lpk-base); border-radius:12px; padding:12px}
      .lpk-card {background:linear-gradient(145deg,var(--lpk-sheen),transparent 62%),color-mix(in srgb,var(--lpk-status) var(--lpk-tint, 9%),var(--lpk-base));
        border-color:color-mix(in srgb,var(--lpk-status) 27%,var(--lpk-line)); border-inline-start:2px solid color-mix(in srgb,var(--lpk-status) 78%,var(--lpk-edge));
        box-shadow:0 2px 7px var(--lpk-shadow)}
      .lpk-card:hover,.lpk-card:focus-within {border-color:color-mix(in srgb,var(--lpk-status) 58%,var(--lpk-edge))}
      .lpk-card[draggable=true] {cursor:grab}
      .lpk-card[data-insert=before] {box-shadow:inset 0 2px var(--lpk-accent-color),0 2px 7px var(--lpk-shadow)}
      .lpk-card[data-insert=after] {box-shadow:inset 0 -2px var(--lpk-accent-color),0 2px 7px var(--lpk-shadow)}
      .lpk-priority {font-variant-numeric:tabular-nums; color:var(--dsw-alias-label-secondary); margin-inline-end:5px}
      .lpk-run {justify-self:start; max-width:100%; overflow-wrap:anywhere; border:1px solid color-mix(in srgb,var(--lpk-status) 42%,var(--dsw-alias-border-l2)); border-radius:999px; padding:3px 8px; line-height:1.35; font-size:12px; font-weight:650; color:var(--lpk-ink); background:color-mix(in srgb,var(--lpk-status) 14%,var(--lpk-raised))}
      .lpk-card[data-active=true] {position:relative; padding-inline-end:52px}
      .lpk-card[data-running=true]::after {content:''; position:absolute; inset:0; border-radius:inherit;
        pointer-events:none; border:2px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 72%,transparent);
        box-shadow:0 0 6px 1px color-mix(in srgb,var(--dsw-alias-brand-primary) 32%,transparent)}
      @media (prefers-reduced-motion:no-preference) and (forced-colors:none) {
        .lpk-card[data-running=true]::after {animation:lpk-card-shadow-pulse 3.6s ease-in-out infinite}
      }
      @keyframes lpk-card-shadow-pulse {
        0%,100% {box-shadow:0 0 6px 1px color-mix(in srgb,var(--dsw-alias-brand-primary) 32%,transparent)}
        50% {box-shadow:0 0 13px 5px color-mix(in srgb,var(--dsw-alias-brand-primary) 55%,transparent)}
      }
      @media (forced-colors:active) {.lpk-card[data-running=true]::after {border-color:Highlight; box-shadow:none}}
      .lpk-card-details {min-width:0}
      .lpk-card-run {display:flex; align-items:center; gap:5px; flex-wrap:wrap}
      .lpk-card-run .lpk-stop {position:absolute; inset-inline-end:10px; inset-block-start:9px}
      .lpk button.lpk-stop {color:var(--dsw-alias-state-error-primary); border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 45%,var(--dsw-alias-border-l2))}
      .lpk button.lpk-stop:hover:not(:disabled) {background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 14%,var(--dsw-alias-bg-base))}
      .lpk-card-title {min-height:28px; cursor:pointer; padding:3px 0; border-radius:4px; overflow-wrap:anywhere}
      .lpk-card-title[draggable=true] {cursor:grab; user-select:none; -webkit-user-select:none}
      .lpk-card-title[draggable=true]:active {cursor:grabbing}
      .lpk-card-title strong {font-size:14px; line-height:1.4; font-weight:650}
      .lpk-agent-count {display:block; width:fit-content; max-width:100%; margin-top:3px; border:1px solid var(--dsw-alias-border-l2); border-radius:999px; padding:0 6px; color:var(--dsw-alias-label-secondary); font-size:11px; line-height:1.5; font-variant-numeric:tabular-nums}
      .lpk-reason {display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; overflow:hidden; overflow-wrap:anywhere; margin-block-start:4px; font-size:12px; line-height:1.4; color:var(--dsw-alias-label-secondary)}
      .lpk-copy-reason {display:flex; align-items:center; flex-wrap:wrap; gap:6px; min-width:0}
      .lpk-card-title:focus-visible {outline:2px solid var(--dsw-alias-brand-primary); outline-offset:2px}
      .lpk-card-body {display:grid; gap:8px; min-width:0; margin-top:8px}
      .lpk-note,.lpk-desc {white-space:pre-wrap; font-size:13px}
      .lpk-note {border-inline-start:2px solid var(--lpk-status); padding-inline-start:7px}
      .lpk-meta {justify-content:space-between}
      .lpk-meta code {overflow-wrap:anywhere}
      .lpk button,.lpk input,.lpk textarea,.lpk select {font:inherit; font-size:13px; color:var(--lpk-ink); border:1px solid var(--lpk-edge);
        background:var(--lpk-base); border-radius:10px; max-width:100%; min-width:0; padding:8px 10px}
      .lpk select,.lpk input,.lpk textarea {width:100%; background:var(--lpk-field); border-color:var(--lpk-field-edge)}
      .lpk :is(input,textarea,select):focus-visible {border-color:var(--lpk-accent-color)}
      .lpk select,.lpk input:not([type=file]) {min-block-size:36px}
      .lpk select {appearance:none; padding-inline-end:30px; text-overflow:ellipsis;
        background:linear-gradient(45deg,transparent 50%,var(--lpk-muted) 50%) right 15px center / 5px 5px no-repeat,
          linear-gradient(135deg,var(--lpk-muted) 50%,transparent 50%) right 10px center / 5px 5px no-repeat,
          linear-gradient(155deg,var(--lpk-sheen),transparent),var(--lpk-field); cursor:pointer}
      .lpk select:dir(rtl) {background-position:left 10px center,left 15px center,center,center}
      .lpk select :is(option,optgroup) {color:var(--lpk-ink); background:var(--lpk-raised)}
      .lpk select option:disabled {color:var(--lpk-muted)}
      .lpk :is(select,input,textarea):hover:not(:disabled):not(:focus-visible) {border-color:color-mix(in srgb,var(--lpk-accent-color) 45%,var(--lpk-field-edge))}
      .lpk button,.lpk-launch {cursor:pointer; min-height:34px; line-height:1.3; font-weight:620;
        background:linear-gradient(150deg,var(--lpk-sheen),transparent),var(--lpk-raised); box-shadow:inset 0 1px var(--lpk-sheen),0 2px 6px var(--lpk-shadow)}
      .lpk button:hover:where(:not(:disabled):not([aria-disabled=true])) {background:var(--lpk-hover)}
      .lpk :is(button,input,textarea,select):disabled,.lpk button[aria-disabled=true] {opacity:.58; cursor:default; box-shadow:none}
      .lpk :is(button,input,textarea,select):focus-visible,.lpk-launch:focus-visible {outline:var(--lpk-focus); outline-offset:2px}
      .lpk :is(input,textarea)[aria-invalid=true] {border-color:var(--lpk-danger)}
      .lpk button:is(.lpk-new-task,.lpk-accent):disabled {box-shadow:none}
      .lpk button:not(.lpk-accent,.lpk-new-task,.lpk-icon-button) {border-radius:999px}
      @media (prefers-reduced-motion:no-preference) {
        .lpk :is(button,input,textarea,select),.lpk-card,.lpk-launch {transition:background-color .15s ease,border-color .15s ease,box-shadow .15s ease}
      }
      @media (forced-colors:active) {
        section.lpk {background:Canvas}
        body[data-ds-dark-theme] .lpk-head-title h2 {background:none; color:CanvasText}
        .lpk select {appearance:auto; background:Field; padding-inline-end:10px}
        .lpk button:is(.lpk-new-task,.lpk-accent) {border-color:ButtonText; background:ButtonFace; color:ButtonText}
      }
      .lpk-form {margin-bottom:14px; max-width:640px; padding:clamp(12px,2vw,20px); gap:12px; box-shadow:0 6px 18px var(--lpk-shadow)}
      .lpk-form h3 {font-size:16px}
      .lpk-form label {display:grid; gap:5px; font-size:13px; font-weight:600; min-width:0}
      .lpk-form :is(input,textarea,select,.lpk-secondary) {font-weight:400}
      .lpk-form textarea {resize:vertical}
      .lpk-form-progress {text-align:center}
      .lpk-image-field {display:grid; gap:8px; min-width:0; border:1px dashed var(--lpk-edge); border-radius:11px; padding:10px; background:var(--lpk-raised)}
      .lpk-image-field[data-drop=true] {border-color:var(--lpk-accent-color); background:var(--lpk-wash)}
      .lpk-images {display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,108px),1fr)); gap:8px}
      .lpk-image {margin:0; display:grid; gap:6px; min-width:0; padding:6px; overflow-wrap:anywhere; align-content:start;
        border:1px solid var(--lpk-line); border-radius:10px; background:var(--lpk-raised)}
      .lpk-image img {display:block; width:100%; height:96px; object-fit:contain; border-radius:7px; background:var(--lpk-base)}
      .lpk-image a:focus-visible {outline:var(--lpk-focus); outline-offset:2px}
      .lpk-image button {justify-self:center}
      .lpk .lpk-feedback {margin:8px 0; padding:9px 11px; border:1px solid var(--lpk-line); border-radius:10px; background:var(--lpk-raised); font-size:13px}
      .lpk .lpk-error {border-inline-start:3px solid var(--lpk-danger)}
      .lpk-empty {padding:10px 8px; border:1px dashed var(--lpk-line); border-radius:9px; color:var(--lpk-muted)}
      .lpk-card-body details summary {cursor:pointer; width:fit-content}
      .lpk-card-body details p {margin-top:5px}
      .lpk-wrap {position:relative; isolation:isolate; container-type:inline-size; min-width:0; max-width:100%; min-block-size:100%}
      .lpk-status-label {display:grid; gap:5px}
      .lpk-dialog {box-sizing:border-box; width:min(1200px,calc(100% - 24px)); height:min(82dvh,840px); padding:0;
        border-radius:18px; border:1px solid var(--lpk-edge); background:var(--lpk-base); color:var(--lpk-ink);
        overflow:hidden; box-shadow:0 20px 52px color-mix(in srgb,var(--dsw-alias-bg-overlay) 44%,transparent)}
      .lpk-launch {box-sizing:border-box; border-radius:10px; border:1px solid var(--lpk-edge); color:var(--lpk-ink)}
      .lpk button.lpk-icon-button,button.lpk-launch {display:inline-grid; place-items:center; flex:none; inline-size:36px; block-size:36px; min-block-size:36px; padding:0}
      .lpk-icon-button svg {display:block; pointer-events:none}
      .lpk-launch:hover {background:var(--lpk-hover)}
      @media (pointer:coarse) {
        .lpk button.lpk-icon-button,button.lpk-launch {inline-size:44px; block-size:44px; min-block-size:44px}
        .lpk-head button.lpk-new-task {min-block-size:44px}
        .lpk-card[data-active=true] {padding-inline-end:62px}
      }
      .lpk-dialog.lpk-panel-dialog {inline-size:min(560px,calc(100% - 24px)); block-size:auto; max-block-size:85dvh;
        padding:clamp(12px,3vw,20px); overflow:auto; overscroll-behavior:contain}
      .lpk-dialog.lpk-task-dialog {inline-size:min(680px,calc(100% - 24px))}
      /* Confirmation must not inherit the full-height board/dialog dimensions. */
      dialog.lpk.lpk-dialog.lpk-compact-dialog {
        width:min(400px,calc(100vw - 32px)); inline-size:min(400px,calc(100vw - 32px));
        height:fit-content; block-size:fit-content; min-height:0; min-block-size:0;
        max-height:calc(100dvh - 32px); max-block-size:calc(100dvh - 32px);
        padding:16px; margin:auto; overflow:auto;
      }
      .lpk-compact-dialog .lpk-head {padding:0; margin:0 0 12px; border:0; border-radius:0; background:none; box-shadow:none}
      .lpk-panel-dialog.lpk-compact-dialog .lpk-head h3 {font-size:15px}
      .lpk-compact-dialog > p {font-size:13px}
      .lpk-compact-dialog > .lpk-actions {justify-content:flex-end; margin-block-start:16px}
      dialog.lpk.lpk-dialog.lpk-result-dialog {
        inline-size:min(720px,calc(100vw - 32px)); height:fit-content; block-size:fit-content;
        max-block-size:calc(100dvh - 32px); margin:auto; overflow:auto;
      }
      .lpk-result-dialog .lpk-result-title {font-size:17px; overflow-wrap:anywhere}
      .lpk-result-text {padding:clamp(12px,3vw,20px); border:1px solid var(--lpk-line);
        border-radius:12px; background:var(--lpk-raised); font-size:14px; white-space:pre-wrap}
      .lpk-result-text p {line-height:1.65}
      .lpk-result-text p + p {margin-block-start:.9em}
      .lpk-result-text mark {color:inherit; font-weight:650; border-radius:3px;
        background:color-mix(in srgb,var(--lpk-mint) 17%,transparent)}
      @media (forced-colors:active) {.lpk-result-text mark {text-decoration:underline}}
      .lpk-task-dialog .lpk-form {max-width:none}
      .lpk-panel-dialog > * + * {margin-block-start:14px}
      .lpk-panel-dialog .lpk-head {margin-block-end:12px}
      .lpk-panel-dialog .lpk-head h3 {font-size:16px}
      .lpk-panel-dialog .lpk-form {margin-block-end:0; background:var(--lpk-raised)}
      .lpk-panel-dialog > section:not(.lpk-image-field),.lpk-panel-dialog > .lpk-note {
        display:grid; gap:7px; padding:12px; border:1px solid var(--lpk-line); border-radius:11px; background:var(--lpk-raised)}
      .lpk-panel-dialog > .lpk-note {border-inline-start:2px solid var(--lpk-accent-color)}
      .lpk-task-fields {display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr)); gap:10px}
      .lpk-skill-list {max-block-size:8rem; overflow:auto; margin:0; padding-inline-start:20px; overflow-wrap:anywhere; font-size:13px}
      .lpk-skill-list li {padding-block:3px}
      .lpk-dialog::backdrop {background:var(--dsw-alias-bg-overlay); opacity:.72}
      @container (max-width:1100px) {.lpk-grid {grid-template-columns:repeat(2,minmax(0,1fr))}}
      @container (max-width:510px) {.lpk-grid {grid-template-columns:minmax(0,1fr)}}
    `;

    // A fixed set of quiet streams: no canvas, timers, or per-frame React updates.
    const matrixGlyphs = '01λ10ｱ01ﾂ10ｶ01ﾘ10';
    const matrixStreams = Array.from({ length: 18 }, (_, index) => {
      const shift = (index * 7) % matrixGlyphs.length;
      const length = 11 + (index * 5) % 8;
      const glyphs = Array.from(matrixGlyphs.slice(shift) + matrixGlyphs.slice(0, shift)).slice(0, length);
      const speed = 13 + (index * 11) % 13;
      return { trail: glyphs.slice(0, -1).join('\n'), head: glyphs.at(-1), style: {
        '--lpk-stream-left': `${2 + index * 5.6}%`, '--lpk-stream-rest': `${6 + (index * 17) % 51}%`,
        '--lpk-stream-length': `${length * 16}px`, '--lpk-stream-speed': `${speed}s`,
        '--lpk-stream-phase': `${-speed * ((index * 7 % 19) + 2) / 23}s`,
      } };
    });

    function MatrixBackdrop() {
      return h('div', { className: 'lpk-matrix', 'aria-hidden': true },
        ...matrixStreams.map(({ trail, head, style }, index) => h('div', { className: 'lpk-matrix-lane', key: index, style },
          h('span', { className: 'lpk-matrix-stream' }, trail, '\n', h('span', { className: 'lpk-matrix-head' }, head)))));
    }

    const iconPaths = {
      play: 'M8 5.2v13.6L19 12Z',
      restart: 'M3.5 10a8.5 8.5 0 1 1 .8 6.1M3.5 4.5V10H9',
      edit: 'm14 6 4 4M4 20l4.6-.9L20 7.7a2.8 2.8 0 0 0-4-4L4.9 15.4 4 20Z',
      stop: 'M7 6h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Z',
      compact: 'M4 4h16v16H4zM8 8l3 3m-3 0h3V8m5 8-3-3m3 0h-3v3',
      refresh: 'M4 10a8 8 0 0 1 13.6-3.7L20 9M20 4v5h-5M20 14a8 8 0 0 1-13.6 3.7L4 15m0 5v-5h5',
      close: 'm6 6 12 12M18 6 6 18',
      save: 'm5 12 4.5 4.5L19 7',
      copy: 'M8 8h12v12H8zM16 5V4H4v12h1',
      image: 'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Zm-1 13 5-5 4 4 3-3 4 4M9 8h.01',
      remove: 'M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 3v6m4-6v6',
      useLatest: 'M5 3h10l4 4v14H5V3Zm9 0v5h5m-11 6 2 2 4-4',
    };

    function iconButton(icon, label, { className, subject, ...props } = {}) {
      const fill = icon === 'play' || icon === 'stop';
      return h('button', { type: 'button', ...props, className: `lpk-icon-button${className ? ` ${className}` : ''}`,
        title: label, 'aria-label': subject ? `${label}: ${subject}` : label },
        icon === 'board' ? h(BoardBrand, { size: 22 }) : h('svg', { width: 18, height: 18, viewBox: '0 0 24 24', fill: fill ? 'currentColor' : 'none',
          stroke: fill ? 'none' : 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round',
          'aria-hidden': true, focusable: 'false' }, h('path', { d: iconPaths[icon] })));
    }

    // Geometry supplied by the user; shared by the header and board launcher.
    const brandPins = 'M33 7v10M48 7v10M63 7v10M33 79v10M48 79v10M63 79v10M7 33h10M7 48h10M7 63h10M79 33h10M79 48h10M79 63h10';
    const brandCircuits = 'M39 48h2c5 0 7-3 7-7s3-7 7-7h2M41 48c5 0 7 3 7 7s3 7 7 7h2';
    const brandNodes = [[32, 48], [64, 34], [64, 62]];
    function BoardBrand({ working = false, size = 32 }) {
      const frame = { x: 17, y: 17, width: 62, height: 62, rx: 12 };
      return h('svg', { className: 'lpk-brand-mark', viewBox: '0 0 96 96', width: size, height: size,
        fill: 'none', 'aria-hidden': true, focusable: 'false' },
        h('g', { stroke: 'currentColor', strokeWidth: 6, strokeLinecap: 'round', strokeLinejoin: 'round' },
          h('rect', frame), h('path', { d: brandPins }),
          h('path', { d: brandCircuits, strokeWidth: 4 }),
          ...brandNodes.map(([cx, cy]) => h('circle', { key: cy, cx, cy, r: 7, strokeWidth: 4 }))),
        working && h('g', { strokeLinecap: 'round', strokeLinejoin: 'round' },
          h('rect', { ...frame, className: 'lpk-brand-beam', pathLength: 100, strokeWidth: 6 }),
          h('path', { d: brandPins, className: 'lpk-brand-beam lpk-brand-beam-inner', pathLength: 100,
            strokeWidth: 6, style: { '--lpk-trace-delay': '-.3s' } }),
          h('path', { d: brandCircuits, className: 'lpk-brand-beam lpk-brand-beam-inner', pathLength: 100,
            strokeWidth: 4, style: { '--lpk-trace-delay': '-.6s' } }),
          ...brandNodes.map(([cx, cy], index) => h('circle', { key: cy, cx, cy, r: 7,
            className: 'lpk-brand-beam lpk-brand-beam-inner', pathLength: 100, strokeWidth: 4,
            style: { '--lpk-trace-delay': `${-index * .32}s` } }))));
    }

    function BoardCoder({ working }) {
      const ink = 'var(--lpk-coder-ink)';
      const face = 'var(--lpk-coder-face)';
      const blue = 'var(--lpk-coder-blue)';
      const navy = 'var(--dsw-static-blue-800)';
      const light = 'var(--dsw-static-neutral-bluish-00)';
      return h('svg', { className: 'lpk-coder', viewBox: '0 0 58 36', width: 58, height: 36, 'aria-hidden': true, focusable: 'false' },
        h('g', { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' }, working ? h(React.Fragment, null,
          // Chair and bent legs, behind the desk edge.
          h('path', { d: 'M7 19l2 10h10m-5 0v5', stroke: ink, strokeWidth: 1.6 }),
          h('path', { d: 'M15 27l8 1.5-2 5h4', stroke: blue, strokeWidth: 2.8 }),
          h('path', { d: 'M14 26l2-7.5 4-2', stroke: blue, strokeWidth: 4.4 }),
          h('path', { d: 'M20 17l-2 4.5', stroke: face, strokeWidth: 2.4 }),
          h('g', { className: 'lpk-coder-head' },
            h('path', { d: 'M13.5 9.2q1-5.8 7.2-5.1c4.1.4 6.1 3.3 5.7 7.2l1.5 2.5-2.2.6c-.5 3.1-2.7 4.8-5.3 4.3-3.7-.7-6.7-4.4-6.9-9.5Z', fill: face, stroke: navy, strokeWidth: 1.1 }),
            h('path', { d: 'M13.3 12c-2.1-3.6-1-8 2.5-9.3l.2-1.6 2 1.3c3.4-.8 7.1.6 8.5 3 .6 1 .8 2 .3 2.6l-4.1-1.6c-2.3 1.8-4.4 2.1-6.5 2.3l-.2 3.3Z', fill: navy, stroke: ink, strokeWidth: .8 }),
            h('rect', { x: 17.4, y: 9.2, width: 4.4, height: 4, rx: 1.1, fill: light, stroke: navy, strokeWidth: 1.1 }),
            h('rect', { x: 23, y: 9.3, width: 4.3, height: 4, rx: 1.1, fill: light, stroke: navy, strokeWidth: 1.1 }),
            h('path', { d: 'M21.8 10.7H23m-6-.1-2.3-.6m5.4 1.3h.1m5.8 0h.1m-4.6 4.6q1.4.7 2.5-.1', stroke: navy, strokeWidth: 1.05 })),
          // Two alternating taps over the keyboard tray.
          h('g', { className: 'lpk-coder-hand lpk-coder-hand-back' },
            h('path', { d: 'M18.5 21.5l4.7 2.6 5-2.1', stroke: blue, strokeWidth: 2.3 }),
            h('path', { d: 'M28 22l2.3.4', stroke: face, strokeWidth: 2.2 })),
          h('g', { className: 'lpk-coder-hand' },
            h('path', { d: 'M16.8 22l5.3 4.5 5.8-1.7', stroke: navy, strokeWidth: 2.3 }),
            h('path', { d: 'M27.8 24.8l2.4-.2', stroke: face, strokeWidth: 2.2 })),
          h('path', { d: 'M35 10.5h16.3l-3.1 15H31.8Z', fill: navy, stroke: ink, strokeWidth: 1.2 }),
          h('path', { d: 'M24.4 25.5h24l-.9 2.3H26Z', fill: blue, stroke: ink, strokeWidth: .9 }),
          h('path', { className: 'lpk-coder-code', d: 'm39.7 15.9-2.2 2 1.5 2m4.7-4 1.6 2-2.3 2m-.9-4.5-1.8 5', stroke: light, strokeWidth: 1.15 }),
          h('path', { d: 'M25 28.5h28m-4.1 0v5.3', stroke: ink, strokeWidth: 1.55 }))
          : h(React.Fragment, null,
            h('path', { d: 'M21 34h17', stroke: ink, strokeWidth: 1.1, opacity: .35 }),
            h('path', { d: 'M26 25l-.5 7m7-7 .5 7', stroke: navy, strokeWidth: 3 }),
            h('path', { d: 'M25.6 32.2h-2.8m10.2 0h2.8', stroke: ink, strokeWidth: 2 }),
            h('path', { d: 'M24.5 26v-5q0-2.8 3.2-3.1h2.6q3.2.3 3.2 3.1v5Z', fill: blue, stroke: ink, strokeWidth: 1 }),
            h('path', { d: 'm24.7 20.5-2 4m10.6-4 2 4', stroke: blue, strokeWidth: 2.4 }),
            h('path', { d: 'M22.7 24.8v.8m12.6-.8v.8', stroke: face, strokeWidth: 2 }),
            h('g', { className: 'lpk-coder-idle-head' },
              h('path', { d: 'M22.8 9.2q.4-5.3 6.2-5.3t6.2 5.3v3.2q-.4 5.5-6.2 5.8-5.8-.3-6.2-5.8Z', fill: face, stroke: navy, strokeWidth: 1.1 }),
              h('path', { d: 'M22.9 10.1q-2.4-4.8 2.2-7.3l.3-1.6 1.6 1.1q6.3-1.1 8.3 2.4l.4 3.3q-3-.6-4.4-2-2.5 2-6.7 2l-1.7 2.1Z', fill: navy, stroke: ink, strokeWidth: .8 }),
              h('rect', { x: 22.8, y: 9.5, width: 5.2, height: 3.9, rx: 1, fill: light, stroke: navy, strokeWidth: 1 }),
              h('rect', { x: 30, y: 9.5, width: 5.2, height: 3.9, rx: 1, fill: light, stroke: navy, strokeWidth: 1 }),
              h('path', { d: 'M28 11h2m-2.2 4.5q1.2.7 2.4 0', stroke: navy, strokeWidth: 1 }),
              h('path', { className: 'lpk-coder-idle-eyes', d: 'M25.4 11.6h.1m7.1 0h.1', stroke: navy, strokeWidth: 1.2 })))));
    }

    function ImagePreview({ image, remove, disabled, t }) {
      const [url, setUrl] = useState(null);
      const [failed, setFailed] = useState(false);
      const name = image.name || t('unnamedImage');
      useEffect(() => {
        let preview;
        try {
          const blob = image instanceof File ? image : new Blob([Uint8Array.from(atob(image.data), char => char.charCodeAt(0))], { type: image.mediaType });
          preview = URL.createObjectURL(blob);
          setUrl(preview); setFailed(false);
        } catch { setFailed(true); }
        return () => { if (preview) URL.revokeObjectURL(preview); };
      }, [image]);
      return h('figure', { className: 'lpk-image' },
        url && !failed && (remove
          ? h('img', { src: url, alt: name, draggable: false, onError: () => setFailed(true) })
          : h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, h('img', { src: url, alt: name, draggable: false, onError: () => setFailed(true) }))),
        h('figcaption', { className: 'lpk-secondary' }, name),
        failed && h('p', { className: 'lpk-secondary' }, t('previewFailed')),
        remove && iconButton('remove', t('removeImage'), { disabled, onClick: remove, subject: name }));
    }

    function CardDescription({ t, connection, sessionId, card }) {
      const [open, setOpen] = useState(false);
      const count = card.images?.length ?? 0;
      return h('details', { onToggle: e => { if (e.target === e.currentTarget) setOpen(e.currentTarget.open); } },
        h('summary', { className: 'lpk-secondary' }, t('description'), count > 0 && ` · ${t('attachedImages', { count })}`),
        card.description && h('p', { className: 'lpk-desc' }, card.description),
        open && count > 0 && h(LoadedImages, { key: card.revision, t, connection, sessionId, id: card.id, revision: card.revision }));
    }

    function LoadedImages({ t, connection, sessionId, id, revision }) {
      const [state, setState] = useState({});
      const [attempt, retry] = useState(0);
      useEffect(() => {
        const controller = new AbortController();
        setState({});
        void (async () => {
          try {
            const result = await connection.rpc.call('/api', 'dsh-project-kanban/board', { sessionId, args: { action: 'images', id, revision } }, controller.signal);
            if (!result.ok || !result.value?.ok || !Array.isArray(result.value.images)) throw new Error('Image fetch failed');
            if (!controller.signal.aborted) setState({ images: result.value.images });
          } catch { if (!controller.signal.aborted) setState({ error: true }); }
        })();
        return () => controller.abort();
      }, [connection, sessionId, id, revision, attempt]);
      if (state.error) return h('div', null, h('p', { role: 'status' }, t('previewFailed')),
        h('div', { className: 'lpk-actions' }, iconButton('refresh', t('refresh'), { onClick: () => retry(value => value + 1) })));
      if (!state.images) return h('p', { className: 'lpk-secondary', role: 'status' }, t('loadingImages'));
      return h('div', { className: 'lpk-images' }, ...state.images.map((image, index) => h(ImagePreview, { key: index, image, t })));
    }

    function CardAgentCount({ t, card, sending }) {
      const max = cardMaxAgents(card);
      const active = card.activeAgents;
      const running = card.run?.phase === 'running';
      const pending = !running && (sending || card.run?.phase === 'queued');
      const known = Number.isSafeInteger(active) && active >= 0;
      const key = pending ? 'agentsPending'
        : running || card.status === 'in_progress' ? (known ? 'agentsCount' : 'agentsUnknown') : 'agentsLimit';
      const values = { max, active };
      const hint = t(`${key}Hint`, values);
      return h('span', { className: 'lpk-agent-count', title: hint },
        h('span', { 'aria-hidden': true }, t(key, values)), h('span', { className: 'lpk-visually-hidden' }, hint));
    }

    function CardForm({ t, card, draft, skills, completeResearch, busy, locked, current, error, onUseLatest, onCancel, onSave }) {
      const [title, setTitle] = useState(card?.title ?? draft?.title ?? '');
      const [description, setDescription] = useState(card?.description ?? draft?.description ?? '');
      const [note, setNote] = useState(card?.note ?? '');
      const [kind, setKind] = useState(card?.kind ?? 'task');
      const [skillId, setSkillId] = useState(card?.skillId ?? '');
      const [maxAgentsDraft, setMaxAgentsDraft] = useState(null);
      const maxAgentsText = maxAgentsDraft ?? String(cardMaxAgents(card));
      const maxAgents = Number(maxAgentsText);
      const maxAgentsInvalid = !validMaxAgents(maxAgents);
      const maxAgentsInputId = React.useId();
      const maxAgentsHintId = React.useId();
      const maxAgentsErrorId = React.useId();
      const missingSkill = skillId && !skills.some(skill => skill.id === skillId);
      const titleInput = useRef(null);
      const descriptionInput = useRef(null);
      const saveError = useRef(null);
      useEffect(() => { if (error) saveError.current?.scrollIntoView({ block: 'nearest' }); }, [error]);
      const picker = useRef(null);
      const imageField = useRef(null);
      const dropState = useRef(null);
      const [files, setFiles] = useState([]);
      const [overFiles, setOverFiles] = useState(false);
      const [imageError, setImageError] = useState(null);
      const [reading, setReading] = useState(false);
      const formLife = useRef(null);
      const encoding = useRef(false);
      useEffect(() => {
        // Let the result dialog finish closing and restoring focus before focusing its draft.
        const frame = draft ? window.requestAnimationFrame(() => {
          const input = descriptionInput.current;
          if (!input?.isConnected || input.disabled) return;
          input.focus();
          input.setSelectionRange(input.value.length, input.value.length);
          input.scrollTop = input.scrollHeight;
        }) : null;
        if (frame === null) titleInput.current?.focus();
        const controller = new AbortController(); formLife.current = controller;
        return () => {
          if (frame !== null) window.cancelAnimationFrame(frame);
          controller.abort();
        };
      }, []);
      const disabled = busy || locked || reading;
      function addFiles(items) {
        if (disabled || encoding.current) return;
        const selected = Array.from(items);
        if (!selected.length) return;
        if (selected.some(file => !imageTypes.includes(file.type) || !file.size)) { setImageError('badImages'); return; }
        const next = [...files, ...selected];
        if (next.length > imageMaxCount || next.some(file => file.size > imageMaxFile)
            || next.reduce((bytes, file) => bytes + file.size, 0) > imageMaxTotal) { setImageError('imageLimit'); return; }
        setImageError(null); setFiles(next);
      }
      React.useLayoutEffect(() => {
        dropState.current = { disabled: disabled || encoding.current, addFiles };
      });
      React.useLayoutEffect(() => {
        const field = imageField.current;
        if (field) return bindFileDrop(field, dropState, setOverFiles);
      }, [Boolean(card)]);
      async function submit(event) {
        event.preventDefault();
        if (disabled || current || encoding.current || !title.trim() || missingSkill
          || (completeResearch ? !note.trim() : maxAgentsInvalid)) return;
        const fields = { title, description, kind, skillId: skillId || null, ...(card ? { note } : {}),
          ...(completeResearch ? {} : { maxAgents }) };
        if (card || !files.length) { onSave(fields); return; }
        const signal = formLife.current?.signal;
        if (!signal || signal.aborted) return;
        encoding.current = true; setReading(true); setImageError(null);
        try {
          const images = await Promise.all(files.map(file => encodeImage(file, signal)));
          if (!signal.aborted) onSave({ ...fields, images });
        } catch { if (!signal.aborted) setImageError('imageRead'); }
        finally { encoding.current = false; if (!signal.aborted) setReading(false); }
      }
      const dropHintId = React.useId();
      const descriptionField = h('label', null, t('description'), h('textarea', { ref: descriptionInput, value: description, onChange: e => setDescription(e.target.value), rows: draft ? 8 : 3, maxLength: 4000, disabled, 'aria-describedby': card ? undefined : dropHintId }));
      const fields = h('form', { className: 'lpk-form', onSubmit: submit },
      h('label', null, t('cardTitle'), h('input', { ref: titleInput, value: title, onChange: e => setTitle(e.target.value), required: true, maxLength: 160, disabled: busy || locked })),
      h('div', { className: 'lpk-task-fields' },
         h('label', null, t('kindLabel'), h('select', { value: kind, disabled: disabled || completeResearch, onChange: e => setKind(e.target.value) },
           h('option', { value: 'task' }, t('task')), h('option', { value: 'research' }, t('research')))),
         h('label', null, t('skillLabel'), h('select', { value: skillId, disabled, onChange: e => setSkillId(e.target.value) },
           h('option', { value: '' }, t('noSkill')), missingSkill && h('option', { value: skillId, disabled: true }, t('missingSkill')),
           ...skills.filter(skill => skill.id === skillId && !skillGroup(skill)).map(skill =>
              h('option', { key: skill.id, value: skill.id }, `${skill.name} · ${t('legacySkill')}`)),
            ...skillGroups.map(group => {
              const entries = skills.filter(skill => skillGroup(skill) === group);
              return entries.length ? h('optgroup', { key: group, label: t(group) },
                ...entries.map(skill => h('option', { key: skill.id, value: skill.id }, skill.name))) : null;
            })))),
       !completeResearch && h('div', null, h('label', { htmlFor: maxAgentsInputId }, t('maxAgents')),
          h('input', { id: maxAgentsInputId, type: 'number', min: 1, max: maxAgentLimit, step: 1, required: true, disabled, value: maxAgentsText,
            'aria-invalid': maxAgentsInvalid || undefined,
            'aria-describedby': maxAgentsInvalid ? `${maxAgentsHintId} ${maxAgentsErrorId}` : maxAgentsHintId,
            onChange: e => setMaxAgentsDraft(e.currentTarget.value) }),
          h('span', { className: 'lpk-secondary', id: maxAgentsHintId }, t('maxAgentsHelp')),
          maxAgentsInvalid && h('span', { className: 'lpk-error', id: maxAgentsErrorId }, t('maxAgentsInvalid'))),
        card ? descriptionField : h('div', { className: 'lpk-image-field', ref: imageField, 'data-lpk-file-drop': '', 'data-drop': overFiles && !disabled }, descriptionField,
        h('div', { className: 'lpk-actions' },
          h('input', { type: 'file', hidden: true, ref: picker, disabled, accept: imageAccept, multiple: true,
            onChange(e) { addFiles(e.currentTarget.files); e.currentTarget.value = ''; } }),
          iconButton('image', t('chooseImages'), { disabled, onClick: () => picker.current?.click(), 'aria-describedby': dropHintId }),
          h('span', { className: 'lpk-secondary', id: dropHintId }, t('dropImages'))),
        h('p', { className: 'lpk-secondary' }, t('imageFormats')),
        imageError && h('p', { className: 'lpk-feedback lpk-error', role: 'alert' }, t(imageError)),
        reading && h('p', { className: 'lpk-secondary', role: 'status' }, t('readingImages')),
        files.length > 0 && h('div', { className: 'lpk-images' }, ...files.map((image, index) => h(ImagePreview, {
          key: index, image, t, remove: () => { if (!disabled && !encoding.current) { setFiles(previous => previous.filter((_, position) => position !== index)); setImageError(null); } }, disabled,
        })))),
      card && h('label', null, t('note'), h('textarea', { value: note, onChange: e => setNote(e.target.value), rows: 2, maxLength: 2000, disabled: busy || locked })),
      locked && h('p', { className: 'lpk-feedback', role: 'status' }, t('active')),
      !locked && current && h('div', { className: 'lpk-feedback', role: 'status' }, h('p', null, t('draftConflict')),
        h('p', null, current.title, ' · ', t(current.status)), current.description && h('p', { className: 'lpk-desc' }, current.description),
        current.note && h('p', { className: 'lpk-note' }, current.note),
        h('div', { className: 'lpk-actions' }, iconButton('useLatest', t('applyDraft'), { disabled: busy, onClick: onUseLatest }))),
      error && h('p', { ref: saveError, className: 'lpk-feedback lpk-error', role: 'alert' }, error),
      busy && h('p', { className: 'lpk-secondary lpk-form-progress', role: 'status' }, t('busy')),
      h('div', { className: 'lpk-actions' },
        iconButton('save', t('save'), { type: 'submit', className: 'lpk-accent', disabled: disabled || !title.trim() || Boolean(current) || Boolean(missingSkill) || (completeResearch ? !note.trim() : maxAgentsInvalid) }),
        iconButton('close', t('cancel'), { disabled: busy, onClick: onCancel })));
      return h(PanelDialog, { t, title: t(completeResearch ? 'resultTitle' : card ? 'edit' : 'add'),
        onClose: onCancel, busy, className: 'lpk-task-dialog', autoFocusClose: Boolean(locked) }, fields);
    }

    function PanelDialog({ t, title, onClose, busy, className, autoFocusClose = true, children }) {
      const ref = useRef(null);
      const heading = React.useId();
      React.useLayoutEffect(() => {
        const dialog = ref.current;
        dialog.showModal();
        return () => { if (dialog.open) dialog.close(); };
      }, []);
      return h('dialog', { className: `lpk lpk-dialog lpk-panel-dialog${className ? ` ${className}` : ''}`, ref, 'aria-labelledby': heading,
        onCancel(e) { e.preventDefault(); e.stopPropagation(); if (!busy) onClose(); } },
        h('div', { className: 'lpk-head' }, h('h3', { id: heading }, title),
          iconButton('close', t('close'), { onClick: onClose, disabled: busy, autoFocus: autoFocusClose })), children);
    }

    // Native human command only: never send /compact as an ordinary model prompt.
    async function runNativeCompact(ctx, sessionId, signal) {
      return ctx.sessions.using(sessionId, { source: 'controllerOperation', signal }, async reference => {
        await reference.ready;
        signal.throwIfAborted();
        const checkIdle = () => {
          const state = reference.binding.session.getSnapshot();
          if (state.openState !== 'open' || state.removed || state.subagent) throw new Error('compactUnavailable');
          if (state.running || state.pendingSubmissions.length || state.awaitingFirstTurn) throw new Error('compactIdle');
        };
        checkIdle();
        const catalog = await ctx.remote.commands.list(sessionId);
        if (!catalog.ok) throw new Error('compactUnavailable');
        const command = catalog.value.find(item => item.definitionId === '@deepseek-ai/dsh-command-compact');
        if (!command) throw new Error('compactUnavailable');
        signal.throwIfAborted();
        checkIdle();
        const reply = await ctx.remote.commands.execute(sessionId, `/${command.name}`, [], signal);
        if (!reply.ok) throw new Error('compactUnknown');
        if (!reply.value) throw new Error('compactUnavailable');
        return reply.value.result;
      });
    }

    // A view change must not cancel the user's confirmed command or reset its progress.
    function createCompactOperations(ctx) {
      const entries = new Map();
      const listeners = new Set();
      let closed = false;
      function publish(sessionId, entry) {
        if (entry) entries.set(sessionId, entry);
        else entries.delete(sessionId);
        for (const listener of listeners) listener();
      }
      return {
        subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
        get: sessionId => entries.get(sessionId),
        clear(sessionId) { if (!entries.get(sessionId)?.pending) publish(sessionId); },
        start(sessionId) {
          if (closed || entries.get(sessionId)?.pending) return false;
          const controller = new AbortController();
          const pending = { pending: true, controller };
          publish(sessionId, pending);
          const settle = outcome => { if (entries.get(sessionId) === pending) publish(sessionId, outcome); };
          void runNativeCompact(ctx, sessionId, controller.signal).then(result => settle(result.kind === 'error'
            ? { error: true, key: 'compactFailed', detail: result.text }
            : result.sourceEventSeq !== undefined ? undefined : { key: 'compactEmpty' }), reason => {
            const key = reason?.message;
            settle({ error: true, key: ['compactIdle', 'compactUnavailable', 'compactUnknown'].includes(key) ? key : 'compactUnknown' });
          });
          return true;
        },
        dispose() {
          closed = true;
          for (const entry of entries.values()) entry.controller?.abort();
          entries.clear(); listeners.clear();
        },
      };
    }

    function CompactContext({ ctx, t, sessionId, disabled, compactions }) {
      const session = ctx.sessions.binding(sessionId)?.session;
      const snapshot = useSyncExternalStore(
        React.useCallback(listener => session ? session.subscribe(listener) : () => {}, [session]),
        () => session?.getSnapshot());
      const [open, setOpen] = useState(false);
      const outcome = useSyncExternalStore(compactions.subscribe, () => compactions.get(sessionId));
      const pending = outcome?.pending === true;
      const trigger = useRef(null);
      const description = React.useId();
      const idle = snapshot?.openState === 'open' && !snapshot.removed && !snapshot.subagent
        && !snapshot.running && !snapshot.pendingSubmissions.length && !snapshot.awaitingFirstTurn;
      const close = () => {
        setOpen(false);
        window.requestAnimationFrame(() => { if (trigger.current?.isConnected && !trigger.current.disabled) trigger.current.focus(); });
      };
      function confirm() {
        if (!disabled && idle && compactions.start(sessionId)) close();
      }
      return h('div', { className: 'lpk-compact-control' },
        h('button', { type: 'button', ref: trigger, className: 'lpk-compact-button', disabled,
          'aria-haspopup': 'dialog', 'aria-disabled': pending || undefined, onClick() {
            if (compactions.get(sessionId)?.pending) return;
            compactions.clear(sessionId); setOpen(true);
          } },
          h('svg', { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8,
            strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: 'false' }, h('path', { d: iconPaths.compact })), t('compact')),
        h('span', { className: 'lpk-secondary lpk-compact-progress', role: 'status' },
          pending && h(React.Fragment, null, h('span', { className: 'lpk-spinner', 'aria-hidden': true }), t('compactWorking'))),
        outcome && !pending && h('p', { className: `lpk-compact-feedback ${outcome.error ? 'lpk-error' : 'lpk-secondary'}`, role: outcome.error ? 'alert' : 'status' },
          t(outcome.key), outcome.detail && ` ${outcome.detail}`),
        open && !pending && h(PanelDialog, { t, title: t('compactTitle'), onClose: close, className: 'lpk-compact-dialog' },
          h('p', { id: description }, t('compactHelp')),
          !idle && h('p', { className: 'lpk-secondary', role: 'status' }, t('compactIdle')),
          h('div', { className: 'lpk-actions' },
            h('button', { type: 'button', className: 'lpk-accent', disabled: disabled || !idle,
              'aria-describedby': description, onClick: confirm }, t('compactConfirm')),
            h('button', { type: 'button', onClick: close }, t('cancel')))));
    }

    const importErrorKeys = {
      BAD_SKILL_FILE: 'importBadFile', SKILL_FILE_TOO_LARGE: 'importLarge', SKILL_READ_FAILED: 'importReadFailed',
      BAD_SKILL_FRONTMATTER: 'importBadHeader', BAD_SKILL: 'importBadSkill', SKILL_DUPLICATE: 'importDuplicate',
      SKILL_LIMIT: 'skillLimit', STORAGE_ERROR: 'importStorageError', ID_COLLISION: 'importStorageError',
    };

    function SkillSettings({ t, skills, busy, error, onSave, onImport, onClose }) {
      const [name, setName] = useState('');
      const [instructions, setInstructions] = useState('');
      const [importing, setImporting] = useState(false);
      const [overFiles, setOverFiles] = useState(false);
      const [report, setReport] = useState(null);
      const field = useRef(null);
      const picker = useRef(null);
      const dropState = useRef(null);
      const activeImport = useRef(null);
      const disabled = busy || importing;

      async function importFiles(files) {
        if (disabled || activeImport.current || !files.length) return;
        if (files.length > skillImportCount) { setReport({ limit: true }); return; }
        const controller = new AbortController();
        activeImport.current = controller;
        setReport(null); setImporting(true);
        try {
          const { entries, failures } = await readSkillFiles(files, controller.signal);
          if (controller.signal.aborted) return;
          const result = entries.length ? await onImport(entries) : { imported: 0 };
          if (!controller.signal.aborted) setReport({ error: !result, imported: result?.imported, failures: [...failures, ...(result?.failures ?? [])] });
        } catch {
          if (!controller.signal.aborted) setReport({ error: true });
        } finally {
          if (activeImport.current === controller) {
            activeImport.current = null;
            setImporting(false);
          }
        }
      }
      React.useLayoutEffect(() => {
        dropState.current = { disabled, addFiles: files => void importFiles(files) };
      });
      React.useLayoutEffect(() => {
        const unbind = bindFileDrop(field.current, dropState, setOverFiles);
        return () => { unbind?.(); activeImport.current?.abort(); activeImport.current = null; };
      }, []);
      return h(PanelDialog, { t, title: t('skillsTitle'), onClose: () => { if (!activeImport.current) onClose(); }, busy: disabled },
        h('p', { className: 'lpk-secondary' }, t('skillHelp')),
        h('section', { className: 'lpk-image-field', ref: field, 'data-lpk-file-drop': '', 'data-drop': overFiles && !disabled },
          h('p', null, t('dropSkills')),
          h('p', { className: 'lpk-secondary' }, t('importSkillHelp')),
          h('div', { className: 'lpk-actions' },
            h('input', { type: 'file', ref: picker, hidden: true, accept: '.md', multiple: true, disabled,
              onChange(e) { const files = Array.from(e.currentTarget.files ?? []); e.currentTarget.value = ''; void importFiles(files); } }),
            h('button', { type: 'button', 'aria-disabled': disabled, onClick: () => { if (!disabled && !activeImport.current) picker.current?.click(); } }, t('importSkills'))),
          h('div', { role: 'status', className: 'lpk-secondary' }, importing ? t('importReading')
            : report?.limit ? t('importLimit') : report?.error ? (error ? '' : t('importStorageError'))
              : report ? t('importSummary', { count: report.imported, skipped: report.failures.length }) : ''),
          report?.failures?.length > 0 && h('ul', { className: 'lpk-skill-list' }, ...report.failures.map(({ name, code }, i) =>
            h('li', { key: i }, name, ': ', t(importErrorKeys[code] ?? 'importStorageError'))))),
        ...skillGroups.map(group => {
          const entries = skills.filter(skill => skillGroup(skill) === group);
          return entries.length ? h('section', { key: group }, h('h4', null, t(group)),
            group === 'aiFactoryOriginals' && h('p', { className: 'lpk-secondary' }, t('aiFactoryHelp')),
            h('ul', { className: 'lpk-skill-list' }, ...entries.map(skill => h('li', { key: skill.id }, skill.name)))) : null;
        }),
        error && h('p', { role: 'alert', className: 'lpk-feedback lpk-error' }, error),
        h('form', { className: 'lpk-form', onSubmit(e) { e.preventDefault(); if (!disabled && !activeImport.current && name.trim() && instructions.trim()) onSave({ name, instructions }); } },
          h('label', null, t('skillName'), h('input', { value: name, maxLength: 80, required: true, disabled, onChange: e => setName(e.target.value) })),
          h('label', null, t('instructions'), h('textarea', { value: instructions, maxLength: 4000, rows: 5, required: true, disabled, onChange: e => setInstructions(e.target.value) })),
          h('div', { className: 'lpk-actions' }, h('button', { type: 'submit', className: 'lpk-accent', disabled: disabled || !name.trim() || !instructions.trim() }, t('addSkill')))));
    }

    const hasResult = card => card?.kind === 'research' && card.status === 'done' && Boolean(card.note?.trim());

    function failurePreview(card, runFailure) {
      if (card.status !== 'blocked' && card.status !== 'error') return '';
      if (runFailure) return runFailure;
      // A manual blocker note can contain completed work before the actual obstacle.
      const parts = (card.note ?? '').split(/\r?\n|(?<=[.!?。！？])\s+/u)
        .map(part => part.trim().replace(/\s+/gu, ' ')).filter(Boolean);
      const obstacle = /403 Forbidden|\b(?:blocked by|failed to|cannot|unavailable|missing required|no access)\b|(?:нет доступа|не удалось|не импортирован|недоступ|блокер)|(?:无法|不可用|缺少)/iu;
      const sentence = parts.find(part => obstacle.test(part)) ?? parts[0] ?? '';
      const detail = sentence.match(/^[^:：]{1,60}[:：]\s+(.+)$/u)?.[1];
      const text = detail && obstacle.test(detail) ? detail : sentence;
      const chars = Array.from(text);
      return chars.length > 120 ? chars.slice(0, 119).join('').trimEnd() + '…' : text;
    }

    function fullFailureReason(card, runFailure, noteLabel) {
      if (card.status !== 'blocked' && card.status !== 'error') return '';
      const note = card.note ?? '';
      if (!note.trim() || note.trim() === runFailure) return runFailure;
      return runFailure ? `${runFailure}\n\n${noteLabel}:\n${note}` : note;
    }

    function CopyFailureReason({ t, title, text }) {
      const [feedback, setFeedback] = useState(null);
      async function copy() {
        setFeedback(null);
        try {
          await navigator.clipboard.writeText(text);
          setFeedback('reasonCopied');
        } catch {
          setFeedback('copyReasonFailed');
        }
      }
      return h('div', null,
        h('div', { className: 'lpk-copy-reason' },
          iconButton('copy', t('copyReason'), { subject: title, onClick: () => void copy() }),
          h('span', { className: 'lpk-secondary', role: 'status' }, feedback && t(feedback))),
        feedback === 'copyReasonFailed' && h('textarea', { value: text, rows: 4, readOnly: true,
          'aria-label': t('copyReason'), onFocus: e => e.currentTarget.select() }));
    }

    // A small, text-only format: React escapes all content, including legacy notes.
    const resultLabel = /^(?:#{1,4}\s+)?((?:выводы?|итог|рекомендации|следующий шаг|главное|риски|conclusions?|findings|recommendations|next steps?|key takeaway|risks|结论|建议|下一步)\s*[:：])/iu;
    function researchParagraphs(note, locale) {
      let sentences;
      try { sentences = new Intl.Segmenter(locale, { granularity: 'sentence' }); } catch { /* Older browsers: use punctuation boundaries. */ }
      const segments = line => sentences ? Array.from(sentences.segment(line), item => item.segment)
        : line.split(/(?<=[.!?。！？])\s+/u).map((text, i) => i ? ` ${text}` : text);
      return note.trim().split(/\r\n|\n|\r/u).flatMap(line => {
        if (!line.trim()) return [];
        if (line.length <= 420 || /^\s*(?:[-*•]|\d+[.)])\s/u.test(line)) return [line];
        const parts = [];
        let paragraph = '';
        for (const segment of segments(line)) {
          if (paragraph.trim() && (paragraph.match(/\*\*/gu)?.length ?? 0) % 2 === 0
            && (resultLabel.test(segment.trimStart()) || paragraph.length >= 230
            || (paragraph.length >= 120 && paragraph.length + segment.length > 420))) {
            parts.push(paragraph.trim());
            paragraph = '';
          }
          paragraph += segment;
        }
        if (paragraph.trim()) parts.push(paragraph.trim());
        return parts;
      });
    }

    function resultEmphasis(paragraph) {
      if (/\*\*[^*\n]+\*\*/u.test(paragraph)) return paragraph.split(/(\*\*[^*\n]+\*\*)/u)
        .map((text, index) => ({ text: index % 2 ? text.slice(2, -2) : text, marked: Boolean(index % 2) }));
      const label = resultLabel.exec(paragraph.trimStart());
      paragraph = label ? paragraph.trimStart() : paragraph;
      return label ? [{ text: label[1], marked: true }, { text: paragraph.slice(label[0].length) }] : [{ text: paragraph }];
    }

    function ResearchResult({ t, card, busy, error, onClose, onReview, onFollowUp, locale }) {
      const followUp = useRef(null);
      const wasReviewed = useRef(card.reviewedAt !== undefined);
      useEffect(() => {
        if (busy) return;
        const reviewed = card.reviewedAt !== undefined;
        if (reviewed && !wasReviewed.current) followUp.current?.focus();
        wasReviewed.current = reviewed;
      }, [card.reviewedAt, busy]);
      return h(PanelDialog, { t, title: t('resultTitle'), onClose, busy, className: 'lpk-result-dialog' },
        h('h3', { className: 'lpk-result-title' }, card.title),
        h('div', { className: 'lpk-result-text' }, ...researchParagraphs(card.note, locale).map((paragraph, i) =>
          h('p', { key: i }, ...resultEmphasis(paragraph).map(({ text, marked }, j) =>
            marked ? h('mark', { key: j }, text) : text)))),
        error && h('p', { role: 'alert', className: 'lpk-feedback lpk-error' }, error),
        h('div', { className: 'lpk-secondary', role: 'status' }, card.reviewedAt !== undefined ? t('reviewed') : ''),
        h('div', { className: 'lpk-actions' },
          h('button', { ref: followUp, type: 'button', className: 'lpk-accent', disabled: busy, onClick: onFollowUp }, t('followUp')),
          card.reviewedAt === undefined && h('button', { type: 'button', disabled: busy, onClick: onReview }, t('confirmResult'))));
    }

    function boardView(ctx, t, compactions) {
      return function View({ sessionId }) { return h(Board, { key: sessionId, sessionId, ctx, t, compactions }); };
    }

    function HeroButton({ ctx, t, sessionId, compactions }) {
      const dialog = useRef(null);
      const trigger = useRef(null);
      const [open, setOpen] = useState(false);
      const close = () => { dialog.current?.close(); setOpen(false); trigger.current?.focus(); };
      return h(React.Fragment, null, h('style', null, css),
        iconButton('board', t('tab'), { className: 'lpk-launch', ref: trigger, 'aria-haspopup': 'dialog', onClick: () => { dialog.current?.showModal(); setOpen(true); } }),
        h('dialog', { className: 'lpk-dialog', ref: dialog, 'aria-label': t('title'), onCancel: e => { e.preventDefault(); close(); } },
          open && h(Board, { ctx, t, sessionId, onClose: close, compactions })));
    }

    function Board({ ctx, t, sessionId, onClose, compactions }) {
      const locale = useSyncExternalStore(React.useCallback(listener => ctx.locale.subscribe(listener), [ctx]), () => ctx.locale.getSnapshot());
      const [data, setData] = useState(null);
      const [error, setError] = useState(null);
      const [loadError, setLoadError] = useState(null);
      const [notice, setNotice] = useState(null);
      const [busy, setBusy] = useState(false);
      const [form, setForm] = useState(null);
      const [panel, setPanel] = useState(null);
      const [pendingResults, setPendingResults] = useState([]);
      const previousCards = useRef(null);
      const panelSource = useRef(null);
      const boardRoot = useRef(null);
      const [over, setOver] = useState(null);
      const [insert, setInsert] = useState(null);
      const [submitting, setSubmitting] = useState(null);
      const [stopPending, setStopPending] = useState(null);
      const drag = useRef(null);
      const operation = useRef(false);
      const boardReload = useRef(null);
      const request = useRef(null);
      const latest = useRef(0);
      const lifetime = useRef(null);
      const formSource = useRef(null);
       const restoreFormFocus = useRef(null);
       const newTaskButton = useRef(null);
      const cardTitles = useRef(new Map());
      const focusStatus = useRef(null);
      const connection = ctx.connection;
      const cards = data?.cards ?? [];
      const skills = data?.skills ?? [];
      const resultCard = panel?.type === 'result' ? cards.find(card => card.id === panel.id && hasResult(card)) : null;
      const done = cards.filter(card => card.status === 'done').length;
      const working = cards.some(card => card.status === 'in_progress' && card.run?.phase === 'running');
      const date = value => new Date(value).toLocaleString(locale.active, { dateStyle: 'short', timeStyle: 'short' });
      const localizedErrors = { BAD_MAX_AGENTS: 'maxAgentsInvalid', BAD_IMAGES: 'badImages', IMAGE_LIMIT: 'imageLimit', IMAGE_QUOTA: 'imageQuota', IMAGE_UNAVAILABLE: 'imageUnavailable', PRIORITY: 'firstOnly', PRIORITY_PENDING: 'priorityPending', START_REQUIRED: 'startRequired',
        BAD_SKILL: 'badSkill', SKILL_LIMIT: 'skillLimit', SKILL_NOT_FOUND: 'missingSkill', SKILL_UNAVAILABLE: 'skillUnavailable', IMPORT_LIMIT: 'importLimit',
        RESEARCH_RESULT_REQUIRED: 'researchNoteRequired', RESEARCH_REVIEW_UNAVAILABLE: 'reviewUnavailable' };
      const errorText = (failure) => Object.hasOwn(localizedErrors, failure.code) ? t(localizedErrors[failure.code]) : failure.code === 'CONFLICT' ? t('conflict') : failure.code === 'CLAIMED' ? t('claimed') : failure.code === 'RUN_ACTIVE' ? t('active') : failure.code === 'RUN_UNAVAILABLE' ? t('unavailable') : failure.code === 'STOP_UNAVAILABLE' ? t('stopUnavailable') : failure.message;
      const activeRun = card => card.run?.phase === 'queued' || card.run?.phase === 'running';
      const knownFailure = card => card.run?.phase === 'failed';
      async function rpc(args, signal) {
        const result = await connection.rpc.call('/api', 'dsh-project-kanban/board', { sessionId, args }, signal);
        const value = result.ok ? result.value : result.error;
        if (!result.ok || !value?.ok) throw Object.assign(new Error(value?.message || t('refreshFailed')), { code: value?.code });
        return value;
      }
      useEffect(() => {
        const controller = new AbortController();
        lifetime.current = controller;
        let timer;
        const reload = async (explicit = false) => {
          if (controller.signal.aborted || (operation.current && !explicit)) return;
          request.current?.abort();
          const pending = new AbortController();
          request.current = pending;
          const version = ++latest.current;
          try {
            const value = await rpc({ action: 'snapshot' }, pending.signal);
            if (version === latest.current && !pending.signal.aborted) { setData(value); setLoadError(null); }
          } catch (reason) {
            if (!pending.signal.aborted && version === latest.current) setLoadError(reason);
          } finally {
            if (request.current === pending) request.current = null;
          }
        };
        const tick = () => { if (!document.hidden) void reload(); };
        boardReload.current = reload;
        void reload();
        timer = window.setInterval(tick, 7000);
        document.addEventListener('visibilitychange', tick);
        return () => {
          controller.abort(); request.current?.abort(); boardReload.current = null;
          window.clearInterval(timer); document.removeEventListener('visibilitychange', tick);
        };
      }, [ctx, sessionId]);

      function closePanel() {
        setPanel(null);
        setError(null);
        const source = panelSource.current;
        const fallback = panel?.type === 'result' ? cardTitles.current.get(panel.id) : null;
        panelSource.current = null;
        window.requestAnimationFrame(() => {
          if (source?.isConnected && !source.disabled) source.focus();
          else if (fallback?.isConnected) fallback.focus();
        });
      }
      function openPanel(next, source) {
        panelSource.current = source;
        if (next.type === 'result') setPendingResults(queue => queue.filter(id => id !== next.id));
        setError(null);
        setPanel(next);
      }
      function draftFollowUp(card) {
        formSource.current = { element: panelSource.current, cardId: card.id };
        panelSource.current = null;
        setPanel(null); setError(null);
        const title = Array.from(`${t('task')}: ${card.title}`).slice(0, 160).join('').slice(0, 160);
        setForm({ card: null, draft: { title, description: `#${card.id}\n\n${card.note.trimEnd()}\n\n` } });
      }
      useEffect(() => {
        if (!data) return;
        const old = previousCards.current;
        previousCards.current = new Map(data.cards.map(card => [card.id, card]));
        if (!old) return;
        const completed = data.cards.filter(card => hasResult(card) && card.reviewedAt === undefined
          && old.has(card.id) && old.get(card.id).status !== 'done');
        if (completed.length) setPendingResults(queue => [...new Set([...queue, ...completed.map(card => card.id)])]);
      }, [data]);
      useEffect(() => {
        if (panel?.type === 'result' && !resultCard) closePanel();
      }, [panel, resultCard]);
      useEffect(() => {
        const id = pendingResults[0];
        if (!id || busy || panel || form || over || insert || drag.current || document.hidden) return;
        const card = cards.find(card => card.id === id && hasResult(card) && card.reviewedAt === undefined);
        if (!card) { setPendingResults(queue => queue.slice(1)); return; }
        const parent = boardRoot.current?.closest('dialog');
        if ([...document.querySelectorAll('dialog:modal')].some(dialog => dialog !== parent)) return;
        if (boardRoot.current?.checkVisibility?.() === false) return;
        openPanel({ type: 'result', id: card.id }, cardTitles.current.get(card.id));
      }, [pendingResults, data, busy, panel, form, over, insert]);
      function openForm(card, event, completeResearch = false) {
        formSource.current = { element: event.type === 'drop' ? cardTitles.current.get(card.id) : event.currentTarget, cardId: card?.id };
        setError(null); setForm({ card, completeResearch });
      }
      function closeForm() {
        restoreFormFocus.current = formSource.current;
        formSource.current = null;
        setForm(null);
        setError(null);
      }
      useEffect(() => {
        if (form || panel || busy || !restoreFormFocus.current) return;
        const { element, cardId } = restoreFormFocus.current;
        restoreFormFocus.current = null;
        const target = element?.isConnected && !element.disabled && element.getClientRects().length ? element
          : cardTitles.current.get(cardId) ?? newTaskButton.current;
        target?.focus({ preventScroll: true });
      }, [form, panel, busy]);
      useEffect(() => {
        if (busy || !focusStatus.current) return;
        cardTitles.current.get(focusStatus.current)?.focus();
        focusStatus.current = null;
      }, [busy]);

      async function mutate(args, close = false, focus = false, requestId) {
        if (operation.current || !lifetime.current) return;
        operation.current = true; setBusy(true); setError(null); setNotice(null);
        const signal = lifetime.current.signal;
        request.current?.abort();
        if (args.action === 'stopRun') setStopPending({ id: args.id, requestId });
        let savedSkill = false;
        try {
          const result = await rpc(args, signal);
          if (signal.aborted) return;
          if (focus && (args.action !== 'stopRun' || result.card.status !== 'in_progress')) focusStatus.current = args.id;
          setData(previous => {
            if (!previous) return previous;
            if (Array.isArray(result.cards)) return { ...previous, ...result };
            if (args.action === 'saveSkill' || args.action === 'importSkills') return { ...previous, skills: result.skills };
            const found = previous.cards.some(card => card.id === result.card.id);
            return { ...previous, cards: found ? previous.cards.map(card => card.id === result.card.id ? result.card : card) : [...previous.cards, result.card] };
          });
          if (args.action === 'saveSkill') { savedSkill = true; setNotice(t('skillSaved')); }
          else if (args.action !== 'reviewResearch' && args.action !== 'importSkills') setNotice(t(args.action === 'stopRun' ? 'stopped' : args.action === 'reorder' ? 'orderSaved' : 'saved'));
          if (close) closeForm();
          return result;
        } catch (reason) {
          if (!signal.aborted) {
            if (args.action === 'stopRun') setStopPending(null);
            setError(reason);
          }
        } finally {
          if (!signal.aborted) {
            if (args.action === 'stopRun') setStopPending(null);
            await boardReload.current?.(true);
            if (!signal.aborted) {
              setBusy(false);
              if (savedSkill) closePanel();
            }
          }
          operation.current = false;
        }
      }
      function clearDrag() {
        drag.current = null; setOver(null); setInsert(null);
      }
      function reorder(card, target, side, focus = false) {
        if (!card || card.id === target.id || card.status !== target.status) return;
        void mutate({ action: 'reorder', id: card.id, revision: card.revision, targetId: target.id, targetRevision: target.revision, side, orderToken: card.orderToken ?? data?.orderTokens?.[card.status] }, false, focus);
      }
      function edge(event) {
        const box = event.currentTarget.getBoundingClientRect();
        return event.clientY < box.top + box.height / 2 ? 'before' : 'after';
      }
      function canMove(card, status) {
        if (!card || card.status === status || activeRun(card) || card.status === 'in_progress') return false;
        if (status === 'done' && card.kind === 'research' && form) return false;
        return status !== 'in_progress' || card.status !== 'todo'
          || (!data?.priorityPending && cards.find(item => item.status === 'todo')?.id === card.id);
      }
      function move(card, status, focus = false, event) {
        if (!canMove(card, status)) return;
        if (status === 'done' && card.kind === 'research') openForm(card, event, true);
        else if (status === 'in_progress') void dispatch(card, focus);
        else void mutate({ action: 'update', id: card.id, revision: card.revision, status }, false, focus);
      }
      async function dispatch(card, focus = false) {
        if (operation.current || !lifetime.current || activeRun(card) || (card.status === 'in_progress' && !card.restartable)) return;
        const binding = ctx.sessions.binding(sessionId);
        if (!binding) { setError(new Error(t('refreshFailed'))); return; }
        const viewSignal = lifetime.current.signal;
        operation.current = true; setBusy(true); setError(null); setNotice(null); setSubmitting(card.id);
        request.current?.abort();
        let reservation;
        try {
          // Finish admission even if the blank-session dialog unmounts or the tab changes.
          reservation = await rpc({ action: 'beginRun', id: card.id, revision: card.revision });
          if (!viewSignal.aborted) setData(previous => previous && ({ ...previous, cards: previous.cards.map(old => old.id === card.id ? reservation.card : old) }));
          const parts = [t('request', { id: card.id }), t('agentLimitPrompt', { max: cardMaxAgents(reservation.card) })];
          if (reservation.skill) {
             const { name, instructions, resourceBase } = reservation.skill;
             parts.push(`${t('skillPrompt')}\n${name}\n${resourceBase?.kind === 'directory' ? `Skill resource directory: ${JSON.stringify(resourceBase.path)}. Resolve skill-relative references here. Use only available, authorized DSH tools; if a required capability is missing, report it.\n` : ''}\n${instructions}`);
           }
          if (reservation.card.kind === 'research') parts.push(t('researchPrompt'));
          const content = [{ type: 'text', text: parts.join('\n\n') }, ...(reservation.images ?? []).map(image => ({ ...image, type: 'image' }))];
          // The native /compact maintenance phase admits queue prompts but holds their wake
          // until compaction (including its flush) settles. Do not steer or start a separate turn.
          const result = await binding.session.prompt(content, 'queue', undefined, reservation.requestId);
          if (!result.ok || !result.value.accepted) {
            // Transport, cancellation and internal failures do not prove that the prompt was rejected.
            const code = result.error?.code;
            const definitelyRejected = ['session/not-found', 'session/agent-busy', 'session/attachment-invalid', 'session/invalid-time-zone',
              'subagent/not-found', 'subagent/attachment-invalid', 'subagent/not-resumable', 'subagent/delivery-unavailable',
              'subagent/unauthorized', 'subagent/invalid-time-zone', 'gateway/bad-request', 'gateway/input-invalid', 'remote-access/denied'].includes(code);
            if (!definitelyRejected) throw new Error(t('ambiguous'));
            await rpc({ action: 'rejectRun', id: card.id, requestId: reservation.requestId });
            if (!viewSignal.aborted) {
              const modelRejectsImages = code === 'session/attachment-invalid' && result.error?.details?.reason === 'MODEL_DOES_NOT_SUPPORT_IMAGES';
              setError(new Error(modelRejectsImages ? t('modelNoImages') : result.error?.message || t('failure.prompt_rejected')));
            }
          }
        } catch (reason) {
          if (!viewSignal.aborted) setError(reservation || !reason.code ? new Error(t('ambiguous')) : reason);
        } finally {
          operation.current = false;
          if (!viewSignal.aborted) {
            if (focus) focusStatus.current = card.id;
            setBusy(false); setSubmitting(null); void boardReload.current?.(true);
          }
        }
      }

      const formCard = form?.card && cards.find(card => card.id === form.card.id);
      const formLocked = formCard && (activeRun(formCard) || formCard.status === 'in_progress');
      const current = formCard && formCard.revision !== form.card.revision ? formCard : null;
      return h('section', { ref: boardRoot, className: 'lpk', 'data-lpk-view': onClose ? undefined : '', 'aria-label': t('title') }, h('style', null, css), h('div', { className: 'lpk-wrap' },
        h(MatrixBackdrop),
        h('header', { className: 'lpk-head' },
          h('div', { className: 'lpk-head-title' },
            h(BoardBrand, { working }),
            h('h2', null, t('title')),
            h('span', { className: 'lpk-visually-hidden', role: 'status' }, working ? t('boardWorking') : ''),
            h(BoardCoder, { working })),
          h('div', { className: 'lpk-actions' },
            iconButton('refresh', t('refresh'), { disabled: busy, onClick: () => void boardReload.current?.(true) }),
            onClose && iconButton('close', t('close'), { onClick: onClose, autoFocus: true }),
            h('button', { type: 'button', className: 'lpk-new-task', ref: newTaskButton, 'aria-haspopup': 'dialog', disabled: !data || busy, onClick: e => openForm(null, e) }, t('add')))),
        loadError && h('p', { className: 'lpk-feedback lpk-error', role: 'status' }, t('refreshFailed'), ' ', errorText(loadError)),
        error && !panel && !form && h('p', { className: 'lpk-feedback lpk-error', role: 'alert' }, errorText(error)),
        panel?.type === 'settings' && h(SkillSettings, { t, skills, busy, error: error && errorText(error), onClose: closePanel,
          onImport: files => mutate({ action: 'importSkills', files }),
          onSave: fields => void mutate({ action: 'saveSkill', ...fields }) }),
        resultCard && h(ResearchResult, { t, locale: locale.active, card: resultCard, busy, error: error && errorText(error), onClose: closePanel,
          onReview: () => void mutate({ action: 'reviewResearch', id: resultCard.id, revision: resultCard.revision }),
          onFollowUp: () => draftFollowUp(resultCard) }),
        notice && h('p', { className: 'lpk-feedback', role: 'status' }, notice),
        !data && !loadError && h('p', { role: 'status' }, t('loading')),
        form && h(CardForm, { key: form.card?.id ?? 'new', t, card: form.card, draft: form.draft, skills, completeResearch: form.completeResearch, busy, locked: formLocked, current, error: error && errorText(error), onUseLatest: () => { setError(null); setForm({ ...form, card: current }); }, onCancel: closeForm, onSave: fields => void mutate(form.card
          ? { action: 'update', id: form.card.id, revision: form.card.revision, ...fields, ...(form.completeResearch ? { status: 'done' } : {}) } : { action: 'create', ...fields }, true) }),
        data && h(React.Fragment, null,
          h('div', { className: 'lpk-board-summary' },
            h('p', { className: 'lpk-secondary lpk-board-count' }, t('count', { done, remaining: cards.length - done })),
            h('button', { type: 'button', className: 'lpk-manage-skills', disabled: busy, 'aria-haspopup': 'dialog',
              onClick: e => openPanel({ type: 'settings' }, e.currentTarget) }, t('manageSkills')),
            h(CompactContext, { key: sessionId, ctx, t, sessionId, disabled: busy, compactions })),
          cards.length === 0 && h('p', { className: 'lpk-empty' }, t('empty')),
          h('div', { className: 'lpk-grid' }, ...statuses.map(status => {
            const lane = cards.filter(card => card.status === status);
            return h('section', { className: 'lpk-col', key: status, 'data-status': status, 'data-over': over === status, 'aria-label': t(status),
              onDragOver(e) {
                const card = drag.current;
                if (!card || operation.current) return;
                e.preventDefault();
                const changesStatus = !card.active && canMove(card, status);
                e.dataTransfer.dropEffect = changesStatus ? 'move' : 'none';
                setInsert(null);
                setOver(changesStatus ? status : null);
              },
              onDragLeave(e) {
                if (!e.currentTarget.contains(e.relatedTarget)) setOver(previous => previous === status ? null : previous);
              },
              onDrop(e) {
                const card = drag.current;
                if (!card) return;
                e.preventDefault(); clearDrag();
                if (!card.active) move(card, status, false, e);
              },
            }, h('div', { className: 'lpk-colhead' }, h('h3', null, t(status)), h('span', { className: 'lpk-count' }, lane.length)),
            !lane.length && h('p', { className: 'lpk-secondary lpk-empty' }, t('emptyColumn')),
            ...lane.map((card, index) => {
              const sending = submitting === card.id;
              const live = activeRun(card);
              const active = sending || live || card.status === 'in_progress';
              const stopping = active && (card.run?.stopping === true || (stopPending?.id === card.id && stopPending.requestId === card.run?.requestId));
              const running = card.status === 'in_progress' && card.run?.phase === 'running' && !stopping;
              const failed = knownFailure(card);
              const runFailure = failed ? t(card.run.reason ? `failure.${card.run.reason}` : 'failed') : '';
              const reason = failurePreview(card, runFailure);
              const fullReason = fullFailureReason(card, runFailure, t('cardNote'));
              const stopAvailable = !sending && (card.run?.stoppable === true || card.stoppable === true);
              const badge = stopping ? 'stopping' : sending && card.run?.phase !== 'running' ? 'sending'
                : card.run?.phase === 'queued' ? (card.run.recoverable ? 'unconfirmed' : 'queued') : live ? 'in_progress' : active ? 'notTracked' : null;
              const owner = card.owner ?? (live ? card.run.sessionId : null);
              const lowerPriority = status === 'todo' && index > 0;
              const priorityWait = status === 'todo' && index === 0 && data.priorityPending;
              const reposition = delta => {
                const target = lane[index + delta];
                if (target && !busy) reorder(card, target, delta < 0 ? 'before' : 'after', true);
              };
              const insertionSide = (source, event) => {
                if (!source || source.status !== status || source.id === card.id || operation.current) return null;
                const from = lane.findIndex(item => item.id === source.id);
                if (from < 0) return null;
                const side = edge(event);
                if ((side === 'before' && from === index - 1) || (side === 'after' && from === index + 1)) return null;
                return side;
              };
              return h('article', { className: 'lpk-card', key: card.id, 'data-active': active, 'data-running': running, draggable: !busy,
                'data-insert': insert?.id === card.id ? insert.side : undefined,
                onDragStart(e) {
                  if (operation.current) { e.preventDefault(); return; }
                  // Both the card and its always-visible summary can be native drag sources.
                   const title = e.target.closest?.('summary.lpk-card-title[draggable="true"]');
                   if (e.target !== e.currentTarget && title?.parentElement?.parentElement !== e.currentTarget) return;
                  drag.current = { ...card, active, orderToken: data.orderTokens?.[status] };
                  e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', card.id);
                },
                onDragEnd: clearDrag,
                onDragOver(e) {
                  const source = drag.current;
                  if (!source || source.status !== status) return;
                  e.preventDefault(); e.stopPropagation();
                  const side = insertionSide(source, e);
                  e.dataTransfer.dropEffect = side ? 'move' : 'none';
                  setOver(null); setInsert(previous => side ? (previous?.id === card.id && previous.side === side ? previous : { id: card.id, side }) : null);
                },
                onDragLeave(e) {
                  if (!e.currentTarget.contains(e.relatedTarget)) setInsert(previous => previous?.id === card.id ? null : previous);
                },
                onDrop(e) {
                  const source = drag.current;
                  if (!source || source.status !== status) return;
                  e.preventDefault(); e.stopPropagation();
                  const side = insertionSide(source, e);
                  clearDrag();
                  if (side) reorder(source, card, side);
                },
              }, h('details', { className: 'lpk-card-details', key: card.run?.phase === 'queued' ? 'queued' : card.status, open: card.status === 'todo' },
                h('summary', { className: 'lpk-card-title', draggable: !busy, ref: el => { if (el) cardTitles.current.set(card.id, el); else cardTitles.current.delete(card.id); },
                  'aria-keyshortcuts': lane.length > 1 ? 'Alt+ArrowUp Alt+ArrowDown' : undefined,
                  onKeyDown(e) {
                    if (e.target !== e.currentTarget || !e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !['ArrowUp', 'ArrowDown'].includes(e.key) || lane.length < 2) return;
                    e.preventDefault(); e.stopPropagation(); reposition(e.key === 'ArrowUp' ? -1 : 1);
                  },
                }, status === 'todo' && h('span', { className: 'lpk-priority' }, `${index + 1}.`), h('strong', null, card.title), h(CardAgentCount, { t, card, sending }),
                  reason && h('span', { className: 'lpk-reason' }, reason)),
                h('div', { className: 'lpk-card-body' },
                  fullReason && h(CopyFailureReason, { key: fullReason, t, title: card.title, text: fullReason }),
                  h('div', { className: 'lpk-meta lpk-secondary' }, h('code', null, '#' + card.id), owner && h('span', { title: owner }, t(owner === sessionId ? 'mine' : 'other')),
                     card.kind === 'research' && h('span', null, t('research')),
                     card.skillId && h('span', null, skills.find(skill => skill.id === card.skillId)?.name ?? t('missingSkill'))),
                  (card.description || card.images?.length) ? h(CardDescription, { t, connection, sessionId, card }) : null,
                  card.note && h('p', { className: 'lpk-note' }, active && h(React.Fragment, null, h('strong', null, t('previousNote')), h('br')), card.note),
                  active && card.run?.recoverable && h('p', { className: 'lpk-secondary' }, t('recoveryHint')),
                  runFailure && h('p', { className: 'lpk-note' }, runFailure),
                  !live && card.status === 'in_progress' && !stopAvailable && h('p', { className: 'lpk-secondary' }, t('legacy')),
                  card.status === 'blocked' && !failed && h('p', { className: 'lpk-secondary' }, t('stuck')),
                  h('p', { className: 'lpk-secondary' }, t('updated', { date: date(card.updatedAt) })),
                  !active && h('label', { className: 'lpk-secondary lpk-status-label' }, t('status'),
                    h('select', { 'aria-label': `${t('status')}: ${card.title}`, value: card.status, disabled: busy, onChange: e => move(card, e.target.value, true, e) },
                      ...statuses.map(value => h('option', { key: value, value, disabled: value !== status && !canMove(card, value) }, t(value))))),
                  (lowerPriority || priorityWait) && h('p', { className: 'lpk-secondary' }, t(priorityWait ? 'priorityPending' : 'firstOnly')),
                  !active && h('div', { className: 'lpk-actions' },
                    iconButton(card.status === 'todo' ? 'play' : 'restart', t(card.status === 'todo' ? 'send' : 'restart'), {
                       className: 'lpk-accent', subject: card.title, disabled: busy || lowerPriority || priorityWait, onClick: () => void dispatch(card),
                     }),
                    iconButton('edit', t('edit'), { subject: card.title, disabled: busy, 'aria-haspopup': 'dialog', onClick: e => openForm(card, e) })))),
                hasResult(card) && h('div', { className: 'lpk-card-run' },
                  h('button', { type: 'button', disabled: busy || Boolean(form), 'aria-haspopup': 'dialog', onClick: e => openPanel({ type: 'result', id: card.id }, e.currentTarget) }, t('resultTitle'))),
                active && h('div', { className: 'lpk-card-run' },
                  badge && h('span', { className: 'lpk-run', role: 'status' }, t(badge)),
                  card.restartable && !sending && iconButton('restart', t('restart'), { subject: card.title, disabled: busy, onClick: () => void dispatch(card, true) }),
                   (stopAvailable || stopping) && iconButton('stop', t('stop'), { className: 'lpk-stop', subject: card.title,
                     disabled: busy || stopping || !stopAvailable, onClick: () => void mutate({ action: 'stopRun', id: card.id, revision: card.revision }, false, true, card.run?.requestId),
                   })));
            }));
          })))));
    }

    return {
      inject: ['slots', 'locale', 'sessions', 'connection', 'remote', 'remote.commands'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(ns, { en, ru, zh }));
        const t = ctx.locale.bind(ns);
        const compactions = createCompactOperations(ctx);
        ctx.effect(() => () => compactions.dispose(), 'project-kanban: compact commands');
        ctx.slots.inject('conversation.view', () => ctx.slots.register({ name: 'conversation.view', id: view, order: 20, label: () => t('tab') }, boardView(ctx, t, compactions)));
        ctx.slots.inject('conversation.hero.options', () => ctx.slots.register({ name: 'conversation.hero.options', id: view, order: 30, label: () => t('tab') },
          ({ sessionId }) => h(HeroButton, { key: sessionId, ctx, t, sessionId, compactions })));
      },
    };
  },
});
