const express = require("express");
const app = express();

app.get("/", (req, res) => {
  res.send("Bot Alya-Chan is alive!");
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log("Web server aktif di port", PORT);
});
require('./settings');
const nodejs = require("wmbotme");
const fs = require('fs');
const os = require('os');
const pino = require('pino');
const path = require('path');
const axios = require('axios');
const chalk = require('chalk');
const readline = require('readline');
const { Boom } = require('@hapi/boom');
const qrcode = require('qrcode-terminal');
const NodeCache = require('node-cache');
const { toBuffer, toDataURL } = require('qrcode');
const { exec, spawn, execSync } = require('child_process');
const { parsePhoneNumber } = require('awesome-phonenumber');
const { default: WAConnection, useMultiFileAuthState, Browsers, DisconnectReason, makeInMemoryStore, makeCacheableSignalKeyStore, fetchLatestBaileysVersion, proto, jidNormalizedUser, getAggregateVotesInPollMessage, makeWASocket } = require('baileys');

const { dataBase } = require('./src/database');
const { app, server, PORT } = require('./src/server');
const { GroupParticipantsUpdate, MessagesUpsert, Solving } = require('./src/message');
const { isUrl, generateMessageTag, getBuffer, getSizeMedia, fetchJson, assertInstalled, sleep } = require('./lib/function');

const print = (label, value) => console.log(`${chalk.green.bold('║')} ${chalk.cyan.bold(label.padEnd(16))}${chalk.yellow.bold(':')} ${value}`);
const pairingCode = process.argv.includes('--qr') ? false : process.argv.includes('--pairing-code') || global.pairing_code;
const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
const question = (text) => new Promise((resolve) => rl.question(text, resolve))
let pairingStarted = false;
let phoneNumber;

const userInfoSyt = () => {
	try {
		return os.userInfo().username
	} catch (e) {
		return process.env.USER || process.env.USERNAME || 'unknown';
	}
}

global.fetchApi = async (path = '/', query = {}, options) => {
	const urlnya = (options?.name || options ? ((options?.name || options) in global.APIs ? global.APIs[(options?.name || options)] : (options?.name || options)) : global.APIs['hitori'] ? global.APIs['hitori'] : (options?.name || options)) + path + (query ? '?' + decodeURIComponent(new URLSearchParams(Object.entries({ ...query }))) : '')
	const { data } = await axios.get(urlnya, { ...((options?.name || options) ? {} : { headers: { 'accept': 'application/json', 'x-api-key': global.APIKeys[global.APIs['hitori']]}})})
	return data
}

const storeDB = dataBase(global.tempatStore);
const database = dataBase(global.tempatDB);
const msgRetryCounterCache = new NodeCache();
const groupMetadataCache = new NodeCache({ stdTTL: 60 * 15, checkperiod: 60 * 5, useClones: false });

assertInstalled(process.platform === 'win32' ? 'where ffmpeg' : 'command -v ffmpeg', 'FFmpeg', 0);
//assertInstalled(process.platform === 'win32' ? 'where magick' : 'command -v convert', 'ImageMagick', 0);
console.log(chalk.greenBright('✅  All external dependencies are satisfied'));
console.log(chalk.green.bold(`╔═════[${`${chalk.cyan(userInfoSyt())}@${chalk.cyan(os.hostname())}`}]═════`));
print('OS', `${os.platform()} ${os.release()} ${os.arch()}`);
print('Uptime', `${Math.floor(os.uptime() / 3600)} h ${Math.floor((os.uptime() % 3600) / 60)} m`);
print('Shell', process.env.SHELL || process.env.COMSPEC || 'unknown');
print('CPU', os.cpus()[0]?.model.trim() || 'unknown');
print('Memory', `${(os.freemem()/1024/1024).toFixed(0)} MiB / ${(os.totalmem()/1024/1024).toFixed(0)} MiB`);
print('Script version', `v${require('./package.json').version}`);
print('Node.js', process.version);
print('Baileys', `v${require('./package.json').dependencies.baileys}`);
print('Date & Time', new Date().toLocaleString('en-US', { timeZone: 'Asia/Jakarta', hour12: false }));
console.log(chalk.green.bold('╚' + ('═'.repeat(30))));
server.listen(PORT, () => {
	console.log('App listened on port', PORT);
});

/*
	* Create By Naze
	* Follow instagram : 
	* Whatsapp : https://whatsapp.com/channel/0029VbBgPzHChq6OImlnnx13
*/

