/**
 * Shared serialisation options: expose `id` instead of `_id`, drop `__v`,
 * and remove any fields listed in `hidden`.
 */
export function jsonOptions(hidden = []) {
  return {
    virtuals: true,
    versionKey: false,
    transform: (doc, ret) => {
      delete ret._id;
      for (const field of hidden) delete ret[field];
      return ret;
    },
  };
}
