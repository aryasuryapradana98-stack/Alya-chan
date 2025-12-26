const fs = require('fs');
const chalk = require('chalk');

/*
	* Create By Naze
	* Follow https://github.com/nazedev
	* Whatsapp : https://whatsapp.com/channel/0029VaWOkNm7DAWtkvkJBK43
*/

//~~~~~~~~~~~~< GLOBAL SETTINGS >~~~~~~~~~~~~\\

global.owner = ['6288213372996'] //['628','628'] 2 owner atau lebih
global.author = '𝑨𝒍𝒚𝒂-𝑪𝒉𝒂𝒏' //ganti serah lu
global.botname = '𝑨𝒍𝒚𝒂-𝑪𝒉𝒂𝒏' //nama bot lu
global.packname = '𝘈𝘮𝘢𝘯𝘦' //ganti serah
global.listprefix = ['+','!','.']

/*
- Setting Author, Packname, Botname sekarang pakai command
- Walau sudah diganti tidak berubah
- setbotauthor, setbotpackname, setbotname
*/

global.listv = ['㉅','㉇','㉼','㊢','㊡','㊟','㊧']
global.tempatDB = 'database.json' // Taruh url mongodb di sini jika menggunakan mongodb. Format : 'mongodb+srv://...'
global.tempatStore = 'baileys_store.json' // Taruh url mongodb di sini jika menggunakan mongodb. Format : 'mongodb+srv://...'
global.pairing_code = true
global.egg = "15"
global.nestid = "5"
global.loc = "1"
global.domain = ""//domain
global.apikey = ""//plta
global.capikey = ""//pltc


global.fake = {
	anonim: 'https://telegra.ph/file/95670d63378f7f4210f03.png',
	thumbnailUrl: 'https://telegra.ph/file/fe4843a1261fc414542c4.jpg',
	thumbnail: fs.readFileSync('./src/media/zamy.jpg'),
	docs: fs.readFileSync('./src/media/fake.pdf'),
	listfakedocs: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/vnd.openxmlformats-officedocument.presentationml.presentation','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/pdf'],
}

global.my = {
	yt: 'https://youtube.com/c/amaneofc',
	gh: 'https://github.com/zamy',
	gc: 'https://chat.whatsapp.com/HqEsfykjNCRA7GecpenP9V',
	ch: '120363400297473298@newsletter',
}

global.limit = {
	free: 15,
	premium: 999,
	vip: 9999
}

global.money = {
	free: 10000,
	premium: 1000000,
	vip: 10000000
}

global.mess = {
	key: 'Apikey mu telah habis silahkan kunjungi\nhttps://my.hitori.pw',
	owner: 'ʏᴀ ᴋᴀᴋ, ᴇɴɢᴀᴋ ʙɪsᴀ ʏᴀɴɢ ɪɴɪ, ғɪᴛᴜʀ ʜᴀɴʏᴀ ᴋʜᴜsᴜs ᴏᴡɴᴇʀ!',
admin: 'ʜᴀʀᴜs ᴊᴀᴅɪ ᴀᴅᴍɪɴ ɢʀᴏᴜᴘ ᴅᴜʟᴜ ʙᴀʀᴜ ʙɪsᴀ ᴘᴀᴋᴀɪ ғɪᴛᴜʀ ɪɴɪ!',
botAdmin: 'ʙᴏᴛ ʜᴀʀᴜs ᴊᴀᴅɪ ᴀᴅᴍɪɴ ᴅᴜʟᴜ ʙᴀʀᴜ ʙɪsᴀ ᴍᴇɴᴊᴀʟᴀɴᴋᴀɴ ғɪᴛᴜʀ ɪɴɪ!',
group: 'ʏᴀ ᴋᴀᴋ, ғɪᴛᴜʀ ɪɴɪ ʙɪsᴀ ᴅɪɢᴜɴᴀᴋᴀɴ ʜᴀɴʏᴀ ᴅɪ ɢʀᴏᴜᴘ ʏᴀ!',
private: 'ғɪᴛᴜʀ ɪɴɪ ʜᴀʀᴜs ᴅɪᴋɪʀɪᴍ ᴅɪ ᴄʜᴀᴛ ᴘʀɪᴠᴀᴛᴇ, ᴛɪᴅᴀᴋ ʙɪsᴀ ᴅɪ ɢʀᴏᴜᴘ!',
limit: 'ʏᴀ ᴋᴀᴋ, ʟɪᴍɪᴛ ᴀɴᴅᴀ ᴛᴇʟᴀʜ ʜᴀʙɪs. ᴛᴜɴɢɢᴜ ʟᴀɢɪ ᴀᴛᴀᴜ ᴜᴘɢʀᴀᴅᴇ ᴜsᴇʀ ᴘʀᴇᴍɪᴜᴍ ʙɪsᴀ ʟᴀɢɪ!',
prem: 'ғɪᴛᴜʀ ɪɴɪ ᴋʜᴜsᴜs ᴜsᴇʀ ᴘʀᴇᴍɪᴜᴍ ᴅᴜʟᴜ, ʏᴀ ᴋᴀᴋ!',
wait: 'ʟᴏᴀᴅɪɴɢ ᴅɪᴘʀᴏsᴇs... ᴛᴜɴɢɢᴜ sᴇᴋᴇᴊᴀᴘ ʏᴀ!',
error: 'ᴀᴅᴀ ʏᴀɴɢ sᴀʟᴀʜ ᴅᴀɴ ᴛɪᴅᴀᴋ ʙᴇʀʜᴀsɪʟ, ᴄᴏʙᴀ ʟᴀɢɪ ᴀᴛᴀᴜ ʟᴀᴘᴏʀᴋᴀɴ ᴏᴡɴᴇʀ!',
done: 'sᴜᴄᴄᴇss! ғɪᴛᴜʀ ᴛᴇʟᴀʜ ᴅɪᴘʀᴏsᴇs ᴅᴇɴɢᴀɴ ʙᴀɪᴋ, ʏᴀ!'
}

global.APIs = {
	hitori: 'https://api.hitori.pw',
}
global.APIKeys = {
	'https://api.hitori.pw': 'htrkey-77eb83c0eeb39d40',
	geminiApikey: ['AIzaSyD0lkGz6ZhKi_MHSSmJcCX3wXoDZhELPaQ','AIzaSyDnBPd_EhBfr73NssnThVQZYiKZVhGZewU','AIzaSyA94OZD-0V4quRbzPb2j75AuzSblPHE75M','AIzaSyB5aTYbUg2VQ0oXr5hdJPN8AyLJcmM84-A','AIzaSyB1xYZ2YImnBdi2Bh-If_8lj6rvSkabqlA']
}

// Lainnya

global.badWords = ['tolol','goblok','asu','pantek','kampret','ngentot','jancok','kontol','memek','lonte']
global.chatLength = 1000

//~~~~~~~~~~~~~~~< PROCESS >~~~~~~~~~~~~~~~\\

let file = require.resolve(__filename)
fs.watchFile(file, () => {
	fs.unwatchFile(file)
	console.log(chalk.redBright(`Update ${__filename}`))
	delete require.cache[file]
	require(file)
});
