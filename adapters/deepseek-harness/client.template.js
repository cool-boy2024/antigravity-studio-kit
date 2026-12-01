/**
 * Browser half of dsh-plugin-hakimi-studio (DeepSeek Harness native Cordis UI plugin).
 * Built by `python3 theme/build_pack.py` from core/hakimi-supervisor-core.js + core/hakimi-supervisor.css
 * + core/telemetry-protocol.mjs + theme/art/muse-poses/poses-cache.json.
 *
 * Mounts natively onto DeepSeek Harness official extension slots with zero app patching:
 *   1. `shell.overlay` — 120Hz Pure-GPU Hakimi perched on InputBar, watching live running/stall state
 *   2. `conversation.chat.turnTail` — Living Model Attribution badges reading real `tokenUsage.routes`,
 *      tool results, retries, turn errors, subagent delegations, and user feedback from `useChat`.
 */
window.__ModuleLoader__.load({
  id: 'dsh-plugin-hakimi-studio',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const HAKIMI_POSES = __HAKIMI_POSES__;
    const HAKIMI_CORE_CSS = __HAKIMI_CORE_CSS__;

    // ---- Shared Telemetry Protocol (inlined from core/telemetry-protocol.mjs) ----
    __HAKIMI_TELEMETRY_INLINE__

    // ---- Shared 120Hz Supervisor Core (inlined from core/hakimi-supervisor-core.js) ----
    __HAKIMI_CORE_INLINE__

    function findDshComposerElement() {
      const overlayAnchor = document.querySelector('[data-composer-overlay]');
      if (overlayAnchor && overlayAnchor.parentElement) {
        const card = overlayAnchor.parentElement;
        const r = card.getBoundingClientRect();
        if (r.width >= 160 && r.height >= 36) return card;
      }
      const dock = document.querySelector('[data-composer-dock]');
      if (dock && dock.previousElementSibling) {
        const r = dock.previousElementSibling.getBoundingClientRect();
        if (r.width >= 160 && r.height >= 36) return dock.previousElementSibling;
      }
      const editable = document.querySelector('[contenteditable="true"][role="textbox"], textarea');
      if (editable) {
        let cur = editable.parentElement;
        for (let i = 0; i < 6 && cur; i++) {
          const r = cur.getBoundingClientRect();
          if (r.width >= 240 && r.height >= 48 && r.bottom > window.innerHeight * 0.5) return cur;
          cur = cur.parentElement;
        }
      }
      return null;
    }

    function basenameQuick(fp) {
      const s = String(fp || '').replace(/\\/g, '/').replace(/\/+$/, '');
      if (!s) return '';
      const idx = s.lastIndexOf('/');
      return idx >= 0 ? s.slice(idx + 1) : s;
    }

    function extractToolArgsObj(args) {
      if (!args) return {};
      if (typeof args === 'object' && args.parsed && typeof args.parsed === 'object') return args.parsed;
      if (typeof args === 'object' && !Array.isArray(args)) return args;
      if (typeof args === 'string') {
        try { return JSON.parse(args); } catch (_) { return {}; }
      }
      return {};
    }

    function analyzeDshTurn(snapshot, turnNum) {
      if (!snapshot || !snapshot.locations || !snapshot.nodes) return null;
      const keys = typeof snapshot.locations.getTurn === 'function' ? snapshot.locations.getTurn(turnNum) : null;
      if (!Array.isArray(keys) || keys.length === 0) return null;

      let tailData = null;
      let firstTime = 0;
      let lastTime = 0;
      let toolCount = 0;
      let errorCount = 0;
      let retryCount = 0;
      let errorReason = '';
      const editedFiles = new Set();
      let cmdCount = 0;
      let readCount = 0;
      let searchCount = 0;
      const dispatched = [];

      for (let i = 0; i < keys.length; i++) {
        const node = snapshot.nodes.get(keys[i]);
        if (!node) continue;
        const d = node.data || {};
        if (node.kind === 'turn-tail') {
          tailData = d;
          if (d.time && d.time > lastTime) lastTime = d.time;
        } else if (node.kind === 'assistant-step') {
          if (d.time) {
            if (!firstTime || d.time < firstTime) firstTime = d.time;
            if (d.time > lastTime) lastTime = d.time;
          }
        } else if (node.kind === 'retry') {
          const attempts = Array.isArray(d.attempts) ? d.attempts.length : 1;
          retryCount += attempts;
          if (d.failed) {
            errorCount += 1;
            if (!errorReason) errorReason = '模型请求重试失败';
          }
        } else if (node.kind === 'turn-error') {
          errorCount += 1;
          errorReason = (d.message && String(d.message).slice(0, 28)) || '本轮执行报错';
        } else if (node.kind === 'tool' && d.root) {
          const root = d.root;
          toolCount += 1;
          const tname = String(root.name || (root.call && root.call.name) || '').toLowerCase();
          const targs = extractToolArgsObj(root.args);
          const isErr = Boolean(root.kind === 'tool-result' && root.isError);
          if (isErr) {
            errorCount += 1;
            if (!errorReason) errorReason = tname ? ('工具 ' + tname + ' 报错') : '工具调用失败';
          }
          if (/write|edit|patch|replace|create_file/.test(tname)) {
            const fp = basenameQuick(targs.path || targs.file_path || targs.filePath || targs.target || '');
            if (fp) editedFiles.add(fp);
          } else if (/bash|shell|exec|command|terminal/.test(tname)) {
            cmdCount += 1;
            const cliModel = extractCliDispatchedModel(targs.command || targs.cmd || targs.CommandLine || '');
            if (cliModel) {
              const cm = classifyModelMeta(cliModel);
              dispatched.push({
                id: 'cli_' + root.callId,
                model: cm.model,
                shortName: cm.shortName,
                family: cm.family,
                tone: cm.tone,
                effort: cm.effort,
                role: 'CLI 调度',
                status: isErr ? 'error' : (root.kind === 'tool-result' ? 'done' : 'running')
              });
            }
          } else if (/subagent|delegate|agent|team|claude|codex/.test(tname)) {
            const subModelRaw = targs.model || targs.provider || tname;
            const sm = classifyModelMeta(String(subModelRaw || 'subagent'));
            dispatched.push({
              id: 'sub_' + root.callId,
              model: sm.model,
              shortName: sm.shortName,
              family: sm.family,
              tone: sm.tone,
              effort: sm.effort,
              role: String(targs.role || targs.description || targs.agent || tname).slice(0, 16),
              status: isErr ? 'error' : (root.kind === 'tool-result' ? 'done' : 'running')
            });
          } else if (/read|view|list|glob|grep|find/.test(tname)) {
            readCount += 1;
          } else if (/web|search|fetch/.test(tname)) {
            searchCount += 1;
          }
        }
      }

      const routes = (tailData && tailData.tokenUsage && Array.isArray(tailData.tokenUsage.routes))
        ? tailData.tokenUsage.routes
        : [];
      const primaryRoute = routes.length > 0 ? routes[routes.length - 1] : null;
      const primaryMeta = primaryRoute
        ? classifyModelMeta(primaryRoute.model, primaryRoute.provider)
        : classifyModelMeta('deepseek-v4', 'deepseek');

      // Secondary routes in same turn become sub-dispatched model chips!
      for (let r = 0; r < routes.length - 1; r++) {
        const rt = routes[r];
        if (!rt || (primaryRoute && rt.model === primaryRoute.model && rt.provider === primaryRoute.provider)) continue;
        const rm = classifyModelMeta(rt.model, rt.provider);
        if (!dispatched.some((x) => x.shortName === rm.shortName)) {
          dispatched.unshift({
            id: 'route_' + turnNum + '_' + r,
            model: rm.model,
            shortName: rm.shortName,
            family: rm.family,
            tone: rm.tone,
            effort: rm.effort,
            role: '协同推理',
            status: 'done'
          });
        }
      }

      // Check previous turn model for handoff indicator & next turn user text for feedback
      let prevModelShort = '';
      let userFeedback = 'none';
      const turnOrder = snapshot.timeline && Array.isArray(snapshot.timeline.turnOrder) ? snapshot.timeline.turnOrder : [];
      const pos = turnOrder.indexOf(turnNum);
      if (pos > 0) {
        const prevKeys = snapshot.locations.getTurn(turnOrder[pos - 1]) || [];
        for (let k = prevKeys.length - 1; k >= 0; k--) {
          const pn = snapshot.nodes.get(prevKeys[k]);
          if (pn && pn.kind === 'turn-tail' && pn.data && pn.data.tokenUsage && Array.isArray(pn.data.tokenUsage.routes) && pn.data.tokenUsage.routes.length) {
            const pr = pn.data.tokenUsage.routes[pn.data.tokenUsage.routes.length - 1];
            const pm = classifyModelMeta(pr.model, pr.provider);
            if (pm.shortName !== primaryMeta.shortName) prevModelShort = pm.shortName;
            break;
          }
        }
      }
      if (pos >= 0 && pos + 1 < turnOrder.length) {
        const nextKeys = snapshot.locations.getTurn(turnOrder[pos + 1]) || [];
        for (let k = 0; k < nextKeys.length; k++) {
          const nn = snapshot.nodes.get(nextKeys[k]);
          if (nn && nn.kind === 'user' && nn.data) {
            const txt = typeof nn.data.text === 'string'
              ? nn.data.text
              : (Array.isArray(nn.data.content) ? nn.data.content.map((c) => c && c.text || '').join(' ') : '');
            const sentiment = detectUserFeedbackSentiment(txt);
            if (sentiment !== 'none') { userFeedback = sentiment; break; }
          }
        }
      }

      const parts = [];
      if (dispatched.length > 0) {
        const names = Array.from(new Set(dispatched.map((w) => w.shortName))).slice(0, 2);
        if (names.length) parts.push('调度 ' + names.join(' + '));
      }
      if (editedFiles.size > 0) {
        const files = Array.from(editedFiles);
        parts.push(files.length === 1 ? ('修改 ' + files[0]) : ('改动 ' + files.length + ' 个文件'));
      }
      if (cmdCount > 0) parts.push(cmdCount > 1 ? ('执行 ' + cmdCount + ' 次命令') : '执行终端命令');
      if (parts.length === 0) {
        if (searchCount > 0) parts.push('联网检索资料');
        else if (readCount > 0) parts.push('查阅 ' + readCount + ' 份文件');
        else parts.push('分析并作答');
      }
      const summary = parts.slice(0, 2).join(' · ');

      const outTok = Number((tailData && tailData.tokenUsage && tailData.tokenUsage.outputTokens) || 0);
      const durSec = (firstTime > 0 && lastTime > firstTime) ? Math.max(0.5, (lastTime - firstTime) / 1000) : 0;
      const tokPerSec = (outTok > 0 && durSec >= 1.0 && (outTok / durSec) <= 340) ? Math.round(outTok / durSec) : 0;

      return {
        id: 't_' + turnNum,
        turn: turnNum,
        model: primaryMeta.model,
        label: primaryMeta.label,
        shortName: primaryMeta.shortName,
        family: primaryMeta.family,
        tone: primaryMeta.tone,
        effort: primaryMeta.effort,
        prevModelShort,
        summary,
        dispatched: dispatched.slice(0, 4),
        toolCount,
        errorCount,
        retryCount,
        errorReason,
        userFeedback,
        outputTokens: outTok,
        durationSec: Math.round(durSec),
        tokPerSec,
        status: (errorCount >= 2 || retryCount >= 2) ? 'error' : (errorCount > 0 ? 'warn' : 'done'),
        isLatestTurn: pos === turnOrder.length - 1
      };
    }

    return {
      name: 'dsh-plugin-hakimi-studio',
      inject: ['slots'],
      apply(ctx) {
        // Plugin-scoped shared state (owned cleanly by this Cordis fiber; zero window globals!)
        const runtime = {
          core: null,
          activeSessionId: '',
          activeRunning: false,
          lastProgressMs: Date.now(),
          lastTurnCount: 0,
          stallTimer: 0,
          listeners: new Set(),
          emit() {
            for (const fn of this.listeners) { try { fn(); } catch (_) {} }
          }
        };

        const core = createHakimiSupervisorCore({
          poses: HAKIMI_POSES,
          cssText: HAKIMI_CORE_CSS,
          storagePrefix: 'dsh-hakimi-studio',
          hostLabel: 'DeepSeek Harness',
          getComposerEl: findDshComposerElement,
          getIsBusy: () => runtime.activeRunning || Boolean(document.querySelector('[data-composer-overlay] ~ * button[aria-label*="Stop"], button[aria-label*="停止"]')),
          onReactionChange: () => runtime.emit()
        });
        runtime.core = core;

        // Dispose cleanly when plugin unloads or hot-reloads via Cordis HMR!
        ctx.effect(() => () => {
          window.clearInterval(runtime.stallTimer);
          runtime.stallTimer = 0;
          core.dispose();
          runtime.core = null;
          runtime.listeners.clear();
        }, 'dsh-plugin-hakimi-studio: core lifecycle');

        function useReactionTick() {
          const [, setTick] = React.useState(0);
          React.useEffect(() => {
            const bump = () => setTick((n) => n + 1);
            runtime.listeners.add(bump);
            return () => { runtime.listeners.delete(bump); };
          }, []);
        }

        // 1. Frame-wide `shell.overlay` slot: mounts 120Hz Hakimi across home & active sessions
        function HakimiShellOverlay(props) {
          const useSessions = props && typeof props.useSessions === 'function' ? props.useSessions : null;
          const anyRunning = useSessions
            ? useSessions((st) => {
                if (!st || !Array.isArray(st.ids) || !st.byId) return false;
                for (let i = 0; i < st.ids.length; i++) {
                  const row = st.byId[st.ids[i]];
                  if (row && row.running) return true;
                }
                return false;
              })
            : false;

          React.useEffect(() => {
            core.mount();
            core.scheduleLayout();
            window.clearInterval(runtime.stallTimer);
            runtime.stallTimer = window.setInterval(() => {
              if (!runtime.activeRunning || document.hidden) return;
              const stallSec = Math.round((Date.now() - runtime.lastProgressMs) / 1000);
              if (stallSec >= 15) {
                const bucket = Math.floor((stallSec - 15) / 25);
                core.dispatchAutoSignal(runtime.activeSessionId || 'dsh', {
                  id: 'stall_' + runtime.lastTurnCount + '_' + bucket,
                  kind: 'bonk',
                  targetId: 'latest',
                  shortName: 'DeepSeek',
                  reason: '卡壳 ' + stallSec + 's 没新进度，敲打催更！'
                });
              }
            }, 2500);
            return () => {
              window.clearInterval(runtime.stallTimer);
              runtime.stallTimer = 0;
            };
          }, []);

          React.useEffect(() => {
            if (!runtime.sessionWatcherMounted && anyRunning !== runtime.activeRunning) {
              runtime.activeRunning = Boolean(anyRunning);
              runtime.lastProgressMs = Date.now();
              core.syncBusyState();
            }
            core.scheduleLayout();
          }, [anyRunning]);

          return null;
        }

        // 1b. Session-scoped `conversation.input.overlay` slot (renders null; tracks exact active session & running state)
        function HakimiSessionWatcher(props) {
          const sessionId = (props && props.sessionId) || '';
          const useSession = props && typeof props.useSession === 'function' ? props.useSession : null;
          const useChat = props && typeof props.useChat === 'function' ? props.useChat : null;
          const running = useSession ? Boolean(useSession((s) => Boolean(s && s.running))) : false;
          const nodeCount = useChat ? Number(useChat((s) => (s && s.nodes ? s.nodes.size : 0))) : 0;

          React.useEffect(() => {
            runtime.sessionWatcherMounted = true;
            return () => { runtime.sessionWatcherMounted = false; };
          }, []);

          React.useEffect(() => {
            if (sessionId && sessionId !== runtime.activeSessionId) {
              runtime.activeSessionId = sessionId;
              core.loadReactions(sessionId);
              runtime.lastProgressMs = Date.now();
            }
            if (running !== runtime.activeRunning) {
              runtime.activeRunning = running;
              runtime.lastProgressMs = Date.now();
              core.syncBusyState();
            }
            core.scheduleLayout();
          }, [sessionId, running]);

          React.useEffect(() => {
            runtime.lastProgressMs = Date.now();
          }, [nodeCount]);

          return null;
        }

        function eqTurnInfo(a, b) {
          if (a === b) return true;
          if (!a || !b) return false;
          return (
            a.id === b.id &&
            a.shortName === b.shortName &&
            a.status === b.status &&
            a.errorCount === b.errorCount &&
            a.retryCount === b.retryCount &&
            a.userFeedback === b.userFeedback &&
            a.summary === b.summary &&
            a.prevModelShort === b.prevModelShort &&
            a.tokPerSec === b.tokPerSec &&
            a.durationSec === b.durationSec &&
            a.isLatestTurn === b.isLatestTurn &&
            a.dispatched.length === b.dispatched.length
          );
        }

        // 2. Per-turn `conversation.chat.turnTail` slot: native React living Model Attribution Badge!
        function HakimiTurnTailBadge(props) {
          useReactionTick();
          const rowRef = React.useRef(null);
          const [openActions, setOpenActions] = React.useState(false);
          const [selectedKey, setSelectedKey] = React.useState('');

          const useChat = props && typeof props.useChat === 'function' ? props.useChat : null;
          const turn = props && props.turn;
          const sessionId = (props && props.sessionId) || runtime.activeSessionId || 'dsh';

          const info = useChat ? useChat((snapshot) => analyzeDshTurn(snapshot, turn), eqTurnInfo) : null;

          // Auto-supervision hook: fire Hakimi leap on fresh errors, retries, or user criticism/praise!
          React.useEffect(() => {
            if (!info || !core.isEnabled()) return;
            runtime.lastProgressMs = Date.now();
            if (info.turn > runtime.lastTurnCount) runtime.lastTurnCount = info.turn;
            if (!info.isLatestTurn && info.userFeedback === 'none') return;

            if (info.userFeedback === 'criticized') {
              core.dispatchAutoSignal(sessionId, {
                id: 'fb_slap_' + info.id,
                kind: 'slap',
                targetId: info.id,
                shortName: info.shortName,
                reason: '主人不太满意，上去拍两巴掌！'
              });
            } else if (info.userFeedback === 'praised') {
              core.dispatchAutoSignal(sessionId, {
                id: 'fb_praise_' + info.id,
                kind: 'praise',
                targetId: info.id,
                shortName: info.shortName,
                reason: '主人夸干得漂亮！'
              });
            } else if (info.errorCount >= 2 || info.retryCount >= 2) {
              core.dispatchAutoSignal(sessionId, {
                id: 'err_' + info.id + '_' + info.errorCount + '_' + info.retryCount,
                kind: 'slap',
                targetId: info.id,
                shortName: info.shortName,
                reason: info.errorReason || ('异常 ' + info.errorCount + ' 次')
              });
            }
          }, [sessionId, info && info.id, info && info.errorCount, info && info.retryCount, info && info.userFeedback, info && info.isLatestTurn]);

          if (!info || !core.isEnabled()) return null;

          const mainRec = core.getReaction(info.id);
          const renderMoodBits = (rec) => {
            const kids = [];
            if (rec.slap > 0) kids.push(h('span', { key: 's', className: 'hk-mb-cnt' }, '👋×' + rec.slap));
            if (rec.bonk > 0) kids.push(h('span', { key: 'b', className: 'hk-mb-cnt bonk' }, '🔨×' + rec.bonk));
            if (rec.praise > 0) kids.push(h('span', { key: 'p', className: 'hk-mb-cnt praise' }, '✨×' + rec.praise));
            return kids;
          };
          const moodClass = (rec) => rec.mood === 'dizzy' ? ' mood-dizzy' : (rec.mood === 'sweat' ? ' mood-sweat' : (rec.mood === 'happy' ? ' mood-happy' : ''));
          const moodHalo = (rec) => rec.mood === 'dizzy' ? '💫' : (rec.mood === 'sweat' ? '💦' : (rec.mood === 'happy' ? '✨' : ''));

          const triggerAction = (kind, e) => {
            e.stopPropagation();
            const targetKey = selectedKey || info.id;
            const subHit = info.dispatched.find((w) => (info.id + ':' + w.id) === targetKey);
            const meta = subHit ? Object.assign({ id: targetKey }, subHit) : info;
            setOpenActions(false);
            const row = rowRef.current;
            const chipEl = (row && row.querySelector('[data-sup-key="' + CSS.escape(targetKey) + '"]'))
              || document.querySelector('[data-sup-key="' + CSS.escape(targetKey) + '"]')
              || (row && row.querySelector('.hk-mb-chip'));
            if (chipEl) core.superviseElement(chipEl, meta, kind, { manual: true });
          };

          const mainSvg = PROVIDER_SVGS[info.family] || PROVIDER_SVGS.other;

          return h('div', {
            ref: rowRef,
            className: 'hk-mb-row' + (openActions ? ' actions-open' : ''),
            'data-entry-id': info.id
          },
            h('span', {
              className: 'hk-mb-chip' + (info.status === 'error' ? ' is-error' : '') + moodClass(mainRec),
              'data-tone': info.tone,
              'data-sup-key': info.id,
              title: '执行模型：' + info.label + '\n完成内容：' + info.summary + (info.errorCount ? ('\n异常：' + info.errorCount + ' 次') : '') + '\n悬停或点击即可呼唤哈基米跳过来互动',
              onPointerEnter: () => setSelectedKey(info.id),
              onClick: (e) => {
                e.stopPropagation();
                setSelectedKey(info.id);
                setOpenActions((v) => !v);
              },
              ref: (el) => { if (el) el.__hkMeta = info; }
            },
              h('span', { className: 'hk-mb-halo' }, moodHalo(mainRec)),
              h('span', { className: 'hk-mb-icon', dangerouslySetInnerHTML: { __html: mainSvg } }),
              h('span', { className: 'hk-mb-name' }, info.shortName),
              info.effort ? h('span', { className: 'hk-mb-eff' }, info.effort) : null,
              info.prevModelShort ? h('span', { className: 'hk-mb-handoff' }, '← ' + info.prevModelShort) : null,
              h('span', { className: 'hk-mb-sep' }, '·'),
              h('span', { className: 'hk-mb-task' }, info.summary),
              info.tokPerSec > 0
                ? h('span', { className: 'hk-mb-stat' }, info.tokPerSec + ' t/s')
                : (info.durationSec > 0 ? h('span', { className: 'hk-mb-stat' }, info.durationSec + 's') : null),
              info.errorCount > 0
                ? h('span', { className: 'hk-mb-stat', style: { color: '#e11d48', opacity: 0.95 } }, '⚠ ' + info.errorCount + '错')
                : null,
              h('span', { className: 'hk-mb-mood' }, renderMoodBits(mainRec))
            ),
            info.dispatched.map((sub) => {
              const subKey = info.id + ':' + sub.id;
              const subRec = core.getReaction(subKey);
              const subSvg = PROVIDER_SVGS[sub.family] || PROVIDER_SVGS.other;
              return h('span', {
                key: subKey,
                className: 'hk-mb-sub' + (sub.status === 'error' ? ' is-error' : '') + moodClass(subRec),
                'data-tone': sub.tone,
                'data-sup-key': subKey,
                title: '协同/子模型：' + sub.shortName + '（' + sub.role + '）\n悬停或点击即可让哈基米单独找它互动',
                onPointerEnter: () => setSelectedKey(subKey),
                onClick: (e) => {
                  e.stopPropagation();
                  setSelectedKey(subKey);
                  setOpenActions(true);
                },
                ref: (el) => { if (el) el.__hkMeta = Object.assign({ id: subKey }, sub); }
              },
                h('span', { className: 'hk-mb-halo' }, moodHalo(subRec)),
                h('span', { className: 'hk-mb-sub-tag' }, '+'),
                h('span', { className: 'hk-mb-icon', dangerouslySetInnerHTML: { __html: subSvg } }),
                h('span', { className: 'hk-mb-name' }, sub.shortName),
                h('span', { className: 'hk-mb-sep' }, '·'),
                h('span', { className: 'hk-mb-task' }, sub.role),
                h('span', { className: 'hk-mb-stat' }, sub.status === 'error' ? '✗' : '✓'),
                h('span', { className: 'hk-mb-mood' }, renderMoodBits(subRec))
              );
            }),
            h('span', { className: 'hk-mb-actions' },
              h('button', { type: 'button', className: 'hk-mb-act-btn slap', onClick: (e) => triggerAction('slap', e) }, '👋 打两巴掌'),
              h('button', { type: 'button', className: 'hk-mb-act-btn bonk', onClick: (e) => triggerAction('bonk', e) }, '🔨 敲打'),
              h('button', { type: 'button', className: 'hk-mb-act-btn praise', onClick: (e) => triggerAction('praise', e) }, '✨ 夸夸')
            )
          );
        }

        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'hakimi-studio-overlay',
          order: 80
        }, HakimiShellOverlay));

        ctx.slots.inject('conversation.input.overlay', () => ctx.slots.register({
          name: 'conversation.input.overlay',
          id: 'hakimi-studio-session-watcher',
          order: 90
        }, HakimiSessionWatcher));

        ctx.slots.inject('conversation.chat.turnTail', () => ctx.slots.register({
          name: 'conversation.chat.turnTail',
          id: 'hakimi-studio-turn-badge',
          order: 2
        }, HakimiTurnTailBadge));
      }
    };
  }
});
