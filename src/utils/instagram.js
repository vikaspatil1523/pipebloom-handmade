// Home page Instagram photos are uploaded in Admin. Old post links saved earlier are skipped.
export const isPhoto = (value = '') => /^https?:\/\//.test(value) && !/^https?:\/\/(www\.)?instagram\.com\//.test(value)
