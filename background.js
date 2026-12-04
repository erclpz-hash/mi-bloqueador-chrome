// Inicializar valores al instalar
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({ totalBlocked: 0, isEnabled: true });
});

// Escuchar cada vez que una regla bloquea una petición
chrome.declarativeNetRequest.onRuleMatchedDebug.addListener(async (info) => {
  const tabId = info.request.tabId;
  let domain = "desconocido";

  try {
    domain = new URL(info.request.url).hostname;
  } catch (e) {}

  // 1. Actualizar contador histórico total
  const localData = await chrome.storage.local.get({ totalBlocked: 0 });
  const newTotal = localData.totalBlocked + 1;
  await chrome.storage.local.set({ totalBlocked: newTotal });

  // 2. Actualizar contador y lista de dominios de la pestaña actual
  if (tabId >= 0) {
    const key = `tab_${tabId}`;
    const sessionData = await chrome.storage.session.get({ [key]: { count: 0, domains: [] } });
    const tabStats = sessionData[key];

    tabStats.count += 1;
    if (!tabStats.domains.includes(domain)) {
      tabStats.domains.push(domain);
    }

    await chrome.storage.session.set({ [key]: tabStats });

    // Mostrar el número en el ícono de la extensión
    chrome.action.setBadgeText({ text: String(tabStats.count), tabId });
    chrome.action.setBadgeBackgroundColor({ color: "#e11d48", tabId });
  }
});

// Reiniciar contador de la pestaña cuando el usuario navega a otra página o recarga
chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === "loading") {
    chrome.storage.session.remove(`tab_${tabId}`);
    chrome.action.setBadgeText({ text: "", tabId });
  }
});

// Limpiar memoria cuando se cierra una pestaña
chrome.tabs.onRemoved.addListener((tabId) => {
  chrome.storage.session.remove(`tab_${tabId}`);
});