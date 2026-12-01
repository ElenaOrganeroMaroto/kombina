const clothingData = require('../data/clothingData');
const { AppError } = require('./errors');

const getClothing = async (userId) => {
  if (!userId) throw new AppError('Se requiere el ID de usuario', 400);
  return await clothingData.findByUser(userId);
};

// La imagen se pinta después en el HTML del armario, así que solo se aceptan
// imágenes en base64 (lo que genera la subida) o URLs https sin caracteres que
// puedan cerrar el atributo src.
const DATA_IMAGE = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/;

const isValidImage = (image) => {
  if (typeof image !== 'string') return false;
  if (DATA_IMAGE.test(image)) return true;
  if (/["'<>\s]/.test(image)) return false;
  try {
    return new URL(image).protocol === 'https:';
  } catch {
    return false;
  }
};

const addClothing = async ({ name, category, image, userId }) => {
  if (!name || !category || !image || !userId) {
    throw new AppError('Faltan datos obligatorios para la prenda', 400);
  }
  if (!isValidImage(image)) {
    throw new AppError('La imagen de la prenda no es válida', 400);
  }
  return await clothingData.create({ name, category, image, userId });
};

const updateClothing = async (id, { name, category }) => {
  const updates = {};
  if (typeof name === 'string' && name.trim()) updates.name = name.trim();
  if (typeof category === 'string' && category.trim()) updates.category = category.trim();
  if (Object.keys(updates).length === 0) {
    throw new AppError('No hay datos válidos para actualizar', 400);
  }
  const updated = await clothingData.update(id, updates);
  if (!updated) throw new AppError('Prenda no encontrada', 404);
  return updated;
};

const removeClothing = async (id) => {
  const deleted = await clothingData.remove(id);
  if (!deleted) throw new AppError('Prenda no encontrada', 404);
  return deleted;
};

module.exports = { getClothing, addClothing, updateClothing, removeClothing, isValidImage };