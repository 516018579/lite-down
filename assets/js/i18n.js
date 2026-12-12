/**
 * Lite Down — tiny runtime localizer.
 *
 * The UI is authored in Chinese and translated at render time. English is the
 * only additional locale for now. Language resolution order:
 *   1. ?lang=en / ?lang=zh  (handy for previews)
 *   2. the saved 设置 → 外观 → 界面语言 preference (zh / en)
 *   3. the browser / extension UI language (zh* -> Chinese, everything else -> English)
 *
 * Static markup is localized once on init; a MutationObserver keeps dynamic
 * text (toasts, row states, counters, attributes) in sync.
 */

const EN = {
  /* ---------- brand / chrome ---------- */
  'Lite Down · 轻下载': 'Lite Down · Lite Download',
  'Lite Down · 轻下载。为长时间看着也舒服而设计。': 'Lite Down · Lite Download. Designed to feel right, even after hours.',
  'Lite Down 下载管理器': 'Lite Down download manager',
  'Lite Down 提示音': 'Lite Down sounds',
  'Lite Down 首页': 'Lite Down home',
  '轻下载': 'Lite Download',
  '设置': 'Settings',
  '设置 · Lite Down': 'Settings · Lite Down',
  '偏好': 'Preferences',
  '偏好设置': 'Preferences',
  '下载管理': 'Download manager',
  '返回下载': 'Back to downloads',
  '返回下载管理': 'Back to download manager',
  '打开下载管理': 'Open download manager',
  '打开下载管理器': 'Open download manager',
  '打开设置': 'Open settings',
  '切换主题': 'Switch theme',
  '主题': 'Theme',
  '主题模式': 'Theme mode',
  '浅色': 'Light',
  '深色': 'Dark',
  '跟随系统': 'System',
  '跟随浏览器': 'Browser',
  '界面语言': 'Language',
  '显示语言': 'Display language',
  '跟随浏览器，或固定为中文 / English。': 'Follow your browser, or pin the interface to Chinese / English.',
  '下载页、弹窗与设置页会同步切换；切换后页面会重新载入。': 'The downloads page, popup, and settings switch together; the page reloads after a change.',
  '浅色主题': 'Light theme',
  '深色主题': 'Dark theme',
  '切换到深色主题': 'Switch to dark theme',
  '切换到浅色主题': 'Switch to light theme',
  '纸感暖白': 'Warm paper',
  '夜航墨黑': 'Midnight ink',
  '日出而作': 'Follows the sun',
  '强调色': 'Accent color',
  '钴蓝': 'Cobalt',
  '青碧': 'Jade',
  '朱砂': 'Cinnabar',
  '紫藤': 'Wisteria',
  '一点点颜色，用在进度、按钮与焦点上。': 'A touch of color for progress, buttons, and focus.',
  '强调色会同步到下载页的进度、环形图与操作高亮。': 'The accent syncs to progress bars, the dial, and action highlights on the downloads page.',
  '外观': 'Appearance',
  '功能': 'Features',
  '提醒': 'Alerts',
  '关于与数据': 'About & data',
  '设置分类': 'Settings categories',
  '设置，': 'Settings, ',
  '恰到好处。': 'just right.',
  '只留下真正有用的开关。改动即时生效，并同步到所有已打开的 Lite Down 页面； 所有数据都留在这台设备上。': 'Only the switches that matter. Changes apply instantly and sync to every open Lite Down page; all data stays on this device.',
  '只留下真正有用的开关。改动即时生效，并同步到所有已打开的 Lite Down 页面；': 'Only the switches that matter. Changes apply instantly and sync to every open Lite Down page;',
  '所有数据都留在这台设备上。': 'All data stays on this device.',
  '版本': 'Version',
  '本地优先': 'Local first',
  '本地优先 · 不上传': 'Local first · nothing uploaded',
  '· 本地运行，不上传任何数据': '· Runs locally, uploads nothing',
  '· 设置会立即保存并同步': '· Settings save and sync instantly',
  '自动保存': 'Autosave',
  '已保存': 'Saved',
  '修改': 'Change',
  '取消': 'Cancel',
  '删除': 'Delete',
  '移除': 'Remove',
  '清除': 'Clear',
  '恢复默认': 'Reset',
  '恢复默认设置': 'Reset to defaults',
  '新增': 'New',
  '新增下载': 'New download',
  '可选': 'Optional',
  '核心': 'Core',
  '演示模式 · 使用模拟数据预览界面，操作不会影响真实下载。': 'Demo mode · previewing with sample data; actions don\'t affect real downloads.',
  '演示数据 · 仅用于预览': 'Demo data · preview only',
  '正在读取本地队列…': 'Reading your local queue…',
  '队列很安静': 'The queue is quiet',
  '队列是空的': 'The queue is empty',
  '队列空闲': 'Queue idle',
  '暂无下载': 'No active downloads',
  '一切顺利': 'All good',
  '实时': 'Live',
  '待机': 'Standby',
  '本地': 'Local',
  '实时同步浏览器下载': 'Synced with browser downloads',
  '随时唤出': 'open anytime',
  '总进度': 'Overall progress',
  '当前下载总进度': 'Overall download progress',
  '下载列表': 'Downloads',
  '下载总览': 'Download overview',
  '下载概览': 'Download overview',
  '下载统计': 'Download stats',
  '下载接管': 'Download takeover',
  '下载文件夹': 'Downloads folder',
  '下载地址': 'Download URL',
  '保存名称': 'Save as',
  '开始下载': 'Start download',
  '搜索下载': 'Search downloads',
  '搜索文件名或来源': 'Search name or source',
  '筛选下载': 'Filter downloads',
  '全部': 'All',
  '下载中': 'Downloading',
  '已完成': 'Completed',
  '已中断': 'Interrupted',
  '中断': 'Interrupted',
  '完成': 'Completed',
  '已暂停': 'Paused',
  '全部暂停': 'All paused',
  '等待继续': 'Waiting to resume',
  '可以重试': 'Ready to retry',
  '正在估算': 'Estimating',
  '正在估算剩余时间': 'Estimating time remaining',
  '连接中…': 'Connecting…',
  '即将完成': 'Almost done',
  '累计 0 B': '0 B total',
  '没有暂停的任务': 'No paused downloads',
  '已全部暂停': 'All paused',
  '下载完成': 'Download complete',
  '下载中断': 'Download interrupted',
  '下载完成时显示通知': 'Show a notification when a download completes',
  '下载完成时播放声音': 'Play a sound when a download completes',
  '下载出错时显示通知': 'Show a notification when a download fails',
  '下载出错时播放声音': 'Play a sound when a download fails',
  '通知': 'Notify',
  '声音': 'Sound',
  '通知与声音': 'Notifications & sound',
  '通知由浏览器绘制；提示音在离屏页面里用 Web Audio 合成，不加载任何音频文件。': 'Notifications are drawn by the browser; sounds are synthesized with Web Audio in an offscreen page, with no audio files.',
  '系统通知会使用 Lite Down 自己的声音，因此浏览器通知保持静音，避免响两次。': 'System notifications use Lite Down\'s own sound, so browser notifications stay silent to avoid double chimes.',
  '试听完成提示音': 'Preview complete sound',
  '试听中断提示音': 'Preview interrupted sound',
  '完成或出错时，给你一点恰到好处的反馈。': 'A little feedback when things finish or go wrong.',
  '文件落盘后提醒你，并可以一键打开。': 'Get notified when the file lands, and open it in one click.',
  '网络、磁盘或服务器出错时，留下可重试的提示。': 'When the network, disk, or server fails, leave a retryable notice.',
  '下载出错时播放声音': 'Play a sound when a download fails',
  '动态环境光': 'Ambient glow',
  '界面动效': 'Interface motion',
  '氛围': 'Atmosphere',
  '让界面安静一点，或者活泼一点。': 'Calm the interface down, or liven it up.',
  '背景里缓慢漂移的柔光，会跟随强调色改变。': 'Slow-drifting soft light that follows your accent color.',
  '列表入场、进度流光与页面过渡；关闭后更节省性能，也更克制。': 'List entrances, progress shimmer, and page transitions. Turn off to save resources and stay quieter.',
  '替换浏览器下载页': 'Replace browser downloads page',
  '用这张安静的小页面，替掉浏览器自带的下载列表。': 'Replace the browser\'s built-in downloads list with this quiet little page.',
  '在任意网页按下快捷键，打开 Lite Down 弹窗，而不是浏览器内置的下载列表。': 'Press the shortcut on any page to open the Lite Down popup instead of the browser\'s built-in downloads list.',
  '网页内快捷键': 'In-page shortcut',
  '在网页里随时按下，立即打开 Lite Down 弹窗。': 'Press it anywhere on the web to open the Lite Down popup instantly.',
  '备用快捷键': 'Fallback shortcut',
  '可在浏览器的扩展快捷指令页调整。': 'Adjust it on your browser\'s extension shortcuts page.',
  '隐藏内置下载界面': 'Hide built-in download UI',
  '隐藏浏览器右下角的下载浮层与工具栏入口，只保留 Lite Down。关闭后会同时显示两套界面。': 'Hide the browser\'s download bubble and toolbar entry, leaving only Lite Down. Turn off to show both.',
  '删除行为': 'Deletion behavior',
  '决定移除一条记录时，磁盘上的文件怎么处理。': 'Choose what happens to the file on disk when you remove a record.',
  '删除记录时同时删除文件': 'Delete the file when removing a record',
  '默认只移除下载记录，文件会留在原来的位置。开启后，确认弹窗会默认勾选删除文件。': 'By default only the record is removed and the file stays put. When on, the confirmation pre-checks file deletion.',
  '开启后请留意确认弹窗：删除的文件不会进入废纸篓，操作无法撤销。': 'When enabled, watch the confirmation: deleted files skip the trash and cannot be recovered.',
  '双击打开文件': 'Double-click to open',
  '开启后，单击只做选中，双击文件名才会打开；关闭时单击文件名即可打开。可减少误触。': 'When on, a single click selects and a double-click opens; when off, a single click opens. Helps avoid accidental opens.',
  '开始下载时自动弹出弹窗': 'Open the popup when a download starts',
  '下载一开始就自动打开 Lite Down 弹窗，方便查看进度。关闭后需要点扩展图标查看。': 'Open the Lite Down popup as soon as a download starts. When off, use the toolbar icon to check progress.',
  '只读本机下载列表': 'Reads your local download list',
  '使用 Chrome 的 downloads 权限读取条目，所有设置保存在本地存储中。': 'Uses Chrome\'s downloads permission to read entries; all settings stay in local storage.',
  '本地优先，不发送、不上传、不追踪。': 'Local first. Nothing sent, uploaded, or tracked.',

  '将从列表中移除': 'Will be removed from the list',
  '将从列表中移除：': 'Will be removed from the list: ',
  '将取消下载并移除记录：': 'The download will be cancelled and the record removed: ',
  '这个文件': 'this file',
  '。仅删除记录不会动到磁盘上的文件。': '. Removing a record leaves the file on disk.',
  '。': '.',
  '取消并移除': 'Cancel and remove',
  '取消并移除记录': 'Cancel and remove the record',
  '打开文件': 'Open file',
  '打开 Lite Down': 'Open Lite Down',
  '重试下载': 'Retry download',
  'Lite Down · {n} 个下载中': 'Lite Down · {n} active downloads',
  '约 {n} 秒': '{n}s',
  '约 {m} 分 {s} 秒': '{m}m {s}s',
  '约 {m} 分': '{m}m',
  '约 {h} 小时 {m} 分': '{h}h {m}m',
  '约 {h} 小时': '{h}h',
  '{n} 天前': '{n} days ago',

  'download station · 本地优先': 'download station · local first',
  'preferences · 偏好': 'preferences',
  '主题、强调色与全部功能开关都会回到初始状态。下载记录与文件不受影响。': 'Theme, accent color, and every feature switch return to their defaults. Download records and files are untouched.',
  '在网页中按下快捷键即可打开': 'Press the shortcut on any page to open',
  '只留下真正有用的开关。改动即时生效，并同步到所有已打开的 Lite Down 页面； 所有数据都留在这台设备上。': 'Only the switches that matter. Changes apply instantly and sync to every open Lite Down page; all data stays on this device.',
  '只留下真正有用的开关。改动即时生效，并同步到所有已打开的 Lite Down 页面；': 'Only the switches that matter. Changes apply instantly and sync to every open Lite Down page;',
  '所有数据都留在这台设备上。': 'All data stays on this device.',
  '接管浏览器的下载入口，用一张安静、清晰的清单， 查看进度、速度与去向。数据只留在这台设备上。': 'Takes over your browser\'s download entry with one calm, clear list. See progress, speed, and destination. Data stays on this device.',
  '可重试': 'Retry available',
  '无法续传': 'Resume unavailable',
  '把下载，': 'Every download,',
  '接管浏览器的下载入口，用一张安静、清晰的清单，': 'Takes over your browser\'s download entry with one calm, clear list,',
  '收进一处。': 'in one place.',
  '查看进度、速度与去向。数据只留在这台设备上。': 'See progress, speed, and destination. Data stays on this device.',
  '移除下载记录': 'Remove download record',
  '粘贴一个可直链下载的地址，交给浏览器的下载引擎处理。': 'Paste a direct download URL and let the browser\'s download engine handle it.',
  '跟随系统，或固定一种气质。': 'Follow the system, or lock in one mood.',

  /* ---------- empty states ---------- */
  '从网页或管理器里开始下载，任务会落在这里。': 'Start a download from the web or the manager and it will land here.',
  '从浏览器下载任何文件，它会自动出现在这里。': 'Download anything in your browser and it will show up here.',
  '没有正在进行的下载': 'No active downloads',
  '新任务开始后会实时出现在这里。': 'New downloads will appear here as they start.',
  '没有下载中的任务': 'No active downloads',
  '新任务开始后会出现在这里。': 'New downloads will appear here as they start.',
  '还没有完成的下载': 'No completed downloads yet',
  '完成的文件会安静地归档在这里。': 'Finished files will quietly settle here.',
  '没有中断的任务': 'No interrupted downloads',
  '一切顺利，不需要处理。': 'All good, nothing to handle.',
  '没有匹配的下载': 'No matching downloads',
  '换个关键词，或清空搜索框再试试。': 'Try another keyword, or clear the search box.',
  '换个关键词，或清空搜索再试。': 'Try another keyword, or clear the search.',

  /* ---------- popup ---------- */
  '删除这条记录？': 'Delete this record?',
  '正在下载的任务会先被取消，然后从列表中移除。': 'An active download will be cancelled first, then removed from the list.',
  '记录会从列表移除，文件是否一并删除由你决定。': 'The record leaves the list; you decide whether the file goes with it.',
  '文件已经不在，只会移除下载记录。': 'The file is gone, so only the download record will be removed.',
  '删除本地文件后无法恢复。': 'Deleted local files cannot be recovered.',
  '同时删除本地文件': 'Also delete the local file',
  '同时删除磁盘上的文件': 'Also delete the file on disk',
  '删除后无法恢复。': 'This cannot be undone.',
  '将清除': 'Clear',
  '条已完成或已中断的记录，正在下载的任务会保留。': ' completed or interrupted records. Active downloads are kept.',
  '清除下载记录': 'Clear download records',
  '清除下载记录？': 'Clear download records?',
  '清除已完成和已中断的记录': 'Clear completed and interrupted records',
  '取消': 'Cancel',
  '删除': 'Delete',
  '清除': 'Clear',
  '移除': 'Remove',
  '已删除记录和文件': 'Record and file deleted',
  '已删除下载记录': 'Download record deleted',
  '已删除下载记录': 'Download record deleted',
  '记录已删除，本地文件可能已不存在': 'Record deleted; the local file may already be gone',
  '删除没有完成，请稍后再试': 'Delete did not finish. Try again later.',
  '没有可清除的记录': 'No records to clear',
  '文件已被移动或删除': 'The file was moved or deleted',
  '文件已不在': 'File no longer available',
  '文件已删除': 'File deleted',
  '演示模式：这里会打开文件': 'Demo mode: the file would open here',
  '演示模式不会真的打开文件': 'Demo mode does not actually open files',
  '演示模式：这里会定位到文件夹': 'Demo mode: the file would be revealed in its folder',
  '演示模式：这里会打开下载文件夹': 'Demo mode: the downloads folder would open',
  '无法打开文件，可能已被移动或删除': 'Cannot open the file; it may have been moved or deleted',
  '无法打开文件，请检查系统默认应用': 'Cannot open the file; check the default app for this file type',
  '暂停': 'Pause',
  '暂停下载': 'Pause download',
  '继续': 'Resume',
  '继续下载': 'Resume download',
  '全部暂停': 'Pause all',
  '已暂停下载': 'Download paused',
  '已继续下载': 'Download resumed',
  '已取消下载': 'Download cancelled',
  '已重新开始下载': 'Download restarted',
  '已移除下载记录': 'Download record removed',
  '已移除记录': 'Record removed',
  '已取消并移除记录': 'Cancelled and removed the record',
  '已删除文件并移除记录': 'Deleted the file and removed the record',
  '文件删除失败，可能已被移动；仅移除记录': 'Could not delete the file; it may have moved. Only the record was removed.',
  '移除失败，请稍后再试': 'Remove failed. Try again later.',
  '移除失败，请稍后再试。': 'Remove failed. Try again later.',
  '主题切换失败，请稍后再试': 'Theme switch failed. Try again later.',
  '操作没有完成，请稍后再试': 'That did not finish. Try again later.',
  '无法定位文件，可能已被移动或删除': 'Cannot reveal the file; it may have been moved or deleted',
  '删除没有完成，请稍后再试。': 'Delete did not finish. Try again later.',
  '清除没有完成，请稍后再试。': 'Clear did not finish. Try again later.',
  '缺少下载地址': 'Missing download URL',
  '请填写以 http:// 或 https:// 开头的有效地址。': 'Enter a valid URL starting with http:// or https://.',
  '已加入演示队列': 'Added to the demo queue',
  '已开始下载': 'Download started',
  '浏览器拒绝了这次下载，请检查地址或服务器是否允许直链。': 'The browser rejected this download. Check the URL or whether the server allows direct links.',
  '无法打开下载文件夹': 'Cannot open the downloads folder',
  '已接管': 'Active',
  '已停用': 'Inactive',
  '当前是静态预览；在扩展中可修改备用快捷键。': 'This is a static preview; the fallback shortcut can be changed in the extension.',
  '备用快捷键已生效；网页内的 Ctrl + J 由页面脚本接管。': 'Fallback shortcut is active; Ctrl + J on web pages is handled by the page script.',
  '备用快捷键未设置，可在快捷指令页指定；网页内 Ctrl + J 仍可用。': 'No fallback shortcut set; choose one on the shortcuts page. Ctrl + J on web pages still works.',
  '静态预览中无法打开浏览器的快捷指令页': 'The browser\'s shortcuts page cannot be opened from the static preview',
  '请手动打开 chrome://extensions/shortcuts': 'Open chrome://extensions/shortcuts manually',
  '无法播放提示音': 'Cannot play the sound',
  '移除完成记录时会默认勾选删除文件': 'Removing completed records will pre-check file deletion',
  'Ctrl + J 的接管已停用': 'Ctrl + J takeover is now off',
  '已恢复默认设置': 'Defaults restored',
  '恢复失败，请稍后再试': 'Reset failed. Try again later.',
  '设置没有保存，请稍后再试': 'Settings were not saved. Try again later.',

  /* ---------- shared utils ---------- */
  '未命名下载': 'Untitled download',
  '未命名文件': 'Untitled file',
  '未知来源': 'Unknown source',
  '本地生成': 'Generated locally',
  '未知错误': 'Unknown error',
  '今天': 'Today',
  '昨天': 'Yesterday',
  '压缩包': 'Archive',
  '视频': 'Video',
  '音频': 'Audio',
  '图片': 'Image',
  '文档': 'Document',
  '代码': 'Code',
  '安装包': 'Installer',
  '文件': 'File',
  '即将完成': 'Almost done',
  '网络连接失败': 'Network connection failed',
  '网络超时': 'Network timed out',
  '网络已断开': 'Network disconnected',
  '服务器无响应': 'Server not responding',
  '无效的下载请求': 'Invalid download request',
  '服务器返回错误': 'Server returned an error',
  '服务器不支持断点续传': 'Server does not support resuming',
  '服务器返回了无法识别的内容': 'Server returned unrecognized content',
  '需要登录或授权': 'Sign-in or authorization required',
  '服务器证书有问题': 'Server certificate problem',
  '服务器拒绝访问': 'Server refused access',
  '无法连接服务器': 'Cannot reach the server',
  '写入文件失败': 'Failed to write the file',
  '没有写入权限': 'No write permission',
  '磁盘空间不足': 'Not enough disk space',
  '文件名过长': 'File name is too long',
  '文件过大': 'File is too large',
  '文件被安全软件拦截': 'File blocked by security software',
  '文件暂时不可写': 'File is temporarily unwritable',
  '文件被阻止': 'File blocked',
  '安全检查失败': 'Security check failed',
  '内容长度不符': 'Content length mismatch',
  '文件校验不通过': 'File verification failed',
  '源文件与目标相同': 'Source and destination are the same',
  '已取消': 'Cancelled',
  '浏览器已关闭': 'Browser shut down',
  '按下 Ctrl J，或从网页开始一次下载。': 'Press Ctrl J, or start a download from the web.',
  '还没有任务': 'No downloads yet',
  '待处理': 'Needs attention',
  '下载进程意外退出': 'Download process crashed',
  '下载地址无效': 'Invalid download URL',
  '文件类型可能存在风险': 'File type may be risky'
};

