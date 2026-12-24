import { ALLOWED_PHOTO_TYPES, MAX_PHOTOS, MAX_PHOTO_BYTES } from './constants.js';
import { formatBytes, getTodayInputDate } from './format.js';

export function validateReportValues(values) {
  const errors = {};
  const title = values.title?.trim() || '';
  const description = values.description?.trim() || '';
  const area = values.area?.trim() || '';
  const city = values.city?.trim() || '';
  const eventDate = values.eventDate || '';

  if (title.length < 3) errors.title = 'Title must be at least 3 characters';
  else if (title.length > 120) errors.title = 'Title must be at most 120 characters';

  if (description.length < 10) errors.description = 'Description must be at least 10 characters';
  else if (description.length > 2000) {
    errors.description = 'Description must be at most 2000 characters';
  }

  if (!values.category) errors.category = 'Select an item category';

  if (area.length < 2) errors['location.area'] = 'Area or landmark must be at least 2 characters';
  else if (area.length > 160) errors['location.area'] = 'Area must be at most 160 characters';

  if (city.length < 2) errors['location.city'] = 'City must be at least 2 characters';
  else if (city.length > 80) errors['location.city'] = 'City must be at most 80 characters';

  if (!eventDate) {
    errors.eventDate = 'Select the date this item was lost or found';
  } else if (eventDate > getTodayInputDate()) {
    errors.eventDate = 'Date cannot be in the future';
  }

  return errors;
}

export const photoIdentity = (file) => `${file.name}|${file.size}|${file.lastModified}`;

export function validatePhotoSelection(selectedFiles, existingCount = 0, alreadySelected = []) {
  const validFiles = [];
  const seen = new Set(alreadySelected.map(photoIdentity));
  const messages = [];
  const remainingSlots = Math.max(0, MAX_PHOTOS - existingCount);

  for (const file of selectedFiles) {
    if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
      messages.push(`${file.name}: only JPEG, PNG, or WebP images are supported.`);
      continue;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      messages.push(
        `${file.name} (${formatBytes(file.size)}) exceeds the 5 MB per-photo size limit.`,
      );
      continue;
    }
    if (seen.has(photoIdentity(file))) {
      messages.push(`${file.name} is already selected.`);
      continue;
    }
    if (validFiles.length >= remainingSlots) {
      messages.push(`A report can include at most ${MAX_PHOTOS} photos in total.`);
      break;
    }
    seen.add(photoIdentity(file));
    validFiles.push(file);
  }

  return { validFiles, messages };
}
