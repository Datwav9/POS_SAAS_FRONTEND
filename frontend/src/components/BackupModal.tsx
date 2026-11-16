import React, { useState, useEffect } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { handleApiError } from '../utils/errorHandler';

interface Backup {
  name: string;
  size: number;
  date: string;
  formattedSize: string;
  formattedDate: string;
}

interface BackupModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({ isOpen, onClose }) => {
  const [backups, setBackups] = useState<Backup[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      loadBackups();
    }
  }, [isOpen]);

  const loadBackups = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get('/backups/list', {
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0'
        }
      });
      console.log('Backups response:', response.data);
      setBackups(response.data.backups || response.data || []);
    } catch (err) {
      setError('Error al cargar lista de backups');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBackup = async () => {
    try {
      setLoading(true);
      setError(null);
      setSuccess(null);

      await api.post('/backups/create');
      
      setSuccess('✅ Backup creado exitosamente');
      setTimeout(() => {
        loadBackups();
      }, 1000);
    } catch (err) {
      setError('Error al crear backup');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadBackup = async (fileName: string) => {
    try {
      setLoading(true);
      setError(null);

      const response = await api.get(`/backups/download/${fileName}`, {
        responseType: 'blob'
      });

      // Crear URL y descargar
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      link.parentElement?.removeChild(link);
      window.URL.revokeObjectURL(url);

      setSuccess('✅ Backup descargado exitosamente');
    } catch (err) {
      setError('Error al descargar backup');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRestoreBackup = async (fileName: string) => {
    if (!window.confirm(`¿Estás seguro de que deseas restaurar el backup "${fileName}"? Esto sobrescribirá los datos actuales.`)) {
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setSuccess(null);

      await api.post('/backups/restore', { filename: fileName });

      setSuccess('✅ Backup restaurado exitosamente. Por favor, recarga la página.');
      setTimeout(() => {
        window.location.reload();
      }, 2000);
    } catch (err) {
      setError('Error al restaurar backup');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteBackup = async (fileName: string) => {
    if (!window.confirm(`¿Eliminar el backup "${fileName}"?`)) {
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setSuccess(null);

      await api.delete(`/backups/${fileName}`);

      setSuccess('✅ Backup eliminado exitosamente');
      toast.success('Backup eliminado');
      setTimeout(() => {
        loadBackups();
      }, 1000);
    } catch (err: any) {
      handleApiError(err, 'Error al eliminar backup');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Gestión de Backups</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 text-2xl"
          >
            ×
          </button>
        </div>

        {/* Mensajes de estado */}
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
            {success}
          </div>
        )}

        {/* Botón crear backup */}
        <div className="mb-6">
          <button
            onClick={handleCreateBackup}
            disabled={loading}
            className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 text-white font-bold py-3 px-4 rounded flex items-center justify-center gap-2"
          >
            {loading ? '⏳ Creando...' : '📦 Crear Backup'}
          </button>
        </div>

        {/* Lista de backups */}
        <div>
          <h3 className="text-lg font-semibold text-gray-700 mb-4">Backups disponibles</h3>

          {loading && backups.length === 0 ? (
            <div className="text-center text-gray-500 py-8">Cargando...</div>
          ) : backups.length === 0 ? (
            <div className="text-center text-gray-500 py-8">No hay backups disponibles</div>
          ) : (
            <div className="space-y-3">
              {backups.map((backup) => (
                <div
                  key={backup.name}
                  className="border border-gray-300 rounded-lg p-4 hover:bg-gray-50 transition"
                >
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <p className="font-semibold text-gray-800">{backup.name}</p>
                      <p className="text-sm text-gray-600">
                        📅 {backup.formattedDate} • 📊 {backup.formattedSize}
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2 mt-3">
                    <button
                      onClick={() => handleDownloadBackup(backup.name)}
                      disabled={loading}
                      className="flex-1 bg-green-500 hover:bg-green-600 disabled:bg-gray-400 text-white py-2 px-3 rounded text-sm font-medium"
                    >
                      ⬇️ Descargar
                    </button>

                    <button
                      onClick={() => handleRestoreBackup(backup.name)}
                      disabled={loading}
                      className="flex-1 bg-yellow-500 hover:bg-yellow-600 disabled:bg-gray-400 text-white py-2 px-3 rounded text-sm font-medium"
                    >
                      🔄 Restaurar
                    </button>

                    <button
                      onClick={() => handleDeleteBackup(backup.name)}
                      disabled={loading}
                      className="flex-1 bg-red-500 hover:bg-red-600 disabled:bg-gray-400 text-white py-2 px-3 rounded text-sm font-medium"
                    >
                      🗑️ Eliminar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Botón cerrar */}
        <div className="mt-6">
          <button
            onClick={onClose}
            className="w-full bg-gray-500 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
