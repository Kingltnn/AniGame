const { Client } = require('discord.js-selfbot-v13');
const fs = require('fs');
const path = require('path');

const autoTexterTokensPath = path.join(__dirname, 'tokens.AutoTexter');
let tokens = [];

try {
  const tokenData = fs.readFileSync(autoTexterTokensPath, 'utf8').trim();
  if (tokenData) {
    tokens = tokenData.split('\n').map(t => t.trim()).filter(t => t);
  }
  console.log(`Found ${tokens.length} tokens for AutoTexter.`);
} catch (error) {
  if (error.code === 'ENOENT') {
    fs.writeFileSync(autoTexterTokensPath, '');
    console.log('Created tokens.AutoTexter because it was not found.');
  } else {
    console.error('Error reading tokens.AutoTexter:', error);
  }
}

if (tokens.length === 0) {
  console.log("Couldn't find any tokens for AutoTexter. Make sure you have entered them in tokens.AutoTexter.");
  process.exit(1); // Exit with an error code if no tokens
}

// Get channel ID from command line arguments
const channelId = process.argv[2]; // The third argument (index 2) will be our channel ID

if (!channelId || !/^\d+$/.test(channelId)) {
    console.log('Invalid or missing Channel ID. It must be a sequence of numbers and provided as a command-line argument.');
    process.exit(1); // Exit with an error code
}

const clients = tokens.map(token => {
  const client = new Client({ checkUpdate: false });
  client.login(token).catch(err => {
    console.error(`Failed to login with token: ${token.substring(0, 10)}...`);
  });
  return client;
});

let clientIndex = 0;
let messageCount = 0;

const startMessaging = async () => {
  await Promise.all(clients.map(c => new Promise(resolve => c.once('ready', resolve))));
  console.log('All AutoTexter clients are logged in and ready.');

  const channels = await Promise.all(clients.map(client => client.channels.fetch(channelId).catch(err => {
      console.error(`AutoTexter client ${client.user.tag} failed to fetch channel ${channelId}`);
      return null;
  })));

  const validClientsAndChannels = clients.map((client, i) => ({ client, channel: channels[i] })).filter(cc => cc.channel);

  if(validClientsAndChannels.length === 0) {
      console.error('No AutoTexter clients could access the specified channel. Please check the Channel ID and tokens.');
      process.exit(1); // Exit if no clients can access the channel
  }
  
  console.log(`${validClientsAndChannels.length} AutoTexter clients successfully connected to the channel.`);

  setInterval(() => {
    if (clientIndex >= validClientsAndChannels.length) {
      clientIndex = 0;
    }

    const { client, channel } = validClientsAndChannels[clientIndex];
    const message = String(Math.floor(Math.random() * 100) + 1);
    
    channel.send(message)
      .then(() => {
        messageCount++;
        // console.log(`[${messageCount}] Message sent from AutoTexter client ${client.user.tag}!`); // Removed this line
      })
      .catch(err => {
        console.error(`[${messageCount}] Failed to send message from AutoTexter client ${client.user.tag}:`, err.message);
      });

    clientIndex++;
  }, 1000);
};

startMessaging();
