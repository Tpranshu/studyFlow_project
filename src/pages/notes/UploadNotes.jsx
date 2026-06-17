import { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { notesService, statsService } from '../../services/database'
import { aiService } from '../../services/ai'
import toast from 'react-hot-toast'
import {
  Upload as UploadIcon,
  File,
  FileText,
  X,
  Check,
  Loader2,
  CloudUpload,
  AlertCircle
} from 'lucide-react'

const ACCEPTED_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation'
]

const FILE_EXTENSIONS = {
  'application/pdf': 'PDF',
  'application/msword': 'DOC',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'DOCX',
  'text/plain': 'TXT',
  'application/vnd.ms-powerpoint': 'PPT',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'PPTX'
}

export default function UploadNotes() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [files, setFiles] = useState([])
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [processingFiles, setProcessingFiles] = useState({})

  const handleDragOver = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
  }, [])

  const handleDrop = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()

    const droppedFiles = Array.from(e.dataTransfer.files)
    handleFileSelect(droppedFiles)
  }, [])

  const handleFileSelect = (selectedFiles) => {
    const validFiles = selectedFiles.filter(file => {
      const isValid = ACCEPTED_TYPES.includes(file.type) ||
        Object.keys(FILE_EXTENSIONS).some(ext => file.name.endsWith(ext.replace('application/', '.')))

      if (!isValid) {
        toast.error(`${file.name} is not a supported file type`)
      }

      if (file.size > 50 * 1024 * 1024) {
        toast.error(`${file.name} exceeds 50MB limit`)
        return false
      }

      return isValid
    })

    setFiles(prev => [...prev, ...validFiles.map(f => ({
      file: f,
      id: `${f.name}-${Date.now()}`,
      title: f.name.replace(/\.[^/.]+$/, ''),
      status: 'pending',
      progress: 0
    }))])
  }

  const removeFile = (fileId) => {
    setFiles(prev => prev.filter(f => f.id !== fileId))
  }

  const updateFileField = (fileId, field, value) => {
    setFiles(prev => prev.map(f =>
      f.id === fileId ? { ...f, [field]: value } : f
    ))
  }

  const uploadFiles = async () => {
    const filesToUpload = files.filter(f => f.status === 'pending' && f.title.trim())

    if (filesToUpload.length === 0) {
      toast.error('No valid files to upload')
      return
    }

    setUploading(true)
    let uploaded = 0

    for (const fileData of filesToUpload) {
      try {
        updateFileField(fileData.id, 'status', 'uploading')
        updateFileField(fileData.id, 'progress', 0)

        // Upload file to storage
        const { path, url } = await notesService.uploadFile(fileData.file, user.id)

        updateFileField(fileData.id, 'progress', 50)

        // Generate AI summary
        let summary = null
        try {
          updateFileField(fileData.id, 'status', 'summarizing')
          summary = await aiService.summarizeNotes(fileData.file)
        } catch (summaryError) {
          console.error('Summary generation failed:', summaryError)
          // Continue without summary
        }

        updateFileField(fileData.id, 'progress', 90)

        // Save to database
        await notesService.create({
          user_id: user.id,
          title: fileData.title,
          file_url: url,
          file_name: fileData.file.name,
          file_type: FILE_EXTENSIONS[fileData.file.type] || fileData.file.name.split('.').pop().toUpperCase(),
          file_size: fileData.file.size,
          summary: summary,
          is_summarized: !!summary
        })

        updateFileField(fileData.id, 'progress', 100)
        updateFileField(fileData.id, 'status', 'completed')

        // Update stats
        await statsService.incrementNotes(user.id)

        uploaded++
        setUploadProgress(Math.round((uploaded / filesToUpload.length) * 100))
      } catch (error) {
        console.error('Upload error:', error)
        updateFileField(fileData.id, 'status', 'error')
        updateFileField(fileData.id, 'error', error.message)
        toast.error(`Failed to upload ${fileData.file.name}`)
      }
    }

    setUploading(false)

    if (uploaded === filesToUpload.length) {
      toast.success(`Successfully uploaded ${uploaded} file(s)`)

      setTimeout(() => {
        navigate('/library')
      }, 1500)
    }
  }

  const getFileIcon = (file) => {
    const type = FILE_EXTENSIONS[file.type] || file.name.split('.').pop().toUpperCase()
    return <FileText className="w-8 h-8" />
  }

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-dark-900 dark:text-white">Upload Notes</h1>
          <p className="text-dark-500 dark:text-dark-400 mt-1">
            Upload your study materials for AI-powered summaries
          </p>
        </div>
      </div>

      {/* Drop Zone */}
      <div
        className={`drop-zone ${files.length > 0 ? '' : 'h-64'} flex flex-col items-center justify-center cursor-pointer hover:border-primary-500 group`}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onClick={() => document.getElementById('fileInput').click()}
      >
        <input
          type="file"
          id="fileInput"
          multiple
          accept={ACCEPTED_TYPES.join(',')}
          className="hidden"
          onChange={(e) => handleFileSelect(Array.from(e.target.files))}
        />

        <div className="w-20 h-20 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
          <CloudUpload className="w-10 h-10 text-primary-600 dark:text-primary-400" />
        </div>

        <h3 className="text-lg font-semibold text-dark-700 dark:text-dark-300 mb-2">
          Drag & Drop your files here
        </h3>

        <p className="text-sm text-dark-500 dark:text-dark-400 mb-4">
          or click to browse
        </p>

        <div className="flex flex-wrap gap-2 justify-center">
          {Object.values(FILE_EXTENSIONS).map(ext => (
            <span
              key={ext}
              className="px-2 py-1 text-xs rounded bg-dark-100 dark:bg-dark-700 text-dark-600 dark:text-dark-400"
            >
              {ext}
            </span>
          ))}
        </div>

        <p className="text-xs text-dark-400 mt-4">Maximum file size: 50MB</p>
      </div>

      {/* File List */}
      {files.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold">Files to Upload ({files.length})</h2>

          <div className="space-y-3">
            {files.map(fileData => (
              <div
                key={fileData.id}
                className="card p-4"
              >
                <div className="flex items-start gap-4">
                  {/* File Icon */}
                  <div className="w-12 h-12 rounded-xl bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center flex-shrink-0 text-primary-600 dark:text-primary-400">
                    {getFileIcon(fileData.file)}
                  </div>

                  {/* File Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <p className="font-medium truncate">{fileData.file.name}</p>
                      <span className="px-2 py-0.5 text-xs rounded bg-dark-100 dark:bg-dark-700">
                        {FILE_EXTENSIONS[fileData.file.type] || fileData.file.name.split('.').pop().toUpperCase()}
                      </span>
                      <span className="text-xs text-dark-500">
                        {formatFileSize(fileData.file.size)}
                      </span>
                    </div>

                    {/* Title Input */}
                    <input
                      type="text"
                      value={fileData.title}
                      onChange={(e) => updateFileField(fileData.id, 'title', e.target.value)}
                      placeholder="Enter note title..."
                      className="input text-sm py-2"
                      disabled={fileData.status === 'uploading' || fileData.status === 'completed'}
                    />

                    {/* Progress Bar */}
                    {(fileData.status === 'uploading' || fileData.status === 'summarizing') && (
                      <div className="mt-3">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="text-dark-500">
                            {fileData.status === 'summarizing' ? 'Generating AI summary...' : 'Uploading...'}
                          </span>
                          <span className="font-medium">{fileData.progress}%</span>
                        </div>
                        <div className="progress">
                          <div
                            className="progress-bar"
                            style={{ width: `${fileData.progress}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Status Messages */}
                    {fileData.status === 'completed' && (
                      <div className="flex items-center gap-2 text-green-500 text-sm mt-2">
                        <Check className="w-4 h-4" />
                        Uploaded successfully with AI summary
                      </div>
                    )}

                    {fileData.status === 'error' && (
                      <div className="flex items-center gap-2 text-red-500 text-sm mt-2">
                        <AlertCircle className="w-4 h-4" />
                        {fileData.error || 'Upload failed'}
                      </div>
                    )}
                  </div>

                  {/* Remove Button */}
                  {fileData.status !== 'uploading' && fileData.status !== 'completed' && (
                    <button
                      onClick={() => removeFile(fileData.id)}
                      className="p-2 text-dark-400 hover:text-red-500 transition-colors"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  )}

                  {/* Status Icon */}
                  {fileData.status === 'completed' && (
                    <div className="w-8 h-8 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center text-green-500">
                      <Check className="w-5 h-5" />
                    </div>
                  )}

                  {(fileData.status === 'uploading' || fileData.status === 'summarizing') && (
                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-primary-500">
                      <Loader2 className="w-5 h-5 animate-spin" />
                    </div>
                  )}

                  {fileData.status === 'error' && (
                    <div className="w-8 h-8 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center text-red-500">
                      <AlertCircle className="w-5 h-5" />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Upload Button */}
          <div className="flex justify-end gap-4 pt-4">
            <button
              onClick={() => setFiles([])}
              className="btn-outline"
              disabled={uploading}
            >
              Clear All
            </button>
            <button
              onClick={uploadFiles}
              disabled={uploading || files.filter(f => f.status === 'pending').length === 0}
              className="btn-primary"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Uploading... {uploadProgress}%
                </>
              ) : (
                <>
                  <UploadIcon className="w-5 h-5" />
                  Upload {files.filter(f => f.status === 'pending').length} Files
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Help Section */}
      <div className="card p-6 bg-primary-50 dark:bg-primary-900/10 border-primary-200 dark:border-primary-800">
        <h3 className="font-semibold text-primary-900 dark:text-primary-100 mb-3">
          Tips for Best Results
        </h3>
        <ul className="space-y-2 text-sm text-primary-700 dark:text-primary-300">
          <li className="flex items-start gap-2">
            <Check className="w-4 h-4 mt-0.5 flex-shrink-0" />
            Upload well-formatted documents for accurate AI summaries
          </li>
          <li className="flex items-start gap-2">
            <Check className="w-4 h-4 mt-0.5 flex-shrink-0" />
            Use clear titles to help identify your notes later
          </li>
          <li className="flex items-start gap-2">
            <Check className="w-4 h-4 mt-0.5 flex-shrink-0" />
            Supported formats: PDF, DOC, DOCX, TXT, PPT, PPTX
          </li>
          <li className="flex items-start gap-2">
            <Check className="w-4 h-4 mt-0.5 flex-shrink-0" />
            AI will automatically generate summaries and key concepts
          </li>
        </ul>
      </div>
    </div>
  )
}
