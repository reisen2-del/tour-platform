const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const { MongoClient } = require('mongodb');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, 'public')));

// ===== ПОДКЛЮЧЕНИЕ К MONGODB =====
const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const client = new MongoClient(uri);

let toursCollection;
let toursData = []; // кэш в памяти

async function connectDB() {
    try {
        await client.connect();
        const db = client.db('tourplatform');
        toursCollection = db.collection('tours');
        console.log('✅ Подключено к MongoDB');

        // Загружаем все туры из базы при старте
        toursData = await toursCollection.find().toArray();
        console.log(`📂 Загружено ${toursData.length} туров`);
    } catch (err) {
        console.error('❌ Ошибка MongoDB:', err);
    }
}
connectDB();

// Функция сохранения в БД
async function saveToMongo(data) {
    try {
        await toursCollection.deleteMany({});
        if (data.length > 0) await toursCollection.insertMany(data);
        console.log('💾 Данные сохранены в MongoDB');
    } catch (err) {
        console.error('❌ Ошибка сохранения:', err);
    }
}
// ================================

io.on('connection', (socket) => {
    console.log('✅ Клиент подключился, ID:', socket.id);
    socket.emit('init', toursData);

    socket.on('update', async (data) => {
        toursData = data;
        await saveToMongo(data);
        io.emit('sync', toursData);
    });

    socket.on('disconnect', () => {
        console.log('❌ Клиент отключился, ID:', socket.id);
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`🚀 Сервер запущен: http://localhost:${PORT}`);
});