const investorRoute = (() => {
  const siteRoot = new URL('.', document.currentScript.src);
  const entry = siteRoot.protocol === 'file:' ? 'original/index.html' : 'original/';

  return (page, guest = false) => {
    const url = new URL(entry, siteRoot);
    if (guest) url.searchParams.set('guest', '1');
    url.hash = page;
    return url.href;
  };
})();
