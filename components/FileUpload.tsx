import React, { useState } from 'react';
import { UploadCloud, FileSpreadsheet, CheckCircle } from 'lucide-react';

interface FileUploadProps {
  label: string;
  accept?: string;
  onFileSelect?: (file: File) => void;
}

const FileUpload: React.FC<FileUploadProps> = ({
  label,
  accept = ".csv,.xlsx",
  onFileSelect
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const selectedFile = e.dataTransfer.files[0];
      setFile(selectedFile);
      if (onFileSelect) {
        onFileSelect(selectedFile);
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      if (onFileSelect) {
        onFileSelect(selectedFile);
      }
    }
  };

  return (
    <div
      className={`
        relative overflow-hidden rounded-2xl border-2 border-dashed transition-all duration-300 p-8 text-center group
        ${isDragging
          ? 'border-brand-blue bg-brand-blue/5'
          : 'border-gray-300 dark:border-gray-700 hover:border-brand-blue/50 dark:hover:border-brand-blue/50 bg-white dark:bg-brand-secondary'}
      `}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <input
        type="file"
        accept={accept}
        onChange={handleFileChange}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
      />

      <div className="flex flex-col items-center justify-center gap-4 relative z-0">
        <div className={`
          p-4 rounded-full transition-transform duration-300 group-hover:scale-110
          ${file ? 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400' : 'bg-brand-cyan/10 text-brand-blue'}
        `}>
          {file ? <CheckCircle size={32} /> : <UploadCloud size={32} />}
        </div>

        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
            {file ? file.name : 'Click to upload or drag and drop'}
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {file ? 'File ready for analysis' : label}
          </p>
        </div>

        {!file && (
          <div className="flex items-center gap-2 text-xs text-gray-400 mt-2">
            <FileSpreadsheet size={14} />
            <span>Supports CSV, XLSX up to 50MB</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default FileUpload;