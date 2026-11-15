(() => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const toast = document.querySelector(".toast");
  let toastTimer;

  const showToast = (message) => {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2200);
  };

  const activateTab = (tabs, tab, moveFocus = false) => {
    tabs.forEach((item) => {
      const selected = item === tab;
      item.classList.toggle("is-active", selected);
      item.setAttribute("aria-selected", String(selected));
      item.tabIndex = selected ? 0 : -1;
      const panel = document.getElementById(item.getAttribute("aria-controls"));
      if (panel) {
        panel.hidden = !selected;
        panel.classList.toggle("is-active", selected);
      }
    });
    if (moveFocus) tab.focus();
  };

  document.querySelectorAll("[data-tabs]").forEach((group) => {
    const tabs = Array.from(group.querySelectorAll('[role="tab"]'));
    if (!tabs.length) return;
    const browserUrl = group.querySelector(".browser-url");

    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => {
        activateTab(tabs, tab);
        if (browserUrl && tab.dataset.route) browserUrl.textContent = tab.dataset.route;
      });

      tab.addEventListener("keydown", (event) => {
        const keys = ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"];
        if (!keys.includes(event.key)) return;
        event.preventDefault();
        let nextIndex = index;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") nextIndex = (index + 1) % tabs.length;
        if (event.key === "ArrowLeft" || event.key === "ArrowUp") nextIndex = (index - 1 + tabs.length) % tabs.length;
        if (event.key === "Home") nextIndex = 0;
        if (event.key === "End") nextIndex = tabs.length - 1;
        const nextTab = tabs[nextIndex];
        activateTab(tabs, nextTab, true);
        if (browserUrl && nextTab.dataset.route) browserUrl.textContent = nextTab.dataset.route;
      });
    });
  });

  const gateButtons = Array.from(document.querySelectorAll("[data-gate]"));
  const verdictPanel = document.querySelector(".verdict-panel");
  const verdictCode = document.getElementById("verdict-code");
  const verdictTitle = document.getElementById("verdict-title");
  const verdictCopy = document.getElementById("verdict-copy");
  const meterBars = Array.from(document.querySelectorAll("#gate-meter i"));

  const verdicts = {
    0: ["DO NOT BUILD", "没有行为证据。继续做问题发现，不写路线图。"],
    1: ["DISCOVER ONLY", "有一项信号，但还不足以证明交付价值。补访谈和真实工件。"],
    2: ["DISCOVER ONLY", "有两项信号，仍不足以建设。先看真实素材和首支成片。"],
    3: ["CONCIERGE ONLY", "只做人工交付，修流程与单位经济，不扩规模。"],
    4: ["INVEST", "进入 3 个付费伙伴的小规模建设；这仍不是 PMF。"],
  };

  const updateGates = () => {
    const count = gateButtons.filter((button) => button.getAttribute("aria-pressed") === "true").length;
    const [title, copy] = verdicts[count];
    if (verdictCode) verdictCode.textContent = `${count} / 4`;
    if (verdictTitle) verdictTitle.textContent = title;
    if (verdictCopy) verdictCopy.textContent = copy;
    meterBars.forEach((bar, index) => bar.classList.toggle("is-on", index < count));
    if (verdictPanel) verdictPanel.classList.toggle("is-complete", count === 4);
  };

  gateButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const next = button.getAttribute("aria-pressed") !== "true";
      button.setAttribute("aria-pressed", String(next));
      updateGates();
    });
  });
  updateGates();

  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const helper = document.createElement("textarea");
      helper.value = text;
      helper.setAttribute("readonly", "");
      helper.style.position = "fixed";
      helper.style.opacity = "0";
      document.body.appendChild(helper);
      helper.select();
      const copied = document.execCommand("copy");
      helper.remove();
      return copied;
    }
  };

  const briefText = document.getElementById("brief-text")?.value.trim();
  document.querySelectorAll("[data-copy-brief]").forEach((button) => {
    button.addEventListener("click", async () => {
      if (!briefText) return;
      const copied = await copyText(briefText);
      showToast(copied ? "项目描述已复制，可直接粘贴到网申。" : "复制失败，请手动选择文本。");
    });
  });

  const progress = document.querySelector(".read-progress span");
  let progressTicking = false;
  const updateProgress = () => {
    if (!progress) return;
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = scrollable > 0 ? window.scrollY / scrollable : 0;
    progress.style.width = `${Math.min(100, Math.max(0, ratio * 100))}%`;
    progressTicking = false;
  };
  const requestProgress = () => {
    if (progressTicking) return;
    progressTicking = true;
    window.requestAnimationFrame(updateProgress);
  };
  window.addEventListener("scroll", requestProgress, { passive: true });
  window.addEventListener("resize", requestProgress);
  requestProgress();

  const navLinks = Array.from(document.querySelectorAll(".site-nav a"));
  const navSections = navLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

  if ("IntersectionObserver" in window && navSections.length) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!visible) return;
        navLinks.forEach((link) => {
          link.classList.toggle("is-current", link.getAttribute("href") === `#${visible.target.id}`);
        });
      },
      { rootMargin: "-30% 0px -58% 0px", threshold: [0, 0.12, 0.36] }
    );
    navSections.forEach((section) => navObserver.observe(section));
  }

  if (!reducedMotion && "IntersectionObserver" in window) {
    const revealTargets = document.querySelectorAll(
      ".decision-grid, .gate-lab, .workbench, .proof-grid, .method-strip, .evidence-grid, .boundary-grid"
    );
    revealTargets.forEach((element, index) => {
      element.classList.add("reveal");
      element.style.transitionDelay = `${Math.min(index % 3, 2) * 55}ms`;
    });
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -7% 0px", threshold: 0.05 }
    );
    revealTargets.forEach((element) => revealObserver.observe(element));
  }
})();
