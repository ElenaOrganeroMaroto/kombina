const request = require('supertest');

// Estas pruebas no necesitan base de datos: la capa de datos de usuarios y la lógica de
// prendas, outfits, colecciones y calendario se sustituyen por mocks.
jest.mock('../src/services/emailService', () => ({
  sendConfirmationEmail: jest.fn().mockResolvedValue(undefined)
}));
jest.mock('../src/services/googleOAuthService', () => ({
  createGoogleAuthorizationUrl: jest.fn(),
  verifyGoogleCode: jest.fn()
}));
jest.mock('../src/data/userData');
jest.mock('../src/logic/clothingLogic');
jest.mock('../src/logic/outfitLogic');
jest.mock('../src/logic/collectionLogic');
jest.mock('../src/logic/calendarLogic');
jest.mock('../src/logic/profileLogic');

const app = require('../src/api/userApi');
const userData = require('../src/data/userData');
const clothingLogic = require('../src/logic/clothingLogic');
const outfitLogic = require('../src/logic/outfitLogic');
const collectionLogic = require('../src/logic/collectionLogic');
const calendarLogic = require('../src/logic/calendarLogic');
const profileLogic = require('../src/logic/profileLogic');
const { createSessionToken } = require('../src/logic/sessionToken');
const { SESSION_COOKIE_NAME } = require('../src/logic/sessionCookie');

const USUARIO = { _id: 'usuario-de-la-sesion', email: 'ana@test.es', role: 'user', isActive: true, sessionVersion: 0 };
const cookieDe = (usuario) => `${SESSION_COOKIE_NAME}=${createSessionToken(usuario._id, usuario.sessionVersion)}`;

beforeEach(() => {
  jest.clearAllMocks();
  userData.findUserById.mockResolvedValue(USUARIO);
});

const RUTAS = [
  ['get', '/api/clothing?userId=otro-usuario'],
  ['post', '/api/clothing'],
  ['put', '/api/clothing/123'],
  ['delete', '/api/clothing/123'],
  ['get', '/api/outfits?userId=otro-usuario'],
  ['post', '/api/outfits'],
  ['put', '/api/outfits/123'],
  ['delete', '/api/outfits/123'],
  ['get', '/api/collections?userId=otro-usuario'],
  ['post', '/api/collections'],
  ['put', '/api/collections/123'],
  ['delete', '/api/collections/123'],
  ['get', '/api/calendar?userId=otro-usuario'],
  ['put', '/api/calendar/2026-11-26'],
  ['get', '/api/profile?userId=otro-usuario'],
  ['put', '/api/profile']
];

test.each(RUTAS)('sin sesión, %s %s responde 401 y no llega a la lógica', async (metodo, ruta) => {
  const res = await request(app)[metodo](ruta).send({ userId: 'otro-usuario' });
  expect(res.status).toBe(401);
  for (const logica of [clothingLogic, outfitLogic, collectionLogic, calendarLogic, profileLogic]) {
    for (const fn of Object.values(logica)) expect(fn).not.toHaveBeenCalled();
  }
});

test('las consultas usan el usuario de la sesión aunque la URL pida otro', async () => {
  clothingLogic.getClothing.mockResolvedValue([]);
  outfitLogic.getOutfits.mockResolvedValue([]);
  collectionLogic.getCollections.mockResolvedValue([]);
  calendarLogic.getCalendar.mockResolvedValue({});

  for (const ruta of ['/api/clothing', '/api/outfits', '/api/collections', '/api/calendar']) {
    const res = await request(app).get(`${ruta}?userId=otro-usuario`).set('Cookie', cookieDe(USUARIO));
    expect(res.status).toBe(200);
  }
  expect(clothingLogic.getClothing).toHaveBeenCalledWith('usuario-de-la-sesion');
  expect(outfitLogic.getOutfits).toHaveBeenCalledWith('usuario-de-la-sesion');
  expect(collectionLogic.getCollections).toHaveBeenCalledWith('usuario-de-la-sesion');
  expect(calendarLogic.getCalendar).toHaveBeenCalledWith('usuario-de-la-sesion');
});

