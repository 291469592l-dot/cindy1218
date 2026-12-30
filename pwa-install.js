// Lightweight one-click PWA install button + iOS/WeChat visual guide
// Native 1-click prompt on Android Chrome / Edge / Desktop Chrome;
// tailored 2-step guide card on iPad / iPhone Safari (Apple blocks programmatic install).
(function () {
  if (window.__cindyPwaInit) return;
  window.__cindyPwaInit = true;

  const isStandalone = () =>
    (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
    window.navigator.standalone === true;

  if (isStandalone()) return;

  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isIPad = /iPad/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isWeChat = /MicroMessenger|MQQBrowser|QQ\//i.test(ua);
  const isMacSafari = /Safari/i.test(ua) && !/Chrome|Chromium|Edg/i.test(ua) && /Macintosh/i.test(ua);

  let deferredPrompt = null;
  let btnEl = null;

  function injectStyle() {
    if (document.getElementById('pwa-inst-style')) return;
    const st = document.createElement('style');
    st.id = 'pwa-inst-style';
    st.textContent = `
      .pwa-inst-btn {
        display: inline-flex; align-items: center; gap: 4px; cursor: pointer;
        border: 1px solid #C8962E; border-radius: 999px;
        background: linear-gradient(135deg, #102442, #1D3E70);
        color: #FDE68A; font-size: 12px; font-weight: 800;
        padding: 5px 11px; white-space: nowrap; line-height: 1.25;
        box-shadow: 0 2px 8px rgba(15, 34, 61, .22);
        transition: transform .13s ease, filter .13s ease;
        font-family: inherit;
      }
      .pwa-inst-btn:hover { transform: translateY(-1px); filter: brightness(1.08); }
      .pwa-inst-btn.ready {
        box-shadow: 0 0 0 2px rgba(251,191,36,.35), 0 4px 12px rgba(15,34,61,.28);
      }
      .pwa-guide-ov {
        position: fixed; inset: 0; z-index: 10090;
        background: rgba(15, 23, 42, .62); backdrop-filter: blur(4px);
        display: flex; align-items: center; justify-content: center; padding: 16px;
      }
      .pwa-guide-card {
        width: min(400px, 100%); background: #fff; color: #0F172A;
        border-radius: 16px; padding: 18px 20px; border: 1px solid #CBD5E1;
        box-shadow: 0 24px 64px rgba(15, 23, 42, .38);
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif;
      }
      .pwa-guide-head { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
      .pwa-guide-icon { width: 52px; height: 52px; border-radius: 12px; box-shadow: 0 4px 12px rgba(15,23,42,.22); flex: 0 0 auto; }
      .pwa-guide-steps { display: grid; gap: 8px; margin: 10px 0 12px; }
      .pwa-guide-step {
        display: flex; align-items: flex-start; gap: 9px; padding: 9px 11px;
        background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px;
        font-size: 13.5px; line-height: 1.5;
      }
      .pwa-step-num {
        width: 21px; height: 21px; border-radius: 999px; flex: 0 0 auto;
        background: #0F223D; color: #FDE68A; font-size: 11.5px; font-weight: 800;
        display: inline-flex; align-items: center; justify-content: center; margin-top: 1px;
      }
      .pwa-guide-tip {
        font-size: 12px; color: #475569; background: #FFFBEB; border: 1px solid #FDE68A;
        border-radius: 8px; padding: 7px 10px; line-height: 1.48; margin-bottom: 12px;
      }
      .pwa-guide-actions { display: flex; justify-content: flex-end; gap: 8px; flex-wrap: wrap; }
      .pwa-gbtn {
        border: 1px solid #CBD5E1; background: #fff; color: #0F172A;
        border-radius: 9px; padding: 7px 14px; font-size: 13px; font-weight: 700; cursor: pointer;
      }
      .pwa-gbtn.primary { background: #0F223D; color: #FDE68A; border-color: #0F223D; }
      @media print { .pwa-inst-btn, .pwa-guide-ov { display: none !important; } }
    `;
    document.head.appendChild(st);
  }

  function closeGuide() {
    const ov = document.getElementById('pwa-guide-ov');
    if (ov) ov.remove();
  }

  function showToastMsg(text) {
    const el = document.createElement('div');
    el.textContent = text;
    el.style.cssText = 'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:10100;background:#0F223D;color:#FDE68A;border:1px solid #C8962E;border-radius:999px;padding:9px 18px;font-size:13px;font-weight:700;box-shadow:0 8px 24px rgba(15,23,42,.35);';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }

  function showGuide() {
    closeGuide();
    let stepsHtml = '';
    let tipHtml = '💡 提示：安装后桌面会出现 <b>「Cindy 冲星」</b> 图标，点开即无地址栏全屏刷题 + 玩战棋；若原有进度未自动同步，可用「导出 / 导入进度」迁移。';

    if (isWeChat) {
      stepsHtml = `
        <div class="pwa-guide-step"><span class="pwa-step-num">1</span><span>点击微信/QQ 右上角的 <b>「···」</b> 菜单</span></div>
        <div class="pwa-guide-step"><span class="pwa-step-num">2</span><span>选择 <b>「在默认浏览器 / Safari 中打开」</b></span></div>
        <div class="pwa-guide-step"><span class="pwa-step-num">3</span><span>打开后再点 <b>「📲 装到桌面」</b> 即可添加到主屏幕</span></div>`;
      tipHtml = '💡 微信/QQ 内置浏览器不支持直接添加桌面图标，请先跳转到 Safari 或 Chrome。';
    } else if (isIOS) {
      const where = isIPad ? '右上角' : '底部中间';
      stepsHtml = `
        <div class="pwa-guide-step"><span class="pwa-step-num">1</span><span>在 Safari 点 <b>${where}的分享图标「□↑」</b></span></div>
        <div class="pwa-guide-step"><span class="pwa-step-num">2</span><span>向下滑找到并点击 <b>「添加到主屏幕」</b></span></div>
        <div class="pwa-guide-step"><span class="pwa-step-num">3</span><span>点击右上角 <b>「添加」</b>，完成！</span></div>`;
    } else if (isMacSafari) {
      stepsHtml = `
        <div class="pwa-guide-step"><span class="pwa-step-num">1</span><span>点击 Mac 顶部菜单栏 <b>「文件」</b></span></div>
        <div class="pwa-guide-step"><span class="pwa-step-num">2</span><span>选择 <b>「添加到程序坞…」</b> → <b>「添加」</b></span></div>`;
    } else {
      stepsHtml = `
        <div class="pwa-guide-step"><span class="pwa-step-num">1</span><span>点击浏览器地址栏右侧的 <b>「⊕ 安装 / 电脑图标」</b></span></div>
        <div class="pwa-guide-step"><span class="pwa-step-num">2</span><span>或打开菜单 <b>「⋮」→「安装 Cindy 冲星 / 添加到主屏幕」</b></span></div>`;
    }

    const ov = document.createElement('div');
    ov.id = 'pwa-guide-ov';
    ov.className = 'pwa-guide-ov';
    ov.innerHTML = `
      <div class="pwa-guide-card" role="dialog" aria-modal="true" aria-label="添加到主屏幕">
        <div class="pwa-guide-head">
          <img class="pwa-guide-icon" src="./assets/apple-touch-icon.png" alt="Cindy 冲星" />
          <div>
            <div style="font-size:16px;font-weight:800;color:#0F223D;">安装「Cindy 冲星」到桌面</div>
            <div style="font-size:12px;color:#64748B;">全屏独立打开 · 刷题 + 矢量草稿 + 月冠战棋</div>
          </div>
        </div>
        <div class="pwa-guide-steps">${stepsHtml}</div>
        <div class="pwa-guide-tip">${tipHtml}</div>
        <div class="pwa-guide-actions">
          ${isWeChat ? '<button type="button" class="pwa-gbtn" id="pwa-copy-url">复制网址</button>' : ''}
          <button type="button" class="pwa-gbtn primary" id="pwa-guide-ok">我知道了</button>
        </div>
      </div>`;
    ov.addEventListener('click', (e) => { if (e.target === ov) closeGuide(); });
    ov.querySelector('#pwa-guide-ok').addEventListener('click', closeGuide);
    const cp = ov.querySelector('#pwa-copy-url');
    if (cp) {
      cp.addEventListener('click', () => {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(location.href).then(() => { cp.textContent = '✓ 已复制'; }).catch(() => {});
        } else {
          window.prompt('请长按复制网址：', location.href);
        }
      });
    }
    document.body.appendChild(ov);
  }

  async function onInstallClick() {
    if (deferredPrompt) {
      try {
        deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        deferredPrompt = null;
        if (btnEl) btnEl.classList.remove('ready');
        if (choice && choice.outcome === 'accepted') {
          if (btnEl) btnEl.remove();
          showToastMsg('🎉 已安装到桌面，点「Cindy 冲星」图标全屏打开！');
        }
      } catch (e) {
        showGuide();
      }
      return;
    }
    showGuide();
  }

  function mountButton() {
    if (btnEl || isStandalone()) return;
    injectStyle();
    btnEl = document.createElement('button');
    btnEl.type = 'button';
    btnEl.id = 'pwa-install-btn';
    btnEl.className = 'pwa-inst-btn' + (deferredPrompt ? ' ready' : '');
    btnEl.textContent = isIOS ? '📲 装到主屏幕' : '📲 装到桌面';
    btnEl.title = '一键安装到手机/iPad/电脑桌面，全屏独立打开';
    btnEl.addEventListener('click', onInstallClick);

    const coreTopStats = document.querySelector('.top-stats');
    const coreStarLink = document.getElementById('coreStarLink');
    if (coreTopStats) {
      coreTopStats.insertBefore(btnEl, coreTopStats.firstChild);
    } else if (coreStarLink && coreStarLink.parentElement) {
      coreStarLink.parentElement.appendChild(btnEl);
    } else {
      btnEl.style.cssText = 'position:fixed;right:16px;top:16px;z-index:9998;';
      document.body.appendChild(btnEl);
    }
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    mountButton();
    if (btnEl) btnEl.classList.add('ready');
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    if (btnEl) btnEl.remove();
    closeGuide();
    showToastMsg('🎉 已安装「Cindy 冲星」到桌面！');
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeGuide();
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountButton);
  } else {
    mountButton();
  }
})();
