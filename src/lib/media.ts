/** Address of a picture or a sound. The version changes with the files, so nobody keeps an old drawing in cache. */
export const media = (file: string): string => `/media/${file}?v=${process.env.MEDIA_VERSION}`;
export const audio = (file: string): string => `/audio/${file}?v=${process.env.MEDIA_VERSION}`;
