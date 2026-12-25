// Tells the driver, through the web server's log, that the page loaded and
// which fields get focus. The title can't be used: changing it is what the
// extension watches for.
const report = what => fetch(`/report/${what}`).catch(() => {});
const page = location.pathname.slice(1).replace('.html', '');
addEventListener('focusin', e => report(`focus/${e.target.id}`));
addEventListener('load', () => report(`load/${page}/${innerHeight}`));
addEventListener('resize', () => report(`resize/${page}/${innerHeight}`));
const focusLater = (id, ms) => setTimeout(() => document.getElementById(id).focus(), ms);
