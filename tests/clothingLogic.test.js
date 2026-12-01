// Prueba de la validación de la imagen de una prenda (issue #26).
// La capa de datos se simula, así que no hace falta base de datos.
jest.mock('../src/data/clothingData', () => ({
  create: jest.fn(async (prenda) => ({ _id: 'prenda1', ...prenda })),
}));

const clothingData = require('../src/data/clothingData');
const { addClothing } = require('../src/logic/clothingLogic');

const prenda = (image) => ({ name: 'Camisa', category: 'Tops', image, userId: 'usuario1' });

beforeEach(() => clothingData.create.mockClear());

test('acepta una imagen en base64 como la que genera la subida', async () => {
  const image = 'data:image/webp;base64,UklGRhIAAABXRUJQVlA4TAYAAAAvAAAAAAfQ//73v/+BiOh/AAA=';
  const guardada = await addClothing(prenda(image));
  expect(guardada.image).toBe(image);
  expect(clothingData.create).toHaveBeenCalledTimes(1);
});

test('acepta una URL https', async () => {
  await expect(addClothing(prenda('https://ejemplo.com/camisa.png'))).resolves.toBeDefined();
});

test.each([
  ['cierra el atributo src', 'x" onerror="alert(1)'],
  ['base64 con comillas al final', 'data:image/png;base64,AAAA" onerror="alert(1)'],
  ['javascript:', 'javascript:alert(1)'],
  ['http sin cifrar', 'http://ejemplo.com/camisa.png'],
  ['data: que no es imagen', 'data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg=='],
  ['SVG, que puede llevar scripts', 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4='],
  ['un valor que no es texto', { src: 'https://ejemplo.com/a.png' }],
])('rechaza una imagen no válida: %s', async (_caso, image) => {
  await expect(addClothing(prenda(image))).rejects.toMatchObject({
    status: 400,
    message: 'La imagen de la prenda no es válida',
  });
  expect(clothingData.create).not.toHaveBeenCalled();
});
