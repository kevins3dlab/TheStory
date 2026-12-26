// A small timer beside the page. Browsers slow the page's own timers down while its tab is hidden or the window is small, but not this one.
setInterval(() => postMessage(0), 250);
