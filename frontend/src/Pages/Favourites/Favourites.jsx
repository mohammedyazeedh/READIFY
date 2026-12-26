import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { extractApiError } from '../../api/authApi'
import { fetchFavourites, removeFromFavourites } from '../../api/favouritesApi'
import {
  BookOpenIcon,
  CheckCircleIcon,
  HeartIcon,
} from '../../components/DashboardIcons'
import { CloseIcon } from '../../Partials/Navbar/NavbarIcons'
import { resolveMediaUrl } from '../../utils/mediaUrl'
import { AlertCircleIcon } from '../Login/LoginIcons'
import '../Home/Home.css'
import './Favourites.css'

function Favourites() {
  const [favourites, setFavourites] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [apiError, setApiError] = useState('')
  const [statusNotice, setStatusNotice] = useState('')
  const [removingId, setRemovingId] = useState(null)

  const loadFavourites = useCallback(async () => {
    setIsLoading(true)
    setApiError('')
    try {
      const items = await fetchFavourites()
      setFavourites(items)
    } catch (error) {
      setApiError(extractApiError(error, 'Unable to load your favourites.'))
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    fetchFavourites()
      .then((items) => {
        if (active) {
          setFavourites(items)
          setApiError('')
        }
      })
      .catch((error) => {
        if (active) {
          setApiError(
            extractApiError(error, 'Unable to load your favourites.')
          )
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const handleRemoveFavourite = async (item) => {
    if (removingId) return
    setRemovingId(item.book_id)
    setApiError('')
    try {
      await removeFromFavourites(item.book_id)
      setFavourites((prev) =>
        prev.filter((fav) => fav.book_id !== item.book_id)
      )
      setStatusNotice(`Removed "${item.title}" from your Favourites.`)
    } catch (error) {
      setApiError(
        extractApiError(error, 'Unable to remove book from favourites.')
      )
    } finally {
      setRemovingId(null)
    }
  }

  return (
    <div className="favourites-page">
      <header className="fav-header">
        <div className="fav-header__text">
          <h1 className="fav-header__title">Favourites</h1>
          <p className="fav-header__subtitle">
            Your most loved books, curated in one place.
          </p>
        </div>

        {!isLoading && (
          <div className="fav-count-pill tabular-nums" aria-live="polite">
            <span className="fav-count-pill__num">{favourites.length}</span>
            <span>{favourites.length === 1 ? 'Saved Book' : 'Saved Books'}</span>
          </div>
        )}
      </header>

      {apiError && (
        <div className="dash-banner dash-banner--error" role="alert">
          <AlertCircleIcon className="dash-banner__icon" />
          <div className="dash-banner__body">{apiError}</div>
          <button
            type="button"
            className="dash-btn dash-btn--secondary dash-btn--sm"
            onClick={loadFavourites}
          >
            Retry
          </button>
        </div>
      )}

      {statusNotice && (
        <div className="dash-banner dash-banner--success" role="status">
          <CheckCircleIcon className="dash-banner__icon" />
          <div className="dash-banner__body">{statusNotice}</div>
          <button
            type="button"
            className="dash-btn dash-btn--secondary dash-btn--sm"
            onClick={() => setStatusNotice('')}
          >
            Dismiss
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="favourites-grid" aria-busy="true" aria-label="Loading favourites">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="skeleton-card fav-skeleton-card" />
          ))}
        </div>
      ) : favourites.length === 0 ? (
        <div className="fav-empty-state">
          <div className="fav-empty-state__icon" aria-hidden="true">
            <HeartIcon className="dash-icon-lg" />
          </div>
          <p className="fav-empty-state__message">
            You have not added any favourite books yet.
          </p>
          <div className="fav-empty-state__actions">
            <Link to="/library" className="fav-empty-state__cta">
              Explore My Library
            </Link>
          </div>
        </div>
      ) : (
        <div className="favourites-grid">
          {favourites.map((item) => {
            const coverUrl = item.cover_image
              ? resolveMediaUrl(item.cover_image)
              : ''
            const detailsPath = item.library_id
              ? `/library/${item.library_id}`
              : null

            const artwork = (
              <div className="fav-card__artwork">
                {coverUrl ? (
                  <img
                    src={coverUrl}
                    alt={`${item.title} cover`}
                    className="fav-card__cover-img"
                  />
                ) : (
                  <div className="fav-card__cover-fallback" aria-hidden="true">
                    <BookOpenIcon className="dash-icon-lg" />
                  </div>
                )}
                <span className="fav-card__spine-crease" aria-hidden="true" />
              </div>
            )

            return (
              <article key={item.id} className="fav-card">
                <div className="fav-card__cover-stage">
                  {detailsPath ? (
                    <Link
                      to={detailsPath}
                      className="fav-card__cover-link"
                      aria-label={`View details for ${item.title}`}
                    >
                      {artwork}
                    </Link>
                  ) : (
                    artwork
                  )}

                  <button
                    type="button"
                    className="fav-card__remove-icon"
                    aria-label={`Remove ${item.title} from favourites`}
                    title="Remove from favourites"
                    onClick={() => handleRemoveFavourite(item)}
                    disabled={removingId === item.book_id}
                  >
                    <CloseIcon className="dash-icon-sm" />
                  </button>
                </div>

                <div className="fav-card__body">
                  <div className="fav-card__meta">
                    {detailsPath ? (
                      <Link to={detailsPath} className="fav-card__title-link">
                        <h2 className="fav-card__title">{item.title}</h2>
                      </Link>
                    ) : (
                      <h2 className="fav-card__title">{item.title}</h2>
                    )}
                    <p className="fav-card__author">{item.author}</p>
                    {item.description && (
                      <p className="fav-card__desc">{item.description}</p>
                    )}
                  </div>

                  {detailsPath && (
                    <div className="fav-card__actions">
                      <Link to={detailsPath} className="fav-card__details-btn">
                        View Book Details
                      </Link>
                    </div>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default Favourites
