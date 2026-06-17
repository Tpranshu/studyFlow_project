import { useState, useEffect, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { notesService } from '../../services/database'
import toast from 'react-hot-toast'
import {
  Search,
  Filter,
  Grid,
  List,
  MoreVertical,
  Download,
  Trash2,
  FileText,
  Book,
  Brain,
  SortAsc,
  SortDesc,
  FolderOpen
} from 'lucide-react'

export default function NotesLibrary() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [notes, setNotes] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [viewMode, setViewMode] = useState('grid')
  const [sortBy, setSortBy] = useState('date')
  const [sortOrder, setSortOrder] = useState('desc')
  const [selectedType, setSelectedType] = useState('all')
  const [showFilters, setShowFilters] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState(null)

  useEffect(() => {
    loadNotes()
  }, [user])

  const loadNotes = async () => {
    try {
      const data = await notesService.getAll(user.id)
      setNotes(data)
    } catch (error) {
      console.error('Error loading notes:', error)
      toast.error('Failed to load notes')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (noteId) => {
    try {
      await notesService.delete(noteId)
      setNotes(prev => prev.filter(n => n.id !== noteId))
      toast.success('Note deleted')
      setDeleteConfirm(null)
    } catch (error) {
      console.error('Error deleting note:', error)
      toast.error('Failed to delete note')
    }
  }

  const filteredNotes = useMemo(() => {
    let filtered = notes

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(note =>
        note.title.toLowerCase().includes(query) ||
        note.file_name.toLowerCase().includes(query)
      )
    }

    // Type filter
    if (selectedType !== 'all') {
      filtered = filtered.filter(note => note.file_type === selectedType)
    }

    // Sort
    filtered = [...filtered].sort((a, b) => {
      let comparison = 0
      if (sortBy === 'date') {
        comparison = new Date(a.created_at) - new Date(b.created_at)
      } else if (sortBy === 'title') {
        comparison = a.title.localeCompare(b.title)
      } else if (sortBy === 'size') {
        comparison = (a.file_size || 0) - (b.file_size || 0)
      }
      return sortOrder === 'asc' ? comparison : -comparison
    })

    return filtered
  }, [notes, searchQuery, selectedType, sortBy, sortOrder])

  const fileTypes = useMemo(() => {
    const types = new Set(notes.map(n => n.file_type))
    return ['all', ...Array.from(types)]
  }, [notes])

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-12 w-64 skeleton rounded-xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-48 skeleton rounded-xl" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-dark-900 dark:text-white">Notes Library</h1>
          <p className="text-dark-500 dark:text-dark-400 mt-1">
            {notes.length} note{notes.length !== 1 ? 's' : ''} in your collection
          </p>
        </div>

        <Link to="/upload" className="btn-primary">
          <FileText className="w-5 h-5" />
          Upload New
        </Link>
      </div>

      {/* Search and Filters */}
      <div className="card p-4">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notes..."
              className="input pl-12"
            />
          </div>

          {/* Filter Toggle */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`btn-outline ${showFilters ? 'border-primary-500 text-primary-600' : ''}`}
          >
            <Filter className="w-5 h-5" />
            Filters
          </button>

          {/* Sort Toggle */}
          <button
            onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
            className="btn-outline"
          >
            {sortOrder === 'asc' ? <SortAsc className="w-5 h-5" /> : <SortDesc className="w-5 h-5" />}
          </button>

          {/* View Toggle */}
          <div className="flex rounded-lg overflow-hidden border border-dark-200 dark:border-dark-700">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2.5 ${viewMode === 'grid' ? 'bg-primary-500 text-white' : 'text-dark-600 dark:text-dark-400 hover:bg-dark-100 dark:hover:bg-dark-700'}`}
            >
              <Grid className="w-5 h-5" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2.5 ${viewMode === 'list' ? 'bg-primary-500 text-white' : 'text-dark-600 dark:text-dark-400 hover:bg-dark-100 dark:hover:bg-dark-700'}`}
            >
              <List className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Expanded Filters */}
        {showFilters && (
          <div className="mt-4 pt-4 border-t border-dark-200 dark:border-dark-700">
            <div className="flex flex-wrap gap-4">
              <div className="flex items-center gap-2">
                <label className="text-sm font-medium">Sort by:</label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="input py-2 w-32"
                >
                  <option value="date">Date</option>
                  <option value="title">Title</option>
                  <option value="size">Size</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-sm font-medium">Type:</label>
                <select
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                  className="input py-2 w-32"
                >
                  {fileTypes.map(type => (
                    <option key={type} value={type}>
                      {type === 'all' ? 'All Types' : type}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Notes Grid/List */}
      {filteredNotes.length > 0 ? (
        <div className={viewMode === 'grid'
          ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'
          : 'space-y-3'
        }>
          {filteredNotes.map(note => (
            <NoteCard
              key={note.id}
              note={note}
              viewMode={viewMode}
              onDownload={() => window.open(note.file_url, '_blank')}
              onDelete={() => setDeleteConfirm(note.id)}
              onQuiz={() => navigate('/quiz', { state: { noteId: note.id } })}
              isDeleting={deleteConfirm === note.id}
              confirmDelete={() => handleDelete(note.id)}
              cancelDelete={() => setDeleteConfirm(null)}
            />
          ))}
        </div>
      ) : (
        <div className="card p-12 text-center">
          <FolderOpen className="w-16 h-16 mx-auto text-dark-300 dark:text-dark-600 mb-4" />
          <h3 className="text-lg font-semibold mb-2">No notes found</h3>
          <p className="text-dark-500 dark:text-dark-400 mb-6">
            {searchQuery || selectedType !== 'all'
              ? 'Try adjusting your search or filters'
              : 'Upload your first note to get started'}
          </p>
          {!searchQuery && selectedType === 'all' && (
            <Link to="/upload" className="btn-primary">
              <FileText className="w-5 h-5" />
              Upload Notes
            </Link>
          )}
        </div>
      )}
    </div>
  )
}

function NoteCard({ note, viewMode, onDownload, onDelete, onQuiz, isDeleting, confirmDelete, cancelDelete }) {
  const formattedDate = new Date(note.created_at).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  })

  const formatSize = (bytes) => {
    if (!bytes) return 'Unknown size'
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  if (viewMode === 'list') {
    return (
      <div className="card p-4 hover:border-primary-300 dark:hover:border-primary-700 transition-colors">
        <div className="flex items-center gap-4">
          <Link to={`/notes/${note.id}`} className="flex items-center gap-4 flex-1 min-w-0">
            <div className="w-12 h-12 rounded-lg bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center flex-shrink-0">
              <Book className="w-6 h-6 text-primary-600 dark:text-primary-400" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-medium truncate hover:text-primary-600">{note.title}</h3>
              <p className="text-sm text-dark-500">
                {note.file_type} • {formatSize(note.file_size)} • {formattedDate}
              </p>
            </div>
          </Link>

          {note.is_summarized && (
            <span className="badge-success text-xs">AI Summarized</span>
          )}

          <div className="flex items-center gap-2">
            <button
              onClick={onQuiz}
              className="btn-ghost p-2 text-sm"
              title="Generate Quiz"
            >
              <Brain className="w-4 h-4" />
            </button>
            <button
              onClick={onDownload}
              className="btn-ghost p-2"
              title="Download"
            >
              <Download className="w-4 h-4" />
            </button>
            <button
              onClick={onDelete}
              className="btn-ghost p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
              title="Delete"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="card-hover p-5 relative group">
      {isDeleting && (
        <div className="absolute inset-0 bg-white/90 dark:bg-dark-900/90 backdrop-blur z-10 rounded-xl flex items-center justify-center">
          <div className="text-center">
            <p className="text-sm mb-3">Delete this note?</p>
            <div className="flex gap-2">
              <button onClick={cancelDelete} className="btn-outline text-sm px-3 py-1.5">
                Cancel
              </button>
              <button onClick={confirmDelete} className="btn-danger text-sm px-3 py-1.5">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <Link to={`/notes/${note.id}`}>
        <div className="w-14 h-14 rounded-xl bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center mb-4">
          <Book className="w-7 h-7 text-primary-600 dark:text-primary-400" />
        </div>

        <h3 className="font-semibold mb-2 line-clamp-2 group-hover:text-primary-600 transition-colors">
          {note.title}
        </h3>

        <div className="flex items-center gap-2 text-xs text-dark-500 dark:text-dark-400 mb-3">
          <span className="px-2 py-0.5 rounded bg-dark-100 dark:bg-dark-700">
            {note.file_type}
          </span>
          <span>{formatSize(note.file_size)}</span>
        </div>

        <p className="text-xs text-dark-400 dark:text-dark-500">
          {formattedDate}
        </p>

        {note.is_summarized && (
          <div className="mt-3">
            <span className="badge-success text-xs">
              AI Summarized
            </span>
          </div>
        )}
      </Link>

      {/* Actions */}
      <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
        <div className="flex gap-1">
          <button
            onClick={(e) => { e.preventDefault(); onQuiz(); }}
            className="p-2 rounded-lg bg-white dark:bg-dark-800 shadow hover:bg-primary-50 dark:hover:bg-primary-900/20"
            title="Generate Quiz"
          >
            <Brain className="w-4 h-4" />
          </button>
          <button
            onClick={(e) => { e.preventDefault(); onDownload(); }}
            className="p-2 rounded-lg bg-white dark:bg-dark-800 shadow hover:bg-dark-50 dark:hover:bg-dark-700"
            title="Download"
          >
            <Download className="w-4 h-4" />
          </button>
          <button
            onClick={(e) => { e.preventDefault(); onDelete(); }}
            className="p-2 rounded-lg bg-white dark:bg-dark-800 shadow hover:bg-red-50 dark:hover:bg-red-900/20 text-red-500"
            title="Delete"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
