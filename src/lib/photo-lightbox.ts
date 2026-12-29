// Opens a photo from a grid or a swipe row full screen, with the rest of its group
// to swipe through. The browser's <dialog> handles focus and the Escape key.
import { connectRow, controlsHtml, icon } from './photo-row';
import { track } from './track';

const groups = document.querySelectorAll<HTMLElement>('.photo-grid-photos, .photo-swipe-photos');

for (const group of groups) {
  const photos = [...group.querySelectorAll('img')];
  photos.forEach((photo, index) => {
    photo.tabIndex = 0;
    photo.setAttribute('role', 'button');
    photo.setAttribute('aria-label', `Enlarge photo: ${photo.alt}`);
    photo.addEventListener('click', () => open(photos, index));
    photo.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      open(photos, index);
    });
  });
}

function open(photos: HTMLImageElement[], index: number) {
  const dialog = document.createElement('dialog');
  dialog.className = 'lightbox';
  dialog.setAttribute('aria-label', 'Photos');
  dialog.innerHTML = `
    <div class="lightbox-photos"></div>
    <div class="lightbox-controls">
      <button type="button" aria-label="Close" data-close>${icon('M18 6 6 18M6 6l12 12')}</button>
      ${controlsHtml}
    </div>`;
  const row = dialog.querySelector<HTMLElement>('.lightbox-photos')!;
  const controls = dialog.querySelector<HTMLElement>('.lightbox-controls')!;

  for (const photo of photos) {
    const slide = document.createElement('figure');
    const image = new Image();
    image.alt = photo.alt;
    image.sizes = '100vw';
    image.srcset = photo.srcset;
    image.src = photo.src;
    slide.append(image);
    const caption = photo.parentElement?.querySelector(':scope > figcaption');
    if (caption) slide.append(caption.cloneNode(true));
    row.append(slide);
  }

  document.body.append(dialog);
  dialog.showModal();
  track('Post', { clicked: 'Photo' });
  // Browsers that color their bars from theme-color
  const themeColor = document.createElement('meta');
  themeColor.name = 'theme-color';
  themeColor.content = getComputedStyle(dialog).backgroundColor;
  document.head.append(themeColor);
  const { show, go } = connectRow(row, controls);
  show(index, 'instant');

  dialog.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    go(event.key === 'ArrowLeft' ? -1 : 1);
  });
  // A click on the dark area around a photo closes it too.
  row.addEventListener('click', (event) => {
    const { target } = event;
    if (target instanceof HTMLImageElement ? !isOnPhoto(target, event) : target instanceof HTMLElement && target.matches('.lightbox-photos, figure')) {
      dialog.close();
    }
  });
  dialog.querySelector('[data-close]')!.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    dialog.remove();
    themeColor.remove();
    photos[index].focus({ preventScroll: true });
  });
}

// The image box is bigger than the photo inside it (object-fit: contain), so work out where the photo is.
function isOnPhoto(image: HTMLImageElement, { clientX, clientY }: MouseEvent) {
  const box = image.getBoundingClientRect();
  const scale = Math.min(box.width / image.naturalWidth, box.height / image.naturalHeight);
  return (
    Math.abs(clientX - (box.left + box.width / 2)) <= (image.naturalWidth * scale) / 2 &&
    Math.abs(clientY - (box.top + box.height / 2)) <= (image.naturalHeight * scale) / 2
  );
}
