import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileWarning,
  Loader2,
  ShieldCheck,
  UploadCloud,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { fetchEvidenceList, uploadEvidence, downloadEvidence, verifyEvidence } from '../../../services/evidenceApi';
import { getErrorMessage } from '../../../utils/getErrorMessage';
import { inputClasses } from '../../../components/FormField';
import { VERIFICATION_STATUS, VERIFICATION_STATUS_BADGE_CLASSES } from '../../../utils/rbacConstants';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / 1024 ** i).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

function VerificationBadge({ status }) {
  if (!status) {
    return <span className="text-xs text-text-muted">Not verified</span>;
  }
  const classes = VERIFICATION_STATUS_BADGE_CLASSES[status] ?? '';
  const Icon = status === VERIFICATION_STATUS.VERIFIED ? CheckCircle2 : status === VERIFICATION_STATUS.FAILED ? XCircle : FileWarning;
  return (
    <span className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-xs font-medium ${classes}`}>
      <Icon className="h-3 w-3" /> {status}
    </span>
  );
}

export default function EvidenceTab({ caseItem }) {
  const { hasPermission } = useAuth();
  const { showToast } = useToast();
  const canUpload = hasPermission('EVIDENCE_UPLOAD');
  const canDownload = hasPermission('EVIDENCE_DOWNLOAD');
  const canVerify = hasPermission('EVIDENCE_VERIFY');

  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [metadata, setMetadata] = useState({
    source: '',
    collectionDate: '',
    collectionLocation: '',
    deviceInformation: '',
    description: '',
    notes: '',
  });
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState(null);
  const [pendingActionId, setPendingActionId] = useState(null);
  const fileInputRef = useRef(null);

  const loadEvidence = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetchEvidenceList({ caseId: caseItem.id, limit: 100 });
      setItems(res.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load evidence.'));
    } finally {
      setIsLoading(false);
    }
  }, [caseItem.id]);

  useEffect(() => {
    loadEvidence();
  }, [loadEvidence]);

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.length > 0) {
      setSelectedFile(e.dataTransfer.files[0]);
      setUploadError(null);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    setIsUploading(true);
    setUploadError(null);
    setUploadProgress(0);
    try {
      await uploadEvidence(
        { file: selectedFile, caseId: caseItem.id, metadata },
        (progressEvent) => {
          if (progressEvent.total) {
            setUploadProgress(Math.round((progressEvent.loaded / progressEvent.total) * 100));
          }
        }
      );
      showToast(`${selectedFile.name} uploaded and encrypted.`, { type: 'success' });
      setSelectedFile(null);
      setMetadata({ source: '', collectionDate: '', collectionLocation: '', deviceInformation: '', description: '', notes: '' });
      loadEvidence();
    } catch (err) {
      setUploadError(getErrorMessage(err, 'Upload failed.'));
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownload = async (item) => {
    setPendingActionId(item.id);
    try {
      await downloadEvidence(item.id, item.originalFileName);
    } catch (err) {
      showToast(getErrorMessage(err, 'Download failed.'), { type: 'error' });
    } finally {
      setPendingActionId(null);
    }
  };

  const handleVerify = async (item) => {
    setPendingActionId(item.id);
    try {
      const result = await verifyEvidence(item.id);
      showToast(
        result.status === VERIFICATION_STATUS.VERIFIED
          ? `Integrity verified for ${item.originalFileName}.`
          : `Integrity check FAILED for ${item.originalFileName} — this has been flagged as a security event.`,
        { type: result.status === VERIFICATION_STATUS.VERIFIED ? 'success' : 'error' }
      );
      loadEvidence();
    } catch (err) {
      showToast(getErrorMessage(err, 'Verification failed.'), { type: 'error' });
    } finally {
      setPendingActionId(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {canUpload && (
        <div className="rounded-xl border border-surface-border bg-surface-900 p-5">
          <h3 className="mb-3 text-sm font-semibold text-text-primary">Upload Evidence</h3>

          {uploadError && (
            <div className="mb-3 rounded-md border border-danger-500/40 bg-danger-500/10 px-3 py-2 text-sm text-danger-400">
              {uploadError}
            </div>
          )}

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-6 py-8 text-center transition-colors ${
              isDragging ? 'border-cyan-400 bg-cyan-400/5' : 'border-surface-border hover:border-cyan-400/40'
            }`}
          >
            <UploadCloud className="h-8 w-8 text-cyan-400" />
            {selectedFile ? (
              <div>
                <p className="text-sm font-medium text-text-primary">{selectedFile.name}</p>
                <p className="text-xs text-text-muted">{formatBytes(selectedFile.size)}</p>
              </div>
            ) : (
              <div>
                <p className="text-sm text-text-primary">Drag and drop a file here, or click to browse</p>
                <p className="text-xs text-text-muted">
                  Hashed (SHA-256) and AES-256 encrypted before storage. Max 100MB.
                </p>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.length > 0) {
                  setSelectedFile(e.target.files[0]);
                  setUploadError(null);
                }
              }}
            />
          </div>

          {selectedFile && (
            <div className="mt-4 flex flex-col gap-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  placeholder="Source (optional)"
                  value={metadata.source}
                  onChange={(e) => setMetadata((m) => ({ ...m, source: e.target.value }))}
                  className={inputClasses}
                />
                <input
                  type="date"
                  placeholder="Collection date (optional)"
                  value={metadata.collectionDate}
                  onChange={(e) => setMetadata((m) => ({ ...m, collectionDate: e.target.value }))}
                  className={inputClasses}
                />
                <input
                  type="text"
                  placeholder="Collection location (optional)"
                  value={metadata.collectionLocation}
                  onChange={(e) => setMetadata((m) => ({ ...m, collectionLocation: e.target.value }))}
                  className={inputClasses}
                />
                <input
                  type="text"
                  placeholder="Device information (optional)"
                  value={metadata.deviceInformation}
                  onChange={(e) => setMetadata((m) => ({ ...m, deviceInformation: e.target.value }))}
                  className={inputClasses}
                />
              </div>
              <textarea
                placeholder="Description (optional)"
                rows={2}
                value={metadata.description}
                onChange={(e) => setMetadata((m) => ({ ...m, description: e.target.value }))}
                className={inputClasses}
              />

              {isUploading && (
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-700">
                  <div
                    className="h-full bg-accent-500 transition-all"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              )}

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedFile(null)}
                  disabled={isUploading}
                  className="rounded-md border border-surface-border px-4 py-2 text-sm text-text-secondary hover:bg-surface-800 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleUpload}
                  disabled={isUploading}
                  className="inline-flex items-center gap-2 rounded-md bg-accent-500 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-400 disabled:opacity-60"
                >
                  {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
                  {isUploading ? `Uploading ${uploadProgress}%` : 'Upload Evidence'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <div>
        <h3 className="mb-3 text-sm font-semibold text-text-primary">Evidence ({items.length})</h3>

        {error && (
          <div className="mb-4 rounded-md border border-danger-500/40 bg-danger-500/10 px-3 py-2 text-sm text-danger-400">
            {error}
          </div>
        )}

        <div className="overflow-x-auto rounded-xl border border-surface-border bg-surface-900">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-surface-border text-left text-xs uppercase tracking-wide text-text-muted">
                <th className="px-4 py-3 font-medium">File</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Size</th>
                <th className="px-4 py-3 font-medium">SHA-256</th>
                <th className="px-4 py-3 font-medium">Integrity</th>
                <th className="px-4 py-3 font-medium">Uploaded</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center">
                    <Loader2 className="mx-auto h-5 w-5 animate-spin text-cyan-400" />
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-text-muted">
                    No evidence uploaded to this case yet.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="border-b border-surface-border/60 last:border-0 hover:bg-surface-800/40">
                    <td className="px-4 py-3">
                      <p className="font-medium text-text-primary">{item.originalFileName}</p>
                      <p className="font-hash text-xs text-text-muted">{item.evidenceId}</p>
                    </td>
                    <td className="px-4 py-3 text-text-secondary">{item.fileType}</td>
                    <td className="px-4 py-3 text-text-secondary">{formatBytes(item.fileSize)}</td>
                    <td className="px-4 py-3">
                      <span className="font-hash text-xs text-text-muted" title={item.sha256Hash}>
                        {item.sha256Hash.slice(0, 12)}…
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <VerificationBadge status={item.lastVerificationStatus} />
                    </td>
                    <td className="px-4 py-3 text-text-secondary">
                      {item.uploadedBy?.name}
                      <br />
                      <span className="text-xs text-text-muted">{new Date(item.createdAt).toLocaleString()}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        {canVerify && (
                          <button
                            type="button"
                            onClick={() => handleVerify(item)}
                            disabled={pendingActionId === item.id}
                            title="Verify integrity"
                            className="rounded-md border border-surface-border p-1.5 text-text-secondary hover:border-cyan-400/60 hover:text-cyan-400 disabled:opacity-50"
                          >
                            {pendingActionId === item.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <ShieldCheck className="h-4 w-4" />
                            )}
                          </button>
                        )}
                        {canDownload && (
                          <button
                            type="button"
                            onClick={() => handleDownload(item)}
                            disabled={pendingActionId === item.id}
                            title="Download"
                            className="rounded-md border border-surface-border p-1.5 text-text-secondary hover:border-cyan-400/60 hover:text-cyan-400 disabled:opacity-50"
                          >
                            <Download className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
