const STORAGE_KEY = 'codealpha_saved_gallery_v1';

document.addEventListener('DOMContentLoaded', () => {
  const galleryGrid = document.getElementById('galleryGrid');
  const filterButtons = document.querySelectorAll('.filter-btn');
  const searchInput = document.getElementById('searchInput');
  const clearSearchBtn = document.getElementById('clearSearchBtn');
  const photoCount = document.getElementById('photoCount');
  const emptyState = document.getElementById('emptyState');
  const emptyStateText = document.getElementById('emptyStateText');
  const resetFiltersBtn = document.getElementById('resetFiltersBtn');

  const toggleUploadBtn = document.getElementById('toggleUploadBtn');
  const uploadPanel = document.getElementById('uploadPanel');
  const uploadForm = document.getElementById('uploadForm');
  const cancelUploadBtn = document.getElementById('cancelUploadBtn');
  const photoTitleInput = document.getElementById('photoTitle');
  const photoCategoryInput = document.getElementById('photoCategory');
  const photoFileInput = document.getElementById('photoFile');
  const photoUrlInput = document.getElementById('photoUrl');
  const uploadHint = document.getElementById('uploadHint');

  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const closeBtn = document.getElementById('closeBtn');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');

  let photos = loadPhotos();
  let activeCategory = 'all';
  let visiblePhotos = [];
  let currentIndex = 0;

  function loadPhotos() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function savePhotos() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(photos));
      return true;
    } catch {
      return false;
    }
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  }

  function formatCategory(cat) {
    return cat ? cat.charAt(0).toUpperCase() + cat.slice(1) : 'Custom';
  }

  function renderGallery() {
    const query = (searchInput?.value || '').trim().toLowerCase();

    visiblePhotos = photos.filter((photo) => {
      const cat = (photo.category || '').toLowerCase();
      const title = (photo.title || '').toLowerCase();
      const matchesCategory = activeCategory === 'all' || cat === activeCategory;
      const matchesSearch = !query || title.includes(query) || cat.includes(query);
      return matchesCategory && matchesSearch;
    });

    galleryGrid.innerHTML = '';

    visiblePhotos.forEach((photo) => {
      const figure = document.createElement('figure');
      figure.className = 'gallery-item';
      figure.dataset.id = photo.id;
      figure.dataset.category = photo.category;

      const img = document.createElement('img');
      img.src = photo.src;
      img.alt = photo.title;
      img.loading = 'lazy';

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'delete-photo-btn';
      removeBtn.textContent = 'Delete';
      removeBtn.setAttribute('aria-label', `Delete ${photo.title}`);

      const figcaption = document.createElement('figcaption');
      const heading = document.createElement('h3');
      heading.textContent = photo.title;

      const badge = document.createElement('span');
      badge.textContent = formatCategory(photo.category);

      figcaption.append(heading, badge);
      figure.append(img, removeBtn, figcaption);
      galleryGrid.append(figure);
    });

    const totalSaved = photos.length;
    const shownCount = visiblePhotos.length;
    photoCount.textContent = `${shownCount} ${shownCount === 1 ? 'photo' : 'photos'}`;

    if (totalSaved === 0) {
      emptyState.hidden = false;
      emptyStateText.textContent =
        'No photos saved yet. Click "+ Add Photo" to add an image from your PC or URL.';
      resetFiltersBtn.hidden = true;
    } else if (shownCount === 0) {
      emptyState.hidden = false;
      emptyStateText.textContent = 'No saved photos match your current search or filter.';
      resetFiltersBtn.hidden = false;
    } else {
      emptyState.hidden = true;
    }
  }

  function updateLightboxContent() {
    if (!visiblePhotos.length) return;
    const photo = visiblePhotos[currentIndex];
    lightboxImg.src = photo.src;
    lightboxImg.alt = photo.title;
    lightboxCaption.textContent = `${photo.title} — ${formatCategory(photo.category)}`;
  }

  function openLightboxById(id) {
    const idx = visiblePhotos.findIndex((p) => p.id === id);
    if (idx === -1) return;
    currentIndex = idx;
    updateLightboxContent();
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
    closeBtn.focus();
  }

  function closeLightbox() {
    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
  }

  function showNextImage() {
    if (!visiblePhotos.length) return;
    currentIndex = (currentIndex + 1) % visiblePhotos.length;
    updateLightboxContent();
  }

  function showPrevImage() {
    if (!visiblePhotos.length) return;
    currentIndex = (currentIndex - 1 + visiblePhotos.length) % visiblePhotos.length;
    updateLightboxContent();
  }

  galleryGrid.addEventListener('click', (event) => {
    const deleteBtn = event.target.closest('.delete-photo-btn');
    if (deleteBtn) {
      event.stopPropagation();
      const figure = deleteBtn.closest('.gallery-item');
      const id = figure?.dataset.id;
      if (!id) return;
      photos = photos.filter((item) => item.id !== id);
      savePhotos();
      renderGallery();
      return;
    }

    const figure = event.target.closest('.gallery-item');
    if (figure?.dataset.id) {
      openLightboxById(figure.dataset.id);
    }
  });

  toggleUploadBtn.addEventListener('click', () => {
    uploadPanel.classList.toggle('open');
    uploadHint.classList.remove('error');
    uploadHint.textContent =
      'Choose a file from your PC or paste an image URL. Added photos save automatically in this browser.';
  });

  cancelUploadBtn.addEventListener('click', () => {
    uploadForm.reset();
    uploadPanel.classList.remove('open');
  });

  uploadForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const title = (photoTitleInput?.value || '').trim();
    const category = photoCategoryInput?.value || 'custom';
    const file = photoFileInput?.files?.[0];
    const url = (photoUrlInput?.value || '').trim();

    if (!title) return;

    let imageSrc = '';
    try {
      if (file) {
        imageSrc = await readFileAsDataUrl(file);
      } else if (url) {
        imageSrc = url;
      } else {
        uploadHint.textContent = 'Please select a file from your PC or enter an image URL.';
        uploadHint.classList.add('error');
        return;
      }
    } catch {
      uploadHint.textContent = 'Could not read that image file. Try another image or URL.';
      uploadHint.classList.add('error');
      return;
    }

    const newPhoto = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title,
      category,
      src: imageSrc
    };

    photos = [newPhoto, ...photos];
    const saved = savePhotos();

    if (!saved) {
      photos = photos.slice(1);
      uploadHint.textContent =
        'Storage limit reached for this file size. Try a smaller image or use an image URL.';
      uploadHint.classList.add('error');
      return;
    }

    uploadForm.reset();
    uploadPanel.classList.remove('open');
    renderGallery();
  });

  filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      activeCategory = button.dataset.filter || 'all';
      filterButtons.forEach((btn) => btn.classList.toggle('active', btn === button));
      renderGallery();
    });
  });

  searchInput.addEventListener('input', renderGallery);

  clearSearchBtn.addEventListener('click', () => {
    searchInput.value = '';
    renderGallery();
    searchInput.focus();
  });

  resetFiltersBtn.addEventListener('click', () => {
    activeCategory = 'all';
    searchInput.value = '';
    filterButtons.forEach((btn) => btn.classList.toggle('active', btn.dataset.filter === 'all'));
    renderGallery();
  });

  closeBtn.addEventListener('click', closeLightbox);
  nextBtn.addEventListener('click', showNextImage);
  prevBtn.addEventListener('click', showPrevImage);

  lightbox.addEventListener('click', (event) => {
    if (event.target === lightbox) closeLightbox();
  });

  document.addEventListener('keydown', (event) => {
    if (!lightbox.classList.contains('open')) return;
    if (event.key === 'Escape') closeLightbox();
    else if (event.key === 'ArrowRight') showNextImage();
    else if (event.key === 'ArrowLeft') showPrevImage();
  });

  renderGallery();
});