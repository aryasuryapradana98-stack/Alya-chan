const fs = require('fs')

// Pool waifu/husbando (bisa kamu expand)
const waifuPool = [
  { name: "Rem", rarity: "Epic" },
  { name: "Megumin", rarity: "Legendary", limited: true },
  { name: "Zero Two", rarity: "Rare" },
  { name: "Asuna", rarity: "Legendary" },
  { name: "Hinata", rarity: "Common" },
  { name: "Levi Ackerman", rarity: "Epic" },
  { name: "Gojo Satoru", rarity: "Legendary" },
]
const rarityRate = {
  Common: 60,
  Rare: 25,
  Epic: 10,
  Legendary: 5
}

function getRandomRarity() {
  const roll = Math.floor(Math.random() * 100)
  let sum = 0
  for (let r in rarityRate) {
    sum += rarityRate[r]
    if (roll < sum) return r
  }
  return "Common"
}

function initUser(user) {
  if (!user.waifus) user.waifus = []
  if (!user.inventory) user.inventory = { ring: 0, gold: 0, diamond: 0 }
  return user
}

function getGlobalTakenWaifus() {
  return Object.values(global.db.users || {}).flatMap(u => u.waifus?.filter(w => w.married) || [])
}

module.exports = {
  async gachaWaifu(m, user) {
    initUser(user)
    const rarity = getRandomRarity()
    const taken = getGlobalTakenWaifus()
    const available = waifuPool.filter(w =>
      w.rarity === rarity &&
      !taken.some(v => v.name === w.name)
    )
    if (!available.length) return `⚠️ Semua waifu/husbando *${rarity}* sudah diambil orang lain.`
    let waifu = available[Math.floor(Math.random() * available.length)]
    let data = {
      name: waifu.name,
      rarity: waifu.rarity,
      limited: waifu.limited || false,
      married: false,
      love: 0,
      owner: null,
      level: 1,
      maxLevel: 5
    }
    user.waifus.push(data)
    return `🎉 Kamu mendapatkan waifu/husbando baru!\n\n💖 *${waifu.name}* [${waifu.rarity}]${waifu.limited ? " 🎟️ (Limited)" : ""}`
  },
  async marryWaifu(m, user, name) {
    initUser(user)
    let waifu = user.waifus.find(w => w.name.toLowerCase() === name.toLowerCase())
    if (!waifu) return `❌ Kamu tidak punya ${name}.`
    if (waifu.married) return `💍 Kamu sudah menikah dengan ${waifu.name}.`
    if ((user.inventory.ring || 0) < 1) return `💍 Kamu butuh *Cincin Pernikahan* untuk menikah!`
    waifu.married = true
    waifu.owner = m.sender
    user.inventory.ring--
    return `💖 Selamat! Kamu menikah dengan *${waifu.name}*! Sekarang dia eksklusif hanya untukmu ❤️`
  },
  async interactWaifu(m, user, command) {
    initUser(user)
    let married = user.waifus.filter(w => w.married)
    if (!married.length) return "❌ Kamu belum menikah dengan siapa pun."
    let waifu = married[Math.floor(Math.random() * married.length)]
    let affection = {
      peluk: `${waifu.name} tersipu malu dan memelukmu balik~ ❤️`,
      cium: `${waifu.name} kaget lalu tersenyum malu... 💋`,
      kencan: `${waifu.name} bahagia jalan berdua denganmu 🌸`,
      hadiah: `${waifu.name} menerima hadiahmu dengan senyum manis ✨`
    }
    let gain = (global.eventLoveFestival ? 20 : 10)
    waifu.love += gain

    return `${affection[command]}\n\n💟 Love Point +${gain} (Total: ${waifu.love})`
  },

  async questCouple(m, user) {
    initUser(user)
    let married = user.waifus.filter(w => w.married)
    if (!married.length) return "❌ Kamu butuh pasangan untuk quest eksklusif!"

    let waifu = married[Math.floor(Math.random() * married.length)]
    let reward = { gold: 100, item: "Rare Flower" }
    user.inventory.gold += reward.gold

    return `🌸 Kamu & ${waifu.name} pergi kencan rahasia!\n🎁 Hadiah: +${reward.gold} Gold & item ${reward.item}`
  },

  async evolveWaifu(m, user, name) {
    initUser(user)
    let waifu = user.waifus.find(w => w.name.toLowerCase() === name.toLowerCase())
    if (!waifu) return `❌ Tidak ada ${name} di koleksi kamu.`
    if (!waifu.married) return `❌ Hanya waifu/husbando yang sudah menikah bisa berevolusi.`
    if (waifu.level >= waifu.maxLevel) return `⭐ ${waifu.name} sudah mencapai level max.`

    waifu.level++
    return `⭐ ${waifu.name} berevolusi! Sekarang level ${waifu.level}.`
  },

  async listWaifu(user) {
    initUser(user)
    if (!user.waifus.length) return "❌ Kamu belum punya waifu/husbando."

    let teks = `💖 *Koleksi Waifu/Husbando kamu:*\n\n`
    teks += user.waifus.map((w, i) =>
      `${i + 1}. ${w.name} [${w.rarity}] ${w.married ? `❤️ Married (Love: ${w.love}, Lv ${w.level})` : ''}`
    ).join("\n")
    return teks
  }
}