const PATTERNS = [
  /* counters */
  [/^(\d+) 个任务$/, (m) => plural(m[1], 'download')],
  [/^(\d+) 个任务进行中$/, (m) => `${plural(m[1], 'active download')}`],
  [/^(\d+) 项进行中$/, (m) => `${plural(m[1], 'active download')}`],
  [/^(.+) · (\d+) 项进行中 · (\d+) 项暂停$/, (m) => `${m[1]} · ${plural(m[2], 'active download')} · ${m[3]} paused`],
  [/^(.+) · (\d+) 项进行中$/, (m) => `${m[1]} · ${plural(m[2], 'active download')}`],
  [/^(\d+) 项进行中 · (\d+) 项暂停$/, (m) => `${plural(m[1], 'active download')} · ${m[2]} paused`],
  [/^全部暂停 · (\d+) 项$/, (m) => `All paused · ${plural(m[1], 'item')}`],
  [/^(\d+) 项暂停$/, (m) => `${plural(m[1], 'paused item')}`],
  [/^(\d+) 个暂停$/, (m) => `${plural(m[1], 'paused')}`],
  [/^(\d+) 项中断，打开管理器重试。$/, (m) => `${plural(m[1], 'item')} interrupted. Open the manager to retry.`],
  [/^(\d+) 项已完成 · 记录都在管理器里$/, (m) => `${plural(m[1], 'download')} complete · records are in the manager`],
  [/^(\d+) 个任务进行中 · (\d+) 个暂停$/, (m) => `${plural(m[1], 'active download')} · ${m[2]} paused`],
  [/^共 (\d+) 项$/, (m) => `${plural(m[1], 'item')}`],
  [/^(\d+) \/ (\d+) 项$/, (m) => `${m[1]} / ${plural(m[2], 'item')}`],
  [/^(\d+) 个任务进行中$/, (m) => `${plural(m[1], 'active download')}`],
  [/^(\d+) 个下载中$/, (m) => `${plural(m[1], 'active download')}`],
  [/^Lite Down · (\d+) 个下载中$/, (m) => `Lite Down · ${plural(m[1], 'active download')}`],

  /* clear / delete operations */
  [/^清除 (\d+) 条已完成或已中断的记录$/, (m) => `Clear ${plural(m[1], 'completed or interrupted record')}`],
  [/^已清除 (\d+) 条记录及对应文件$/, (m) => `Cleared ${plural(m[1], 'record')} and their files`],
  [/^已清除 (\d+) 条记录$/, (m) => `Cleared ${plural(m[1], 'record')}`],
  [/^已清除 (\d+) 条，(\d+) 条未能清除$/, (m) => `Cleared ${plural(m[1], 'record')}; ${m[2]} could not be cleared`],
  [/^删除「(.+)」？$/, (m) => `Delete “${m[1]}”?`],
  [/^将清除 (\d+) 条已完成或已中断的记录，正在下载的任务会保留。$/, (m) => `Clear ${plural(m[1], 'completed or interrupted record')}. Active downloads are kept.`],

  /* progress / timing */
  [/^完成于 (.+)$/, (m) => `Finished at ${m[1]}`],
  [/^剩余 (.+)$/, (m) => `${m[1]} left`],
  [/^累计 (.+)$/, (m) => `${m[1]} total`],
  [/^预计 (.+)$/, (m) => `About ${m[1]}`],
  [/^约 (\d+) 秒$/, (m) => `~${m[1]}s`],
  [/^约 (\d+) 分 (\d+) 秒$/, (m) => `~${m[1]}m ${m[2]}s`],
  [/^约 (\d+) 分$/, (m) => `~${m[1]}m`],
  [/^约 (\d+) 小时 (\d+) 分$/, (m) => `~${m[1]}h ${m[2]}m`],
  [/^约 (\d+) 小时$/, (m) => `~${m[1]}h`],
  [/^(\d+) 天前$/, (m) => `${plural(m[1], 'day')} ago`],

  /* aria labels / titles built from a file name */
  [/^打开文件：(.+)$/, (m) => `Open file: ${m[1]}`],
  [/^打开 (.+)$/, (m) => `Open ${m[1]}`],
  [/^文件已不在 (.+)$/, (m) => `File no longer available: ${m[1]}`],
  [/^删除 (.+)$/, (m) => `Delete ${m[1]}`],
  [/^移除 (.+)$/, (m) => `Remove ${m[1]}`]
];

