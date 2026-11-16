import toast from 'react-hot-toast';

export const handleApiError = (error: any, defaultMessage: string = 'Error en la operación') => {
  const errorMessage = error.response?.data?.message || error.message || defaultMessage;
  
  switch (error.response?.status) {
    case 403:
      toast.error('No tienes permisos suficientes para esta acción');
      break;
    case 404:
      toast.error('Recurso no encontrado');
      break;
    case 400:
      toast.error(errorMessage);
      break;
    default:
      toast.error(errorMessage);
  }
  
  console.error('Error:', error);
};
