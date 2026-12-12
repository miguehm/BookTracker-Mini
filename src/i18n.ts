import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

export type Lang = 'es' | 'en'

/**
 * Claves = texto en español (idioma fuente). Así, si una cadena no está
 * traducida, i18next devuelve la propia clave y la app sigue en español en vez
 * de mostrar un identificador.
 */
const en: Record<string, string> = {
  Biblioteca: 'Library',
  Buscar: 'Search',
  Datos: 'Stats',
  Ajustes: 'Settings',

  'Por leer': 'To read',
  Leyendo: 'Reading',
  Terminados: 'Finished',

  'Añadir libro': 'Add book',
  'Solo favoritos': 'Favorites only',
  'Sin favoritos': 'No favorites',
  'Nada por aquí': 'Nothing here yet',
  'Marca un libro con el corazón para verlo en esta lista.':
    'Mark a book with the heart to see it in this list.',
  'Añade un libro a mano o búscalo en las tres fuentes.':
    'Add a book by hand or search the three sources.',
  'Añadir el primero': 'Add the first one',
  '¿Borrar libro?': 'Delete book?',
  '«{{title}}» saldrá de tu biblioteca.': '“{{title}}” will leave your library.',
  'Quitar de favoritos': 'Remove from favorites',
  'Marcar como favorito': 'Mark as favorite',
  'Borrar {{title}}': 'Delete {{title}}',
  'Título': 'Title',
  'Autores (separados por coma)': 'Authors (comma separated)',
  Cancelar: 'Cancel',
  Guardar: 'Save',
  Borrar: 'Delete',

  'Título o autor': 'Title or author',
  'Buscar libros': 'Search books',
  'Buscando…': 'Searching…',
  'Sin respuesta: {{list}}': 'No response: {{list}}',
  'La búsqueda ha fallado': 'Search failed',
  'Sin resultados': 'No results',
  'Prueba con otro título o autor.': 'Try another title or author.',
  'Busca en tres fuentes': 'Search three sources',
  'Gutendex, Open Library y Google Books, a la vez.':
    'Gutendex, Open Library and Google Books, at once.',
  'Escribe un título y pulsa Buscar': 'Type a title and press Search',
  Añadir: 'Add',
  Añadido: 'Added',

  'Libro no encontrado.': 'Book not found.',
  'Volver a la biblioteca': 'Back to library',
  Volver: 'Back',
  Compartir: 'Share',
  'Borrar libro': 'Delete book',
  Estado: 'Status',
  Valoración: 'Rating',
  Reseña: 'Review',
  Empezado: 'Started',
  'Fecha de fin': 'Finished',
  'Generando…': 'Rendering…',
  Compartido: 'Shared',
  'Imagen descargada': 'Image downloaded',
  'No se pudo generar la imagen': 'Could not render the image',
  '{{n}} estrella': '{{n}} star',
  '{{n}} estrellas': '{{n}} stars',
  '{{n}} de 5 estrellas': '{{n}} out of 5 stars',

  Estadísticas: 'Stats',
  Leídos: 'Read',
  Promedio: 'Average',
  '{{favorites}} en favoritos · {{total}} en total': '{{favorites}} favorites · {{total}} total',
  '{{total}} libros · {{reading}} leyendo': '{{total}} books · {{reading}} reading',
  'Marca un libro como terminado y aquí empezará tu historial.':
    'Mark a book as finished and your history starts here.',

  Tema: 'Theme',
  Sistema: 'System',
  Claro: 'Light',
  Oscuro: 'Dark',
  Idioma: 'Language',
  Español: 'Spanish',
  Inglés: 'English',
  'Tu nombre': 'Your name',
  'Cómo quieres que te llame la app': 'What should the app call you',
  'Google Books — API key (opcional)': 'Google Books — API key (optional)',
  'Sin clave, Google puede responder 429': 'Without a key, Google may answer 429',
  'Gratis en Google Cloud Console. Solo se guarda en este dispositivo.':
    'Free in Google Cloud Console. Stored only on this device.',
  'Datos y copias': 'Data and backups',
  'Exportar biblioteca (JSON)': 'Export library (JSON)',
  'Importar biblioteca': 'Import library',
  'Biblioteca exportada': 'Library exported',
  'Importados {{count}} libros': 'Imported {{count}} books',
  'Importados {{count}} libros, {{skipped}} descartados':
    'Imported {{count}} books, {{skipped}} discarded',
  'El archivo no tiene el formato esperado': 'The file has an unexpected format',
  'BookTracker guarda todo en este dispositivo. Nada sale de aquí salvo las búsquedas a las tres APIs públicas.':
    'BookTracker stores everything on this device. Nothing leaves it except searches to the three public APIs.',
}

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en } },
  lng: 'es',
  fallbackLng: 'es',
  interpolation: { escapeValue: false },
  returnNull: false,
})

export default i18n