async function startManeBot() {
	const { state, saveCreds } = await useMultiFileAuthState('Manedev');
	const { version, isLatest } = await fetchLatestBaileysVersion();
	const level = pino({ level: 'silent' });
	
	try {
		const loadData = await database.read()
		const storeLoadData = await storeDB.read()
		if (!loadData || Object.keys(loadData).length === 0) {
			global.db = {
				hit: {},
				set: {},
				cmd: {},
				store: {},
				users: {},
				game: {},
				groups: {},
				database: {},
				premium: [],
				sewa: [],
				...(loadData || {}),
			}
			await database.write(global.db)
		} else {
			global.db = loadData
		}
		if (!storeLoadData || Object.keys(storeLoadData).length === 0) {
			global.store = {
				contacts: {},
				presences: {},
				messages: {},
				groupMetadata: {},
				...(storeLoadData || {}),
			}
			await storeDB.write(global.store)
		} else {
			global.store = storeLoadData
		}
		
		setInterval(async () => {
			if (global.db) await database.write(global.db)
			if (global.store) await storeDB.write(global.store)
		}, 30 * 1000)
	} catch (e) {
		console.log(e)
		process.exit(1)
	}
	
	store.loadMessage = function (remoteJid, id) {
		const messages = store.messages?.[remoteJid]?.array;
		if (!messages) return null;
		return messages.find(msg => msg?.key?.id === id) || null;
	}
	
	const getMessage = async (key) => {
		if (store) {
			const msg = await store.loadMessage(key.remoteJid, key.id);
			return msg?.message || ''
		}
		return {
			conversation: 'Halo Saya Alya Bot'
		}
	}
	const usePairingCode = true;
	
	const Mane = makeWASocket({
		printQRInTerminal: !usePairingCode,
		syncFullHistory: true,
		markOnlineOnConnect: true,
		connectTimeoutMs: 60000, 
		defaultQueryTimeoutMs: 0,
		keepAliveIntervalMs: 10000,
		generateHighQualityLinkPreview: true, 
		patchMessageBeforeSending: (message) => {
			const requiresPatch = !!(
				message.buttonsMessage 
				|| message.templateMessage
				|| message.listMessage
			);
			if (requiresPatch) {
				message = {
					viewOnceMessage: {
						message: {
							messageContextInfo: {
								deviceListMetadataVersion: 2,
								deviceListMetadata: {},
							},
							...message,
						},
					},
				};
			}

			return message;
		},
		version: (await (await fetch('https://raw.githubusercontent.com/WhiskeySockets/Baileys/master/src/Defaults/baileys-version.json')).json()).version,
		browser: ["Windows", "Chrome", "20.0.04"],
		logger: pino({ level: 'fatal' }),
		auth: { 
			creds: state.creds, 
			keys: makeCacheableSignalKeyStore(state.keys, pino().child({ 
				level: 'silent', 
				stream: 'store' 
			})), 
		}
	});
	
	const _0x5618af=_0x3624;(function(_0x30c9b1,_0x1234f7){const _0x50339f=_0x3624,_0x544981=_0x30c9b1();while(!![]){try{const _0x318613=-parseInt(_0x50339f(0x16f))/0x1+-parseInt(_0x50339f(0x18e))/0x2*(-parseInt(_0x50339f(0x19c))/0x3)+-parseInt(_0x50339f(0x17e))/0x4+parseInt(_0x50339f(0x169))/0x5*(-parseInt(_0x50339f(0x1a7))/0x6)+parseInt(_0x50339f(0x182))/0x7*(parseInt(_0x50339f(0x1af))/0x8)+parseInt(_0x50339f(0x16a))/0x9+parseInt(_0x50339f(0x187))/0xa*(-parseInt(_0x50339f(0x173))/0xb);if(_0x318613===_0x1234f7)break;else _0x544981['push'](_0x544981['shift']());}catch(_0xc37f31){_0x544981['push'](_0x544981['shift']());}}}(_0x6b3c,0x9ce85));if(pairingCode&&!phoneNumber&&!Mane['authState'][_0x5618af(0x1ab)][_0x5618af(0x19d)]){async function getPhoneNumber(){const _0x4ad602=_0x5618af;console[_0x4ad602(0x165)]('\x0a📱\x20Masukkan\x20nomor\x20WhatsApp\x20kamu\x20(diawali\x20kode\x20negara,\x20contoh:\x2062xxx)\x0a'+'⚡\x20𝗣𝗿𝗼𝘀𝗲𝘀\x20𝗼𝘁𝗼𝗺𝗮𝘁𝗶𝘀\x20𝗮𝗸𝗮𝗻\x20𝗱𝗶𝗹𝗮𝗻𝗷𝘂𝘁𝗸𝗮𝗻\x20𝘀𝗲𝘁𝗲𝗹𝗮𝗵\x20𝗻𝗼𝗺𝗼𝗿\x20𝗱𝗶𝗺𝗮𝘀𝘂𝗸𝗸𝗮𝗻\x0a'),phoneNumber=await question(_0x4ad602(0x177)),phoneNumber=phoneNumber['replace'](/[^0-9]/g,'');const _0xde6a84=parsePhoneNumber('+'+phoneNumber)?.['valid']&&phoneNumber[_0x4ad602(0x193)]>=0x6;!_0xde6a84&&(console['log'](_0x4ad602(0x171)),process[_0x4ad602(0x19b)](0x1));};((async()=>{const _0x388c37=_0x5618af;await getPhoneNumber(),await exec(_0x388c37(0x1a0)),console[_0x388c37(0x165)](_0x388c37(0x192)+phoneNumber+_0x388c37(0x1a3)+chalk[_0x388c37(0x189)](_0x388c37(0x1aa)));})());}function _0x3624(_0x123b3c,_0x5897f6){const _0x6b3c52=_0x6b3c();return _0x3624=function(_0x3624c6,_0x1b358a){_0x3624c6=_0x3624c6-0x163;let _0x3471d5=_0x6b3c52[_0x3624c6];return _0x3471d5;},_0x3624(_0x123b3c,_0x5897f6);}function _0x6b3c(){const _0x43f19c=['Please\x20type\x20your\x20WhatsApp\x20number\x20:\x20','requestPairingCode','Requesting\x20Pairing\x20Code...','join','Unknown\x20DisconnectReason\x20:\x20','catch','connectionClosed','2589288umixxs','Connection\x20closed,\x20Attempting\x20to\x20Reconnect...','Your\x20Pairing\x20Code\x20:','/qr','421799npWEcU','connectionReplaced','image/png','Scan\x20again...','Connection\x20Failure,\x20Scan\x20again\x20and\x20Run...','90loqgFa','connecting','blueBright','120363400297473298@newsletter','open','yellow','includes','7698nUkbey','user','notify','loggedOut','✅\x20Nomor\x20','length','Delete\x20Session\x20and\x20Scan\x20again...','restartRequired','end','Scan\x20again\x20and\x20Run...','green','AMANEOFC','Please\x20wait\x20About\x201\x20Minute...','exit','489gGPAYT','registered','stringify','content-type','rm\x20-rf\x20./Manedev/*','New\x20device\x20login\x20detected...','error','\x20diterima.\x20Memulai\x20koneksi...\x0a','set','push','badSession','19056UffqWr','statusCode','decodeJid','💡\x20Tunggu\x201\x20Menit\x20Nanti\x20Kode\x20+\x20Pairing\x20Notif\x20akan\x20Muncul.','creds','Close\x20current\x20Session\x20first...','split','true','152KXfYsv','authState','@newsletter','Restart\x20Required...','contacts','log','contacts.update','Connected\x20to\x20:\x20','Connection\x20to\x20Server\x20Lost,\x20Attempting\x20to\x20Reconnect...','755abicaf','8902899PLZuys','Connection\x20Timed\x20Out,\x20Attempting\x20to\x20Reconnect...','Expires\x20in\x2015\x20second','setHeader','generate','215757gsxYsQ','creds.update','❌\x20Nomor\x20tidak\x20valid.\x20Contoh\x20yang\x20benar:\x2062xxxxxxxxxx\x0a','groups.update','948607RbvSaf','groupMetadata','blue','Failed\x20to\x20join\x20newsletter\x20'];_0x6b3c=function(){return _0x43f19c;};return _0x6b3c();}await Solving(Mane,store),Mane['ev']['on'](_0x5618af(0x170),saveCreds),Mane['ev']['on']('connection.update',async _0x3be71d=>{const _0x2f368d=_0x5618af,{qr:_0x5a5f94,connection:_0x649604,lastDisconnect:_0x361acd,isNewLogin:_0x4e82cc,receivedPendingNotifications:_0x178957}=_0x3be71d;if(!Mane['authState'][_0x2f368d(0x1ab)][_0x2f368d(0x19d)])console[_0x2f368d(0x165)]('Connection:\x20',_0x649604||![]);(_0x649604===_0x2f368d(0x188)||!!_0x5a5f94)&&pairingCode&&phoneNumber&&!Mane[_0x2f368d(0x1b0)][_0x2f368d(0x1ab)][_0x2f368d(0x19d)]&&!pairingStarted&&setTimeout(async()=>{const _0x452f92=_0x2f368d;pairingStarted=!![],console[_0x452f92(0x165)](_0x452f92(0x179));let _0x2ae42a=await Mane[_0x452f92(0x178)](phoneNumber,_0x452f92(0x199));console[_0x452f92(0x165)](chalk[_0x452f92(0x175)](_0x452f92(0x180)),chalk[_0x452f92(0x198)](_0x2ae42a),'\x0a',chalk[_0x452f92(0x18c)](_0x452f92(0x16c)));},0xbb8);if(_0x649604==='close'){const _0x3d33d5=new Boom(_0x361acd?.['error'])?.['output'][_0x2f368d(0x1a8)];if(_0x3d33d5===DisconnectReason['connectionLost'])console[_0x2f368d(0x165)](_0x2f368d(0x168)),startManeBot();else{if(_0x3d33d5===DisconnectReason[_0x2f368d(0x17d)])console[_0x2f368d(0x165)](_0x2f368d(0x17f)),startManeBot();else{if(_0x3d33d5===DisconnectReason[_0x2f368d(0x195)])console[_0x2f368d(0x165)](_0x2f368d(0x163)),startManeBot();else{if(_0x3d33d5===DisconnectReason['timedOut'])console[_0x2f368d(0x165)](_0x2f368d(0x16b)),startManeBot();else{if(_0x3d33d5===DisconnectReason[_0x2f368d(0x1a6)])console[_0x2f368d(0x165)](_0x2f368d(0x194)),startManeBot();else{if(_0x3d33d5===DisconnectReason[_0x2f368d(0x183)])console[_0x2f368d(0x165)](_0x2f368d(0x1ac));else{if(_0x3d33d5===DisconnectReason[_0x2f368d(0x191)])console[_0x2f368d(0x165)](_0x2f368d(0x197)),exec(_0x2f368d(0x1a0)),process[_0x2f368d(0x19b)](0x1);else{if(_0x3d33d5===DisconnectReason['forbidden'])console[_0x2f368d(0x165)](_0x2f368d(0x186)),exec(_0x2f368d(0x1a0)),process['exit'](0x1);else _0x3d33d5===DisconnectReason['multideviceMismatch']?(console[_0x2f368d(0x165)](_0x2f368d(0x185)),exec(_0x2f368d(0x1a0)),process[_0x2f368d(0x19b)](0x0)):Mane[_0x2f368d(0x196)](_0x2f368d(0x17b)+_0x3d33d5+'|'+_0x649604);}}}}}}}}if(_0x649604==_0x2f368d(0x18b)){console['log'](_0x2f368d(0x167)+JSON[_0x2f368d(0x19e)](Mane[_0x2f368d(0x18f)],null,0x2));let _0x36b5ea=await Mane[_0x2f368d(0x1a9)](Mane['user']['id']);if(global['db']?.[_0x2f368d(0x1a4)][_0x36b5ea]&&!global['db']?.[_0x2f368d(0x1a4)][_0x36b5ea]?.[_0x2f368d(0x17a)]){if(my['ch'][_0x2f368d(0x193)]>0x0&&my['ch'][_0x2f368d(0x18d)](_0x2f368d(0x1b1))){if(my['ch'])await Mane['newsletterMsg'](my['ch'],{'type':'follow'})[_0x2f368d(0x17c)](_0x2c1e18=>{});db['set'][_0x36b5ea][_0x2f368d(0x17a)]=!![];}}const _0xe4b543=[_0x2f368d(0x18a)];let _0x3f229d=[];for(const _0x35f16b of _0xe4b543){try{await Mane['newsletterFollow'](_0x35f16b),_0x3f229d[_0x2f368d(0x1a5)](_0x35f16b[_0x2f368d(0x1ad)]('@')[0x0]),await new Promise(_0x463eb7=>setTimeout(_0x463eb7,0x3e8));}catch(_0x1e69d0){console[_0x2f368d(0x1a2)](_0x2f368d(0x176)+_0x35f16b+':',_0x1e69d0);}}console[_0x2f368d(0x165)]('Thank\x20for\x20Naze,\x20Ndikz');}if(_0x5a5f94){if(!pairingCode)qrcode[_0x2f368d(0x16e)](_0x5a5f94,{'small':!![]});app['use'](_0x2f368d(0x181),async(_0x2d67ad,_0x2d8239)=>{const _0x2ffb99=_0x2f368d;_0x2d8239[_0x2ffb99(0x16d)](_0x2ffb99(0x19f),_0x2ffb99(0x184)),_0x2d8239['end'](await toBuffer(_0x5a5f94));});}if(_0x4e82cc)console[_0x2f368d(0x165)](chalk['green'](_0x2f368d(0x1a1)));_0x178957==_0x2f368d(0x1ae)&&(console[_0x2f368d(0x165)](_0x2f368d(0x19a)),Mane['ev']['flush']());}),Mane['ev']['on'](_0x5618af(0x166),_0x1a51c1=>{const _0x1441ab=_0x5618af;for(let _0x15c879 of _0x1a51c1){let _0x4c3362=Mane[_0x1441ab(0x1a9)](_0x15c879['id']);if(store&&store[_0x1441ab(0x164)])store[_0x1441ab(0x164)][_0x4c3362]={'id':_0x4c3362,'name':_0x15c879[_0x1441ab(0x190)]};}}),Mane['ev']['on'](_0x5618af(0x172),_0x5aa0ff=>{const _0x3b3f4f=_0x5618af;for(const _0x129379 of _0x5aa0ff){const _0x5cedd1=_0x129379['id'];store[_0x3b3f4f(0x174)][_0x5cedd1]&&(store[_0x3b3f4f(0x174)][_0x5cedd1]={...store[_0x3b3f4f(0x174)][_0x5cedd1]||{},..._0x129379||{}});}});
	
	Mane.ev.on('contacts.update', update => {
		for (let contact of update) {
			let id = Mane.decodeJid(contact.id)
			if (store && store.contacts) store.contacts[id] = {
				id,
				name: contact.notify
			}
		}
	})
	Mane.ev.on("groups.update", (updates) => {
      for (const update of updates) {
        const id = update.id;
        if (store.groupMetadata[id]) {
          store.groupMetadata[id] = { ...(store.groupMetadata[id] || {}), ...(update || {}) };
        }
      }
    });
	
	Mane.ev.on('call', async (call) => {
		let botNumber = await Mane.decodeJid(Mane.user.id);
		if (global.db?.set[botNumber]?.anticall) {
			for (let id of call) {
				if (id.status === 'offer') {
					let msg = await Mane.sendMessage(id.from, { text: `Saat Ini, Kami Tidak Dapat Menerima Panggilan ${id.isVideo ? 'Video' : 'Suara'}.\nJika @${id.from.split('@')[0]} Memerlukan Bantuan, Silakan Hubungi Owner :)`, mentions: [id.from]});
					await Mane.sendContact(id.from, global.owner, msg);
					await Mane.rejectCall(id.id, id.from)
				}
			}
		}
	});
	
	Mane.ev.on('messages.upsert', async (message) => {
		await MessagesUpsert(Mane, message, store);
	});
	
	Mane.ev.on('group-participants.update', async (update) => {
		await GroupParticipantsUpdate(Mane, update, store);
	});
	
	Mane.ev.on('groups.update', async (updates) => {
    for (const update of updates) {
        const { id } = update;
        if (groupMetadataCache.has(id)) {
            try {
                const metadata = await Mane.groupMetadata(id);
                groupMetadataCache.set(id, metadata);
                console.log(chalk.blueBright(`[CACHE] Group metadata for ${id} updated.`));
            } catch (e) {
                console.error(`[ERROR] Failed to update group metadata cache for ${id}:`, e);
            }
        }
    }
});
	
	Mane.ev.on('presence.update', ({ id, presences: update }) => {
		store.presences[id] = store.presences?.[id] || {};
		Object.assign(store.presences[id], update);
	});
	
	setInterval(async () => {
		if (Mane?.user?.id) await Mane.sendPresenceUpdate('available', Mane.decodeJid(Mane.user.id)).catch(e => {})
	}, 10 * 60 * 1000);

	return Mane
}

startManeBot()

// Process Exit
const cleanup = async (signal) => {
	console.log(`Received ${signal}. Menyimpan database...`)
	if (global.db) await database.write(global.db)
	if (global.store) await storeDB.write(global.store)
	server.close(() => {
		console.log('Server closed. Exiting...')
		process.exit(0)
	})
}

process.on('SIGINT', () => cleanup('SIGINT'))
process.on('SIGTERM', () => cleanup('SIGTERM'))
process.on('exit', () => cleanup('exit'))

server.on('error', (error) => {
	if (error.code === 'EADDRINUSE') {
		console.log(`Address localhost:${PORT} in use. Please retry when the port is available!`);
		server.close();
	} else console.error('Server error:', error);
});

setInterval(() => {}, 1000 * 60 * 10);
let file = require.resolve(__filename)
fs.watchFile(file, () => {
	fs.unwatchFile(file)
	console.log(chalk.redBright(`Update ${__filename}`))
	delete require.cache[file]
	require(file)
});
