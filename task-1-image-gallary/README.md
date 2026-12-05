# Image Gallery — CodeAlpha Task 1

A responsive web image gallery built with HTML, CSS, and JavaScript that lets you add images from your PC or via image URL, save them automatically in the browser, search, filter by category, and view images in a lightbox.

## Features
- **Add Images:** Upload an image file from your computer or add one using a direct image URL.
- **Auto-Save (`localStorage`):** Added images stay saved after refreshing the page, and you can delete individual photos anytime.
- **Search & Category Filter:** Search saved photos by title or category, or filter using `All`, `Nature`, `Architecture`, `Street`, and `Custom`.
- **Lightbox Modal:** Click any image to view it full-size, cycle through photos with the Next/Previous buttons or `ArrowLeft`/`ArrowRight` keys, and close with `Escape` or by clicking outside the image.
- **Responsive Design:** Adjusts across desktop, tablet, and mobile screens.

## Files in This Folder
- `index.html` — Page layout, upload form, search/filter controls, gallery grid, and lightbox modal.
- `style.css` — Responsive styling, hover effects, upload panel layout, and lightbox overlay.
- `script.js` — `localStorage` saving/loading, image upload handling, search/category filtering, and lightbox controls.

## How to Run
1. Open `index.html` directly in your browser or run it with **Live Server** in VS Code.
2. Click **+ Add Photo**, enter a title, select a category, pick an image from your PC or paste an image URL, and click **Save to Gallery**.