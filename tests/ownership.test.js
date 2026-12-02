// Editar y borrar solo encuentran documentos del usuario de la sesión.
// Sin base de datos: los modelos de Mongoose y la capa de datos del calendario van con mocks.
jest.mock('../src/models/Clothing');
jest.mock('../src/models/Outfit');
jest.mock('../src/models/Collection');
jest.mock('../src/data/calendarData');

const Clothing = require('../src/models/Clothing');
const Outfit = require('../src/models/Outfit');
const Collection = require('../src/models/Collection');
const calendarData = require('../src/data/calendarData');
const clothingLogic = require('../src/logic/clothingLogic');
const outfitLogic = require('../src/logic/outfitLogic');
const collectionLogic = require('../src/logic/collectionLogic');

beforeEach(() => jest.clearAllMocks());

test('la capa de datos busca por id y por usuario al editar y borrar', async () => {
  for (const Modelo of [Clothing, Outfit, Collection]) {
    Modelo.findOneAndUpdate.mockResolvedValue({ _id: 'p1' });
    Modelo.findOneAndDelete.mockResolvedValue({ _id: 'p1', userId: 'ana' });
  }

  await clothingLogic.updateClothing('p1', 'ana', { name: 'Camisa' });
  await clothingLogic.removeClothing('p1', 'ana');
  await outfitLogic.updateOutfit('p1', 'ana', { name: 'Lunes' });
  await outfitLogic.removeOutfit('p1', 'ana');
  await collectionLogic.renameCollection('p1', 'ana', 'Verano');
  await collectionLogic.removeCollection('p1', 'ana');

  for (const Modelo of [Clothing, Outfit, Collection]) {
    expect(Modelo.findOneAndUpdate).toHaveBeenCalledWith({ _id: 'p1', userId: 'ana' }, expect.any(Object), { new: true });
    expect(Modelo.findOneAndDelete).toHaveBeenCalledWith({ _id: 'p1', userId: 'ana' });
  }
});

test('si el documento es de otro usuario, editar y borrar responden 404 y no tocan nada más', async () => {
  for (const Modelo of [Clothing, Outfit, Collection]) {
    Modelo.findOneAndUpdate.mockResolvedValue(null);
    Modelo.findOneAndDelete.mockResolvedValue(null);
  }

  const intentos = [
    clothingLogic.updateClothing('ajena', 'ana', { name: 'Camisa' }),
    clothingLogic.removeClothing('ajena', 'ana'),
    outfitLogic.updateOutfit('ajena', 'ana', { name: 'Lunes' }),
    outfitLogic.removeOutfit('ajena', 'ana'),
    collectionLogic.renameCollection('ajena', 'ana', 'Verano'),
    collectionLogic.removeCollection('ajena', 'ana')
  ];
  for (const intento of intentos) await expect(intento).rejects.toMatchObject({ status: 404 });
  expect(calendarData.removeOutfitFromAllDays).not.toHaveBeenCalled();
});
