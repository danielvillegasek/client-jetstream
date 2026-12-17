import { INVITE_AUDIO_PLAYER_CSS } from "@/lib/de/invite-audio-player";
import { INVITE_BLOCK_KIT_CSS } from "@/lib/de/invite-block-kit";
import { ANIMATE_CSS_CDN } from "@/lib/de/invite-block-animations";
const CMS_IFRAME_SANDBOX = "allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox";

/** Same sandbox as CMS public pages. */
export const DE_IFRAME_SANDBOX = CMS_IFRAME_SANDBOX;

function escapeEmbedded(value: string): string {
  return value.replace(/<\/(script|style)/gi, "<\\/$1");
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/**
 * Runtime for public iframe: countdown, confetti, RSVP, cover→invite scenes.
 * Grapes only edits markup; transitions live here via `data-de-*`.
 */
const RUNTIME = `
(function(){
  var STYLE_ID = 'de-runtime-css';
  if (!document.getElementById(STYLE_ID)) {
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = [
      '[data-de-block="scenes"]{isolation:isolate}',
      /* Author display:flex on .de-cover beats UA [hidden]; without this, Portada never leaves. */
      '[data-de-scene][hidden]{display:none!important}',
      '[data-de-scene="cover"].de-leaving{pointer-events:none}',
      /* Transition type from data-de-active-tx (set in openScenes). */
      '[data-de-active-tx="envelope"] > [data-de-scene="cover"].de-leaving{animation:deCoverEnvelope var(--de-dur,750ms) ease forwards}',
      '[data-de-active-tx="fade"] > [data-de-scene="cover"].de-leaving{animation:deCoverFade var(--de-dur,750ms) ease forwards}',
      '[data-de-active-tx="slide-up"] > [data-de-scene="cover"].de-leaving{animation:deCoverSlideUp var(--de-dur,750ms) ease forwards}',
      '[data-de-active-tx="none"] > [data-de-scene="cover"].de-leaving{animation:none;opacity:0}',
      '[data-de-active-tx="envelope"] > [data-de-scene="invite"].de-enter{animation:deInviteEnvelope var(--de-dur,750ms) ease forwards}',
      '[data-de-active-tx="fade"] > [data-de-scene="invite"].de-enter{animation:deInviteFade var(--de-dur,750ms) ease forwards}',
      '[data-de-active-tx="slide-up"] > [data-de-scene="invite"].de-enter{animation:deInviteSlideUp var(--de-dur,750ms) ease forwards}',
      '[data-de-active-tx="none"] > [data-de-scene="invite"].de-enter{animation:none;opacity:1}',
      /* Fallback if active-tx missing (legacy). */
      '[data-de-block="scenes"]:not([data-de-active-tx]) > [data-de-scene="cover"].de-leaving{animation:deCoverEnvelope var(--de-dur,750ms) ease forwards}',
      '[data-de-block="scenes"]:not([data-de-active-tx]) > [data-de-scene="invite"].de-enter{animation:deInviteEnvelope var(--de-dur,750ms) ease forwards}',
      '@keyframes deCoverEnvelope{to{opacity:0;transform:translateY(-18px) scale(.98)}}',
      '@keyframes deCoverFade{to{opacity:0}}',
      '@keyframes deCoverSlideUp{to{opacity:0;transform:translateY(-42%)}}',
      '@keyframes deInviteEnvelope{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}',
      '@keyframes deInviteFade{from{opacity:0}to{opacity:1}}',
      '@keyframes deInviteSlideUp{from{opacity:0;transform:translateY(36%)}to{opacity:1;transform:none}}',
      'body.de-scenes-open{overflow:auto}',
      '[data-de-block-id].de-selected{outline:2px solid var(--de-accent, #C5A059);outline-offset:4px;border-radius:4px;box-shadow:0 0 0 6px color-mix(in srgb,var(--de-accent,#C5A059) 18%,transparent)}',
      '.de-editor-mode [data-de-block-id]{cursor:grab;transition:outline-color .12s ease}',
      '.de-editor-mode [data-de-block-id].de-hover:not(.de-selected){outline:2px dashed rgba(232,200,114,.9);outline-offset:3px;border-radius:4px}',
      '.de-editor-mode [data-de-block-id].de-dragging{opacity:.42!important;cursor:grabbing!important}',
      '.de-editor-mode.de-is-dragging,.de-editor-mode.de-is-dragging *{user-select:none!important;-webkit-user-select:none!important;cursor:grabbing!important}',
      '.de-editor-mode [data-de-block-id].de-drop-into{outline:2px dashed var(--de-accent,#C5A059)!important;outline-offset:4px;background:color-mix(in srgb,var(--de-accent,#C5A059) 14%,transparent)}',
      '#de-drop-indicator{position:fixed;height:3px;border-radius:999px;background:var(--de-accent,#C5A059);box-shadow:0 0 0 2px rgba(255,255,255,.92),0 2px 8px rgba(0,0,0,.35);pointer-events:none;z-index:2147483646;display:none}',
      '#de-drop-indicator::before,#de-drop-indicator::after{content:"";position:absolute;top:50%;width:9px;height:9px;border-radius:999px;background:var(--de-accent,#C5A059);border:2px solid #fff;transform:translateY(-50%)}',
      '#de-drop-indicator::before{left:-4px}',
      '#de-drop-indicator::after{right:-4px}',
      '#de-edit-toolbar{position:fixed;z-index:2147483647;display:none;align-items:center;gap:2px;padding:2px 4px;border-radius:999px;background:rgba(18,18,22,.92);color:#fff;box-shadow:0 4px 14px rgba(0,0,0,.38);border:1px solid rgba(255,255,255,.18);font-family:system-ui,-apple-system,sans-serif;font-size:11px;line-height:1}',
      '#de-edit-toolbar button,#de-edit-toolbar span[data-de-tb="drag"]{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border:0;border-radius:999px;background:transparent;color:#fff;cursor:pointer;padding:0;font-size:12px;font-weight:700}',
      '#de-edit-toolbar span[data-de-tb="drag"]{cursor:grab;opacity:.85}',
      '#de-edit-toolbar button:hover,#de-edit-toolbar span[data-de-tb="drag"]:hover{background:rgba(255,255,255,.16)}',
      ${JSON.stringify(INVITE_AUDIO_PLAYER_CSS)},
      ${JSON.stringify(INVITE_BLOCK_KIT_CSS)}
    ].join('');
    document.head.appendChild(st);
  }

  function tick(el){
    var target = el.getAttribute('data-de-target') || '';
    var label = el.getAttribute('data-de-label') || 'Faltan';
    var units = el.getAttribute('data-de-variant') === 'units';
    var end = target ? Date.parse(target) : NaN;
    if(!units && !target){ el.textContent = label + ' —'; return; }
    function paint(){
      var ms = (end && !isNaN(end)) ? (end - Date.now()) : 0;
      if(units){
        if(!end || isNaN(end)){
          el.querySelectorAll('[data-de-unit]').forEach(function(n){ n.textContent = '—'; });
          return;
        }
        if(ms <= 0){
          el.querySelectorAll('[data-de-unit]').forEach(function(n){ n.textContent = '0'; });
          return;
        }
        var s = Math.floor(ms/1000);
        var d = Math.floor(s/86400); s -= d*86400;
        var h = Math.floor(s/3600); s -= h*3600;
        var m = Math.floor(s/60); s -= m*60;
        var map = { days: d, hours: h, minutes: m, seconds: s };
        Object.keys(map).forEach(function(k){
          var node = el.querySelector('[data-de-unit="'+k+'"]');
          if(node) node.textContent = String(map[k]);
        });
        requestAnimationFrame(function(){ setTimeout(paint, 250); });
        return;
      }
      if(!end || isNaN(end)){ el.textContent = label + ' —'; return; }
      if(ms <= 0){ el.textContent = '¡Es hoy!'; return; }
      var s2 = Math.floor(ms/1000);
      var d2 = Math.floor(s2/86400); s2 -= d2*86400;
      var h2 = Math.floor(s2/3600); s2 -= h2*3600;
      var m2 = Math.floor(s2/60); s2 -= m2*60;
      el.textContent = label + ': ' + d2 + 'd ' + h2 + 'h ' + m2 + 'm ' + s2 + 's';
      requestAnimationFrame(function(){ setTimeout(paint, 250); });
    }
    paint();
  }

  function fxConfig(){
    var invite = window.__DE_INVITE__ || null;
    if(invite && invite.effects) return invite.effects;
    try {
      if(window.CONFIG && window.CONFIG.effects) return window.CONFIG.effects;
    } catch (e0) {}
    return null;
  }

  /** True when Visual Effects panel owns particles (skip Nairi HTML gold confetti). */
  function fxManaged(){
    return Boolean(fxConfig() && fxConfig().particles);
  }

  /**
   * Kill embedded Nairi / template particle canvases and legacy confetti blocks
   * so only CONFIG.effects (our engine) paints.
   */
  function suppressLegacyFx(){
    if(!fxManaged()) return;
    document.documentElement.setAttribute('data-de-fx-managed', '1');
    document.querySelectorAll('[data-de-block="confetti"]').forEach(function(el){
      el.setAttribute('data-de-enabled', 'false');
      el.setAttribute('data-de-running', '1');
      el.style.display = 'none';
    });
    document.querySelectorAll('canvas').forEach(function(cv){
      if(cv.getAttribute('data-de-fx')) return;
      var st = window.getComputedStyle(cv);
      var fixed = st.position === 'fixed' || st.position === 'absolute';
      var big = (cv.width > 120 && cv.height > 120) || (cv.clientWidth > 120 && cv.clientHeight > 120);
      if(fixed || big || st.pointerEvents === 'none'){
        try { cv.remove(); } catch (eRm) {}
      }
    });
    document.querySelectorAll(
      '#particles, #particle-canvas, #bgCanvas, #confetti, #confetti-canvas, .particles, .particle-layer, .sparkles, [data-particles], [data-confetti]'
    ).forEach(function(el){
      if(el.getAttribute && el.getAttribute('data-de-fx')) return;
      try { el.remove(); } catch (eRm2) {}
    });
  }

  if(!window.__DE_FX_MO__){
    window.__DE_FX_MO__ = new MutationObserver(function(muts){
      if(document.documentElement.getAttribute('data-de-fx-managed') !== '1') return;
      muts.forEach(function(m){
        m.addedNodes.forEach(function(n){
          if(!n || n.nodeType !== 1) return;
          if(n.nodeName === 'CANVAS' && !n.getAttribute('data-de-fx')){
            try { n.remove(); } catch (eMo) {}
            return;
          }
          if(n.querySelectorAll){
            n.querySelectorAll('canvas:not([data-de-fx])').forEach(function(cv){
              try { cv.remove(); } catch (eMo2) {}
            });
          }
        });
      });
    });
    try {
      window.__DE_FX_MO__.observe(document.documentElement, { childList: true, subtree: true });
    } catch (eObs) {}
  }

  /** Element that actually scrolls the invite (often an inner panel, not window). */
  function findFxScrollRoot(){
    var preferred = document.querySelector(
      '[data-de-scene="invite"], [data-de-block="scenes"], main, #app, .invite, .page, .content'
    );
    if(preferred){
      var pSt = window.getComputedStyle(preferred);
      if((pSt.overflowY === 'auto' || pSt.overflowY === 'scroll' || pSt.overflowY === 'overlay')
        && preferred.scrollHeight > preferred.clientHeight + 24){
        return preferred;
      }
    }
    var best = null;
    var bestScore = 0;
    var nodes = document.body ? document.body.querySelectorAll('*') : [];
    for(var i=0;i<nodes.length;i++){
      var el = nodes[i];
      if(el.getAttribute && el.getAttribute('data-de-fx')) continue;
      var st = window.getComputedStyle(el);
      var oy = st.overflowY;
      if(oy !== 'auto' && oy !== 'scroll' && oy !== 'overlay') continue;
      if(el.scrollHeight <= el.clientHeight + 24) continue;
      var score = el.scrollHeight * Math.max(el.clientWidth, 1);
      if(score > bestScore){ bestScore = score; best = el; }
    }
    if(best) return best;
    return document.scrollingElement || document.documentElement || document.body;
  }

  function spawnParticleLayer(opts){
    var cfg = opts || {};
    if(cfg.enabled === false) return null;
    var attach = cfg.attach === 'viewport' ? 'viewport' : 'document';
    var baseCount = Math.max(8, Math.min(200, cfg.count || 60));
    var speed = cfg.speed || 1;
    var sizeMul = cfg.size || 1;
    var opacity = cfg.opacity != null ? cfg.opacity : 0.9;
    var drift = cfg.drift != null ? cfg.drift : 1;
    var shape = cfg.shape || 'rect';
    var colors = (cfg.colors && cfg.colors.length) ? cfg.colors : ['#E8C872','#f43f5e','#22d3ee','#a78bfa'];
    var emojis = (cfg.emojis && cfg.emojis.length) ? cfg.emojis : ['✨'];
    var maxFrames = cfg.ambient ? 0 : (cfg.burstFrames || 240);
    var z = cfg.ambient ? '8' : '50';
    var canvas = document.createElement('canvas');
    canvas.setAttribute('data-de-fx', cfg.ambient ? 'ambient' : 'burst');
    canvas.setAttribute('data-de-fx-attach', attach);
    document.body.appendChild(canvas);
    var ctx = canvas.getContext('2d');
    var scrollRoot = document.scrollingElement || document.documentElement;
    var worldW = innerWidth;
    var worldH = innerHeight;
    var alive = true;

    function refreshScrollRoot(){
      if(attach !== 'document'){
        scrollRoot = document.scrollingElement || document.documentElement;
        return;
      }
      scrollRoot = findFxScrollRoot();
    }

    function measureWorld(){
      if(attach === 'viewport'){
        worldW = innerWidth;
        worldH = innerHeight;
        return;
      }
      refreshScrollRoot();
      var de = document.documentElement;
      var b = document.body;
      var root = scrollRoot || de;
      worldW = Math.max(root.clientWidth || 0, root.scrollWidth || 0, de.clientWidth || 0, innerWidth || 0, 1);
      worldH = Math.max(
        root.scrollHeight || 0,
        root === b || root === de ? Math.max(b.scrollHeight || 0, de.scrollHeight || 0) : 0,
        b.scrollHeight || 0,
        de.scrollHeight || 0,
        innerHeight || 0,
        1
      );
    }

    function scrollOffset(){
      if(attach !== 'document') return { x: 0, y: 0 };
      var root = scrollRoot;
      if(root && root !== document.documentElement && root !== document.body){
        return { x: root.scrollLeft || 0, y: root.scrollTop || 0 };
      }
      return {
        x: window.scrollX || document.documentElement.scrollLeft || 0,
        y: window.scrollY || document.documentElement.scrollTop || 0
      };
    }

    function resize(){
      measureWorld();
      canvas.width = innerWidth;
      canvas.height = innerHeight;
      /* Always paint on a fixed viewport canvas; document mode offsets by scroll. */
      canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:' + z + ';opacity:' + opacity;
    }
    resize();
    addEventListener('resize', resize);
    var syncTimer = setInterval(function(){
      if(!alive) return;
      var prevH = worldH;
      measureWorld();
      if(Math.abs(worldH - prevH) > 24){
        /* Keep density when page grows after cover opens. */
      }
    }, 600);

    var pages = attach === 'document' ? Math.max(1, Math.ceil(worldH / Math.max(innerHeight, 1))) : 1;
    var count = Math.max(8, Math.min(240, Math.round(baseCount * Math.min(pages, 4))));
    var parts = [];
    for(var i=0;i<count;i++){
      var kind = 'foil';
      if(shape === 'gold'){
        var roll = i % 7;
        if(roll === 0 || roll === 3) kind = 'star';
        else if(roll === 5) kind = 'glow';
        else kind = 'foil';
      }
      parts.push({
        x: Math.random()*worldW,
        y: cfg.ambient ? Math.random()*worldH : (scrollOffset().y - Math.random()*innerHeight),
        r: (2+Math.random()*5)*sizeMul,
        c: colors[i%colors.length],
        e: emojis[i%emojis.length],
        v: (0.6+Math.random()*2.4)*speed * (kind === 'glow' ? 0.45 : 1),
        a: Math.random()*Math.PI*2,
        rot: Math.random()*Math.PI,
        kind: kind,
        tw: Math.random()*Math.PI*2
      });
    }
    var frames = 0;
    function drawGoldStar(ctx2, s){
      ctx2.beginPath();
      ctx2.moveTo(0, -s);
      ctx2.quadraticCurveTo(s*0.12, -s*0.12, s, 0);
      ctx2.quadraticCurveTo(s*0.12, s*0.12, 0, s);
      ctx2.quadraticCurveTo(-s*0.12, s*0.12, -s, 0);
      ctx2.quadraticCurveTo(-s*0.12, -s*0.12, 0, -s);
      ctx2.closePath();
      ctx2.fill();
    }
    function paintOne(p){
      if(shape === 'emoji'){
        ctx.globalAlpha = opacity;
        ctx.font = Math.max(10, p.r*3) + 'px serif';
        ctx.textAlign = 'center';
        ctx.fillText(p.e, p.x, p.y);
      } else if(shape === 'circle'){
        ctx.globalAlpha = opacity;
        ctx.fillStyle = p.c;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r*0.7, 0, Math.PI*2);
        ctx.fill();
      } else if(shape === 'gold'){
        ctx.save();
        ctx.translate(p.x, p.y);
        if(p.kind === 'glow'){
          var gr = p.r * (2.8 + Math.sin(p.tw)*0.4);
          var grad = ctx.createRadialGradient(0, 0, 0, 0, 0, gr);
          grad.addColorStop(0, p.c);
          grad.addColorStop(0.35, p.c);
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = opacity * (0.22 + Math.sin(p.tw)*0.08);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, gr, 0, Math.PI*2);
          ctx.fill();
        } else if(p.kind === 'star'){
          var ss = p.r * (1.1 + Math.sin(p.tw)*0.25);
          ctx.rotate(p.rot);
          ctx.globalAlpha = opacity * (0.75 + Math.sin(p.tw)*0.2);
          ctx.shadowBlur = 14;
          ctx.shadowColor = p.c;
          ctx.fillStyle = p.c;
          drawGoldStar(ctx, ss);
          ctx.shadowBlur = 0;
          ctx.globalAlpha = opacity;
          ctx.fillStyle = '#ffffff';
          drawGoldStar(ctx, ss * 0.35);
        } else {
          ctx.rotate(p.rot);
          ctx.globalAlpha = opacity;
          ctx.shadowBlur = 10;
          ctx.shadowColor = p.c;
          ctx.fillStyle = p.c;
          ctx.fillRect(-p.r*0.32, -p.r*1.35, p.r*0.64, p.r*2.7);
          ctx.shadowBlur = 0;
          ctx.globalAlpha = opacity * 0.55;
          ctx.fillStyle = '#fff8e7';
          ctx.fillRect(-p.r*0.12, -p.r*1.35, p.r*0.18, p.r*2.7);
        }
        ctx.restore();
      } else {
        ctx.globalAlpha = opacity;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.r*0.5, -p.r, p.r, p.r*1.7);
        ctx.restore();
      }
    }
    function frame(){
      if(!alive || !ctx) return;
      measureWorld();
      var sc = scrollOffset();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      /* Document space → screen: subtract scroll so particles ride the page. */
      if(attach === 'document') ctx.setTransform(1, 0, 0, 1, -sc.x, -sc.y);
      var floor = attach === 'document' ? worldH + 40 : canvas.height + 20;
      var viewTop = attach === 'document' ? sc.y - 40 : -40;
      var viewBot = attach === 'document' ? sc.y + canvas.height + 40 : canvas.height + 40;
      for(var i=0;i<parts.length;i++){
        var p = parts[i];
        p.y += p.v;
        p.x += Math.sin(p.a)*0.9*drift;
        p.a += 0.02;
        p.rot += 0.03;
        p.tw += 0.08;
        if(p.y > floor){
          if(!cfg.ambient && maxFrames > 0) continue;
          /* Content mode: restart at top of page so flake falls the full height. */
          p.y = -20;
          p.x = Math.random()*worldW;
        }
        if(p.y < viewTop - 80 || p.y > viewBot + 80) continue;
        paintOne(p);
      }
      frames += 1;
      if(maxFrames > 0 && frames >= maxFrames){
        alive = false;
        clearInterval(syncTimer);
        removeEventListener('resize', resize);
        try { canvas.remove(); } catch (eRm) {}
        return;
      }
      requestAnimationFrame(frame);
    }
    frame();
    return {
      stop: function(){
        alive = false;
        clearInterval(syncTimer);
        removeEventListener('resize', resize);
        try { canvas.remove(); } catch (e1) {}
      }
    };
  }

  var __deFxAmbient = null;

  function applyAmbientFx(){
    var fx = fxConfig();
    if(__deFxAmbient){ __deFxAmbient.stop(); __deFxAmbient = null; }
    if(!fx || !fx.particles || fx.particles.enabled === false || !fx.particles.ambient) return;
    __deFxAmbient = spawnParticleLayer({
      enabled: true,
      ambient: true,
      attach: fx.particles.attach,
      count: fx.particles.count,
      speed: fx.particles.speed,
      size: fx.particles.size,
      opacity: fx.particles.opacity,
      drift: fx.particles.drift,
      shape: fx.particles.shape,
      colors: fx.particles.colors,
      emojis: fx.particles.emojis
    });
  }

  function runConfetti(el){
    var fx = fxConfig();
    if(fx && fx.particles){
      if(fx.particles.enabled === false) return;
      if(fx.particles.burstOnOpen === false && el && el.getAttribute('data-de-force') !== '1') return;
      spawnParticleLayer({
        enabled: true,
        ambient: false,
        attach: fx.particles.attach,
        count: fx.particles.count,
        speed: fx.particles.speed,
        size: fx.particles.size,
        opacity: fx.particles.opacity,
        drift: fx.particles.drift,
        burstFrames: fx.particles.burstFrames || 240,
        shape: fx.particles.shape,
        colors: fx.particles.colors,
        emojis: fx.particles.emojis
      });
      return;
    }
    if(!el || el.getAttribute('data-de-enabled') === 'false') return;
    if(el.getAttribute('data-de-running') === '1') return;
    el.setAttribute('data-de-running','1');
    var colors = (el.getAttribute('data-de-colors') || '#f43f5e,#22d3ee,#a78bfa,#E8C872').split(',');
    spawnParticleLayer({
      enabled: true,
      ambient: false,
      attach: 'document',
      count: 80,
      speed: 1,
      size: 1,
      opacity: 0.95,
      drift: 1,
      burstFrames: 240,
      shape: 'rect',
      colors: colors.map(function(c){ return c.trim(); })
    });
  }

  function applyCursorFx(){
    var fx = fxConfig();
    var prev = document.getElementById('de-fx-cursor');
    if(prev) prev.remove();
    document.querySelectorAll('[data-de-fx-trail]').forEach(function(n){ n.remove(); });
    if(!fx || !fx.cursor || !fx.cursor.enabled || fx.cursor.style === 'default'){
      document.documentElement.style.cursor = '';
      document.body.style.cursor = '';
      return;
    }
    var c = fx.cursor;
    if(c.hideNative){
      document.documentElement.style.cursor = 'none';
      document.body.style.cursor = 'none';
    }
    var tip = document.createElement('div');
    tip.id = 'de-fx-cursor';
    tip.style.cssText = 'position:fixed;left:0;top:0;width:'+c.size+'px;height:'+c.size+'px;pointer-events:none;z-index:9999;transform:translate(-50%,-50%);display:grid;place-items:center;font-size:'+Math.round(c.size*0.85)+'px;line-height:1;color:'+(c.color||'#E8C872')+';';
    if(c.style === 'emoji') tip.textContent = c.emoji || '✨';
    else if(c.style === 'image' && c.imageUrl){
      tip.style.backgroundImage = 'url("'+String(c.imageUrl).replace(/"/g,'')+'")';
      tip.style.backgroundSize = 'contain';
      tip.style.backgroundRepeat = 'no-repeat';
      tip.style.backgroundPosition = 'center';
    } else if(c.style === 'dot'){
      tip.style.borderRadius = '50%';
      tip.style.background = c.color || '#E8C872';
      tip.style.width = tip.style.height = Math.max(8, c.size*0.45)+'px';
    } else if(c.style === 'ring'){
      tip.style.borderRadius = '50%';
      tip.style.border = '2px solid '+(c.color||'#E8C872');
      tip.style.background = 'transparent';
    } else if(c.style === 'sparkle'){
      tip.textContent = '✦';
      tip.style.color = c.color || '#E8C872';
    }
    document.body.appendChild(tip);
    var trails = [];
    var trailN = c.trail ? Math.max(2, Math.min(24, c.trailLength || 8)) : 0;
    for(var t=0;t<trailN;t++){
      var d = document.createElement('div');
      d.setAttribute('data-de-fx-trail','1');
      d.style.cssText = tip.style.cssText + 'opacity:'+(0.15+0.5*(1-t/trailN))+';z-index:9998;';
      if(c.style === 'emoji' || c.style === 'sparkle') d.textContent = tip.textContent;
      document.body.appendChild(d);
      trails.push({ el: d, x: 0, y: 0 });
    }
    var mx = innerWidth/2, my = innerHeight/2;
    function onMove(ev){
      mx = ev.clientX; my = ev.clientY;
      tip.style.left = mx+'px'; tip.style.top = my+'px';
    }
    addEventListener('pointermove', onMove, { passive: true });
    function tickTrail(){
      var px = mx, py = my;
      for(var i=0;i<trails.length;i++){
        var tr = trails[i];
        tr.x += (px - tr.x) * 0.28;
        tr.y += (py - tr.y) * 0.28;
        tr.el.style.left = tr.x+'px';
        tr.el.style.top = tr.y+'px';
        px = tr.x; py = tr.y;
      }
      if(document.getElementById('de-fx-cursor')) requestAnimationFrame(tickTrail);
    }
    if(trails.length) requestAnimationFrame(tickTrail);
  }

  function applyVisualEffects(opts){
    suppressLegacyFx();
    applyAmbientFx();
    applyCursorFx();
    if(opts && opts.burst) runConfetti(null);
  }

  function confetti(el){
    /* When Visual Effects owns particles, ignore legacy HTML confetti blocks. */
    if(fxManaged()) return;
    /* Standalone block: start immediately (party page). Inside closed cover, prefer on-open. */
    var scenes = el.closest('[data-de-block="scenes"]');
    if(scenes && !scenes.classList.contains('is-open')) return;
    runConfetti(el);
  }

  function waUrl(phone, msg){
    var digits = String(phone||'').replace(/\\D/g,'');
    if(!digits) return '#';
    return 'https://wa.me/' + digits + '?text=' + encodeURIComponent(msg || '');
  }

  function postEdit(kind, el, extra){
    var r = el.getBoundingClientRect();
    if(!window.top) return;
    window.top.postMessage({
      type: 'de-block-edit',
      kind: kind,
      path: extra && extra.path || null,
      label: extra && extra.label || kind,
      rect: { top: r.top, left: r.left, width: r.width, height: r.height, bottom: r.bottom, right: r.right }
    }, '*');
  }

  function paintEditHover(el){
    el.addEventListener('mouseenter', function(){
      el.style.outline = '2px dashed rgba(232,200,114,.9)';
      el.style.outlineOffset = '3px';
      el.style.cursor = 'pointer';
    });
    el.addEventListener('mouseleave', function(){
      el.style.outline = '';
      el.style.outlineOffset = '';
    });
  }

  function bindEdit(el, kind, extra){
    if(!el || el.getAttribute('data-de-edit-wired') === '1') return;
    el.setAttribute('data-de-edit-wired', '1');
    paintEditHover(el);
    el.addEventListener('click', function(ev){
      var live = window.__DE_RSVP__;
      if(!(live && live.editorPreview)) return;
      ev.preventDefault();
      ev.stopPropagation();
      postEdit(kind, el, extra || {});
    }, true);
  }

  var STYLE_KIND_SELECTORS = {
    confirm: '#confirmBtn, [data-de-block="rsvp"]',
    location: '#mapsBtn, [data-de-block="location"]',
    countdown: '#countdown, [data-de-block="countdown"]',
    gallery: '.gallery-wrap, [data-de-block="gallery"]',
    schedule: '#scheduleList, [data-de-block="schedule"]',
    padrinos: '#padrinosList, [data-de-block="padrinos"]',
    dress: '[data-de-block="dress"], [data-bind="dressCode"]',
    gift: '[data-de-block="gift"], [data-bind="giftNote"]',
    player: '.player, [data-de-block="player"]',
    hero: '[data-de-block="hero"]',
    date: '[data-de-block="date"]'
  };

  function applyStyleProps(el, css){
    if(!el || !css) return;
    if(css.color){
      el.style.color = css.color;
      // Subtree tokens — children that use var(--de-accent) / player kit pick Diseño color.
      el.style.setProperty('--de-kit-fg', css.color);
      el.style.setProperty('--de-kit-accent', css.color);
      el.style.setProperty('--de-accent', css.color);
      el.style.setProperty('--de-player-fg', css.color);
      el.style.setProperty('--de-player-accent', css.color);
    }
    if(css.background){
      el.style.background = css.background;
      el.style.setProperty('--de-kit-bg', css.background);
      el.style.setProperty('--de-player-bg', css.background);
    }
    if(css.fontSize) el.style.fontSize = css.fontSize;
    if(css.fontWeight) el.style.fontWeight = css.fontWeight;
    if(css.fontFamily) el.style.fontFamily = css.fontFamily;
    if(css.fontStyle) el.style.fontStyle = css.fontStyle;
    if(css.textDecoration) el.style.textDecoration = css.textDecoration;
    if(css.borderRadius){
      el.style.borderRadius = css.borderRadius;
      el.style.setProperty('--de-player-radius', css.borderRadius);
    }
    if(css.padding) el.style.padding = css.padding;
    if(css.margin) el.style.margin = css.margin;
    if(css.letterSpacing) el.style.letterSpacing = css.letterSpacing;
    if(css.textAlign) el.style.textAlign = css.textAlign;
    if(css.border) el.style.border = css.border;
    if(css.boxShadow) el.style.boxShadow = css.boxShadow;
    if(css.width) el.style.width = css.width;
    if(css.maxWidth) el.style.maxWidth = css.maxWidth;
    if(css.height) el.style.height = css.height;
  }

  function resolveMediaSrc(raw){
    var u = String(raw || '').trim();
    if(!u) return '';
    if(/^(https?:|data:|blob:)/i.test(u)) return u;
    try {
      var base = window.__DE_INVITE__ && window.__DE_INVITE__.mediaOrigin;
      if(base) return new URL(u, base).href;
    } catch (e0) {}
    try { return new URL(u, location.href).href; } catch (e1) { return u; }
  }

  function applyPlayerTheme(theme){
    if(!theme) return;
    var roots = document.querySelectorAll('.player, [data-de-block="player"]');
    roots.forEach(function(root){
      if(theme.background) root.style.setProperty('--de-player-bg', theme.background);
      if(theme.foreground) root.style.setProperty('--de-player-fg', theme.foreground);
      if(theme.accent) root.style.setProperty('--de-player-accent', theme.accent);
      if(theme.radius) root.style.setProperty('--de-player-radius', theme.radius);
    });
  }

  /** Playlist / autoplay / loop / theme from __DE_INVITE__ (fallback CONFIG.audio). */
  function applyInviteAudio(){
    var invite = window.__DE_INVITE__ || null;
    var a = invite && invite.audio;
    try {
      if((!a || !(a.tracks && a.tracks.length)) && window.CONFIG && window.CONFIG.audio){
        a = window.CONFIG.audio;
      }
    } catch (eCfg) {}
    if(!a) return;
    applyPlayerTheme(a.theme);

    var el = document.getElementById('audioEl');
    if(!el) return;

    var tracks = (a.tracks || []).filter(function(t){ return t && t.url; });
    if(!tracks.length) return;

    var sig = tracks.map(function(t){ return String(t.url); }).join('\\0') + '|' + (a.loop ? '1' : '0');
    var root =
      el.closest('.player, .de-player, [data-de-block="player"]') ||
      document.querySelector('[data-de-block="player"], .de-player, .player');
    var multi = tracks.length > 1;
    if(root){
      root.classList.add('player', 'de-player');
      root.setAttribute('data-de-block', 'player');
      if(multi) root.classList.add('has-playlist');
      else root.classList.remove('has-playlist');
      ensureSkipButtons(root, multi);
    }

    function ensureSkipButtons(playerRoot, isMulti){
      var controls = playerRoot.querySelector('.player-controls');
      if(!controls){
        var playProbe = document.getElementById('btnPlay') || playerRoot.querySelector('.play-btn');
        controls = playProbe ? playProbe.parentElement : null;
      }
      if(!controls) return;
      if(!controls.classList.contains('player-controls')) controls.classList.add('player-controls');
      function ensureBtn(id, cls, aria, html, beforePlay){
        var btn = document.getElementById(id);
        if(!btn){
          btn = document.createElement('button');
          btn.type = 'button';
          btn.id = id;
          btn.innerHTML = html;
          var play = document.getElementById('btnPlay') || controls.querySelector('.play-btn');
          if(beforePlay && play) controls.insertBefore(btn, play);
          else controls.appendChild(btn);
        }
        btn.classList.add(cls);
        btn.setAttribute('aria-label', aria);
        // Beat template CSS that may hide unknown controls.
        btn.style.display = isMulti ? 'grid' : 'none';
        return btn;
      }
      ensureBtn(
        'btnPrev',
        'btn-skip',
        'Anterior',
        '<svg viewBox="0 0 24 24"><path d="M6 6h2v12H6zm3.5 6 8.5 6V6z"/></svg>',
        true
      );
      ensureBtn(
        'btnNext',
        'btn-skip',
        'Siguiente',
        '<svg viewBox="0 0 24 24"><path d="M16 6h2v12h-2zM6 18l8.5-6L6 6v12z"/></svg>',
        false
      );
      var meta = document.getElementById('trackMeta');
      if(!meta){
        meta = document.createElement('p');
        meta.id = 'trackMeta';
        meta.className = 'player-track-meta';
        controls.insertAdjacentElement('afterend', meta);
      } else {
        meta.classList.add('player-track-meta');
      }
      if(isMulti) meta.removeAttribute('hidden');
      else meta.setAttribute('hidden', '');
      meta.style.display = isMulti ? 'block' : 'none';
    }

    // Same playlist already wired — only chrome/theme above needed.
    if(el.getAttribute('data-de-audio-wired') === '1' && el.getAttribute('data-de-audio-sig') === sig){
      return;
    }

    // Track list changed: drop old listeners by replacing the <audio> node.
    if(el.getAttribute('data-de-audio-wired') === '1'){
      var fresh = el.cloneNode(false);
      if(el.parentNode) el.parentNode.replaceChild(fresh, el);
      el = fresh;
      el.id = 'audioEl';
    }
    el.setAttribute('data-de-audio-wired', '1');
    el.setAttribute('data-de-audio-sig', sig);

    var idx = 0;
    function paintMeta(){
      var meta = document.getElementById('trackMeta');
      if(!meta) return;
      if(!multi){
        meta.setAttribute('hidden', '');
        meta.style.display = 'none';
        return;
      }
      var title = (tracks[idx] && tracks[idx].title) ? tracks[idx].title : ('Canción ' + (idx + 1));
      meta.removeAttribute('hidden');
      meta.style.display = 'block';
      meta.textContent = title + ' · ' + (idx + 1) + '/' + tracks.length;
    }
    function load(i){
      idx = ((i % tracks.length) + tracks.length) % tracks.length;
      var src = resolveMediaSrc(tracks[idx].url);
      // Must set before src: Web Audio / blob iframe need CORS on /media
      if(/^https?:/i.test(src)) el.setAttribute('crossorigin', 'anonymous');
      else el.removeAttribute('crossorigin');
      el.setAttribute('src', src);
      try { el.load(); } catch (e0) {}
      try {
        if(window.CONFIG) window.CONFIG.hasEmbeddedAudio = true;
      } catch (e1) {}
      var miss = document.getElementById('audioMissing');
      if(miss) miss.hidden = true;
      paintMeta();
    }
    function skip(delta){
      if(!multi) return;
      var next = idx + delta;
      if(next >= tracks.length) next = a.loop ? 0 : tracks.length - 1;
      if(next < 0) next = a.loop ? tracks.length - 1 : 0;
      load(next);
      var p = el.play();
      if(p && p.catch) p.catch(function(){});
    }
    function fmtTime(sec){
      if(!isFinite(sec) || sec < 0) return '0:00';
      var s = Math.floor(sec);
      var m = Math.floor(s / 60);
      var r = s % 60;
      return m + ':' + (r < 10 ? '0' : '') + r;
    }
    function setPlayingUi(playing){
      var playBtn = document.getElementById('btnPlay');
      if(playBtn){
        if(playing) playBtn.classList.add('is-playing');
        else playBtn.classList.remove('is-playing');
      }
      var eqRoot =
        (root && root.querySelector('.eq')) ||
        document.querySelector('[data-de-block="player"] .eq, .de-player .eq, .player .eq');
      if(eqRoot){
        if(playing) eqRoot.classList.add('is-playing');
        else eqRoot.classList.remove('is-playing');
      }
    }
    load(0);

    var loopOne = !!a.loop && tracks.length === 1;
    if(loopOne) el.setAttribute('loop', '');
    else el.removeAttribute('loop');

    // Always rebind controls to current <audio> (node may have been replaced).
    var playBtn = document.getElementById('btnPlay');
    var stopBtn = document.getElementById('btnStop');
    var seek = document.getElementById('seek');
    var bar = document.getElementById('audioBar');
    var timeCur = document.getElementById('timeCurrent');
    var timeDur = document.getElementById('timeDuration');
    if(playBtn){
      playBtn.onclick = function(ev){
        ev.preventDefault();
        ev.stopPropagation();
        window.__DE_AUDIO_AUTOPLAY__ = true;
        if(el.paused){
          var pPlay = el.play();
          if(pPlay && pPlay.catch) pPlay.catch(function(){});
        } else {
          el.pause();
        }
      };
    }
    if(stopBtn){
      stopBtn.onclick = function(ev){
        ev.preventDefault();
        ev.stopPropagation();
        el.pause();
        try { el.currentTime = 0; } catch (eStop) {}
        setPlayingUi(false);
      };
    }
    el.addEventListener('play', function(){ setPlayingUi(true); });
    el.addEventListener('pause', function(){ setPlayingUi(false); });
    el.addEventListener('timeupdate', function(){
      var d = el.duration || 0;
      var c = el.currentTime || 0;
      if(bar && d > 0) bar.style.width = Math.min(100, (c / d) * 100) + '%';
      if(timeCur) timeCur.textContent = fmtTime(c);
      if(timeDur && d > 0) timeDur.textContent = fmtTime(d);
    });
    el.addEventListener('loadedmetadata', function(){
      if(timeDur) timeDur.textContent = fmtTime(el.duration || 0);
    });
    if(seek){
      seek.onclick = function(ev){
        ev.preventDefault();
        ev.stopPropagation();
        var rect = seek.getBoundingClientRect();
        if(!rect.width || !el.duration) return;
        var pct = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
        try { el.currentTime = pct * el.duration; } catch (eSeek) {}
      };
    }

    if(multi){
      el.addEventListener('ended', function(){
        var next = idx + 1;
        if(next >= tracks.length){
          if(!a.loop) return;
          next = 0;
        }
        load(next);
        var p = el.play();
        if(p && p.catch) p.catch(function(){});
      });
      var btnNext = document.getElementById('btnNext');
      var btnPrev = document.getElementById('btnPrev');
      if(btnNext){
        btnNext.setAttribute('data-de-skip-wired', '1');
        btnNext.onclick = function(ev){
          ev.preventDefault();
          ev.stopPropagation();
          skip(1);
        };
      }
      if(btnPrev){
        btnPrev.setAttribute('data-de-skip-wired', '1');
        btnPrev.onclick = function(ev){
          ev.preventDefault();
          ev.stopPropagation();
          skip(-1);
        };
      }
    }

    if(a.autoplay === false){
      window.__DE_AUDIO_AUTOPLAY__ = false;
      el.addEventListener('play', function(){
        if(window.__DE_AUDIO_AUTOPLAY__ === false){
          try {
            el.pause();
            el.currentTime = 0;
          } catch (e2) {}
          setPlayingUi(false);
        }
      });
    } else {
      window.__DE_AUDIO_AUTOPLAY__ = true;
    }
  }

  /** Apply CONFIG.styles / __DE_INVITE__ onto invite elements. Live edits prefer CONFIG. */
  function applyConfigStyles(){
    var invite = window.__DE_INVITE__ || null;
    var styles = null;
    try {
      if(window.CONFIG && window.CONFIG.styles) styles = window.CONFIG.styles;
    } catch (e) {}
    if(!styles) styles = (invite && invite.styles) || null;
    if(styles){
      Object.keys(styles).forEach(function(key){
        var css = styles[key];
        var sel = STYLE_KIND_SELECTORS[key];
        if(sel){
          document.querySelectorAll(sel).forEach(function(el){ applyStyleProps(el, css); });
          return;
        }
        document.querySelectorAll('[data-bind="' + key.replace(/"/g, '') + '"]').forEach(function(el){
          applyStyleProps(el, css);
        });
      });
    }
    try {
      var maps = document.getElementById('mapsBtn');
      var url = (invite && invite.mapsUrl) || null;
      try { if(!url && window.CONFIG) url = window.CONFIG.mapsUrl; } catch (e0) {}
      if(maps && url){
        maps.setAttribute('href', url);
        maps.setAttribute('target', '_blank');
        maps.setAttribute('rel', 'noopener noreferrer');
      }
    } catch (e2) {}
  }

  /** Innermost [data-de-block-id] under a DOM node (child inside container). */
  function deepestBlockEl(from){
    var node = from;
    if(node && node.nodeType === 3) node = node.parentElement;
    while(node && node !== document.documentElement){
      if(node.getAttribute && node.getAttribute('data-de-block-id')) return node;
      node = node.parentElement;
    }
    return null;
  }

  var __deSelectedId = null;
  var __deDrag = null;
  var __deSuppressClickUntil = 0;

  function ensureEditorOverlayNodes(){
    var line = document.getElementById('de-drop-indicator');
    if(!line && document.body){
      line = document.createElement('div');
      line.id = 'de-drop-indicator';
      document.body.appendChild(line);
    }
    var tb = document.getElementById('de-edit-toolbar');
    if(!tb && document.body){
      tb = document.createElement('div');
      tb.id = 'de-edit-toolbar';
      tb.setAttribute('aria-label', 'Acciones del bloque');
      tb.innerHTML =
        '<span data-de-tb="drag" title="Arrastrar para mover">⋮⋮</span>' +
        '<button type="button" data-de-tb="up" title="Subir bloque" aria-label="Subir bloque">↑</button>' +
        '<button type="button" data-de-tb="down" title="Bajar bloque" aria-label="Bajar bloque">↓</button>' +
        '<span style="width:1px;height:14px;background:rgba(255,255,255,.22);margin:0 2px"></span>' +
        '<button type="button" data-de-tb="scale-down" title="Hacer más chico" aria-label="Hacer más chico">A−</button>' +
        '<button type="button" data-de-tb="scale-up" title="Hacer más grande" aria-label="Hacer más grande">A+</button>' +
        '<span style="width:1px;height:14px;background:rgba(255,255,255,.22);margin:0 2px"></span>' +
        '<button type="button" data-de-tb="align-left" title="Alinear izquierda" aria-label="Alinear izquierda">◧</button>' +
        '<button type="button" data-de-tb="align-center" title="Centrar" aria-label="Centrar">◫</button>' +
        '<button type="button" data-de-tb="align-right" title="Alinear derecha" aria-label="Alinear derecha">◨</button>' +
        '<span style="width:1px;height:14px;background:rgba(255,255,255,.22);margin:0 2px"></span>' +
        '<label title="Color de texto" style="display:inline-flex;align-items:center;cursor:pointer;padding:0 2px"><span style="font-size:11px;font-weight:700;margin-right:2px">A</span><input type="color" data-de-tb-color="color" value="#111111" style="width:16px;height:16px;padding:0;border:0;background:transparent;cursor:pointer" /></label>' +
        '<label title="Color de fondo" style="display:inline-flex;align-items:center;cursor:pointer;padding:0 2px"><span style="font-size:10px;margin-right:2px">■</span><input type="color" data-de-tb-color="background" value="#ffffff" style="width:16px;height:16px;padding:0;border:0;background:transparent;cursor:pointer" /></label>' +
        '<span style="width:1px;height:14px;background:rgba(255,255,255,.22);margin:0 2px"></span>' +
        '<button type="button" data-de-tb="add-after" title="Agregar componente aquí" aria-label="Agregar componente">+</button>' +
        '<button type="button" data-de-tb="duplicate" title="Duplicar bloque" aria-label="Duplicar bloque">⧉</button>' +
        '<button type="button" data-de-tb="delete" title="Eliminar bloque" aria-label="Eliminar bloque">✕</button>';
      document.body.appendChild(tb);
    }
    var rh = document.getElementById('de-resize-handle');
    if(!rh && document.body){
      rh = document.createElement('div');
      rh.id = 'de-resize-handle';
      rh.title = 'Arrastrar para cambiar tamaño';
      rh.setAttribute('style', 'position:fixed;z-index:2147483645;width:12px;height:12px;border-radius:3px;background:#3b82f6;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.35);cursor:nwse-resize;display:none;touch-action:none;');
      document.body.appendChild(rh);
    }
    var rot = document.getElementById('de-rotate-handle');
    if(!rot && document.body){
      rot = document.createElement('div');
      rot.id = 'de-rotate-handle';
      rot.title = 'Arrastrar para rotar';
      rot.innerHTML = '↻';
      rot.setAttribute('style', 'position:fixed;z-index:2147483645;width:22px;height:22px;border-radius:999px;background:#fff;color:#111;border:1px solid rgba(0,0,0,.22);box-shadow:0 2px 6px rgba(0,0,0,.25);cursor:grab;display:none;align-items:center;justify-content:center;font-size:13px;line-height:1;user-select:none;touch-action:none;');
      document.body.appendChild(rot);
    }
    return { line: line, tb: tb, rh: rh, rot: rot };
  }

  function clearHover(){
    document.querySelectorAll('[data-de-block-id].de-hover').forEach(function(n){
      n.classList.remove('de-hover');
    });
  }

  function clearDropIndicators(){
    var line = document.getElementById('de-drop-indicator');
    if(line) line.style.display = 'none';
    document.querySelectorAll('[data-de-block-id].de-drop-into').forEach(function(n){
      n.classList.remove('de-drop-into');
    });
  }

  function positionEditToolbar(){
    var tb = document.getElementById('de-edit-toolbar');
    var rh = document.getElementById('de-resize-handle');
    var rot = document.getElementById('de-rotate-handle');
    if(!tb) return;
    if(!isEditorMode() || !__deSelectedId || (__deDrag && __deDrag.active)){
      tb.style.display = 'none';
      if(rh) rh.style.display = 'none';
      if(rot) rot.style.display = 'none';
      return;
    }
    var hit = document.querySelector('[data-de-block-id="' + String(__deSelectedId).replace(/"/g, '') + '"]');
    if(!hit || hit.closest('[hidden]') || hit.classList.contains('de-cover-bleed')){
      tb.style.display = 'none';
      if(rh) rh.style.display = 'none';
      if(rot) rot.style.display = 'none';
      return;
    }
    var r = hit.getBoundingClientRect();
    if(r.width <= 0 || r.height <= 0 || r.bottom < 0 || r.top > innerHeight){
      tb.style.display = 'none';
      if(rh) rh.style.display = 'none';
      if(rot) rot.style.display = 'none';
      return;
    }
    tb.style.display = 'inline-flex';
    var tbW = tb.offsetWidth || 260;
    var top = Math.max(6, Math.min(r.top - 32, innerHeight - 36));
    if(r.top < 36) top = Math.min(r.top + 4, innerHeight - 36);
    var left = Math.max(6, Math.min(r.left + (r.width - tbW) / 2, innerWidth - tbW - 6));
    tb.style.top = Math.round(top) + 'px';
    tb.style.left = Math.round(left) + 'px';
    if(rh){
      rh.style.display = 'block';
      rh.style.top = Math.round(Math.min(innerHeight - 14, Math.max(4, r.bottom - 6))) + 'px';
      rh.style.left = Math.round(Math.min(innerWidth - 14, Math.max(4, r.right - 6))) + 'px';
    }
    if(rot){
      rot.style.display = 'flex';
      rot.style.top = Math.round(Math.min(innerHeight - 26, Math.max(4, r.bottom + 8))) + 'px';
      rot.style.left = Math.round(Math.min(innerWidth - 26, Math.max(4, r.left + r.width / 2 - 11))) + 'px';
    }
  }

  function activeEditorSceneEl(){
    var scenes = document.querySelectorAll('[data-de-scene]');
    for(var i = 0; i < scenes.length; i++){
      var s = scenes[i];
      if(!s.hasAttribute('hidden') && s.getAttribute('aria-hidden') !== 'true') return s;
    }
    return document.body;
  }

  function computeDropTargetAt(scene, dragEl, clientX, clientY){
    var nodes = (scene || document.body).querySelectorAll('[data-de-block-id]');
    var containing = [];
    var nearest = null;
    var nearestDist = Infinity;

    for(var i = 0; i < nodes.length; i++){
      var cand = nodes[i];
      if(dragEl && (cand === dragEl || dragEl.contains(cand))) continue;
      if(cand.classList.contains('de-cover-bleed')) continue;
      if(cand.closest('[hidden]')) continue;
      var r = cand.getBoundingClientRect();
      if(r.width <= 0 || r.height <= 0) continue;

      if(clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom){
        containing.push({ el: cand, rect: r });
      }
      var dy = clientY < r.top ? r.top - clientY : (clientY > r.bottom ? clientY - r.bottom : 0);
      var dx = clientX < r.left ? r.left - clientX : (clientX > r.right ? clientX - r.right : 0);
      var dist = dy * 1000 + dx;
      if(dist < nearestDist){
        nearestDist = dist;
        nearest = { el: cand, rect: r };
      }
    }

    // Deepest element containing pointer (last in DOM order) wins so children inside containers are targeted.
    var pick = containing.length ? containing[containing.length - 1] : nearest;
    if(!pick) return null;

    var el = pick.el;
    var rect = pick.rect;
    var id = el.getAttribute('data-de-block-id');
    if(!id) return null;

    var isEmptyContainer = el.classList.contains('de-container') && !el.querySelector('[data-de-block-id]');
    if(isEmptyContainer && clientY >= rect.top + rect.height * 0.22 && clientY <= rect.bottom - rect.height * 0.22){
      return { blockId: id, el: el, rect: rect, position: 'inside' };
    }
    var pos = clientY < rect.top + rect.height / 2 ? 'before' : 'after';
    return { blockId: id, el: el, rect: rect, position: pos };
  }

  function computeDropTarget(dragEl, clientX, clientY){
    var scene = dragEl.closest('[data-de-scene]') || document.body;
    return computeDropTargetAt(scene, dragEl, clientX, clientY);
  }

  function paintDropTarget(target){
    clearDropIndicators();
    if(!target) return;
    if(target.position === 'inside'){
      target.el.classList.add('de-drop-into');
      return;
    }
    var line = ensureEditorOverlayNodes().line;
    if(!line) return;
    var y = target.position === 'before' ? target.rect.top - 2 : target.rect.bottom - 1;
    var left = Math.max(8, target.rect.left);
    var width = Math.max(40, Math.min(target.rect.width, innerWidth - left - 8));
    line.style.left = Math.round(left) + 'px';
    line.style.top = Math.round(Math.max(4, Math.min(y, innerHeight - 6))) + 'px';
    line.style.width = Math.round(width) + 'px';
    line.style.display = 'block';
  }

  function endDrag(commit){
    var d = __deDrag;
    __deDrag = null;
    document.documentElement.classList.remove('de-is-dragging');
    if(d && d.el) d.el.classList.remove('de-dragging');
    clearDropIndicators();
    if(d && d.active){
      __deSuppressClickUntil = Date.now() + 180;
      if(commit && d.target && d.target.blockId && d.target.blockId !== d.blockId && window.top){
        window.top.postMessage({
          type: 'de-block-drop',
          blockId: d.blockId,
          targetBlockId: d.target.blockId,
          position: d.target.position
        }, '*');
      }
    }
    positionEditToolbar();
  }

  function installEditorDelegation(){
    if(window.__DE_EDITOR_DELEGATED__) return;
    window.__DE_EDITOR_DELEGATED__ = true;

    document.addEventListener('dragstart', function(ev){
      if(isEditorMode()) ev.preventDefault();
    }, true);

    var __deResize = null;
    var __deRotate = null;

    document.addEventListener('input', function(ev){
      if(!isEditorMode()) return;
      var t = ev.target;
      if(t && t.getAttribute && t.getAttribute('data-de-tb-color') && __deSelectedId){
        var prop = t.getAttribute('data-de-tb-color');
        var val = t.value;
        var selEl = document.querySelector('[data-de-block-id="' + String(__deSelectedId).replace(/"/g, '') + '"]');
        if(selEl) selEl.style[prop] = val;
        if(window.top){
          var patch = {};
          patch[prop] = val;
          window.top.postMessage({ type: 'de-block-style-patch', blockId: __deSelectedId, style: patch }, '*');
        }
      }
    }, true);

    document.addEventListener('pointerdown', function(ev){
      if(!isEditorMode() || ev.button !== 0) return;
      var t = ev.target;
      if(t && t.id === 'de-rotate-handle' && __deSelectedId){
        var rotEl = document.querySelector('[data-de-block-id="' + String(__deSelectedId).replace(/"/g, '') + '"]');
        if(rotEl){
          ev.preventDefault();
          ev.stopPropagation();
          var bRect = rotEl.getBoundingClientRect();
          __deRotate = {
            blockId: __deSelectedId,
            el: rotEl,
            cx: bRect.left + bRect.width / 2,
            cy: bRect.top + bRect.height / 2,
            deg: 0,
          };
        }
        return;
      }
      if(t && t.id === 'de-resize-handle' && __deSelectedId){
        var rEl = document.querySelector('[data-de-block-id="' + String(__deSelectedId).replace(/"/g, '') + '"]');
        if(rEl){
          ev.preventDefault();
          ev.stopPropagation();
          var rRect = rEl.getBoundingClientRect();
          var parentRect = (rEl.parentElement || document.body).getBoundingClientRect();
          __deResize = {
            blockId: __deSelectedId,
            el: rEl,
            startX: ev.clientX,
            startW: rRect.width,
            parentW: Math.max(120, parentRect.width),
            lastPct: Math.round((rRect.width / Math.max(120, parentRect.width)) * 100),
          };
        }
        return;
      }
      if(t && t.closest && t.closest('#de-edit-toolbar')){
        var dragBtn = t.closest('[data-de-tb="drag"]');
        if(dragBtn && __deSelectedId){
          var selEl = document.querySelector('[data-de-block-id="' + String(__deSelectedId).replace(/"/g, '') + '"]');
          if(selEl && !selEl.classList.contains('de-cover-bleed')){
            ev.preventDefault();
            __deDrag = { blockId: __deSelectedId, el: selEl, startX: ev.clientX, startY: ev.clientY, active: false, target: null };
          }
        }
        return;
      }
      var hit = deepestBlockEl(t);
      if(!hit || hit.classList.contains('de-cover-bleed')) return;
      var id = hit.getAttribute('data-de-block-id');
      if(!id) return;
      __deDrag = { blockId: id, el: hit, startX: ev.clientX, startY: ev.clientY, active: false, target: null };
    }, true);

    document.addEventListener('pointermove', function(ev){
      if(!isEditorMode()) return;
      if(__deRotate){
        var rad = Math.atan2(ev.clientY - __deRotate.cy, ev.clientX - __deRotate.cx);
        var deg = Math.round((rad * 180) / Math.PI - 90);
        if(Math.abs(deg) <= 3) deg = 0;
        __deRotate.deg = deg;
        __deRotate.el.style.transform = deg === 0 ? '' : 'rotate(' + deg + 'deg)';
        positionEditToolbar();
        return;
      }
      if(__deResize){
        var rDx = ev.clientX - __deResize.startX;
        var nextW = Math.max(60, __deResize.startW + rDx);
        var pct = Math.max(20, Math.min(100, Math.round((nextW / __deResize.parentW) * 100)));
        __deResize.lastPct = pct;
        __deResize.el.style.maxWidth = pct + '%';
        __deResize.el.style.width = '100%';
        __deResize.el.style.marginLeft = 'auto';
        __deResize.el.style.marginRight = 'auto';
        positionEditToolbar();
        return;
      }
      if(!__deDrag){
        var t = ev.target;
        if(t && t.closest && t.closest('#de-edit-toolbar')) return;
        var hoverHit = deepestBlockEl(t);
        clearHover();
        if(hoverHit) hoverHit.classList.add('de-hover');
        return;
      }
      var dx = ev.clientX - __deDrag.startX;
      var dy = ev.clientY - __deDrag.startY;
      if(!__deDrag.active){
        if(Math.hypot(dx, dy) < 6) return;
        __deDrag.active = true;
        clearHover();
        document.documentElement.classList.add('de-is-dragging');
        __deDrag.el.classList.add('de-dragging');
        positionEditToolbar();
        postBlockPick(__deDrag.blockId);
      }
      if(ev.clientY < 44) window.scrollBy(0, -14);
      else if(ev.clientY > innerHeight - 44) window.scrollBy(0, 14);
      var target = computeDropTarget(__deDrag.el, ev.clientX, ev.clientY);
      __deDrag.target = target;
      paintDropTarget(target);
    }, true);

    document.addEventListener('pointerup', function(){
      if(__deRotate){
        var rotRes = __deRotate;
        __deRotate = null;
        __deSuppressClickUntil = Date.now() + 200;
        if(window.top){
          window.top.postMessage({
            type: 'de-block-style-patch',
            blockId: rotRes.blockId,
            style: { transform: rotRes.deg === 0 ? '' : 'rotate(' + rotRes.deg + 'deg)' },
          }, '*');
        }
        return;
      }
      if(__deResize){
        var res = __deResize;
        __deResize = null;
        __deSuppressClickUntil = Date.now() + 200;
        if(window.top){
          window.top.postMessage({ type: 'de-block-resize', blockId: res.blockId, maxWidth: res.lastPct + '%', width: '100%' }, '*');
        }
        return;
      }
      if(__deDrag) endDrag(true);
    }, true);

    document.addEventListener('pointercancel', function(){
      if(__deResize){ __deResize = null; return; }
      if(__deDrag) endDrag(false);
    }, true);

    document.addEventListener('click', function(ev){
      if(!isEditorMode()) return;
      var t = ev.target;
      if(t && t.closest && t.closest('#de-edit-toolbar')){
        var actBtn = t.closest('button[data-de-tb]');
        if(actBtn && __deSelectedId && window.top){
          ev.preventDefault();
          ev.stopPropagation();
          var tbAct = actBtn.getAttribute('data-de-tb');
          if(tbAct === 'up' || tbAct === 'down'){
            window.top.postMessage({ type: 'de-block-move-dir', blockId: __deSelectedId, dir: tbAct === 'up' ? -1 : 1 }, '*');
          } else if(tbAct === 'add-after'){
            var selHit = document.querySelector('[data-de-block-id="' + String(__deSelectedId).replace(/"/g, '') + '"]');
            var selRect = selHit ? selHit.getBoundingClientRect() : actBtn.getBoundingClientRect();
            window.top.postMessage({
              type: 'de-block-add-after',
              blockId: __deSelectedId,
              rect: { top: selRect.top, left: selRect.left, width: selRect.width, height: selRect.height, bottom: selRect.bottom, right: selRect.right }
            }, '*');
          } else {
            window.top.postMessage({ type: 'de-block-quick-action', blockId: __deSelectedId, action: tbAct }, '*');
          }
        }
        return;
      }
      if(Date.now() < __deSuppressClickUntil){
        ev.preventDefault();
        ev.stopPropagation();
        return;
      }
      var hit = deepestBlockEl(t);
      if(hit){
        ev.preventDefault();
        ev.stopPropagation();
        postBlockPick(hit.getAttribute('data-de-block-id'));
      }
    }, true);

    document.addEventListener('contextmenu', function(ev){
      if(!isEditorMode()) return;
      ev.preventDefault();
      ev.stopPropagation();
      var hit = deepestBlockEl(ev.target);
      if(hit){
        postBlockContext(hit.getAttribute('data-de-block-id'), hit, ev.clientX, ev.clientY);
        return;
      }
      if(window.top){
        window.top.postMessage({
          type: 'de-canvas-context',
          clientX: ev.clientX,
          clientY: ev.clientY
        }, '*');
      }
    }, true);

    document.addEventListener('mouseleave', function(){
      clearHover();
    });
    window.addEventListener('scroll', positionEditToolbar, { passive: true });
    window.addEventListener('resize', positionEditToolbar, { passive: true });
  }

  /** Clickable regions in editor preview (Nairi + Grapes blocks). */
  function wireEditorHotspots(){
    var editorOn = isEditorMode();
    document.documentElement.classList.toggle('de-editor-mode', editorOn);
    if(!editorOn){
      positionEditToolbar();
      return;
    }
    ensureEditorOverlayNodes();
    installEditorDelegation();
    positionEditToolbar();

    // Legacy HTML templates (no InviteDocument data-de-block-id): keep contextual hotspot menus.
    document.querySelectorAll('[data-bind]').forEach(function(el){
      if(el.closest('[data-de-block-id]')) return;
      var path = el.getAttribute('data-bind') || '';
      if(path === 'ui.confirm' || path === 'ui.location' || path === 'ui.playCta' || path === 'ui.audioMissing') return;
      if(path.indexOf('ui.days') === 0 || path.indexOf('ui.hours') === 0 || path.indexOf('ui.minutes') === 0 || path.indexOf('ui.seconds') === 0) return;
      if(el.closest('.player') || el.closest('[data-de-block="player"]')) return;
      bindEdit(el, 'text', { path: path, label: path });
    });

    var legacyMap = [
      [document.getElementById('countdown'), 'countdown', { label: 'Contador' }],
      [document.querySelector('.gallery-wrap'), 'gallery', { label: 'Galería' }],
      [document.getElementById('scheduleList'), 'schedule', { label: 'Agenda' }],
      [document.getElementById('padrinosList'), 'padrinos', { label: 'Padrinos' }],
      [document.getElementById('mapsBtn'), 'location', { label: 'Ubicación' }],
      [document.querySelector('.player'), 'player', { label: 'Reproductor' }],
    ];
    legacyMap.forEach(function(pair){
      var el = pair[0];
      if(el && !el.closest('[data-de-block-id]')) bindEdit(el, pair[1], pair[2]);
    });

    var dressEl = document.querySelector('[data-bind="dressCode"]');
    if(dressEl){
      var dressTarget = dressEl.closest('section') || dressEl;
      if(!dressTarget.closest('[data-de-block-id]')) bindEdit(dressTarget, 'dress', { label: 'Vestimenta' });
    }
    var giftEl = document.querySelector('[data-bind="giftNote"]');
    if(giftEl){
      var giftTarget = giftEl.closest('section') || giftEl;
      if(!giftTarget.closest('[data-de-block-id]')) bindEdit(giftTarget, 'gift', { label: 'Regalo' });
    }

    [
      ['countdown', 'countdown', 'Contador'],
      ['rsvp', 'confirm', 'Confirmación'],
      ['player', 'player', 'Reproductor'],
      ['gallery', 'gallery', 'Galería'],
      ['padrinos', 'padrinos', 'Personas'],
      ['location', 'location', 'Ubicación'],
      ['hero', 'hero', 'Imagen con marco'],
      ['date', 'date', 'Fecha'],
    ].forEach(function(spec){
      document.querySelectorAll('[data-de-block="' + spec[0] + '"]').forEach(function(el){
        if(!el.closest('[data-de-block-id]')) bindEdit(el, spec[1], { label: spec[2] });
      });
    });
  }

  function applyHeroSrc(){
    var hero = null;
    try {
      // CONFIG wins — live studio patches update CONFIG; __DE_INVITE__ is boot-only.
      if(window.CONFIG && window.CONFIG.images) hero = window.CONFIG.images.hero;
      if(!hero) {
        var invite = window.__DE_INVITE__ || null;
        if(invite && invite.heroUrl) hero = invite.heroUrl;
      }
    } catch (e0) {}
    if(!hero) return;
    var src = resolveMediaSrc(hero);
    document.querySelectorAll('[data-de-hero-src], [data-de-block="hero"] img.de-hero-photo').forEach(function(img){
      // Never overwrite scene*/mascot binds that share the old blanket data-de-hero-src marker.
      var bind = img.getAttribute('data-bind-src');
      if(bind && bind !== 'images.hero') return;
      if(img.getAttribute('src') !== src) img.setAttribute('src', src);
    });
  }

  function wireConfirm(el, cfg){
    if(!el) return;
    var mode = (cfg && cfg.mode) || el.getAttribute('data-de-rsvp-mode') || 'whatsapp';
    var phone = (cfg && cfg.phone) || el.getAttribute('data-de-phone') || '';
    var msg = (cfg && cfg.message) || el.getAttribute('data-de-message') || 'Quiero reservar';
    if(cfg && cfg.confirmLabel && (el.tagName === 'A' || el.tagName === 'BUTTON')){
      if(el.getAttribute('data-bind') === 'ui.confirm' || el.id === 'confirmBtn' || el.getAttribute('data-de-block') === 'rsvp'){
        if(!el.querySelector('svg')) el.textContent = cfg.confirmLabel;
      }
    }
    el.setAttribute('data-de-rsvp-mode', mode);
    if(phone) el.setAttribute('data-de-phone', phone);
    if(msg) el.setAttribute('data-de-message', msg);

    /* Editor preview: never open WA — parent shows contextual edit UI */
    if(cfg && cfg.editorPreview){
      if(el.tagName === 'A'){
        el.setAttribute('href', '#');
        el.removeAttribute('target');
      }
      if(el.getAttribute('data-de-rsvp-wired') === '1') return;
      el.setAttribute('data-de-rsvp-wired', '1');
      el.addEventListener('click', function(ev){
        ev.preventDefault();
        ev.stopPropagation();
        var live = window.__DE_RSVP__ || cfg;
        if(!(live && live.editorPreview)) return;
        postEdit('confirm', el, { label: 'Confirmación' });
      }, true);
      return;
    }

    if(el.getAttribute('data-de-rsvp-wired') === '1'){
      if(mode === 'whatsapp' && phone && el.tagName === 'A'){
        el.setAttribute('href', waUrl(phone, msg));
        el.setAttribute('target','_blank');
        el.setAttribute('rel','noopener');
      }
      return;
    }
    el.setAttribute('data-de-rsvp-wired', '1');

    if(mode === 'whatsapp' && phone){
      var url = waUrl(phone, msg);
      if(el.tagName === 'A'){
        el.setAttribute('href', url);
        el.setAttribute('target','_blank');
        el.setAttribute('rel','noopener');
      } else {
        el.addEventListener('click', function(ev){
          ev.preventDefault();
          var live = window.__DE_RSVP__ || cfg;
          window.open(waUrl(live && live.phone || phone, live && live.message || msg), '_blank', 'noopener');
        });
      }
      return;
    }

    /* form / guest-list mode: host page opens RSVP dialog (postMessage) */
    el.addEventListener('click', function(ev){
      ev.preventDefault();
      if(window.top) window.top.postMessage({ type: 'de-rsvp-scroll' }, '*');
    });
  }

  function rsvp(el){
    wireConfirm(el, window.__DE_RSVP__ || null);
  }

  function applyProjectRsvp(){
    var cfg = window.__DE_RSVP__;
    if(!cfg) return;
    document.querySelectorAll('[data-de-block="rsvp"], #confirmBtn, [data-de-confirm]').forEach(function(el){
      wireConfirm(el, cfg);
    });
    /* Nairi keeps CONFIG.whatsapp — override after its bind */
    try {
      if(window.CONFIG && window.CONFIG.whatsapp){
        window.CONFIG.whatsapp.phone = cfg.phone || window.CONFIG.whatsapp.phone;
        window.CONFIG.whatsapp.message = cfg.message || window.CONFIG.whatsapp.message;
      }
      var btn = document.getElementById('confirmBtn');
      if(btn) wireConfirm(btn, cfg);
    } catch (e) {}
  }

  function isEditorMode(){
    try {
      var live = window.__DE_RSVP__;
      return !!(live && live.editorPreview);
    } catch (eEd) { return false; }
  }

  function postSceneChanged(scene){
    try {
      if(window.top) window.top.postMessage({ type: 'de-scene-changed', scene: scene }, '*');
    } catch (eSc) {}
  }

  function postBlockPick(blockId){
    try {
      if(window.top && blockId) window.top.postMessage({ type: 'de-block-pick', blockId: String(blockId) }, '*');
    } catch (ePk) {}
  }

  function postBlockContext(blockId, el, clientX, clientY){
    try {
      if(!window.top || !blockId) return;
      var r = el.getBoundingClientRect();
      window.top.postMessage({
        type: 'de-block-context',
        blockId: String(blockId),
        clientX: clientX,
        clientY: clientY,
        rect: { top: r.top, left: r.left, width: r.width, height: r.height, bottom: r.bottom, right: r.right }
      }, '*');
    } catch (eCtx) {}
  }

  function setAudioVolume(pct){
    var el = document.getElementById('audioEl');
    if(!el) return;
    var v = Math.max(0, Math.min(100, Number(pct)));
    if(isNaN(v)) return;
    try { el.volume = v / 100; } catch (eVol) {}
  }

  function fadeAudioTo(nextPct, ms){
    var el = document.getElementById('audioEl');
    if(!el) return;
    var start = el.volume;
    var end = Math.max(0, Math.min(100, Number(nextPct))) / 100;
    if(isNaN(end)) end = start;
    var dur = Math.max(0, Number(ms) || 0);
    if(dur <= 0){ el.volume = end; return; }
    var t0 = Date.now();
    function step(){
      var p = Math.min(1, (Date.now() - t0) / dur);
      el.volume = start + (end - start) * p;
      if(p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function applyScreenAudio(sceneEl, opts){
    if(!sceneEl) return;
    var enabled = sceneEl.getAttribute('data-de-screen-audio');
    var vol = sceneEl.getAttribute('data-de-screen-volume');
    var audio = document.getElementById('audioEl');
    if(!audio) return;
    if(enabled === '0'){
      try { audio.pause(); } catch (eP) {}
      return;
    }
    if(vol != null && vol !== '') setAudioVolume(vol);
    // play() must stay in the user-gesture turn — a post-transition timeout loses autoplay unlock.
    if(opts && opts.play){
      tryStartAudioPlayback();
    }
  }

  /** Start playlist if autoplay allowed (call from click / open envelope). */
  function tryStartAudioPlayback(){
    var audio = document.getElementById('audioEl');
    if(!audio || !audio.getAttribute('src')) return;
    var invite = window.__DE_INVITE__ || null;
    var a = invite && invite.audio;
    try {
      if((!a || !(a.tracks && a.tracks.length)) && window.CONFIG && window.CONFIG.audio){
        a = window.CONFIG.audio;
      }
    } catch (eA) {}
    if(a && a.autoplay === false) return;
    window.__DE_AUDIO_AUTOPLAY__ = true;
    var p = audio.play();
    if(p && p.catch) p.catch(function(){});
  }

  function openScenes(root){
    if(isEditorMode()) return;
    if(root.classList.contains('is-open') || root.getAttribute('data-de-opening') === '1') return;
    root.setAttribute('data-de-opening','1');
    var cover = root.querySelector('[data-de-scene="cover"]');
    var invite = root.querySelector('[data-de-scene="invite"]');
    var txRaw = (cover && cover.getAttribute('data-de-screen-transition')) || root.getAttribute('data-de-transition') || 'envelope';
    var tx = (txRaw === 'fade' || txRaw === 'slide-up' || txRaw === 'none' || txRaw === 'envelope') ? txRaw : 'envelope';
    root.setAttribute('data-de-active-tx', tx);
    var durAttr = (cover && cover.getAttribute('data-de-screen-duration')) || root.getAttribute('data-de-duration') || '750';
    var dur = tx === 'none' ? 0 : (parseInt(durAttr, 10) || 750);
    root.style.setProperty('--de-dur', dur + 'ms');
    var leaveFade = cover ? cover.getAttribute('data-de-leave-fade') : null;
    var nextVol = cover ? cover.getAttribute('data-de-next-volume') : null;
    if(leaveFade != null && leaveFade !== ''){
      fadeAudioTo(nextVol != null && nextVol !== '' ? nextVol : 0, leaveFade);
    }
    // Same click that opens the envelope — browsers only unlock audio here, not after the transition delay.
    applyScreenAudio(invite, { play: true });
    if(cover) cover.classList.add('de-leaving');
    if(invite){
      invite.hidden = false;
      invite.removeAttribute('hidden');
      invite.setAttribute('aria-hidden','false');
      invite.classList.add('de-enter');
    }
    document.body.classList.add('de-scenes-open');
    document.body.classList.remove('is-locked');
    postSceneChanged('invite');
    /* Remount ambient after cover unlocks so document attach gets full scroll height. */
    setTimeout(function(){ applyVisualEffects({ burst: false }); }, 40);
    // Block exits on cover (Animate.css) run in parallel with scene transition.
    var exitJob = cover ? runExitAnims(cover) : Promise.resolve();
    setTimeout(function(){
      exitJob.then(function(){
        if(cover){
          cover.hidden = true;
          cover.setAttribute('aria-hidden','true');
          cover.classList.remove('de-leaving');
        }
        root.classList.add('is-open');
        root.removeAttribute('data-de-opening');
        // Volume only — play already started in the gesture turn above.
        applyScreenAudio(invite);
        var fxOpen = fxConfig();
        var wantBurst;
        var screenConfetti = cover && cover.getAttribute('data-de-screen-confetti');
        if(fxOpen && fxOpen.particles){
          // Effects panel owns burst — do not fall back to HTML gold defaults.
          wantBurst = fxOpen.particles.enabled !== false && fxOpen.particles.burstOnOpen !== false;
        } else if(screenConfetti != null){
          wantBurst = screenConfetti === 'true';
        } else {
          wantBurst = root.getAttribute('data-de-confetti-on-open') === 'true';
        }
        suppressLegacyFx();
        applyVisualEffects({ burst: false });
        if(wantBurst){
          runConfetti(null);
        }
        root.querySelectorAll('[data-de-block="countdown"]').forEach(tick);
        root.querySelectorAll('[data-de-block="rsvp"]').forEach(rsvp);
        if(invite){
          runEnterAnims(invite);
          wireScrollEnters(invite);
        }
      });
    }, dur);
  }

  /** Strip leftover animate__* classes after a run. */
  function clearAnimClasses(el){
    if(!el || !el.className) return;
    el.className = String(el.className).split(/\\s+/).filter(function(c){
      return c && c.indexOf('animate__') !== 0;
    }).join(' ');
  }

  /** Play one Animate.css effect; resolves on animationend (with timeout fallback). */
  function playAnim(el, name, ms, delay){
    return new Promise(function(resolve){
      if(!el || !name){ resolve(); return; }
      var safe = String(name).replace(/[^a-zA-Z0-9_-]/g, '');
      if(!safe){ resolve(); return; }
      var dur = ms > 0 ? ms : 800;
      var dly = delay > 0 ? delay : 0;
      var done = false;
      function finish(){
        if(done) return;
        done = true;
        el.removeEventListener('animationend', finish);
        clearAnimClasses(el);
        resolve();
      }
      clearAnimClasses(el);
      el.style.setProperty('--animate-duration', dur + 'ms');
      el.style.setProperty('--animate-delay', dly + 'ms');
      el.addEventListener('animationend', finish);
      el.classList.add('animate__animated', 'animate__' + safe);
      setTimeout(finish, dur + dly + 250);
    });
  }

  function animMs(el){
    var n = parseInt(el.getAttribute('data-de-anim-ms') || '800', 10);
    return isNaN(n) ? 800 : n;
  }
  function animDelay(el){
    var n = parseInt(el.getAttribute('data-de-anim-delay') || '0', 10);
    return isNaN(n) ? 0 : n;
  }

  function runEnterAnims(scope){
    if(!scope) return Promise.resolve();
    var nodes = scope.querySelectorAll('[data-de-anim-enter]');
    var jobs = [];
    nodes.forEach(function(el){
      if(el.closest('[hidden]')) return;
      var name = el.getAttribute('data-de-anim-enter');
      jobs.push(playAnim(el, name, animMs(el), animDelay(el)));
    });
    return Promise.all(jobs).then(function(){});
  }

  function runExitAnims(scope){
    if(!scope) return Promise.resolve();
    var nodes = scope.querySelectorAll('[data-de-anim-exit]');
    var jobs = [];
    nodes.forEach(function(el){
      var name = el.getAttribute('data-de-anim-exit');
      jobs.push(playAnim(el, name, animMs(el), animDelay(el)));
    });
    return Promise.all(jobs).then(function(){});
  }

  /** Scroll-triggered enter for invite content blocks (once each). */
  function wireScrollEnters(invite){
    if(!invite || !('IntersectionObserver' in window)) return;
    try {
      var io = new IntersectionObserver(function(entries){
        entries.forEach(function(en){
          if(!en.isIntersecting) return;
          var el = en.target;
          if(el.getAttribute('data-de-anim-seen') === '1') return;
          el.setAttribute('data-de-anim-seen', '1');
          playAnim(el, el.getAttribute('data-de-anim-enter'), animMs(el), animDelay(el));
          try { io.unobserve(el); } catch (eU) {}
        });
      }, { threshold: 0.18, rootMargin: '0px 0px -8% 0px' });
      invite.querySelectorAll('[data-de-anim-enter]').forEach(function(el){
        el.removeAttribute('data-de-anim-seen');
        io.observe(el);
      });
    } catch (eIo) {}
  }

  /** Hide/show scene nodes — style.display beats author .de-cover{display:flex}. */
  function setSceneNodeVisible(el, visible){
    if(!el) return;
    if(visible){
      el.hidden = false;
      el.removeAttribute('hidden');
      el.setAttribute('aria-hidden','false');
      el.style.removeProperty('display');
    } else {
      el.hidden = true;
      el.setAttribute('hidden','');
      el.setAttribute('aria-hidden','true');
      el.style.setProperty('display','none','important');
    }
  }

  /** Editor switch: jump to invite without waiting for envelope gesture. */
  function forceInviteScene(root, opts){
    if(root && root.removeAttribute) root.removeAttribute('data-de-opening');
    var cover = root.querySelector('[data-de-scene="cover"]');
    var invite = root.querySelector('[data-de-scene="invite"]');
    setSceneNodeVisible(cover, false);
    if(cover) cover.classList.remove('de-leaving');
    setSceneNodeVisible(invite, true);
    if(invite) invite.classList.remove('de-enter');
    if(root && root.classList) root.classList.add('is-open');
    document.body.classList.add('de-scenes-open');
    document.body.classList.remove('is-locked');
    applyVisualEffects({ burst: false });
    root.querySelectorAll('[data-de-block="countdown"]').forEach(tick);
    root.querySelectorAll('[data-de-block="rsvp"]').forEach(rsvp);
    if(invite && !(opts && opts.skipAnims)){
      // Editor jump: play enters immediately (no scroll wait).
      runEnterAnims(invite);
      wireScrollEnters(invite);
    }
    positionEditToolbar();
  }

  /** Editor switch: back to cover (portada). */
  function forceCoverScene(root, opts){
    if(root && root.removeAttribute) root.removeAttribute('data-de-opening');
    if(root && root.classList) root.classList.remove('is-open');
    var cover = root.querySelector('[data-de-scene="cover"]');
    var invite = root.querySelector('[data-de-scene="invite"]');
    setSceneNodeVisible(invite, false);
    if(invite) invite.classList.remove('de-enter');
    setSceneNodeVisible(cover, true);
    if(cover){
      cover.classList.remove('de-leaving');
      if(!(opts && opts.skipAnims)) runEnterAnims(cover);
    }
    document.body.classList.remove('de-scenes-open');
    document.body.classList.add('is-locked');
    if(!(opts && opts.keepScroll)){
      try { window.scrollTo(0, 0); } catch (e) {}
    }
    positionEditToolbar();
  }

  function applyForcedScene(scene, opts){
    var roots = document.querySelectorAll('[data-de-block="scenes"]');
    if(!roots.length){
      // Legacy/orphan markup: cover+invite without scenes shell.
      if(!document.querySelector('[data-de-scene="cover"], [data-de-scene="invite"]')) return;
      roots = [document.body];
    }
    roots.forEach(function(root){
      if(scene === 'invite') forceInviteScene(root, opts);
      else forceCoverScene(root, opts);
    });
  }
  function handleNavClick(ev, root, el){
    ev.preventDefault();
    if(isEditorMode()){
      ev.stopPropagation();
      postBlockPick(el.getAttribute('data-de-block-id'));
      return;
    }
    var nav = el.getAttribute('data-de-nav') || (el.hasAttribute('data-de-open') ? 'invite' : '');
    if(!nav) return;
    if(nav === 'url'){
      var href = el.getAttribute('data-de-href');
      if(href){
        try { window.open(href, '_blank', 'noopener'); } catch (eOpen) { window.location.href = href; }
      }
      return;
    }
    if(nav === 'cover'){
      forceCoverScene(root);
      postSceneChanged('cover');
      applyScreenAudio(root.querySelector('[data-de-scene="cover"]'));
      return;
    }
    // invite or any other content screen id → open invite scene
    openScenes(root);
  }

  function scenes(root){
    var cover = root.querySelector('[data-de-scene="cover"]');
    var invite = root.querySelector('[data-de-scene="invite"]');
    if(invite){
      invite.hidden = true;
      invite.setAttribute('aria-hidden','true');
    }
    if(cover) cover.setAttribute('aria-hidden','false');
    document.body.classList.add('is-locked');
    applyScreenAudio(cover);

    root.querySelectorAll('[data-de-open], [data-de-nav]').forEach(function(btn){
      if(btn.getAttribute('data-de-nav-wired') === '1') return;
      btn.setAttribute('data-de-nav-wired', '1');
      btn.addEventListener('click', function(ev){
        handleNavClick(ev, root, btn);
      });
    });

    if(cover){
      var startY = null;
      cover.addEventListener('touchstart', function(ev){
        if(ev.touches && ev.touches[0]) startY = ev.touches[0].clientY;
      }, {passive:true});
      cover.addEventListener('touchend', function(ev){
        if(isEditorMode()){ startY = null; return; }
        if(startY == null) return;
        var endY = ev.changedTouches && ev.changedTouches[0] ? ev.changedTouches[0].clientY : startY;
        if(startY - endY > 56) openScenes(root);
        startY = null;
      }, {passive:true});
    }
  }

  document.querySelectorAll('[data-de-block="scenes"]').forEach(function(root){
    scenes(root);
    var cover = root.querySelector('[data-de-scene="cover"]');
    if(cover && !cover.hidden) runEnterAnims(cover);
  });
  try {
    var bootScene = window.__DE_EDITOR_SCENE__;
    if(bootScene === 'invite' || bootScene === 'cover'){
      applyForcedScene(bootScene, { skipAnims: true, keepScroll: true });
    }
  } catch (eBootSc) {}

  function applySelectedBlock(blockId){
    __deSelectedId = blockId ? String(blockId) : null;
    document.querySelectorAll('[data-de-block-id].de-selected').forEach(function(el){
      el.classList.remove('de-selected');
    });
    if(!__deSelectedId){
      positionEditToolbar();
      return;
    }
    var hit = document.querySelector('[data-de-block-id="' + __deSelectedId.replace(/"/g, '') + '"]');
    if(hit){
      hit.classList.add('de-selected');
      try { hit.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (eSel) {}
    }
    positionEditToolbar();
  }

  function getByPath(obj, path){
    if(!obj || !path) return undefined;
    var parts = String(path).split('.');
    var cur = obj;
    for(var i = 0; i < parts.length; i++){
      if(cur == null) return undefined;
      cur = cur[parts[i]];
    }
    return cur;
  }

  /** Live studio patch — update CONFIG / binds / effects without remounting iframe. */
  function applyLivePatch(d){
    try {
      if(d.config && typeof d.config === 'object'){
        window.CONFIG = d.config;
        // Keep boot overlay in sync (heroUrl / audio / date) so helpers don't stick to first paint.
        try {
          var inv = window.__DE_INVITE__ || {};
          if(d.config.images && d.config.images.hero) inv.heroUrl = d.config.images.hero;
          if(d.config.eventDateISO) inv.eventDateISO = d.config.eventDateISO;
          if(d.config.audio) inv.audio = d.config.audio;
          if(d.config.effects) inv.effects = d.config.effects;
          if(d.config.styles) inv.styles = d.config.styles;
          window.__DE_INVITE__ = inv;
        } catch (eSync) {}
      }
      if(d.effects && window.CONFIG){
        window.CONFIG.effects = d.effects;
      }
      if(window.CONFIG){
        document.querySelectorAll('[data-bind]').forEach(function(el){
          var path = el.getAttribute('data-bind') || '';
          if(!path) return;
          var v = getByPath(window.CONFIG, path);
          if(v == null) return;
          if(el.tagName === 'IMG'){
            el.setAttribute('src', resolveMediaSrc(String(v)));
          } else {
            el.textContent = String(v);
          }
        });
        document.querySelectorAll('[data-bind-src]').forEach(function(el){
          var path = el.getAttribute('data-bind-src') || '';
          var v = getByPath(window.CONFIG, path);
          if(v != null) el.setAttribute('src', resolveMediaSrc(String(v)));
        });
      }
      applyHeroSrc();
      // Audio theme first; Diseño styles win (player text/color overrides).
      applyInviteAudio();
      applyConfigStyles();
      syncCountdownTargets();
      if(d.effects || (d.config && d.config.effects)){
        applyVisualEffects({ burst: false });
      }
    } catch (eLive) {}
  }

  /** Soft-replace compiled invite body (InviteDocument → HTML) without full navigation. */
  function applyLiveDocument(d){
    try {
      if(d.css){
        var inviteCss = document.getElementById('de-invite-css');
        if(!inviteCss){
          // Legacy docs: first author <style>, never the runtime sheet.
          var styles = document.querySelectorAll('head style');
          for(var si = 0; si < styles.length; si++){
            if(styles[si].id !== STYLE_ID){ inviteCss = styles[si]; break; }
          }
        }
        if(inviteCss){
          inviteCss.id = 'de-invite-css';
          inviteCss.textContent = String(d.css);
        }
        if(!document.getElementById(STYLE_ID)){
          var st = document.createElement('style');
          st.id = STYLE_ID;
          st.textContent = [
            '[data-de-block="scenes"]{isolation:isolate}',
            '[data-de-scene][hidden]{display:none!important}',
            '[data-de-scene="cover"].de-leaving{pointer-events:none}',
            '[data-de-active-tx="envelope"] > [data-de-scene="cover"].de-leaving{animation:deCoverEnvelope var(--de-dur,750ms) ease forwards}',
            '[data-de-active-tx="fade"] > [data-de-scene="cover"].de-leaving{animation:deCoverFade var(--de-dur,750ms) ease forwards}',
            '[data-de-active-tx="slide-up"] > [data-de-scene="cover"].de-leaving{animation:deCoverSlideUp var(--de-dur,750ms) ease forwards}',
            '[data-de-active-tx="none"] > [data-de-scene="cover"].de-leaving{animation:none;opacity:0}',
            '[data-de-active-tx="envelope"] > [data-de-scene="invite"].de-enter{animation:deInviteEnvelope var(--de-dur,750ms) ease forwards}',
            '[data-de-active-tx="fade"] > [data-de-scene="invite"].de-enter{animation:deInviteFade var(--de-dur,750ms) ease forwards}',
            '[data-de-active-tx="slide-up"] > [data-de-scene="invite"].de-enter{animation:deInviteSlideUp var(--de-dur,750ms) ease forwards}',
            '[data-de-active-tx="none"] > [data-de-scene="invite"].de-enter{animation:none;opacity:1}',
            '@keyframes deCoverEnvelope{to{opacity:0;transform:translateY(-18px) scale(.98)}}',
            '@keyframes deCoverFade{to{opacity:0}}',
            '@keyframes deCoverSlideUp{to{opacity:0;transform:translateY(-42%)}}',
            '@keyframes deInviteEnvelope{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}',
            '@keyframes deInviteFade{from{opacity:0}to{opacity:1}}',
            '@keyframes deInviteSlideUp{from{opacity:0;transform:translateY(36%)}to{opacity:1;transform:none}}',
            '[data-de-block-id].de-selected{outline:2px solid var(--de-accent, #C5A059);outline-offset:4px;border-radius:4px}'
          ].join('');
          document.head.appendChild(st);
        }
      }
      if(d.html){
        var mount = document.querySelector('[data-de-block="scenes"]');
        if(!mount) return;
        var prevScrollX = window.scrollX || 0;
        var prevScrollY = window.scrollY || 0;
        var box = document.createElement('div');
        box.innerHTML = String(d.html);
        var next = box.querySelector('[data-de-block="scenes"]') || box.firstElementChild;
        if(!next) return;
        mount.replaceWith(next);
        if(d.config) window.CONFIG = d.config;
        var keepScene = d.scene === 'invite' ? 'invite' : 'cover';
        document.querySelectorAll('[data-de-block="scenes"]').forEach(function(root){
          scenes(root);
        });
        // scenes() always boots cover — restore editor scene same turn (no flash / anim replay).
        applyForcedScene(keepScene, { skipAnims: true, keepScroll: true });
        if(keepScene === 'invite'){
          try { window.scrollTo(prevScrollX, prevScrollY); } catch (eScrl) {}
        }
        suppressLegacyFx();
        applyProjectRsvp();
        applyInviteAudio();
        applyConfigStyles();
        applyHeroSrc();
        syncCountdownTargets();
        wireEditorHotspots();
        applyVisualEffects({ burst: false });
        if(d.blockId !== undefined) applySelectedBlock(d.blockId);
        else positionEditToolbar();
      }
    } catch (eDoc) {}
  }

  window.addEventListener('message', function(ev){
    var d = ev && ev.data;
    if(!d) return;
    if(d.type === 'de-select-block'){
      applySelectedBlock(d.blockId || null);
      return;
    }
    if(d.type === 'de-live-patch'){
      applyLivePatch(d);
      return;
    }
    if(d.type === 'de-live-document'){
      applyLiveDocument(d);
      return;
    }
    /** Reorder existing [data-de-block-id] nodes — no remount, no scene flash. */
    if(d.type === 'de-reorder-blocks'){
      try {
        var sceneRoot = document.querySelector(
          d.scene === 'invite' ? '[data-de-scene="invite"]' : '[data-de-scene="cover"]'
        );
        var ids = d.blockIds;
        if(!sceneRoot || !Array.isArray(ids) || !ids.length) return;
        var parent = null;
        for(var k = 0; k < ids.length; k++){
          var probeId = String(ids[k] || '').replace(/"/g, '');
          var probe = probeId ? sceneRoot.querySelector('[data-de-block-id="' + probeId + '"]') : null;
          if(probe && probe.parentElement){ parent = probe.parentElement; break; }
        }
        if(!parent) return;
        ids.forEach(function(id){
          if(!id) return;
          var safe = String(id).replace(/"/g, '');
          var node = sceneRoot.querySelector('[data-de-block-id="' + safe + '"]');
          if(node && node.parentElement === parent) parent.appendChild(node);
        });
        if(d.blockId) applySelectedBlock(d.blockId);
        else positionEditToolbar();
      } catch (eOrd) {}
      return;
    }
    if(d.type === 'de-external-drag-over'){
      if(!isEditorMode()) return;
      var extScene = activeEditorSceneEl();
      var extTarget = computeDropTargetAt(extScene, null, Number(d.x) || 0, Number(d.y) || 0);
      paintDropTarget(extTarget);
      if(window.top){
        window.top.postMessage({
          type: 'de-external-drag-target',
          targetBlockId: extTarget ? extTarget.blockId : null,
          position: extTarget ? extTarget.position : 'end'
        }, '*');
      }
      return;
    }
    if(d.type === 'de-external-drag-leave'){
      clearDropIndicators();
      return;
    }
    if(d.type !== 'de-force-scene') return;
    applyForcedScene(d.scene === 'invite' ? 'invite' : 'cover');
  });
  document.querySelectorAll('[data-de-block="countdown"]').forEach(function(el){
    if(el.closest('[data-de-scene="invite"]')) return;
    tick(el);
  });
  if(!fxManaged()){
    document.querySelectorAll('[data-de-block="confetti"]').forEach(confetti);
  }
  document.querySelectorAll('[data-de-block="rsvp"]').forEach(function(el){
    if(el.closest('[data-de-scene="invite"]')) return;
    rsvp(el);
  });
  function syncCountdownTargets(){
    var iso = null;
    try {
      if(window.__DE_INVITE__ && window.__DE_INVITE__.eventDateISO) iso = window.__DE_INVITE__.eventDateISO;
      if(!iso && window.CONFIG) iso = window.CONFIG.eventDateISO;
    } catch (e0) {}
    if(!iso) return;
    document.querySelectorAll('[data-de-block="countdown"]').forEach(function(el){
      if(!el.getAttribute('data-de-target')) el.setAttribute('data-de-target', iso);
    });
  }

  suppressLegacyFx();
  applyProjectRsvp();
  applyInviteAudio();
  applyConfigStyles();
  applyHeroSrc();
  syncCountdownTargets();
  wireEditorHotspots();
  applyVisualEffects({ burst: false });
  /* Late bind: Nairi scripts often spawn gold canvases after first paint. */
  setTimeout(function(){ suppressLegacyFx(); applyProjectRsvp(); applyInviteAudio(); applyConfigStyles(); applyHeroSrc(); syncCountdownTargets(); wireEditorHotspots(); applyVisualEffects({ burst: false }); }, 400);
  setTimeout(function(){ suppressLegacyFx(); applyProjectRsvp(); applyInviteAudio(); applyConfigStyles(); applyHeroSrc(); syncCountdownTargets(); wireEditorHotspots(); applyVisualEffects({ burst: false }); }, 1200);
  setTimeout(function(){ suppressLegacyFx(); }, 2500);
})();
`;

export function deDocumentSrcDoc(input: {
  title: string;
  html: string;
  css: string;
  extraBody?: string;
  /** Injected before runtime — project WhatsApp / form settings. */
  bootstrap?: string;
  /** Extra `<head>` tags (OG / icons) from invite identity metas. */
  headExtra?: string;
}): string {
  const title = escapeHtml(input.title);
  const css = escapeEmbedded(input.css);
  const extra = input.extraBody ?? "";
  const boot = input.bootstrap ?? "";
  const headExtra = input.headExtra?.trim() ? `\n${input.headExtra.trim()}` : "";
  // charset first in <head> — required before any non-ASCII text for some parsers
  const animateLink = `<link rel="stylesheet" href="${ANIMATE_CSS_CDN}" />`;
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"/><meta http-equiv="Content-Type" content="text/html; charset=utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>${title}</title>${headExtra}${animateLink}<style id="de-invite-css">${css}</style></head><body>${input.html}${extra}${boot}<script>${RUNTIME}</script></body></html>`;
}

/** Blob URL forces UTF-8 decode; bare `srcDoc` can mis-read accents in some browsers. */
export function deUtf8BlobUrl(htmlDocument: string): string {
  return URL.createObjectURL(new Blob([htmlDocument], { type: "text/html;charset=utf-8" }));
}
