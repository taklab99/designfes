// Design Festa purchase archive app.
//
// Data lives in data.js. This file is intentionally split into small sections:
// 1. basic data and DOM references
// 2. map helpers
// 3. modal helpers
// 4. render functions
// 5. event binding and startup

(() => {
  // ---------------------------------------------------------------------------
  // Basic data and DOM references
  // ---------------------------------------------------------------------------

  const eventData = window.DESIGN_FESTA_SAMPLE;
  const data = eventData.exhibitors;
  const floorData = eventData.map?.floors || {};
  const cards = document.querySelector("#cards");
  const template = document.querySelector("#cardTemplate");
  const sideGallery = document.querySelector("#sideGallery");
  const welcomeModal = document.querySelector("#welcomeModal");
  const welcomeCloseButton = document.querySelector("#welcomeCloseButton");
  const mapCanvas = document.querySelector("#mapCanvas");
  const openMapButton = document.querySelector("#openMapButton");
  const mapModal = document.querySelector("#mapModal");
  const modalTitle = document.querySelector("#modalTitle");
  const mapOverview = document.querySelector("#mapOverview");
  const mapDetail = document.querySelector("#mapDetail");
  const backToOverview = document.querySelector("#backToOverview");
  const modalMapWrap = document.querySelector("#modalMapWrap");
  const floorList = document.querySelector("#floorList");
  const exhibitorModal = document.querySelector("#exhibitorModal");
  const exhibitorModalTitle = document.querySelector("#exhibitorModalTitle");
  const exhibitorModalBody = document.querySelector("#exhibitorModalBody");
  const imageModal = document.querySelector("#imageModal");
  const imageModalTitle = document.querySelector("#imageModalTitle");
  const imageModalImg = document.querySelector("#imageModalImg");
  const imageModalPrev = document.querySelector("#imageModalPrev");
  const imageModalNext = document.querySelector("#imageModalNext");
  let activeFloor = "";
  let currentItems = data;
  let activeImageIndex = 0;
  const welcomeStorageKey = "designFestaVol63WelcomeSeen";

  const floorNames = {
    west1: "西1F",
    west4: "西4F",
    south1: "南1F",
    south4: "南4F"
  };

  const zoneConfig = {
    A: { floor: "west1", min: 1, max: 149, x1: 14, x2: 39, y1: 82, y2: 58 },
    B: { floor: "west1", min: 1, max: 432, x1: 15, x2: 44, y1: 64, y2: 18 },
    C: { floor: "west1", min: 1, max: 382, x1: 40, x2: 58, y1: 56, y2: 18 },
    E: { floor: "west1", min: 1, max: 250, x1: 74, x2: 92, y1: 55, y2: 28 },
    H: { floor: "south1", min: 1, max: 451, x1: 22, x2: 70, y1: 88, y2: 67 },
    I: { floor: "south1", min: 1, max: 346, x1: 23, x2: 70, y1: 61, y2: 44 },
    J: { floor: "south1", min: 1, max: 463, x1: 23, x2: 71, y1: 33, y2: 14 },
    N: { floor: "west4", min: 1, max: 357, x1: 35, x2: 74, y1: 28, y2: 14 },
    P: { floor: "south4", min: 1, max: 452, x1: 32, x2: 70, y1: 88, y2: 67 },
    Q: { floor: "south4", min: 1, max: 452, x1: 32, x2: 70, y1: 59, y2: 39 },
    R: { floor: "south4", min: 1, max: 471, x1: 32, x2: 70, y1: 31, y2: 13 }
  };

  const sideGalleryImages = [
    { src: "assets/kv.JPG", fileName: "kv.JPG", alt: "デザインフェスタ vol.63 キービジュアル" },
    ...Array.from({ length: 17 }, (_, index) => {
      const number = index + 1;
      return {
        src: `assets/sample_ (${number}).JPG`,
        fileName: `sample_ (${number}).JPG`,
        alt: `デザインフェスタ vol.63 会場写真 ${number}`
      };
    })
  ];

  const sideGalleryItem = {
    name: "デザインフェスタ vol.63",
    artworkImages: sideGalleryImages
  };

  const allModalImages = [sideGalleryItem, ...data].flatMap((item) => {
    return (item.artworkImages || []).map((image, index) => ({ item, image, index }));
  });

  // ---------------------------------------------------------------------------
  // Map helpers
  // ---------------------------------------------------------------------------

  function getPrimaryBooth(item) {
    const match = item.booth.match(/([A-Z])-?(\d+)/);
    if (!match) return null;
    return {
      prefix: match[1],
      number: Number(match[2])
    };
  }

  function boothPosition(item) {
    if (item.positions?.length) {
      const position = item.positions[0];
      return {
        x: position.x,
        y: position.y,
        floor: position.floor,
        label: position.booth
      };
    }

    const booth = getPrimaryBooth(item);
    if (!booth || !zoneConfig[booth.prefix]) return null;
    const config = zoneConfig[booth.prefix];
    const ratio = Math.max(0, Math.min(1, (booth.number - config.min) / (config.max - config.min)));
    const x = config.x1 + (config.x2 - config.x1) * ratio;
    const wave = ((booth.number * 37) % 100) / 100;
    const y = config.y1 + (config.y2 - config.y1) * wave;
    const jitterX = ((((item.id.length + booth.number) * 19) % 100) - 50) / 26;
    const jitterY = ((((item.name.length + booth.number) * 23) % 100) - 50) / 24;
    return {
      x: x + jitterX,
      y: y + jitterY,
      floor: config.floor,
      label: `${booth.prefix}-${booth.number}`
    };
  }

  function itemHasFloor(item, floor) {
    if (item.positions?.length) {
      return item.positions.some((position) => position.floor === floor);
    }
    return boothPosition(item)?.floor === floor;
  }

  function positionsForFloor(item, floor) {
    if (item.positions?.length) {
      return item.positions.filter((position) => position.floor === floor);
    }
    const position = boothPosition(item);
    return position?.floor === floor ? [position] : [];
  }

  function renderOverview(items) {
    for (const floor of mapCanvas.querySelectorAll(".floorMap")) {
      const count = items.filter((item) => itemHasFloor(item, floor.dataset.floor)).length;
      floor.querySelector(".floorCount").textContent = `${count}件`;
      floor.classList.toggle("hasItems", count > 0);
    }
  }

  function renderFloorMarkers(target, items) {
    const markerLayer = target.querySelector(".markerLayer") || target;
    markerLayer.querySelectorAll(".mapMarker").forEach((marker) => marker.remove());
    for (const item of items) {
      for (const position of positionsForFloor(item, activeFloor)) {
        const boothLabel = position.booth || item.booth;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "mapMarker";
        button.dataset.id = item.id;
        button.style.left = `${position.x}%`;
        button.style.top = `${position.y}%`;
        button.setAttribute("aria-label", `${item.name} ${boothLabel}`);
        button.textContent = position.label?.split("-")[0] || position.areaKey || "";
        button.append(createMarkerTooltip(item, boothLabel, position));
        button.addEventListener("mouseenter", () => button.classList.add("isHovered"));
        button.addEventListener("mouseleave", () => button.classList.remove("isHovered"));
        button.addEventListener("focus", () => button.classList.add("isHovered"));
        button.addEventListener("blur", () => button.classList.remove("isHovered"));
        button.addEventListener("click", () => openExhibitorModal(item));
        markerLayer.append(button);
      }
    }
  }

  function createMarkerTooltip(item, boothLabel, position) {
    const tooltip = document.createElement("span");
    tooltip.className = "mapMarkerTooltip";
    if (position.y < 18) tooltip.classList.add("isBelow");
    if (position.x < 16) tooltip.classList.add("isRight");
    if (position.x > 84) tooltip.classList.add("isLeft");

    tooltip.append(createMarkerTooltipThumb(item));

    const text = document.createElement("span");
    text.className = "mapMarkerTooltipText";

    const name = document.createElement("strong");
    name.textContent = item.name;

    const booth = document.createElement("span");
    booth.textContent = boothLabel;

    text.append(name, booth);
    tooltip.append(text);
    return tooltip;
  }

  function createMarkerTooltipThumb(item) {
    const thumbnailSrc = item.thumbnailUrl || item.artworkImages?.[0]?.src || "";
    if (thumbnailSrc) {
      const img = document.createElement("img");
      img.src = thumbnailSrc;
      img.alt = `${item.name}のサムネイル`;
      return img;
    }

    const fallback = document.createElement("span");
    fallback.className = "mapMarkerTooltipFallback";
    fallback.textContent = item.name.slice(0, 2);
    return fallback;
  }

  // ---------------------------------------------------------------------------
  // Modal helpers
  // ---------------------------------------------------------------------------

  function updateModalOpen() {
    document.body.classList.toggle(
      "modalOpen",
      !welcomeModal.hidden || !mapModal.hidden || !exhibitorModal.hidden || !imageModal.hidden
    );
  }

  function hasSeenWelcome() {
    try {
      return localStorage.getItem(welcomeStorageKey) === "true";
    } catch (error) {
      return false;
    }
  }

  function markWelcomeSeen() {
    try {
      localStorage.setItem(welcomeStorageKey, "true");
    } catch (error) {
      // Continue without persistence when localStorage is unavailable.
    }
  }

  function openWelcomeModal() {
    if (hasSeenWelcome()) return;
    welcomeModal.hidden = false;
    updateModalOpen();
    welcomeCloseButton.focus();
  }

  function closeWelcomeModal() {
    if (welcomeModal.hidden) return;
    markWelcomeSeen();
    welcomeModal.hidden = true;
    updateModalOpen();
  }

  function openMapModal() {
    activeFloor = "";
    modalTitle.textContent = "会場マップ";
    mapOverview.hidden = false;
    mapDetail.hidden = true;
    mapModal.hidden = false;
    updateModalOpen();
    mapModal.querySelector(".modalClose").focus();
  }

  function openFloorDetail(floor) {
    activeFloor = floor;
    const officialFloor = floorData[floor];
    const detailMap = document.createElement("div");
    detailMap.className = "detailFloorMap officialFloorMap";

    if (officialFloor?.imageUrl) {
      const image = document.createElement("img");
      image.src = officialFloor.imageUrl;
      image.alt = `${officialFloor.name || floorNames[floor]} 公式Booth Finderマップ`;
      image.loading = "eager";
      detailMap.append(image);
    } else {
      const sourceFloor = mapCanvas.querySelector(`[data-floor="${floor}"]`);
      if (!sourceFloor) return;
      detailMap.append(sourceFloor.cloneNode(true));
    }

    const markerLayer = document.createElement("div");
    markerLayer.className = "markerLayer";
    detailMap.append(markerLayer);
    modalTitle.textContent = `${officialFloor?.name || floorNames[floor]} 詳細マップ`;
    modalMapWrap.replaceChildren(detailMap);
    renderFloorMarkers(detailMap, currentItems);
    renderFloorList(floor);
    mapOverview.hidden = true;
    mapDetail.hidden = false;
    mapModal.hidden = false;
    updateModalOpen();
    backToOverview.focus();
  }

  function showMapOverview() {
    activeFloor = "";
    modalTitle.textContent = "会場マップ";
    mapOverview.hidden = false;
    mapDetail.hidden = true;
  }

  function closeFloorModal() {
    if (mapModal.hidden) return;
    mapModal.hidden = true;
    activeFloor = "";
    updateModalOpen();
  }

  function showImageAt(index) {
    if (!allModalImages.length) return;
    activeImageIndex = (index + allModalImages.length) % allModalImages.length;
    const { item, image, index: itemImageIndex } = allModalImages[activeImageIndex];
    imageModalTitle.textContent = `${item.name} / ${image.fileName || `画像${itemImageIndex + 1}`}`;
    imageModalImg.src = image.src;
    imageModalImg.alt = image.alt || `${item.name}の画像${itemImageIndex + 1}`;
    imageModalPrev.disabled = allModalImages.length <= 1;
    imageModalNext.disabled = allModalImages.length <= 1;
    imageModal.querySelector(".imageStage").scrollTop = 0;
  }

  function openImageModal(item, image, index) {
    const globalIndex = allModalImages.findIndex((entry) => {
      return entry.item === item && entry.image === image && entry.index === index;
    });
    activeImageIndex = globalIndex >= 0 ? globalIndex : 0;
    imageModal.hidden = false;
    showImageAt(activeImageIndex);
    updateModalOpen();
    imageModal.querySelector(".modalClose").focus();
  }

  function closeImageModal() {
    if (imageModal.hidden) return;
    imageModal.hidden = true;
    imageModalImg.removeAttribute("src");
    imageModalImg.alt = "";
    activeImageIndex = 0;
    updateModalOpen();
  }

  function openExhibitorModal(item) {
    exhibitorModalTitle.textContent = `${item.name} / ${item.booth}`;
    exhibitorModalBody.replaceChildren(renderCreatorCard(item, true));
    exhibitorModal.hidden = false;
    updateModalOpen();
    exhibitorModal.querySelector(".modalClose").focus();
  }

  function closeExhibitorModal() {
    if (exhibitorModal.hidden) return;
    exhibitorModal.hidden = true;
    exhibitorModalBody.replaceChildren();
    updateModalOpen();
  }

  // ---------------------------------------------------------------------------
  // Render functions
  // ---------------------------------------------------------------------------

  function renderFloorList(floor) {
    floorList.replaceChildren();
    const floorItems = currentItems.filter((item) => itemHasFloor(item, floor));
    if (!floorItems.length) {
      const empty = document.createElement("p");
      empty.className = "emptyFloor";
      empty.textContent = "この条件に該当する出展者はありません。";
      floorList.append(empty);
      return;
    }
    for (const item of floorItems) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "floorListItem";
      button.dataset.id = item.id;
      button.innerHTML = `<strong>${item.booth}</strong><span>${item.name}</span>`;
      button.addEventListener("click", () => openExhibitorModal(item));
      floorList.append(button);
    }
  }

  function renderSnsLinks(container, sns, variant = "button") {
    const links = [
      { label: "X", url: sns?.x },
      { label: "Instagram", url: sns?.instagram },
      { label: "Bluesky", url: sns?.bluesky },
      { label: "Threads", url: sns?.threads }
    ].filter((link) => link.url);

    if (!links.length) {
      const empty = document.createElement("span");
      empty.className = "emptySns";
      empty.textContent = "未確認";
      container.append(empty);
      return;
    }

    for (const link of links) {
      const a = document.createElement("a");
      a.href = link.url;
      a.target = "_blank";
      a.rel = "noreferrer";
      a.className = variant === "icon" ? "snsIcon" : "";
      a.title = link.label;
      a.setAttribute("aria-label", `${link.label}を開く`);
      a.textContent = link.label;
      container.append(a);
    }
  }

  function renderArtworkImages(container, item) {
    container.replaceChildren();
    const images = item.artworkImages || [];

    if (!images.length) {
      const empty = document.createElement("span");
      empty.className = "emptyArtwork";
      empty.textContent = "画像未登録";
      container.append(empty);
      return;
    }

    images.forEach((image, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "artworkThumb";
      button.title = `${item.name} ${image.fileName || index + 1}`;
      button.setAttribute("aria-label", `${item.name}の画像${index + 1}を開く`);

      const img = document.createElement("img");
      img.src = image.src;
      img.alt = image.alt || `${item.name}の画像${index + 1}`;
      img.loading = "lazy";
      button.append(img);
      button.addEventListener("click", () => openImageModal(item, image, index));
      container.append(button);
    });
  }

  function renderSideGallery() {
    sideGallery.replaceChildren();
    sideGalleryItem.artworkImages.forEach((image, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "sideGalleryThumb";
      button.title = image.fileName;
      button.setAttribute("aria-label", `${image.alt}を開く`);

      const img = document.createElement("img");
      img.src = image.src;
      img.alt = image.alt;
      img.loading = "lazy";
      button.append(img);
      button.addEventListener("click", () => openImageModal(sideGalleryItem, image, index));
      sideGallery.append(button);
    });
  }

  function renderCreatorCard(item, isModal = false) {
    const node = template.content.cloneNode(true);
    const card = node.querySelector(".card");
    card.dataset.cardId = item.id;
    if (isModal) card.classList.add("modalCreatorCard");

    const thumb = node.querySelector(".thumbnail");
    const fallback = node.querySelector(".thumbFallback");
    fallback.textContent = item.name.slice(0, 2);
    if (item.thumbnailUrl) {
      thumb.src = item.thumbnailUrl;
      thumb.alt = `${item.name}のプロフィール画像`;
      fallback.hidden = true;
      thumb.addEventListener("error", () => {
        thumb.removeAttribute("src");
        thumb.hidden = true;
        fallback.hidden = false;
      });
    } else {
      thumb.hidden = true;
      fallback.hidden = false;
    }

    node.querySelector("h2").textContent = item.name;
    node.querySelector(".booth").textContent = item.booth;
    node.querySelector(".officialDescription").textContent = item.description || "SNSプロフィール自己紹介文は未確認です。";
    renderArtworkImages(node.querySelector(".artworkGrid"), item);
    renderSnsLinks(node.querySelector(".cardSnsLinks"), item.sns, "icon");
    return card;
  }

  function render() {
    currentItems = data;

    cards.replaceChildren();
    for (const item of data) {
      cards.append(renderCreatorCard(item));
    }
    renderOverview(data);
    if (!mapModal.hidden && activeFloor) {
      const detailMap = modalMapWrap.querySelector(".detailFloorMap");
      if (detailMap) renderFloorMarkers(detailMap, currentItems);
      renderFloorList(activeFloor);
    }
  }

  // ---------------------------------------------------------------------------
  // Event binding and startup
  // ---------------------------------------------------------------------------

  function bindEvents() {
    openMapButton.addEventListener("click", openMapModal);
    welcomeCloseButton.addEventListener("click", closeWelcomeModal);
    imageModalPrev.addEventListener("click", () => showImageAt(activeImageIndex - 1));
    imageModalNext.addEventListener("click", () => showImageAt(activeImageIndex + 1));
    backToOverview.addEventListener("click", showMapOverview);

    mapCanvas.querySelectorAll(".floorMap").forEach((floor) => {
      floor.addEventListener("click", () => openFloorDetail(floor.dataset.floor));
      floor.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openFloorDetail(floor.dataset.floor);
        }
      });
    });

    mapModal.querySelectorAll("[data-close-modal]").forEach((element) => {
      element.addEventListener("click", closeFloorModal);
    });
    exhibitorModal.querySelectorAll("[data-close-exhibitor-modal]").forEach((element) => {
      element.addEventListener("click", closeExhibitorModal);
    });
    imageModal.querySelectorAll("[data-close-image-modal]").forEach((element) => {
      element.addEventListener("click", closeImageModal);
    });
    document.addEventListener("keydown", handleGlobalKeydown);
  }

  function handleGlobalKeydown(event) {
    if (!imageModal.hidden && event.key === "ArrowLeft") {
      event.preventDefault();
      showImageAt(activeImageIndex - 1);
      return;
    }
    if (!imageModal.hidden && event.key === "ArrowRight") {
      event.preventDefault();
      showImageAt(activeImageIndex + 1);
      return;
    }
    if (event.key !== "Escape") return;

    if (!welcomeModal.hidden) closeWelcomeModal();
    else if (!imageModal.hidden) closeImageModal();
    else if (!exhibitorModal.hidden) closeExhibitorModal();
    else closeFloorModal();
  }

  function init() {
    bindEvents();
    render();
    renderSideGallery();
    openWelcomeModal();
  }

  init();
})();
