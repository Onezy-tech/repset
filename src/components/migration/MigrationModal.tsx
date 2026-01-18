'use client';

import { useUploadThing } from '@/lib/uploadthing';
import { api } from '@/trpc';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';

interface FileWithInfo {
    id: number;
    file: File;
    name: string;
    size: number;
    type: string;
}

interface FormData {
    title: string;
    previousSoftware: string;
    memberCount: string;
    planCount: string;
    files: FileWithInfo[];
}

interface FormErrors {
    title?: string;
    previousSoftware?: string;
    memberCount?: string;
    planCount?: string;
    files?: string;
}

interface MigrationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess?: () => void;
    gymId: string;
}

export default function MigrationModal({ isOpen, onClose, onSuccess, gymId }: MigrationModalProps) {

    const [isSubmitted, setIsSubmitted] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [formData, setFormData] = useState<FormData>({
        title: '',
        previousSoftware: '',
        memberCount: '',
        planCount: '',
        files: []
    });
    const [errors, setErrors] = useState<FormErrors>({});
    const [isDragging, setIsDragging] = useState(false);

    // API mutations
    const createMigration = api.migration.create.useMutation();
    const addFiles = api.migration.addFiles.useMutation();

    // UploadThing hook
    const { startUpload, isUploading } = useUploadThing("migrationFiles", {
        onUploadProgress: (progress: number) => {
            setUploadProgress(progress);
        },
    });

    // Prevent body scroll when modal is open
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [isOpen]);

    const handleInputChange = (field: keyof FormData, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        if (errors[field]) {
            setErrors(prev => ({ ...prev, [field]: '' }));
        }
    };

    const handleDrag = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') {
            setIsDragging(true);
        } else if (e.type === 'dragleave') {
            setIsDragging(false);
        }
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            handleFiles(Array.from(e.dataTransfer.files));
        }
    };

    const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            handleFiles(Array.from(e.target.files));
        }
    };

    const handleFiles = (newFiles: File[]) => {
        const filesWithInfo: FileWithInfo[] = newFiles.map(file => ({
            id: Date.now() + Math.random(),
            file,
            name: file.name,
            size: file.size,
            type: file.type
        }));
        setFormData(prev => ({
            ...prev,
            files: [...prev.files, ...filesWithInfo]
        }));
    };

    const removeFile = (fileId: number) => {
        setFormData(prev => ({
            ...prev,
            files: prev.files.filter(f => f.id !== fileId)
        }));
    };

    const formatFileSize = (bytes: number) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    const getFileIcon = (name: string) => {
        const ext = name.split('.').pop()?.toLowerCase();
        if (ext === 'csv') return 'ri-file-text-line';
        if (ext === 'xlsx' || ext === 'xls') return 'ri-file-excel-2-line';
        if (ext === 'json') return 'ri-braces-line';
        if (ext === 'zip') return 'ri-file-zip-line';
        if (ext === 'txt') return 'ri-file-text-line';
        if (ext === 'pdf') return 'ri-file-pdf-line';
        if (ext === 'doc' || ext === 'docx') return 'ri-file-word-2-line';
        if (ext === 'jpg' || ext === 'jpeg' || ext === 'png') return 'ri-image-line';
        return 'ri-file-line';
    };

    const validateForm = () => {
        const newErrors: FormErrors = {};
        if (!formData.title.trim()) newErrors.title = 'Title is required';
        if (!formData.previousSoftware) newErrors.previousSoftware = 'Previous software is required';
        if (!formData.memberCount.trim()) newErrors.memberCount = 'Member count is required';
        if (!formData.planCount.trim()) newErrors.planCount = 'Plan count is required';
        if (formData.files.length === 0) newErrors.files = 'Please upload at least one file';
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!validateForm() || isSubmitting || isUploading) return;

        setIsSubmitting(true);
        setUploadProgress(0);

        try {
            // Step 1: Upload files to UploadThing
            let uploadedFiles: Array<{ url: string; name: string; size: number; type: string }> = [];

            if (formData.files.length > 0) {
                const filesToUpload = formData.files.map(f => f.file);
                const uploadResults = await startUpload(filesToUpload);

                if (!uploadResults || uploadResults.length === 0) {
                    throw new Error('File upload failed');
                }

                uploadedFiles = uploadResults.map((result: any, index: number) => ({
                    url: result.url,
                    name: result.name,
                    size: result.size,
                    type: formData.files[index]?.type || 'application/octet-stream'
                }));
            }

            // Step 2: Create migration request
            const migrationRequest = await createMigration.mutateAsync({
                title: formData.title,
                description: `Migration from ${formData.previousSoftware}`,
                previousSoftwareName: formData.previousSoftware,
                expectedMemberCount: parseInt(formData.memberCount),
                expectedPlanCount: parseInt(formData.planCount),
                priority: 'MEDIUM',
                gymId: gymId,
            });

            // Step 3: Add file metadata to migration request
            if (uploadedFiles.length > 0) {
                const fileMetadata = uploadedFiles.map(file => ({
                    originalFileName: file.name,
                    uploadedFileName: file.name,
                    fileUrl: file.url,
                    fileType: getFileType(file.type),
                    fileSizeBytes: file.size,
                    mimeType: file.type,
                    description: `Uploaded file: ${file.name}`,
                }));

                await addFiles.mutateAsync({
                    migrationRequestId: migrationRequest.id,
                    files: fileMetadata,
                });
            }

            setIsSubmitted(true);
        } catch (error) {
            console.error('Failed to submit migration request:', error);
            setErrors({ title: 'Failed to submit request. Please try again.' });
        } finally {
            setIsSubmitting(false);
            setUploadProgress(0);
        }
    };

    const getFileType = (mimeType: string): string => {
        if (mimeType.startsWith('image/')) return 'IMAGE';
        if (mimeType === 'application/pdf') return 'PDF';
        if (mimeType === 'text/csv' || mimeType.includes('spreadsheet') || mimeType.includes('excel')) return 'SPREADSHEET';
        if (mimeType === 'application/json') return 'JSON';
        if (mimeType.startsWith('text/')) return 'TEXT';
        return 'DOCUMENT';
    };

    const handleClose = () => {
        setIsSubmitted(false);
        setFormData({ title: '', previousSoftware: '', memberCount: '', planCount: '', files: [] });
        setErrors({});
        onClose();
    };

    const handleSuccessClose = () => {
        handleClose();
        onSuccess?.();
    };

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[9999] flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-sm overflow-y-auto" onClick={handleClose}>
                <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} onClick={(e) => e.stopPropagation()} className="bg-gray-900 rounded-xl sm:rounded-2xl border border-gray-800 shadow-2xl w-full max-w-4xl my-auto flex flex-col relative" style={{ maxHeight: 'calc(100vh - 1rem)' }}>
                    {isSubmitted ? (
                        <div className="p-4 sm:p-6 md:p-8 overflow-y-auto">
                            <div className="text-center">
                                <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4 sm:mb-6 shadow-lg shadow-green-500/30">
                                    <i className="ri-check-line text-white text-3xl sm:text-4xl"></i>
                                </div>
                                <h2 className="text-2xl sm:text-3xl font-bold text-white mb-3 sm:mb-4">Migration Request Submitted!</h2>
                                <p className="text-gray-300 text-base sm:text-lg mb-6 sm:mb-8 px-2">Your data has been received and will be migrated after AI analysis and restructuring.</p>
                                <div className="bg-gray-800/50 backdrop-blur rounded-xl p-4 sm:p-6 mb-6 sm:mb-8 border border-gray-700">
                                    <div className="flex items-start gap-3 sm:gap-4 text-left">
                                        <div className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
                                            <i className="ri-robot-line text-blue-400 text-xl sm:text-2xl"></i>
                                        </div>
                                        <div>
                                            <h3 className="text-white font-semibold mb-2 text-sm sm:text-base">What happens next?</h3>
                                            <ul className="space-y-2 text-gray-300 text-xs sm:text-sm">
                                                <li className="flex items-start gap-2"><i className="ri-arrow-right-s-line text-red-400 mt-0.5 flex-shrink-0"></i><span>Our AI will analyze your uploaded data files</span></li>
                                                <li className="flex items-start gap-2"><i className="ri-arrow-right-s-line text-red-400 mt-0.5 flex-shrink-0"></i><span>Data will be restructured to match RepSet format</span></li>
                                                <li className="flex items-start gap-2"><i className="ri-arrow-right-s-line text-red-400 mt-0.5 flex-shrink-0"></i><span>You'll receive a notification when migration is complete</span></li>
                                                <li className="flex items-start gap-2"><i className="ri-arrow-right-s-line text-red-400 mt-0.5 flex-shrink-0"></i><span>Estimated processing time: 2-5 business days</span></li>
                                            </ul>
                                        </div>
                                    </div>
                                </div>
                                <div className="grid grid-cols-3 gap-2 sm:gap-4 mb-6 sm:mb-8">
                                    <div className="bg-gray-800/30 rounded-lg p-3 sm:p-4"><div className="text-xl sm:text-2xl font-bold text-white mb-1">{formData.memberCount}</div><div className="text-xs text-gray-400">Members</div></div>
                                    <div className="bg-gray-800/30 rounded-lg p-3 sm:p-4"><div className="text-xl sm:text-2xl font-bold text-white mb-1">{formData.planCount}</div><div className="text-xs text-gray-400">Plans</div></div>
                                    <div className="bg-gray-800/30 rounded-lg p-3 sm:p-4"><div className="text-xl sm:text-2xl font-bold text-white mb-1">{formData.files.length}</div><div className="text-xs text-gray-400">Files</div></div>
                                </div>
                                <button onClick={handleSuccessClose} className="w-full sm:w-auto px-6 sm:px-8 py-3 bg-red-500 hover:bg-red-600 text-white font-medium rounded-lg transition-colors"><i className="ri-close-line mr-2"></i>Close</button>
                            </div>
                        </div>
                    ) : (
                        <>
                            <div className="flex items-center justify-between p-4 sm:p-6 border-b border-gray-800 flex-shrink-0">
                                <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                                    <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-red-500 to-red-600 rounded-lg sm:rounded-xl flex items-center justify-center shadow-lg shadow-red-500/30 flex-shrink-0">
                                        <i className="ri-database-2-line text-white text-base sm:text-lg"></i>
                                    </div>
                                    <div className="min-w-0">
                                        <h2 className="text-lg sm:text-xl font-bold text-white truncate">Data Migration</h2>
                                        <p className="text-xs sm:text-sm text-gray-400 truncate">Transfer your gym data to RepSet</p>
                                    </div>
                                </div>
                                <button type="button" onClick={handleClose} className="w-8 h-8 bg-gray-800 hover:bg-gray-700 rounded-lg flex items-center justify-center text-gray-400 hover:text-white transition-colors flex-shrink-0">
                                    <i className="ri-close-line text-xl"></i>
                                </button>
                            </div>
                            <form onSubmit={handleSubmit} className="p-4 sm:p-6 overflow-y-auto flex-1">
                                <div className="space-y-4 sm:space-y-6">
                                    <div>
                                        <label className="block text-xs sm:text-sm font-medium text-gray-300 mb-2">Migration Title <span className="text-red-400">*</span></label>
                                        <input type="text" value={formData.title} onChange={(e) => handleInputChange('title', e.target.value)} placeholder="e.g., FitZone Gym Data Migration" className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500 ${errors.title ? 'border-red-500' : 'border-gray-700'}`} />
                                        {errors.title && <p className="mt-1 text-xs sm:text-sm text-red-400">{errors.title}</p>}
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                                        <div>
                                            <label className="block text-xs sm:text-sm font-medium text-gray-300 mb-2">Previous Software <span className="text-red-400">*</span></label>
                                            <input type="text" value={formData.previousSoftware} onChange={(e) => handleInputChange('previousSoftware', e.target.value)} placeholder="Enter previous software" className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500 ${errors.previousSoftware ? 'border-red-500' : 'border-gray-700'}`} />
                                            {errors.previousSoftware && <p className="mt-1 text-xs sm:text-sm text-red-400">{errors.previousSoftware}</p>}
                                        </div>
                                        <div>
                                            <label className="block text-xs sm:text-sm font-medium text-gray-300 mb-2">Member Count <span className="text-red-400">*</span></label>
                                            <input type="number" value={formData.memberCount} onChange={(e) => handleInputChange('memberCount', e.target.value)} placeholder="e.g., 250" min="1" className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500 ${errors.memberCount ? 'border-red-500' : 'border-gray-700'}`} />
                                            {errors.memberCount && <p className="mt-1 text-xs sm:text-sm text-red-400">{errors.memberCount}</p>}
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-xs sm:text-sm font-medium text-gray-300 mb-2">Membership Plans <span className="text-red-400">*</span></label>
                                        <input type="number" value={formData.planCount} onChange={(e) => handleInputChange('planCount', e.target.value)} placeholder="e.g., 5" min="1" className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500 ${errors.planCount ? 'border-red-500' : 'border-gray-700'}`} />
                                        {errors.planCount && <p className="mt-1 text-xs sm:text-sm text-red-400">{errors.planCount}</p>}
                                    </div>
                                    <div>
                                        <label className="block text-xs sm:text-sm font-medium text-gray-300 mb-2">Upload Data Files <span className="text-red-400">*</span></label>
                                        <div className={`relative border-2 border-dashed rounded-xl p-4 sm:p-8 text-center transition-all ${isDragging ? 'border-red-500 bg-red-500/5' : errors.files ? 'border-red-500 bg-red-500/5' : 'border-gray-700 hover:border-gray-600'}`} onDragEnter={handleDrag} onDragLeave={handleDrag} onDragOver={handleDrag} onDrop={handleDrop}>
                                            <input type="file" multiple onChange={handleFileInput} accept=".csv,.xlsx,.xls,.json,.txt,.zip,.pdf,.doc,.docx,.jpg,.jpeg,.png" className="hidden" id="file-upload" />
                                            <div className="w-12 h-12 sm:w-16 sm:h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4">
                                                <i className="ri-upload-cloud-2-line text-red-400 text-xl sm:text-2xl"></i>
                                            </div>
                                            <h3 className="text-base sm:text-lg font-semibold text-white mb-2">Drop files here, or <label htmlFor="file-upload" className="text-red-400 hover:text-red-300 underline cursor-pointer">browse</label></h3>
                                            <p className="text-gray-400 text-xs sm:text-sm mb-3 sm:mb-4">Supports: Images, Documents, Text files, Excel, CSV, JSON, ZIP</p>
                                            <div className="flex flex-wrap justify-center gap-1.5 sm:gap-2">
                                                <span className="px-2 sm:px-3 py-1 bg-gray-800 rounded-full text-xs text-gray-300">CSV</span>
                                                <span className="px-2 sm:px-3 py-1 bg-gray-800 rounded-full text-xs text-gray-300">Excel</span>
                                                <span className="px-2 sm:px-3 py-1 bg-gray-800 rounded-full text-xs text-gray-300">JSON</span>
                                                <span className="px-2 sm:px-3 py-1 bg-gray-800 rounded-full text-xs text-gray-300">TXT</span>
                                                <span className="px-2 sm:px-3 py-1 bg-gray-800 rounded-full text-xs text-gray-300">PDF</span>
                                                <span className="px-2 sm:px-3 py-1 bg-gray-800 rounded-full text-xs text-gray-300">DOC</span>
                                                <span className="px-2 sm:px-3 py-1 bg-gray-800 rounded-full text-xs text-gray-300">Images</span>
                                            </div>
                                        </div>
                                        {errors.files && <p className="mt-2 text-xs sm:text-sm text-red-400">{errors.files}</p>}
                                    </div>
                                    {formData.files.length > 0 && (
                                        <div>
                                            <h3 className="text-xs sm:text-sm font-medium text-gray-300 mb-3">Uploaded Files ({formData.files.length})</h3>
                                            <div className="space-y-2 max-h-48 sm:max-h-64 overflow-y-auto">
                                                {formData.files.map(file => (
                                                    <div key={file.id} className="bg-gray-800/50 rounded-lg p-2.5 sm:p-3 flex items-center justify-between gap-2">
                                                        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                                                            <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gray-700 rounded-lg flex items-center justify-center flex-shrink-0">
                                                                <i className={`${getFileIcon(file.name)} text-gray-400 text-sm sm:text-base`}></i>
                                                            </div>
                                                            <div className="min-w-0">
                                                                <div className="text-white text-xs sm:text-sm font-medium truncate">{file.name}</div>
                                                                <div className="text-xs text-gray-400">{formatFileSize(file.size)}</div>
                                                            </div>
                                                        </div>
                                                        <button type="button" onClick={() => removeFile(file.id)} className="w-7 h-7 sm:w-8 sm:h-8 bg-red-500/20 hover:bg-red-500/30 rounded-full flex items-center justify-center text-red-400 transition-colors flex-shrink-0">
                                                            <i className="ri-close-line text-sm sm:text-base"></i>
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </form>
                            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 sm:gap-3 p-4 sm:p-6 border-t border-gray-800 flex-shrink-0">
                                <button type="button" onClick={handleClose} className="w-full sm:w-auto px-4 sm:px-6 py-2.5 sm:py-3 bg-gray-800 hover:bg-gray-700 text-white font-medium rounded-lg transition-colors text-sm sm:text-base">Cancel</button>
                                <button type="submit" disabled={isSubmitting || isUploading} onClick={(e) => { e.preventDefault(); handleSubmit(e as any); }} className="w-full sm:w-auto px-6 sm:px-8 py-2.5 sm:py-3 bg-red-500 hover:bg-red-600 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-colors text-sm sm:text-base flex items-center justify-center gap-2">
                                    {isSubmitting || isUploading ? (
                                        <>
                                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                            {isUploading ? `Uploading... ${uploadProgress}%` : 'Submitting...'}
                                        </>
                                    ) : (
                                        'Submit Migration Request'
                                    )}
                                </button>
                            </div>
                        </>
                    )}
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}
