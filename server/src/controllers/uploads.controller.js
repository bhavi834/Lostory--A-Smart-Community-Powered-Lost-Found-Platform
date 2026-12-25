import { Report } from '../models/Report.js';
import { AppError } from '../utils/AppError.js';
import { uploadDir } from '../utils/photoStorage.js';

const SAFE_FILENAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

/**
 * Serves a stored photo. A photo is only visible while its report is: photos of a closed report
 * are private to the owner, like the report itself, and files no report refers to are not served.
 */
export async function servePhoto(req, res) {
  const { filename } = req.params;
  if (!SAFE_FILENAME.test(filename)) throw AppError.notFound('Photo');

  const report = await Report.findOne({ 'photos.filename': filename }).select('status owner');
  const hidden = report?.status === 'closed' && !report.owner.equals(req.user?._id);
  if (!report || hidden) throw AppError.notFound('Photo');

  res.set('Cross-Origin-Resource-Policy', 'cross-origin');
  // Browser-only caching, so a shared cache cannot keep serving a photo after its report closes.
  res.set('Cache-Control', 'private, max-age=3600');
  await new Promise((resolve, reject) => {
    res.sendFile(filename, { root: uploadDir, dotfiles: 'deny' }, (err) => (err ? reject(err) : resolve()));
  }).catch((err) => {
    if (err.code === 'ENOENT' || err.status === 404) throw AppError.notFound('Photo');
    throw err;
  });
}
