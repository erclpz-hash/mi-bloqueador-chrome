document.addEventListener("DOMContentLoaded", async () => {
  const tabCountEl = document.getElementById("tabCount");
  const totalCountEl = document.getElementById("totalCount");
  const domainListEl = document.getElementById("domainList");
  const toggleBtn = document.getElementById("toggleBtn");
  const resetBtn = document.getElementById("resetBtn");

  // 1. Cargar datos globales
  const localData = await chrome.storage.local.get({ totalBlocked: 0, isEnabled: true });
  totalCountEl.textContent = localData.totalBlocked;
  updateToggleUI(localData.isEnabled);

  // 2. Cargar datos de la pestaña activa
  const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (activeTab) {
    const key = `tab_${activeTab.id}`;
    const sessionData = await chrome.storage.session.get({ [key]: { count: 0, domains: [] } });
    const tabStats = sessionData[key];

    tabCountEl.textContent = tabStats.count;

    if (tabStats.domains.length > 0) {
      domainListEl.innerHTML = "";
      tabStats.domains.forEach((domain) => {
        const li = document.createElement("li");
        li.textContent = domain;
        domainListEl.appendChild(li);
      });
    }
  }

  // 3. Botón Activar / Pausar bloqueo
  toggleBtn.addEventListener("click", async () => {
    const { isEnabled } = await chrome.storage.local.get({ isEnabled: true });
    const newState = !isEnabled;

    await chrome.declarativeNetRequest.updateEnabledRulesets({
      enableRulesetIds: newState ? ["ruleset_1"] : [],
      disableRulesetIds: newState ? [] : ["ruleset_1"]
    });

    await chrome.storage.local.set({ isEnabled: newState });
    updateToggleUI(newState);
  });

  // 4. Botón Reiniciar contador total
  resetBtn.addEventListener("click", async () => {
    await chrome.storage.local.set({ totalBlocked: 0 });
    totalCountEl.textContent = "0";
  });

  function updateToggleUI(enabled) {
    if (enabled) {
      toggleBtn.textContent = "Activo";
      toggleBtn.classList.remove("paused");
    } else {
      toggleBtn.textContent = "Pausado";
      toggleBtn.classList.add("paused");
    }
  }
});