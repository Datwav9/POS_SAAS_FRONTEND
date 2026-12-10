import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { 
  Download, 
  Upload, 
  Trash2, 
  Database,
  ArrowLeft,
  Clock,
  HardDrive,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  FileArchive
} from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

interface Backup {
  name: string;
  size: number;
  date: Date;
  path: string;
}

const Backup = () => {
  const { user } = useAuth();
  const [backups, setBackups] = useState<Backup[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [backupType, setBackupType] = useState<'full' | 'schema' | 'data'>('full');

  useEffect(() => {
    loadBackups();
  }, []);

  const loadBackups = async () => {
    setIsLoading(true);
    try {
      const response = await api.get('/backup/list');
      setBackups(response.data);
    } catch (error) {
      toast.error('Error al cargar backups');
    } finally {
      setIsLoading(false);
    }
  };

  const createBackup = async () => {
    setIsCreating(true);
    try {
      const response = await api.post('/backup/create', { type: backupType });
      toast.success(response.data.message);
      loadBackups();
    } catch (error) {
      toast.error('Error al crear backup');
    } finally {
      setIsCreating(false);
    }
  };

  const downloadBackup = async (filename: string) => {
    try {
      const response = await api.get(`/backup/download/${filename}`, {
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Backup descargado');
    } catch (error) {
      toast.error('Error al descargar backup');
    }
  };

  const restoreBackup = async (filename: string) => {
    if (confirm(`¿Restaurar backup "${filename}"? Esta acción sobrescribirá los datos actuales.`)) {
      try {
        await api.post('/backup/restore', { filename });
        toast.success('Backup restaurado exitosamente');
        loadBackups();
      } catch (error) {
        toast.error('Error al restaurar backup');
      }
    }
  };

  const cleanupBackups = async () => {
    if (confirm('¿Eliminar backups antiguos (mayores a 30 días)?')) {
      try {
        await api.delete('/backup/cleanup');
        toast.success('Backups antiguos eliminados');
        loadBackups();
      } catch (error) {
        toast.error('Error al limpiar backups');
      }
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleString('es-MX', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getBackupTypeLabel = (filename: string) => {
    if (filename.includes('full_backup')) return 'Completo';
    if (filename.includes('schema_backup')) return 'Esquema';
    if (filename.includes('data_backup')) return 'Datos';
    return 'Desconocido';
  };

  const getBackupTypeColor = (filename: string) => {
    if (filename.includes('full_backup')) return 'bg-indigo-100 text-indigo-700';
    if (filename.includes('schema_backup')) return 'bg-blue-100 text-blue-700';
    if (filename.includes('data_backup')) return 'bg-emerald-100 text-emerald-700';
    return 'bg-gray-100 text-gray-700';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-slate-100 sticky top-0 z-10">
        <div className="flex justify-between items-center px-6 py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => window.location.href = '/dashboard'}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="text-sm font-medium">Volver</span>
            </button>
            <div className="bg-gradient-to-r from-indigo-500 to-purple-600 p-2 rounded-xl shadow-lg">
              <Database className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                Backup de Datos
              </h1>
              <p className="text-xs text-slate-500">Gestión de respaldos de la base de datos</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={cleanupBackups}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-100 text-red-700 hover:bg-red-200 transition"
            >
              <Trash2 className="w-4 h-4" />
              <span className="text-sm font-medium">Limpiar antiguos</span>
            </button>
            <button
              onClick={loadBackups}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
            >
              <RefreshCw className="w-4 h-4" />
              <span className="text-sm font-medium">Actualizar</span>
            </button>
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100">
              <div className="w-8 h-8 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-full flex items-center justify-center">
                <span className="text-white text-sm font-bold">
                  {user?.fullName?.charAt(0).toUpperCase()}
                </span>
              </div>
              <span className="text-sm font-medium text-slate-700">{user?.fullName}</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="p-6">
        {/* Panel de creación de backup */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 mb-6">
          <h2 className="text-lg font-semibold text-slate-800 mb-4">Crear nuevo backup</h2>
          <div className="flex flex-wrap gap-4 items-end">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-sm font-medium text-slate-700 mb-2">Tipo de backup</label>
              <select
                value={backupType}
                onChange={(e) => setBackupType(e.target.value as any)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="full">Completo (datos + esquema)</option>
                <option value="schema">Solo esquema (estructura)</option>
                <option value="data">Solo datos</option>
              </select>
            </div>
            <button
              onClick={createBackup}
              disabled={isCreating}
              className="px-6 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl font-medium hover:shadow-lg transition disabled:opacity-50 flex items-center gap-2"
            >
              {isCreating ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Creando...
                </>
              ) : (
                <>
                  <Database className="w-5 h-5" />
                  Crear Backup
                </>
              )}
            </button>
          </div>
          <div className="mt-4 p-3 bg-blue-50 rounded-xl text-sm text-blue-700 flex items-start gap-2">
            <Clock className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>Los backups automáticos se realizan diariamente a las 2:00 AM. Los backups se comprimen automáticamente y se eliminan después de 30 días.</span>
          </div>
        </div>

        {/* Lista de backups */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-slate-100">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-800">Backups disponibles</h2>
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <HardDrive className="w-4 h-4" />
                <span>{backups.length} archivos</span>
              </div>
            </div>
          </div>

          {isLoading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
            </div>
          ) : backups.length === 0 ? (
            <div className="text-center py-12">
              <FileArchive className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500">No hay backups disponibles</p>
              <p className="text-sm text-slate-400 mt-1">Crea tu primer backup usando el botón superior</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {backups.map((backup) => (
                <div key={backup.name} className="p-4 hover:bg-slate-50 transition">
                  <div className="flex items-center justify-between flex-wrap gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center">
                        <FileArchive className="w-5 h-5 text-indigo-600" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-medium text-slate-800">{backup.name}</p>
                          <span className={`px-2 py-0.5 rounded-lg text-xs font-medium ${getBackupTypeColor(backup.name)}`}>
                            {getBackupTypeLabel(backup.name)}
                          </span>
                        </div>
                        <div className="flex items-center gap-4 mt-1 text-sm text-slate-500">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatDate(backup.date)}
                          </span>
                          <span className="flex items-center gap-1">
                            <HardDrive className="w-3 h-3" />
                            {formatFileSize(backup.size)}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => downloadBackup(backup.name)}
                        className="px-3 py-1.5 bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-200 transition flex items-center gap-1 text-sm"
                        title="Descargar"
                      >
                        <Download className="w-4 h-4" />
                        <span className="hidden sm:inline">Descargar</span>
                      </button>
                      <button
                        onClick={() => restoreBackup(backup.name)}
                        className="px-3 py-1.5 bg-emerald-100 text-emerald-700 rounded-lg hover:bg-emerald-200 transition flex items-center gap-1 text-sm"
                        title="Restaurar"
                      >
                        <Upload className="w-4 h-4" />
                        <span className="hidden sm:inline">Restaurar</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Información adicional */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                <CheckCircle className="w-4 h-4 text-green-600" />
              </div>
              <h3 className="font-semibold text-slate-800">Backup automático</h3>
            </div>
            <p className="text-sm text-slate-600">
              El sistema realiza backups automáticos diariamente a las 2:00 AM. 
              Los backups se guardan comprimidos y se eliminan automáticamente después de 30 días.
            </p>
          </div>
          
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center">
                <AlertCircle className="w-4 h-4 text-amber-600" />
              </div>
              <h3 className="font-semibold text-slate-800">Recomendaciones</h3>
            </div>
            <ul className="text-sm text-slate-600 space-y-1 list-disc list-inside">
              <li>Realiza un backup manual antes de actualizaciones importantes</li>
              <li>Descarga copias de seguridad importantes a tu computadora</li>
              <li>Verifica periódicamente que los backups se estén creando correctamente</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Backup;