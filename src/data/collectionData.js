const Collection = require('../models/Collection');

const findByUser = (userId) => Collection.find({ userId });
const create = (data) => new Collection(data).save();
// Editar y borrar filtran también por userId: si el documento es de otro usuario, no se encuentra.
const update = (id, userId, updates) => Collection.findOneAndUpdate({ _id: id, userId }, updates, { new: true });
const remove = (id, userId) => Collection.findOneAndDelete({ _id: id, userId });
const removeByUser = (userId) => Collection.deleteMany({ userId });

module.exports = { findByUser, create, update, remove, removeByUser };