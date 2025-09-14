const express = require('express');
const path = require('path');
const admin = require('firebase-admin');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// تهيئة Firebase
const serviceAccount = require('./serviceAccountKey.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: "https://smartcare-crm-default-rtdb.firebaseio.com"
});

const db = getFirestore();

// صفحة الرئيسية
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// استقبال تذكرة من واتساب (محاكاة)
app.post('/webhook/whatsapp', async (req, res) => {
  const { phone, message } = req.body;
  const type = message.includes('مشكلة') ? 'complaint' :
               message.includes('سعر') ? 'inquiry' :
               message.includes('طلب') ? 'purchase' : 'support';

  await db.collection('tickets').add({
    phone,
    message,
    type,
    priority: 'medium',
    status: 'new',
    assignedTo: null,
    createdAt: new Date(),
    isFromWhatsApp: true
  });

  res.status(200).send('OK');
});

// جلب التذاكر
app.get('/api/tickets', async (req, res) => {
  const snapshot = await db.collection('tickets').orderBy('createdAt', 'desc').get();
  const tickets = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  res.json(tickets);
});

// تحديث حالة التذكرة
app.post('/api/ticket/:id/status', async (req, res) => {
  const { id } = req.params;
  const { status, assignedTo, note } = req.body;

  await db.collection('tickets').doc(id).update({
    status,
    assignedTo,
    internalNote: note,
    updatedAt: new Date()
  });

  res.json({ success: true });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 SmartCare CRM Running on http://localhost:${PORT}`);
});