(() => {
  if (window.__qaCursor) return; window.__qaCursor = true;
  const add = () => {
    const d = document.createElement('div');
    d.id = '__qa-cursor';
    d.style.cssText = 'position:fixed;z-index:2147483647;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;'
      + 'background:rgba(220,38,38,.55);border:2px solid #fff;box-shadow:0 0 0 1px rgba(220,38,38,.9);pointer-events:none;'
      + 'transition:transform .12s;left:-40px;top:-40px';
    document.documentElement.appendChild(d);
    addEventListener('mousemove', e => { d.style.left = e.clientX + 'px'; d.style.top = e.clientY + 'px'; }, true);
    addEventListener('mousedown', () => { d.style.transform = 'scale(.6)'; }, true);
    addEventListener('mouseup', () => { d.style.transform = ''; }, true);
  };
  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', add) : add();
})()
