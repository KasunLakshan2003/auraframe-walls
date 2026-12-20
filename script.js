const SUPABASE_URL = "https://kinnjnjlcpgdjwqatejy.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imtpbm5qbmpsY3BnZGp3cWF0ZWp5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcyNjE4MTAsImV4cCI6MjExMjgzNzgxMH0.LerAUPH_XRETIBBbaf96Z-jFq7BmZKeaqeHMW0-ZMHI";
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const wallpapers = [
  {
    id: 1,
    title: "Bioluminescent Code Forest",
    category: "Bioluminescent",
    mobileFile: "wallpaper1.jpg",
    pcFile: "wallpaper1-pc.jpg",
    mobileRes: "1080×1920",
    pcRes: "1920×1080"
  },
  {
    id: 2,
    title: "Neon Alley Cyber Terminal",
    category: "Cyberpunk",
    mobileFile: "wallpaper2.jpg",
    pcFile: "wallpaper2-pc.jpg",
    mobileRes: "1080×1920",
    pcRes: "1920×1080"
  },
  {
    id: 3,
    title: "Holographic Cyber Deck",
    category: "Dark Tech",
    mobileFile: "wallpaper3.jpg",
    pcFile: "wallpaper3-pc.jpg",
    mobileRes: "1080×1920",
    pcRes: "1920×1080"
  },
  {
    id: 4,
    title: "Mystic Grove Workstation",
    category: "Bioluminescent",
    mobileFile: "wallpaper4.jpg",
    pcFile: "wallpaper4-pc.jpg",
    mobileRes: "1080×1920",
    pcRes: "1920×1080"
  },
  {
    id: 5,
    title: "Bioluminescent Cockpit",
    category: "Bioluminescent",
    mobileFile: "wallpaper5.jpg",
    pcFile: "wallpaper5-pc.jpg",
    mobileRes: "1080×1920",
    pcRes: "1920×1080"
  },
  {
    id: 6,
    title: "Beyond the Orbit",
    category: "Sci-Fi",
    mobileFile: "wallpaper6.jpg",
    pcFile: "wallpaper6-pc.jpg",
    mobileRes: "3024×5376",
    pcRes: "5376×3024"
  },
  {
    id: 7,
    title: "Martian Aurora",
    category: "Sci-Fi",
    mobileFile: "wallpaper7.jpg",
    pcFile: "wallpaper7-pc.jpg",
    mobileRes: "3024×5376",
    pcRes: "5376×3024"
  },
  {
    id: 8,
    title: "Abyssal Chamber",
    category: "Bioluminescent",
    mobileFile: "wallpaper8.jpg",
    pcFile: "wallpaper8-pc.jpg",
    mobileRes: "3024x5376",
    pcRes: "5376x3024"
  },
  {
    id: 9,
    title: "Ancient Cyber Tunnel",
    category: "Cyberpunk",
    mobileFile: "wallpaper9.jpg",
    pcFile: "wallpaper9-pc.jpg",
    mobileRes: "3024x5376",
    pcRes: "5376x3024"
  }

];

let currentDevice = "mobile";
let currentCategory = "All";
let trendingEnabled = false;
let activeModalWallpaperId = null;
let stats = {};
let statsLoaded = false;

function getStatKey(id, device = currentDevice) {
  return `${Number(id)}-${device}`;
}

const gallery = document.getElementById("gallery");
const filterBtns = document.querySelectorAll(".filter-btn");
const deviceBtns = document.querySelectorAll(".device-btn");
const sortTrendingBtn = document.getElementById("sortTrendingBtn");
const ratioLabel = document.getElementById("ratioLabel");
const deviceTypeLabel = document.getElementById("deviceTypeLabel");
const backToTop = document.getElementById("backToTop");
const modal = document.getElementById("previewModal");
const modalImg = document.getElementById("modalImg");
const modalDownload = document.getElementById("modalDownload");
const closeModal = document.getElementById("closeModal");

function getFileForDevice(item) {
  return currentDevice === "pc" ? item.pcFile : item.mobileFile;
}

function getResForDevice(item) {
  return currentDevice === "pc" ? item.pcRes : item.mobileRes;
}

function getTrendingScore(item) {
  const key = getStatKey(item.id);
  const views = Number(stats[key]?.views ?? 0);
  const downloads = Number(stats[key]?.downloads ?? 0);
  return views + downloads * 2;
}

function updateClock() {
  const now = new Date();
  const hrs = String(now.getHours()).padStart(2, "0");
  const mins = String(now.getMinutes()).padStart(2, "0");
  document.getElementById("clockTime").textContent = `${hrs}:${mins}`;
  document.getElementById("clockDate").textContent = now.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric"
  });
}

async function loadStats() {
  try {
    const { data, error } = await supabaseClient
      .from("wallpaper_stats")
      .select("wallpaper_id, views, downloads");

    if (error) {
      console.error("Failed to load stats:", error.message);
      statsLoaded = true;
      renderWallpapers();
      return;
    }

    if (Array.isArray(data)) {
      const nextStats = {};
      data.forEach(row => {
        const key = String(row.wallpaper_id);
        const dbViews = Number(row.views) || 0;
        const dbDownloads = Number(row.downloads) || 0;
        const existing = stats[key] || { views: 0, downloads: 0 };

        nextStats[key] = {
          views: Math.max(dbViews, existing.views),
          downloads: Math.max(dbDownloads, existing.downloads)
        };
      });
      stats = nextStats;
    }
  } catch (err) {
    console.error("Failed to load stats:", err);
  } finally {
    statsLoaded = true;
    renderWallpapers();
  }
}

