import { Link } from 'react-router-dom'
import {
  ArrowRightIcon,
  BookOpenIcon,
  HeartIcon,
  LibraryBooksIcon,
  PlusIcon,
} from './DashboardIcons'

function QuickActions({ onAddBook }) {
  return (
    <section
      className="dash-section dash-card"
      aria-labelledby="quick-actions-heading"
    >
      <div className="dash-section__header">
        <div>
          <h2 id="quick-actions-heading" className="dash-section__title">
            Quick Actions
          </h2>
          <p className="dash-section__subtitle">
            Jump straight into your daily library workflows.
          </p>
        </div>
      </div>

      <div className="quick-actions-list">
        <button
          type="button"
          className="quick-action-item"
          onClick={onAddBook}
        >
          <span className="quick-action-item__icon quick-action-item__icon--primary">
            <PlusIcon className="dash-icon-sm" />
          </span>
          <span className="quick-action-item__text">
            <span className="quick-action-item__title">Add New Book</span>
            <span className="quick-action-item__desc">
              Save a new title to your collection
            </span>
          </span>
          <ArrowRightIcon className="quick-action-item__arrow" />
        </button>

        <Link to="/library" className="quick-action-item">
          <span className="quick-action-item__icon">
            <LibraryBooksIcon className="dash-icon-sm" />
          </span>
          <span className="quick-action-item__text">
            <span className="quick-action-item__title">View My Library</span>
            <span className="quick-action-item__desc">
              Browse shelves and reading statuses
            </span>
          </span>
          <ArrowRightIcon className="quick-action-item__arrow" />
        </Link>

        <Link to="/library" className="quick-action-item">
          <span className="quick-action-item__icon">
            <BookOpenIcon className="dash-icon-sm" />
          </span>
          <span className="quick-action-item__text">
            <span className="quick-action-item__title">
              Update Reading Progress
            </span>
            <span className="quick-action-item__desc">
              Select any book in My Library to update pages
            </span>
          </span>
          <ArrowRightIcon className="quick-action-item__arrow" />
        </Link>

        <Link to="/favourites" className="quick-action-item">
          <span className="quick-action-item__icon">
            <HeartIcon className="dash-icon-sm" />
          </span>
          <span className="quick-action-item__text">
            <span className="quick-action-item__title">View Favourites</span>
            <span className="quick-action-item__desc">
              Revisit your top-rated books
            </span>
          </span>
          <ArrowRightIcon className="quick-action-item__arrow" />
        </Link>
      </div>
    </section>
  )
}

export default QuickActions
