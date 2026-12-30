// Throwaway: does captureVisibleTab({ rect }) reach beyond the viewport with only activeTab?
browser.action.onClicked.addListener(async (tab) => {
  const out = {};
  await browser.scripting.executeScript({ target: { tabId: tab.id }, func: () => { document.title = 'clicked'; } });
  const [{ result: size }] = await browser.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => ({ width: document.documentElement.clientWidth, height: document.documentElement.scrollHeight, inner: innerHeight }),
  });
  out.size = size;
  try {
    out.url = await browser.tabs.captureVisibleTab(tab.windowId, {
      format: 'png', scale: 1, rect: { x: 0, y: 0, width: size.width, height: size.height },
    });
  } catch (e) {
    out.error = String(e);
  }
  // Largest height that still encodes.
  out.limits = [];
  for (const height of [16000, 30000, 32000, 32767, 33000]) {
    try {
      const url = await browser.tabs.captureVisibleTab(tab.windowId, { format: 'png', scale: 1, rect: { x: 0, y: 0, width: 1200, height } });
      out.limits.push([height, url.length > 100]);
    } catch (e) {
      out.limits.push([height, String(e)]);
    }
  }
  await browser.scripting.executeScript({ target: { tabId: tab.id }, func: (o) => { window.wrappedJSObject.__out = cloneInto(o, window); }, args: [out] });
});
