// src/pages/recruitment/ViewCV.tsx
import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../api/api';
import Icon from '@mdi/react';
import {
  mdiArrowLeft,
  mdiFilePdfBox,
  mdiFileWord,
  mdiDownload,
  mdiFullscreen,
  mdiFullscreenExit
} from '@mdi/js';
import { useToastContext } from '../../components/contexts/ToastContext';

interface CVFile {
  id: number;
  file_name: string;
  file_path: string;
  file_type: string;
  file_size: number;
  candidate: {
    name: string;
    email: string;
  };
}

export default function ViewCV() {
  const { applicationId } = useParams<{ applicationId: string }>();
  const toast = useToastContext();
  
  const [cvFile, setCvFile] = useState<CVFile | null>(null);
  const [loading, setLoading] = useState(false);
  const [cvUrl, setCvUrl] = useState<string>('');
  const [fullscreen, setFullscreen] = useState(false);

  const fetchCV = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get(`/applications/${applicationId}/cv`);
      if (response.data.successful) {
        const cvData = response.data.data;
        setCvFile(cvData);
        
        const downloadResponse = await api.get(`/cv-files/${cvData.id}/view`, {
          responseType: 'blob'
        });
        
        const blob = new Blob([downloadResponse.data], { 
          type: cvData.file_type 
        });
        const url = window.URL.createObjectURL(blob);
        setCvUrl(url);
      } else {
        toast.error('Không thể tải CV');
      }
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosError = err as { response?: { data?: { message?: string } } };
        console.error('Error fetching CV:', err);
        toast.error(axiosError.response?.data?.message || 'Có lỗi xảy ra');
      }
    } finally {
      setLoading(false);
    }
  }, [applicationId, toast]);

  useEffect(() => {
    if (applicationId) {
      fetchCV();
    }
  }, [applicationId, fetchCV]);

  const handleDownload = async () => {
    if (!cvFile) return;
    
    try {
      const response = await api.get(`/cv-files/${cvFile.id}/download`, {
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', cvFile.file_name);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error('Không thể tải CV');
    }
  };

  const toggleFullscreen = () => {
    if (!fullscreen) {
      const elem = document.documentElement;
      if (elem.requestFullscreen) {
        elem.requestFullscreen();
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
    setFullscreen(!fullscreen);
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  const isPDF = cvFile?.file_type.includes('pdf');
  const isWord = cvFile?.file_type.includes('word') || cvFile?.file_type.includes('msword');

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Đang tải CV...</p>
        </div>
      </div>
    );
  }

  if (!cvFile || !cvUrl) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <Icon path={mdiFilePdfBox} size={3} className="mx-auto text-gray-400" />
          <h3 className="mt-4 text-lg font-medium text-gray-900">Không thể tải CV</h3>
          <Link to={`/recruitment/applications/${applicationId}`} className="mt-4 inline-flex items-center text-blue-600">
            <Icon path={mdiArrowLeft} size={0.8} />
            <span className="ml-2">Quay lại</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="bg-white shadow">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <Link 
                to={`/recruitment/applications/${applicationId}`}
                className="flex items-center text-gray-600 hover:text-gray-900"
              >
                <Icon path={mdiArrowLeft} size={0.8} />
                <span className="ml-2">Quay lại</span>
              </Link>
              <div className="ml-6">
                <h1 className="text-lg font-semibold text-gray-900">{cvFile.file_name}</h1>
                <p className="text-sm text-gray-600">Ứng viên: {cvFile.candidate.name}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <button
                onClick={toggleFullscreen}
                className="px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 flex items-center"
              >
                <Icon path={fullscreen ? mdiFullscreenExit : mdiFullscreen} size={0.7} />
                <span className="ml-2">{fullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}</span>
              </button>
              <button
                onClick={handleDownload}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center"
              >
                <Icon path={mdiDownload} size={0.7} />
                <span className="ml-2">Tải xuống</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto p-6">
        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          {isPDF ? (
            <div className="h-[calc(100vh-200px)]">
              <iframe
                src={cvUrl}
                title={cvFile.file_name}
                className="w-full h-full"
                style={{ border: 'none' }}
              />
            </div>
          ) : isWord ? (
            <div className="p-8">
              <div className="text-center py-12">
                <Icon path={mdiFileWord} size={4} className="mx-auto text-blue-500" />
                <p className="mt-4 text-gray-600">
                  Đây là file Word. Vui lòng tải xuống để xem nội dung.
                </p>
                <button
                  onClick={handleDownload}
                  className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center mx-auto"
                >
                  <Icon path={mdiDownload} size={0.8} />
                  <span className="ml-2">Tải xuống để xem</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="p-8">
              <div className="text-center py-12">
                <Icon path={mdiFilePdfBox} size={4} className="mx-auto text-red-500" />
                <p className="mt-4 text-gray-600">
                  Không thể xem trước file này. Vui lòng tải xuống.
                </p>
                <button
                  onClick={handleDownload}
                  className="mt-4 px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center mx-auto"
                >
                  <Icon path={mdiDownload} size={0.8} />
                  <span className="ml-2">Tải xuống</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}