const CJK = /[\u3400-\u9fff]/;

function plural(value, word) {
  const n = String(value);
  return `${n} ${n === '1' ? word : `${word}s`}`;
}

function normalize(value) {
  return String(value).replace(/\s+/g, ' ').trim();
}

function readLanguagePreference() {
  try {
    const raw = localStorage.getItem('ld:settings');
    const value = raw && JSON.parse(raw).language;
    if (value === 'zh' || value === 'en') return value;
  } catch { /* localStorage may be unavailable */ }
  return 'auto';
}

function resolveLanguage() {
  try {
    const override = new URLSearchParams(location.search).get('lang');
    if (override === 'zh' || override === 'en') return override;
  } catch { /* no URL context (service worker) */ }
  const preference = readLanguagePreference();
  if (preference === 'zh' || preference === 'en') return preference;
  let raw = '';
  try {
    raw = (typeof chrome !== 'undefined' && chrome.i18n && chrome.i18n.getUILanguage && chrome.i18n.getUILanguage())
      || (typeof navigator !== 'undefined' && navigator.language)
      || '';
  } catch { /* ignore */ }
  return /^zh\b|^zh-/i.test(raw) ? 'zh' : 'en';
}

export const LANG = resolveLanguage();

export function getLang() {
  return LANG;
}