test('al crear, el userId del cuerpo se sustituye por el de la sesión', async () => {
  clothingLogic.addClothing.mockResolvedValue({});
  outfitLogic.addOutfit.mockResolvedValue({});
  collectionLogic.addCollection.mockResolvedValue({});
  calendarLogic.setDay.mockResolvedValue({});
  const cookie = cookieDe(USUARIO);

  await request(app).post('/api/clothing').set('Cookie', cookie)
    .send({ name: 'Camisa', category: 'Tops', image: 'data:', userId: 'otro-usuario' });
  await request(app).post('/api/outfits').set('Cookie', cookie)
    .send({ name: 'Lunes', items: [], userId: 'otro-usuario' });
  await request(app).post('/api/collections').set('Cookie', cookie)
    .send({ name: 'Verano', userId: 'otro-usuario' });
  await request(app).put('/api/calendar/2026-11-26').set('Cookie', cookie)
    .send({ outfitIds: [], userId: 'otro-usuario' });

  expect(clothingLogic.addClothing).toHaveBeenCalledWith(expect.objectContaining({ name: 'Camisa', userId: 'usuario-de-la-sesion' }));
  expect(outfitLogic.addOutfit).toHaveBeenCalledWith(expect.objectContaining({ name: 'Lunes', userId: 'usuario-de-la-sesion' }));
  expect(collectionLogic.addCollection).toHaveBeenCalledWith(expect.objectContaining({ name: 'Verano', userId: 'usuario-de-la-sesion' }));
  expect(calendarLogic.setDay).toHaveBeenCalledWith('usuario-de-la-sesion', '2026-11-26', []);
});

test('una sesión de un usuario desactivado no da acceso', async () => {
  userData.findUserById.mockResolvedValue({ ...USUARIO, isActive: false });
  const res = await request(app).get('/api/clothing').set('Cookie', cookieDe(USUARIO));
  expect(res.status).toBe(401);
  expect(clothingLogic.getClothing).not.toHaveBeenCalled();
});

test('editar y borrar por :id pasan a la lógica el usuario de la sesión', async () => {
  for (const fn of [clothingLogic.updateClothing, clothingLogic.removeClothing, outfitLogic.updateOutfit,
    outfitLogic.removeOutfit, collectionLogic.renameCollection, collectionLogic.removeCollection]) {
    fn.mockResolvedValue({});
  }
  const cookie = cookieDe(USUARIO);

  await request(app).put('/api/clothing/123').set('Cookie', cookie).send({ name: 'Camisa', userId: 'otro-usuario' });
  await request(app).delete('/api/clothing/123').set('Cookie', cookie);
  await request(app).put('/api/outfits/123').set('Cookie', cookie).send({ name: 'Lunes' });
  await request(app).delete('/api/outfits/123').set('Cookie', cookie);
  await request(app).put('/api/collections/123').set('Cookie', cookie).send({ name: 'Verano' });
  await request(app).delete('/api/collections/123').set('Cookie', cookie);

  expect(clothingLogic.updateClothing).toHaveBeenCalledWith('123', 'usuario-de-la-sesion', expect.objectContaining({ name: 'Camisa' }));
  expect(clothingLogic.removeClothing).toHaveBeenCalledWith('123', 'usuario-de-la-sesion');
  expect(outfitLogic.updateOutfit).toHaveBeenCalledWith('123', 'usuario-de-la-sesion', { name: 'Lunes' });
  expect(outfitLogic.removeOutfit).toHaveBeenCalledWith('123', 'usuario-de-la-sesion');
  expect(collectionLogic.renameCollection).toHaveBeenCalledWith('123', 'usuario-de-la-sesion', 'Verano');
  expect(collectionLogic.removeCollection).toHaveBeenCalledWith('123', 'usuario-de-la-sesion');
});

test('el perfil que se lee y se cambia es siempre el de la sesión', async () => {
  profileLogic.getProfile.mockResolvedValue({});
  profileLogic.updateProfile.mockResolvedValue({});
  const cookie = cookieDe(USUARIO);

  expect((await request(app).get('/api/profile?userId=otro-usuario').set('Cookie', cookie)).status).toBe(200);
  expect((await request(app).put('/api/profile').set('Cookie', cookie).send({ userId: 'otro-usuario', bio: 'Hola' })).status).toBe(200);

  expect(profileLogic.getProfile).toHaveBeenCalledWith('usuario-de-la-sesion');
  expect(profileLogic.updateProfile).toHaveBeenCalledWith('usuario-de-la-sesion', expect.objectContaining({ bio: 'Hola' }));
});