async function trackStat(wallpaperId, statType) {
  const key = getStatKey(wallpaperId);
  const current = stats[key] || { views: 0, downloads: 0 };

  stats[key] = {
    views: current.views + (statType === "view" ? 1 : 0),
    downloads: current.downloads + (statType === "download" ? 1 : 0)
  };
  renderWallpapers();

  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/increment_wallpaper_stat`, {
      method: "POST",
      keepalive: true,
      headers: {
        "Content-Type": "application/json",
        "apikey": SUPABASE_ANON_KEY,
        "Authorization": `Bearer ${SUPABASE_ANON_KEY}`
      },
      body: JSON.stringify({
        p_wallpaper_id: key,
        p_stat_type: statType
      })
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const data = await res.json();
    const updatedRow = Array.isArray(data) ? data[0] : data;

    if (updatedRow) {
      const dbViews = Number(updatedRow.out_views ?? updatedRow.views ?? 0) || 0;
      const dbDownloads = Number(updatedRow.out_downloads ?? updatedRow.downloads ?? 0) || 0;

      stats[key] = {
        views: Math.max(dbViews, stats[key].views),
        downloads: Math.max(dbDownloads, stats[key].downloads)
      };
      renderWallpapers();
    }
  } catch (err) {
    console.warn("Stat request warning:", err);
  }
}

function renderWallpapers() {
  let filtered = currentCategory === "All"
    ? [...wallpapers]
    : wallpapers.filter(item => item.category === currentCategory);

  if (trendingEnabled) {
    filtered.sort((a, b) => getTrendingScore(b) - getTrendingScore(a));
  }

  const topId = trendingEnabled && filtered.length > 0 && getTrendingScore(filtered[0]) > 0
    ? filtered[0].id
    : null;

  gallery.innerHTML = filtered.map(item => {
    const id = Number(item.id);
    const key = getStatKey(id);
    const file = getFileForDevice(item);
    const res = getResForDevice(item);
    const views = statsLoaded ? Number(stats[key]?.views ?? 0) : "…";
    const downloads = statsLoaded ? Number(stats[key]?.downloads ?? 0) : "…";
    const showTrending = trendingEnabled && id === topId;

    return `
      <article class="card" data-id="${id}">
        <div class="card-top-badges">
          ${showTrending ? `<span class="trending-badge">🔥 Trending</span>` : ""}
          <span class="res-badge">${res}</span>
        </div>
        <img src="${file}" alt="${item.title}" loading="lazy" />
        <div class="card-overlay">
          <span class="tag">${item.category}</span>
          <h2 class="card-title">${item.title}</h2>
          <div class="card-stats">
            <span>👁 <strong>${views}</strong></span>
            <span>⬇ <strong>${downloads}</strong></span>
          </div>
          <div class="card-actions">
            <button type="button" class="btn btn-preview" data-preview="${id}">Preview</button>
            <a class="btn btn-download" href="${file}" download="${file}" data-download="${id}">Download</a>
          </div>
        </div>
      </article>
    `;
  }).join("");
}

function openPreview(id) {
  const item = wallpapers.find(w => Number(w.id) === Number(id));
  if (!item) return;

  const file = getFileForDevice(item);
  const ratioText = currentDevice === "pc" ? "16:9" : "9:16";

  activeModalWallpaperId = Number(item.id);
  modalImg.src = file;
  modalImg.alt = item.title;
  modalDownload.href = file;
  modalDownload.download = file;
  modalDownload.textContent = `Download ${ratioText}`;
  updateClock();
  modal.classList.add("open");
  trackStat(item.id, "view");
}

gallery.addEventListener("click", (e) => {
  const previewBtn = e.target.closest("[data-preview]");
  const downloadLink = e.target.closest("[data-download]");
  const card = e.target.closest(".card");

  if (downloadLink) {
    const id = Number(downloadLink.dataset.download);
    trackStat(id, "download");
    return;
  }

  if (previewBtn) {
    openPreview(previewBtn.dataset.preview);
    return;
  }

  if (card) {
    openPreview(card.dataset.id);
  }
});

modalDownload.addEventListener("click", () => {
  if (activeModalWallpaperId) {
    trackStat(activeModalWallpaperId, "download");
  }
});

deviceBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    deviceBtns.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    currentDevice = btn.dataset.device;

    const isPc = currentDevice === "pc";
    document.body.classList.toggle("pc-mode", isPc);
    ratioLabel.textContent = isPc ? "16:9" : "9:16";
    deviceTypeLabel.textContent = isPc ? "PC" : "Mobile";
    renderWallpapers();
  });
});

filterBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    filterBtns.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    currentCategory = btn.dataset.filter;
    renderWallpapers();
  });
});

sortTrendingBtn.addEventListener("click", () => {
  trendingEnabled = !trendingEnabled;
  sortTrendingBtn.classList.toggle("active", trendingEnabled);
  renderWallpapers();
});

closeModal.addEventListener("click", () => {
  modal.classList.remove("open");
  activeModalWallpaperId = null;
});

modal.addEventListener("click", (e) => {
  if (e.target === modal) {
    modal.classList.remove("open");
    activeModalWallpaperId = null;
  }
});

window.addEventListener("scroll", () => {
  backToTop.classList.toggle("visible", window.scrollY > 260);
});

renderWallpapers();
loadStats();