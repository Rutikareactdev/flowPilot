import { callTelegram } from './telegram.js';

const updates = await callTelegram('getUpdates');
const chats = updates.filter((u) => u.message).map((u) => u.message.chat);

if (chats.length === 0) console.log('No messages yet. Send "hi" to your bot, then run this again.');
for (const chat of chats) console.log(chat.id, chat.first_name ?? chat.title);