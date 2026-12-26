export const ALLOWED_GENRES = [
  'Fantasy',
  'Romance',
  'Mystery',
  'Thriller',
  'Science Fiction',
  'Horror',
  'Historical Fiction',
  'Self-Help',
  'Biography & Autobiography',
  'Adventure',
  'Memoir',
  'Young Adult (YA)',
  'Contemporary Fiction',
  'Dystopian',
  'Business & Money',
  'History',
  'Classics',
  'True Crime',
  'Graphic Novel',
  'Other',
]

export const READING_STATUS_OPTIONS = [
  { value: 'WANT_TO_READ', label: 'Want to Read' },
  { value: 'READING', label: 'Currently Reading' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'ON_HOLD', label: 'On Hold' },
]

const ALLOWED_STATUS_SET = new Set(
  READING_STATUS_OPTIONS.map((option) => option.value)
)
const ALLOWED_GENRE_SET = new Set(ALLOWED_GENRES)

export function validateTextWithLetters(rawValue, fieldLabel, maxLength) {
  const trimmed = String(rawValue ?? '').trim()
  if (!trimmed) {
    return `${fieldLabel} is required.`
  }
  const nonWhitespace = trimmed.replace(/\s+/g, '')
  const letters = trimmed.match(/\p{L}/gu) || []
  if (nonWhitespace.length < 3 || letters.length < 3) {
    return `${fieldLabel} must contain at least 3 letters.`
  }
  if (trimmed.length > maxLength) {
    return `${fieldLabel} must be ${maxLength} characters or fewer.`
  }
  return ''
}

export function validateTotalPages(rawValue) {
  const trimmed = String(rawValue ?? '').trim()
  if (!trimmed) {
    return 'Total pages is required.'
  }
  if (!/^\d+$/.test(trimmed)) {
    return 'Total pages must be a positive whole number.'
  }
  const num = Number(trimmed)
  if (!Number.isInteger(num) || num < 1) {
    return 'Total pages must be at least 1.'
  }
  if (num > 100000) {
    return 'Total pages cannot exceed 100000.'
  }
  return ''
}

export function validateReadingStatus(rawValue) {
  const trimmed = String(rawValue ?? '').trim()
  if (!trimmed || !ALLOWED_STATUS_SET.has(trimmed)) {
    return 'Reading status is required.'
  }
  return ''
}

export function validateGenre(rawValue) {
  const trimmed = String(rawValue ?? '').trim()
  if (!trimmed) {
    return 'Genre is required.'
  }
  if (!ALLOWED_GENRE_SET.has(trimmed)) {
    return 'Please select a valid genre from the list.'
  }
  return ''
}

export function validateDescription(rawValue) {
  const trimmed = String(rawValue ?? '').trim()
  if (!trimmed) {
    return 'Description is required.'
  }
  const nonWhitespace = trimmed.replace(/\s+/g, '')
  if (nonWhitespace.length < 20) {
    return 'Description must contain at least 20 non-space characters.'
  }
  return ''
}

export function validatePublishedYear(rawValue) {
  const trimmed = String(rawValue ?? '').trim()
  if (!trimmed) return ''
  if (!/^\d{4}$/.test(trimmed)) {
    return 'Published year must be a valid 4-digit year.'
  }
  const year = Number(trimmed)
  const currentYear = new Date().getFullYear()
  if (year < 1000 || year > currentYear) {
    return `Published year must be between 1000 and ${currentYear}.`
  }
  return ''
}

export function validatePurchaseDate(rawValue) {
  const trimmed = String(rawValue ?? '').trim()
  if (!trimmed) return ''
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return 'Purchase date must be a valid date.'
  }
  const [y, m, d] = trimmed.split('-').map(Number)
  const dateObj = new Date(Date.UTC(y, m - 1, d))
  if (
    dateObj.getUTCFullYear() !== y ||
    dateObj.getUTCMonth() !== m - 1 ||
    dateObj.getUTCDate() !== d
  ) {
    return 'Purchase date must be a valid calendar date.'
  }
  return ''
}

export function validatePurchasePrice(rawValue) {
  const trimmed = String(rawValue ?? '').trim()
  if (!trimmed) return ''
  const num = Number(trimmed)
  if (!Number.isFinite(num) || Number.isNaN(num)) {
    return 'Purchase price must be a valid number.'
  }
  if (num < 0) {
    return 'Purchase price cannot be negative.'
  }
  return ''
}

export function validateBookForm({
  title,
  author,
  totalPages,
  currentPage,
  readingStatus,
  genre,
  publisher,
  publishedYear,
  purchaseDate,
  purchasePrice,
  description,
  hasCoverImage = true,
}) {
  const errors = {}

  const titleErr = validateTextWithLetters(title, 'Book name', 255)
  if (titleErr) errors.title = titleErr

  const authorErr = validateTextWithLetters(author, 'Author', 150)
  if (authorErr) errors.author = authorErr

  const totalPagesErr = validateTotalPages(totalPages)
  if (totalPagesErr) errors.totalPages = totalPagesErr

  const statusErr = validateReadingStatus(readingStatus)
  if (statusErr) errors.readingStatus = statusErr

  const trimmedCurrent = String(currentPage ?? '0').trim()
  if (trimmedCurrent !== '') {
    if (!/^\d+$/.test(trimmedCurrent)) {
      errors.currentPage = 'Current page must be a non-negative whole number.'
    } else if (!totalPagesErr) {
      const parsedTotal = Number(String(totalPages).trim())
      const parsedCurrent = Number(trimmedCurrent)
      if (parsedCurrent > parsedTotal) {
        errors.currentPage = `Current page cannot exceed total pages (${parsedTotal}).`
      }
    }
  }

  const genreErr = validateGenre(genre)
  if (genreErr) errors.genre = genreErr

  if (String(publisher ?? '').trim().length > 150) {
    errors.publisher = 'Publisher must be 150 characters or fewer.'
  }

  const yearErr = validatePublishedYear(publishedYear)
  if (yearErr) errors.publishedYear = yearErr

  const dateErr = validatePurchaseDate(purchaseDate)
  if (dateErr) errors.purchaseDate = dateErr

  if (!yearErr && !dateErr) {
    const trimmedYear = String(publishedYear ?? '').trim()
    const trimmedDate = String(purchaseDate ?? '').trim()
    if (trimmedYear && trimmedDate) {
      const pubYear = Number(trimmedYear)
      const purchaseYear = Number(trimmedDate.slice(0, 4))
      if (pubYear > purchaseYear) {
        errors.publishedYear = `Published year must be ${purchaseYear} or earlier (same as or before purchase date).`
      }
    }
  }

  const priceErr = validatePurchasePrice(purchasePrice)
  if (priceErr) errors.purchasePrice = priceErr

  if (!hasCoverImage) {
    errors.coverImage = 'Book cover image is required.'
  }

  const descriptionErr = validateDescription(description)
  if (descriptionErr) errors.description = descriptionErr

  return errors
}