/** Translate a Chinese source string. Placeholders use {name}. */
export function t(text, vars) {
  if (text === undefined || text === null || text === '') return text;
  let out = String(text);
  if (LANG === 'en') {
    const key = normalize(out);
    let translated = EN[key];
    if (!translated) {
      for (const [pattern, build] of PATTERNS) {
        const match = key.match(pattern);
        if (match) { translated = build(match); break; }
      }
    }
    if (translated) out = translated;
  }
  if (vars) {
    out = out.replace(/\{(\w+)\}/g, (whole, name) => (
      Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : whole
    ));
  }
  return out;
}

/** Translate a DOM string while preserving surrounding whitespace. */
export function translateText(raw) {
  if (LANG !== 'en' || !raw || !CJK.test(raw)) return raw;
  const leading = raw.match(/^\s*/)[0];
  const trailing = raw.match(/\s*$/)[0];
  const core = normalize(raw);
  if (!core) return raw;
  const translated = t(core);
  if (!translated || translated === core) return raw;
  return `${leading}${translated}${trailing}`;
}

const ATTRS = ['title', 'aria-label', 'placeholder', 'alt'];
const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'CODE', 'PRE']);

export function localizeElement(root) {
  if (!root || LANG !== 'en') return;
  if (root.nodeType === Node.TEXT_NODE) {
    const next = translateText(root.nodeValue);
    if (next !== root.nodeValue) root.nodeValue = next;
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  if (SKIP.has(root.tagName)) return;
  for (const attr of ATTRS) {
    if (!root.hasAttribute(attr)) continue;
    const value = root.getAttribute(attr);
    const next = translateText(value);
    if (next !== value) root.setAttribute(attr, next);
  }
  for (const child of root.childNodes) localizeElement(child);
}

let observer = null;

export function initI18n(doc = document) {
  doc.documentElement.lang = LANG === 'zh' ? 'zh-CN' : 'en';
  if (LANG !== 'en') return;
  localizeElement(doc.documentElement);
  if (observer) observer.disconnect();
  observer = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === 'characterData') {
        localizeElement(record.target);
      } else if (record.type === 'attributes') {
        localizeElement(record.target);
      } else {
        for (const node of record.addedNodes) localizeElement(node);
      }
    }
  });
  observer.observe(doc.documentElement, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ATTRS
  });
}

export { EN as EN_STRINGS };
