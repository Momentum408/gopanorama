(() => {
  for (const menu of document.querySelectorAll(".catalogue-menu")) {
    const summary = menu.querySelector("summary");
    menu.addEventListener("click", (event) => {
      if (summary.contains(event.target)) event.stopPropagation();
      if (event.target.closest("a")) menu.open = false;
    });
    menu.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || !menu.open) return;
      event.stopPropagation();
      menu.open = false;
      summary.focus();
    });
    document.addEventListener("click", (event) => {
      if (!menu.contains(event.target)) menu.open = false;
    });
  }

  const gallery = document.querySelector(".catalogue-gallery");
  if (typeof gallery?.showModal !== "function") return;

  const links = [...document.querySelectorAll(".project-stages a, .more-projects-grid .stage-frame, .review-photo-grid a, .inspiration-photo")];
  const photos = links.map((link) => {
    const image = link.querySelector("img");
    const comparison = link.querySelector(".inspiration-comparison");
    const project = link.closest("article").querySelector("h2, h3, h4").textContent;
    const stage = link.dataset.galleryStage
      ?? link.closest(".stage")?.querySelector("h3").textContent
      ?? link.closest(".review-photo-stage")?.getAttribute("aria-label")
      ?? (link.closest(".review-photos") ? "Reviewer photo" : "Finished work");
    return {
      group: link.closest("[data-gallery-group]")?.dataset.galleryGroup ?? "projects",
      comparison,
      src: image.src,
      description: image.alt,
      caption: `${project} · ${stage}`,
      filter: getComputedStyle(image).filter,
    };
  });
  const image = gallery.querySelector(".gallery-photo");
  const comparisonArea = gallery.querySelector(".gallery-comparison");
  const caption = gallery.querySelector(".gallery-caption");
  const count = gallery.querySelector(".gallery-count");
  const error = gallery.querySelector(".gallery-error");
  const closeButton = gallery.querySelector(".gallery-close");
  let activePhotos = [];
  let current = 0;
  let opener;

  function showPhoto(index) {
    current = (index + activePhotos.length) % activePhotos.length;
    const photo = activePhotos[current];
    error.hidden = true;
    if (comparisonArea) {
      comparisonArea.hidden = !photo.comparison;
      comparisonArea.replaceChildren();
    }
    image.hidden = Boolean(photo.comparison);
    if (photo.comparison) {
      comparisonArea.append(photo.comparison.cloneNode(true));
    } else {
      image.alt = photo.description;
      image.style.filter = photo.filter;
      image.src = photo.src;
    }
    caption.textContent = photo.caption;
    count.textContent = `${current + 1} / ${activePhotos.length}`;
  }

  links.forEach((link, index) => {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      const selected = photos[index];
      activePhotos = photos.filter((photo) => photo.group === selected.group);
      showPhoto(activePhotos.indexOf(selected));
      gallery.showModal();
    });
  });

  image.addEventListener("error", () => {
    if (activePhotos[current]?.comparison) return;
    image.hidden = true;
    error.hidden = false;
  });
  closeButton.addEventListener("click", () => gallery.close());
  gallery.querySelector(".gallery-prev").addEventListener("click", () => showPhoto(current - 1));
  gallery.querySelector(".gallery-next").addEventListener("click", () => showPhoto(current + 1));
  gallery.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      showPhoto(current + (event.key === "ArrowLeft" ? -1 : 1));
    }
  });
  gallery.addEventListener("click", (event) => {
    if (event.target === gallery) gallery.close();
  });
  gallery.addEventListener("close", () => opener?.focus({ preventScroll: true }));
})();
