const toMs = (h) => h * 60 * 60 * 1000;
const rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const now = () => Date.now();

const RPG = {
  inited: false,
  bootstrap() {
    global.db ||= {};
    global.db.rpg ||= {
      players: {},          
      guilds: {},          
      trades: {},          
      raids: {},    
      story: {},          
      questions: [],        
      lastRandomEvent: 0
    };
    if (!RPG.inited) {
      RPG._startLoops();
      RPG.inited = true;
      console.log('✅ RPG module initialized');
    }
  },

  _startLoops() {
    setInterval(() => {
      const P = global.db.rpg.players;
      for (const jid in P) {
        const p = P[jid];
        if (!p.staminaMax) p.staminaMax = 120;
        if (!p.stamina) p.stamina = 100;
        p.stamina = clamp(p.stamina + 2, 0, p.staminaMax);

        if (p.autobattle?.on && now() - (p.autobattle.last || 0) > 60 * 1000) {
          RPG._autoHunt(jid, p);
          p.autobattle.last = now();
        }

        if (!p.cooldowns) p.cooldowns = {};
        for (const k in p.cooldowns) {
          if (p.cooldowns[k] <= now()) delete p.cooldowns[k];
        }
      }
    }, 60 * 1000);
  },

  _newPlayer({ name, job, race }) {
    const jobs = {
      Warrior: { hp: 140, mp: 40, atk: 16, def: 10 },
      Mage:    { hp: 90,  mp: 100, atk: 22, def: 5  },
      Rogue:   { hp: 110, mp: 60,  atk: 18, def: 7  },
      Cleric:  { hp: 120, mp: 80,  atk: 12, def: 9  }
    };
    const base = jobs[job] || jobs.Warrior;

    return {
      name, job, race,
      level: 1, exp: 0,
      hp: base.hp, mp: base.mp,
      atk: base.atk, def: base.def,
      stamina: 100, staminaMax: 120,
      gold: 100, diamond: 0, token: 0,
      inv: [],
      equip: { weapon: null, armor: null },
      skills: [
        { id: 'power_strike', name: 'Power Strike', cd: 60, mp: 10, scale: 1.5 },
        { id: 'guard', name: 'Guard', cd: 45, mp: 8, defUp: 5, dur: 3 }
      ],
      cooldowns: {},
      pet: null,
      guild: null,
      autobattle: { on: false, last: 0 },
      lastDaily: 0,
    };
  },

  _monsters: [
    { id: 'slime',  name: 'Slime',  hp: 35,  atk: 6,  gold: [8,14],  exp: [4,7],  drop: [{ id:'goo', name:'Goo', qty:[1,2] }] },
    { id: 'goblin', name: 'Goblin', hp: 60,  atk: 10, gold: [15,25], exp: [8,12], drop: [{ id:'fang', name:'Fang', qty:[1,2] }] },
    { id: 'orc',    name: 'Orc',    hp: 110, atk: 14, gold: [22,38], exp: [14,20],drop: [{ id:'horn', name:'Horn', qty:[1,1] }] }
  ],

  _bosses: [
    { id:'wyrm', name:'Ancient Wyrm', hp: 2500, atk: 48, def: 10, gold:[200,380], exp:[120,180], drop:[{id:'wyrm_scale',name:'Wyrm Scale',qty:[1,2]}] }
  ],

  _shop: [
    { id:'sword1', name:'Bronze Sword', type:'weapon', atk: +5, price: 80 },
    { id:'armor1', name:'Leather Armor', type:'armor', def: +5, price: 80 },
    { id:'potion', name:'Potion', type:'consumable', hp:+60, price: 25 },
    { id:'ether',  name:'Ether',  type:'consumable', mp:+40, price: 25 },
    { id:'ring',   name:'💍 Cincin Pernikahan', type:'special', effect:'marry', price: 5000 }
],
  _getP(jid) { return global.db.rpg.players[jid]; },
  _ensureP(jid) { return (global.db.rpg.players[jid] ||= null); },
  _save() {
    if (global.db?.write) global.db.write(global.db);
    if (global.DATABASE?.write) global.DATABASE.write(global.db);
  },

  _lvlUp(p, m, ctx) {
    const need = p.level * 30;
    while (p.exp >= need) {
      p.exp -= need;
      p.level++;
      p.atk += 2; p.def += 2;
      p.hp = Math.max(p.hp, 80) + 10;
      p.mp = Math.max(p.mp, 30) + 8;
    }
  },

  _calcEquip(p) {
    let atk = p.atk, def = p.def, hp = 0, mp = 0;
    if (p.equip.weapon) atk += (p.equip.weapon.atk || 0);
    if (p.equip.armor)  def += (p.equip.armor.def || 0);
    return { atk, def, hp, mp };
  },

  _giveItem(p, item, qty=1) {
    const found = p.inv.find(it => it.id === item.id);
    if (found) found.qty += qty;
    else p.inv.push({ ...item, qty });
  },

  _consume(p, id) {
    const it = p.inv.find(i => i.id === id && i.qty > 0);
    if (!it) return { ok:false, msg:'Item tidak ada' };
    if (it.type !== 'consumable') return { ok:false, msg:'Bukan item consumable' };
    it.qty -= 1;
    p.hp += it.hp || 0; p.mp += it.mp || 0;
    p.hp = clamp(p.hp, 0, 200); p.mp = clamp(p.mp, 0, 200);
    return { ok:true, msg:`Menggunakan ${it.name}` };
  },

  _autoHunt(jid, p) {
    if (p.stamina < 8) return;
    const mob = RPG._monsters[rand(0, RPG._monsters.length-1)];
    let mhp = mob.hp, dmgTaken = 0;
    const eq = RPG._calcEquip(p);
    const pdmg = Math.max(1, eq.atk - rand(0,3));
    const mdmg = Math.max(1, mob.atk - Math.floor(eq.def/3));

    mhp -= pdmg; dmgTaken += mdmg;

    if (mhp <= 0) {
      const g = rand(...mob.gold), e = rand(...mob.exp);
      p.gold += g; p.exp += e;
      p.stamina -= 8;
      if (mob.drop?.length) {
        const d = mob.drop[0]; const q = rand(...d.qty);
        RPG._giveItem(p, { id:d.id, name:d.name, type:'material' }, q);
      }
      RPG._lvlUp(p);
    } else {
      p.hp = clamp(p.hp - dmgTaken, 0, 9999);
      p.stamina -= 8;
      if (p.hp <= 0) {
        p.hp = 50; p.gold = Math.max(0, p.gold - 10);
      }
    }
  },
  async route(command, m, ctx) {
    const { Mane, text = '', args = [], prefix } = ctx;

    switch (command) {

      case 'rpgstart': {
        if (RPG._getP(m.sender)) return m.reply('Kamu sudah punya karakter.');
        if (!text) return m.reply(`Format: ${prefix+command} Nama|Job|Ras\nContoh: ${prefix+command} Arjuna|Warrior|Elf`);
        const [name, job, race] = text.split('|').map(v=>v?.trim()).filter(Boolean);
        if (!name || !job || !race) return m.reply('Format salah. Pakai Nama|Job|Ras');

        const p = RPG._newPlayer({ name, job, race });
        global.db.rpg.players[m.sender] = p;
        RPG._save();
        return m.reply(`🎉 Karakter dibuat!\n🧝 Nama: ${name}\n⚔️ Job: ${job}\n🌍 Ras: ${race}\nKetik *${prefix}profile*`);
      }
      case 'profile': {
        const p = RPG._getP(m.sender);
        if (!p) return m.reply(`Belum punya karakter. Ketik ${prefix}rpgstart`);
        const eq = RPG._calcEquip(p);
        const pet = p.pet ? `${p.pet.name} (${p.pet.type})` : '-';
        const guild = p.guild ? (global.db.rpg.guilds[p.guild]?.name || p.guild) : '-';
        return m.reply(
`🧝 *Profil*
Nama: ${p.name}
Job/Ras: ${p.job}/${p.race}
Level: ${p.level} | EXP: ${p.exp}
HP/MP: ${p.hp}/${p.mp}
ATK/DEF: ${eq.atk}/${eq.def}
💰 Gold: ${p.gold}, 💎 ${p.diamond}, 🪙 ${p.token}
⚡ Stamina: ${p.stamina}/${p.staminaMax}
🐾 Pet: ${pet}
🏰 Guild: ${guild}`
        );
      }

      case 'inventory':
      case 'inv': {
        const p = RPG._getP(m.sender);
        if (!p) return m.reply(`Buat karakter dulu: ${prefix}rpgstart`);
        if (!p.inv.length) return m.reply('Inventory kosong.');
        const lines = p.inv.map((it,i)=>`${i+1}. ${it.name} x${it.qty} ${it.type==='weapon'?'(ATK+'+it.atk+')':''}${it.type==='armor'?'(DEF+'+it.def+')':''}`);
        return m.reply(`🎒 *Inventory*\n`+lines.join('\n'));
      }

      case 'use': {
        const p = RPG._getP(m.sender);
        if (!p) return m.reply('Belum punya karakter.');
        if (!text) return m.reply(`Format: ${prefix+command} <itemId>`);
        const res = RPG._consume(p, text.trim());
        RPG._save();
        return m.reply(res.ok ? `✅ ${res.msg}` : `❌ ${res.msg}`);
      }

      case 'equip': {
        const p = RPG._getP(m.sender);
        if (!p) return m.reply('Belum punya karakter.');
        if (!text) return m.reply(`Format: ${prefix+command} <itemId>`);
        const it = p.inv.find(i => i.id === text.trim() && i.qty>0);
        if (!it) return m.reply('Item tidak ada.');
        if (it.type === 'weapon') p.equip.weapon = it;
        else if (it.type === 'armor') p.equip.armor = it;
        else return m.reply('Hanya weapon/armor yang bisa di-equip.');
        RPG._save();
        return m.reply(`✅ Equip ${it.name} berhasil.`);
      }
      case 'skills':
      case 'skill': {
        const p = RPG._getP(m.sender);
        if (!p) return m.reply('Belum punya karakter.');
        if (!p.skills?.length) return m.reply('Belum ada skill.');
        const s = p.skills.map(v=>{
          const cdLeft = Math.max(0, (p.cooldowns[v.id]||0)-now())/1000|0;
          return `• ${v.name} (CD ${v.cd}s) ${cdLeft?`→ ${cdLeft}s`:''}`;
        }).join('\n');
        return m.reply(`✨ *Skills*\n${s}`);
      }
      case 'hunt': {
        const p = RPG._getP(m.sender);
        if (!p) return m.reply('Buat karakter dulu.');
        if (p.stamina < 10) return m.reply('⚡ Stamina tidak cukup.');

        const mob = RPG._monsters[rand(0, RPG._monsters.length-1)];
        let mhp = mob.hp;
        const eq = RPG._calcEquip(p);
        let log = [`Menemukan *${mob.name}* (HP ${mob.hp})`];
        let turns = rand(2,3);
        while (turns-- > 0 && mhp > 0) {
          const pdmg = Math.max(1, eq.atk + rand(0,4));
          const mdmg = Math.max(1, mob.atk - Math.floor(eq.def/3));
          mhp -= pdmg; p.hp = clamp(p.hp - mdmg, 0, 9999);
          log.push(`Kamu menyerang ${pdmg}, diterima ${mdmg}`);
        }

        p.stamina -= 10;

        if (mhp <= 0) {
          const g = rand(...mob.gold), e = rand(...mob.exp);
          p.gold += g; p.exp += e;
          if (mob.drop?.length) {
            const d = mob.drop[0]; const q = rand(...d.qty);
            RPG._giveItem(p, { id:d.id, name:d.name, type:'material' }, q);
            log.push(`Drop: ${d.name} x${q}`);
          }
          log.push(`🎉 Menang! Gold +${g}, EXP +${e}`);
          RPG._lvlUp(p, m, ctx);
        } else {
          if (p.hp <= 0) {
            p.hp = 50; p.gold = Math.max(0, p.gold - 10);
            log.push('💀 Kamu tumbang! Gold -10');
          } else log.push('Pertarungan terhenti.');
        }

        RPG._save();
        return m.reply(`⚔️ *Hunt*\n`+log.join('\n'));
      }
      case 'pvp': {
        const target = m.mentionedJid?.[0];
        if (!target) return m.reply(`Tag musuh: ${prefix+command} @user`);
        const p1 = RPG._getP(m.sender), p2 = RPG._getP(target);
        if (!p1 || !p2) return m.reply('Keduanya harus punya karakter.');

        const e1 = RPG._calcEquip(p1), e2 = RPG._calcEquip(p2);
        const d1 = Math.max(1, e1.atk - Math.floor(e2.def/2)) + (p1.pet?.atk||0);
        const d2 = Math.max(1, e2.atk - Math.floor(e1.def/2)) + (p2.pet?.atk||0);

        p1.hp = clamp(p1.hp - d2, 0, 9999);
        p2.hp = clamp(p2.hp - d1, 0, 9999);

        let outcome = 'Seri!';
        if (p1.hp <= 0 && p2.hp > 0) outcome = `${p2.name} menang!`;
        else if (p2.hp <= 0 && p1.hp > 0) outcome = `${p1.name} menang!`;

        RPG._save();
        return m.reply(
`🤺 *PvP*
${p1.name} vs ${p2.name}
Damage: ${d1} / ${d2}
HP tersisa: ${p1.hp} / ${p2.hp}
Hasil: ${outcome}`
        );
      }

      case 'raid': {
        const sub = (args[0]||'').toLowerCase();
        if (sub === 'start') {
          const id = 'raid_'+Date.now();
          const boss = RPG._bosses[0];
          global.db.rpg.raids[id] = { id, boss: JSON.parse(JSON.stringify(boss)), hits: {}, started: now() };
          RPG._save();
          return m.reply(`🐉 Raid dimulai! ID: ${id}\nBoss: ${boss.name} (HP ${boss.hp})\nJoin: ${prefix}raid join ${id}`);
        }
        if (sub === 'join') {
          const id = args[1];
          const room = global.db.rpg.raids[id];
          if (!room) return m.reply('Room tidak ditemukan.');
          room.hits[m.sender] ||= 0;
          RPG._save();
          return m.reply(`✅ ${RPG._getP(m.sender)?.name||'Kamu'} bergabung ke raid ${id}. Ketik: ${prefix}raid hit ${id}`);
        }
        if (sub === 'hit') {
          const id = args[1];
          const room = global.db.rpg.raids[id];
          if (!room) return m.reply('Room tidak ditemukan.');
          if (!room.hits[m.sender]) return m.reply('Join dulu room-nya.');
          const p = RPG._getP(m.sender);
          if (!p) return m.reply('Buat karakter dulu.');
          const eq = RPG._calcEquip(p);
          const dmg = Math.max(5, eq.atk + rand(3,8) + (p.pet?.atk||0));
          room.boss.hp = Math.max(0, room.boss.hp - dmg);
          room.hits[m.sender] += dmg;
          let msg = `💥 Kamu memukul ${room.boss.name} sebesar ${dmg}. Sisa HP: ${room.boss.hp}`;
          if (room.boss.hp <= 0) {
            const score = Object.entries(room.hits).sort((a,b)=>b[1]-a[1]);
            const top = score[0];
            for (const [jid, hit] of score) {
              const shareG = rand(...room.boss.gold)/score.length|0;
              const shareE = rand(...room.boss.exp)/score.length|0;
              const pl = RPG._getP(jid); if (!pl) continue;
              pl.gold += shareG; pl.exp += shareE;
              if (jid === top[0]) {
                pl.diamond += 1;
              }
            }
            delete global.db.rpg.raids[id];
            msg += `\n🏆 Boss tumbang! Reward dibagi. MVP: ${RPG._getP(top[0])?.name||'-'} (+1 💎)`;
          }
          RPG._save();
          return m.reply(msg);
        }
        return m.reply(
`Raid usage:
• ${prefix}raid start
• ${prefix}raid join <id>
• ${prefix}raid hit <id>`);
      }
      case 'autobattle': {
        const p = RPG._getP(m.sender);
        if (!p) return m.reply('Buat karakter dulu.');
        const sub = (args[0]||'').toLowerCase();
        if (sub === 'on')  { p.autobattle.on = true;  RPG._save(); return m.reply('🔁 Auto-battle ON'); }
        if (sub === 'off') { p.autobattle.on = false; RPG._save(); return m.reply('⏹️ Auto-battle OFF'); }
        return m.reply(`Pakai: ${prefix}autobattle on/off`);
      }
      case 'daily': {
        const p = RPG._getP(m.sender);
        if (!p) return m.reply('Buat karakter dulu.');
        if (now() - p.lastDaily < 24*60*60*1000) return m.reply('⏳ Ambil lagi besok.');
        p.lastDaily = now(); p.gold += 120; p.diamond += 1; p.token += 1;
        RPG._save();
        return m.reply('🎁 Daily: +120 Gold, +1 💎, +1 🪙');
      }
      case 'story': {
        const step = global.db.rpg.story[m.sender] || 0;
        const lines = [
          'Bab 1: Desa diserang goblin. Kalahkan 1 Goblin (hunt) lalu balik lagi.',
          'Bab 2: Cari Wyrm Scale (dari raid) untuk tempa senjata.',
          'Bab 3: Bergabung ke guild dan kalahkan Wyrm bersama.'
        ];
        if (!lines[step]) return m.reply('🎉 Story selesai!');
        const p = RPG._getP(m.sender); if (!p) return m.reply('Buat karakter dulu.');
        let ok = false;
        if (step === 0) ok = p.gold >= 20;
        if (step === 1) ok = p.inv.some(i=>i.id==='wyrm_scale');
        if (step === 2) ok = p.guild != null;

        let msg = `📖 ${lines[step]}\n`;
        if (ok) { global.db.rpg.story[m.sender] = step+1; msg += '\n✅ Progress naik bab!'; }
        RPG._save();
        return m.reply(msg);
      }
      case 'shop': {
        const list = RPG._shop.map(it=>`• ${it.name} — ${it.price} Gold (${it.id})`).join('\n');
        return m.reply(`🏪 *Shop*\n${list}\n\nBeli: ${prefix}buy <id>\nJual: ${prefix}sell <id> <qty>`);
      }

      case 'buy': {
        const p = RPG._getP(m.sender);
        if (!p) return m.reply('Buat karakter dulu.');
        const id = args[0]; if (!id) return m.reply(`Pakai: ${prefix}buy <id>`);
        const it = RPG._shop.find(x=>x.id===id);
        if (!it) return m.reply('Item tidak ada.');
        if (p.gold < it.price) return m.reply('Gold kurang.');
        p.gold -= it.price;
        RPG._giveItem(p, { id:it.id, name:it.name, type:it.type, atk:it.atk, def:it.def, hp:it.hp, mp:it.mp }, 1);
        RPG._save();
        return m.reply(`✅ Beli ${it.name} berhasil.`);
      }

      case 'sell': {
        const p = RPG._getP(m.sender);
        if (!p) return m.reply('Buat karakter dulu.');
        const [id, qraw] = args;
        const qty = parseInt(qraw||'1');
        if (!id) return m.reply(`Pakai: ${prefix}sell <id> <qty>`);
        const it = p.inv.find(x=>x.id===id && x.qty>=qty);
        if (!it) return m.reply('Item tidak cukup.');
        const base = RPG._shop.find(x=>x.id===id);
        const price = base ? Math.max(1, Math.floor(base.price*0.6)) : 15;
        it.qty -= qty;
        p.gold += price*qty;
        if (it.qty<=0) p.inv = p.inv.filter(x=>x.qty>0);
        RPG._save();
        return m.reply(`🪙 Jual ${it.name} x${qty} → +${price*qty} Gold`);
      }

      case 'craft': {
        const p = RPG._getP(m.sender);
        if (!p) return m.reply('Buat karakter dulu.');
        // Contoh: goo + fang -> Dagger (+6 atk)
        const has = (id, q=1) => p.inv.find(x=>x.id===id && x.qty>=q);
        if (has('goo',1) && has('fang',1)) {
          has('goo',1).qty -= 1; has('fang',1).qty -= 1;
          RPG._giveItem(p, { id:'dagger2', name:'Hunter Dagger', type:'weapon', atk:+6 }, 1);
          p.inv = p.inv.filter(x=>x.qty>0);
          RPG._save();
          return m.reply('🛠️ Craft berhasil: Hunter Dagger (+6 ATK)');
        }
        return m.reply('Bahan kurang. Butuh: Goo + Fang');
      }
      case 'guild': {
        const sub = (args[0]||'').toLowerCase();
        const p = RPG._getP(m.sender);
        if (!p) return m.reply('Buat karakter dulu.');
        if (sub === 'create') {
          const name = args.slice(1).join(' ').trim();
          if (!name) return m.reply(`Pakai: ${prefix}guild create <nama>`);
          if (p.guild) return m.reply('Kamu sudah di guild.');
          const gid = 'g'+Date.now();
          global.db.rpg.guilds[gid] = { id:gid, name, leader:m.sender, members:[m.sender], bank:0 };
          p.guild = gid; RPG._save();
          return m.reply(`🏰 Guild "${name}" dibuat!`);
        }
        if (sub === 'join') {
          const gid = args[1];
          const g = global.db.rpg.guilds[gid];
          if (!g) return m.reply('Guild tidak ada.');
          if (p.guild) return m.reply('Kamu sudah di guild.');
          g.members.push(m.sender); p.guild = gid; RPG._save();
          return m.reply(`✅ Bergabung ke guild ${g.name}`);
        }
        if (sub === 'leave') {
          if (!p.guild) return m.reply('Kamu tidak di guild.');
          const g = global.db.rpg.guilds[p.guild];
          g.members = g.members.filter(j=>j!==m.sender);
          p.guild = null; RPG._save();
          return m.reply('Keluar guild.');
        }
        if (sub === 'info') {
          if (!p.guild) return m.reply('Tidak di guild.');
          const g = global.db.rpg.guilds[p.guild];
          return m.reply(`🏰 ${g.name}\nLeader: ${RPG._getP(g.leader)?.name||g.leader}\nAnggota: ${g.members.length}\nBank: ${g.bank}`);
        }
        return m.reply(`Guild: create/join/leave/info`);
      }
      case 'leaderboard':
      case 'top': {
        const arr = Object.values(global.db.rpg.players)
          .map(x=>({ name:x.name, level:x.level, gold:x.gold, power:x.atk+x.def+(x.pet?.atk||0) }))
          .sort((a,b)=> b.level - a.level || b.power - a.power || b.gold - a.gold)
          .slice(0,10);
        let teks = `🏆 *Leaderboard*\n`;
        arr.forEach((v,i)=> teks += `${i+1}. ${v.name} — Lv ${v.level} | Power ${v.power} | Gold ${v.gold}\n`);
        return m.reply(teks);
      }
      case 'trade': {
        const sub = (args[0]||'').toLowerCase();
        if (sub==='offer') {
          const target = m.mentionedJid?.[0];
          const itemId = args[2]; const qty = parseInt(args[3]||'1');
          const p = RPG._getP(m.sender); const pt = RPG._getP(target);
          if (!target || !itemId) return m.reply(`Pakai: ${prefix}trade offer @user <itemId> <qty>`);
          if (!p || !pt) return m.reply('Keduanya harus punya karakter.');
          const it = p.inv.find(i=>i.id===itemId && i.qty>=qty);
          if (!it) return m.reply('Item kamu tidak cukup.');
          const id='tr'+Date.now();
          global.db.rpg.trades[id] = { id, from:m.sender, to:target, item:{id:it.id,name:it.name,type:it.type, atk:it.atk,def:it.def,hp:it.hp,mp:it.mp}, qty };
          RPG._save();
          return m.reply(`📦 Offer dibuat: ${it.name} x${qty}\n${pt.name||target} terima dengan: ${prefix}trade accept ${id}`);
        }
        if (sub==='accept') {
          const id = args[1]; const tr = global.db.rpg.trades[id];
          if (!tr) return m.reply('Trade tidak ada.');
          if (tr.to !== m.sender) return m.reply('Bukan untukmu.');
          const pFrom = RPG._getP(tr.from); const pTo = RPG._getP(tr.to);
          const it = pFrom.inv.find(i=>i.id===tr.item.id && i.qty>=tr.qty);
          if (!it) { delete global.db.rpg.trades[id]; return m.reply('Penjual sudah tidak punya item itu.'); }
          it.qty -= tr.qty; if (it.qty<=0) pFrom.inv = pFrom.inv.filter(x=>x.qty>0);
          RPG._giveItem(pTo, tr.item, tr.qty);
          delete global.db.rpg.trades[id];
          RPG._save();
          return m.reply('✅ Trade sukses.');
        }
        return m.reply(`Trade: offer/accept`);
      }
      case 'gsay': {
        const p = RPG._getP(m.sender);
        if (!p?.guild) return m.reply('Kamu tidak di guild.');
        const g = global.db.rpg.guilds[p.guild];
        const textMsg = args.join(' ').trim();
        if (!textMsg) return m.reply(`Pakai: ${prefix}gsay <pesan>`);
        // kirim ke semua member (hidetag)
        const mentions = g.members;
        await ctx.Mane.sendMessage(m.chat, { text: `🏰 [Guild ${g.name}] ${p.name}: ${textMsg}`, mentions });
        return;
      }
      case 'adoptpet': {
        const p = RPG._getP(m.sender);
        if (!p) return m.reply('Buat karakter dulu.');
        if (p.pet) return m.reply('Kamu sudah punya pet.');
        const types = [
          { type:'wolf', name:'Fen', atk:3, def:1 },
          { type:'hawk', name:'Ari', atk:2, def:2 }
        ];
        p.pet = types[rand(0,types.length-1)];
        RPG._save();
        return m.reply(`🐾 Mengadopsi pet: ${p.pet.name} (${p.pet.type}) (+ATK ${p.pet.atk}, +DEF ${p.pet.def})`);
      }
      case 'explore': {
        const p = RPG._getP(m.sender);
        if (!p) return m.reply('Buat karakter dulu.');
        if (p.stamina < 12) return m.reply('⚡ Stamina tidak cukup.');
        p.stamina -= 12;
        const roll = rand(1,100);
        if (roll <= 55) {
          const gold = rand(20,45); p.gold += gold;
          RPG._save(); return m.reply(`🗺️ Menjelajah... menemukan ${gold} Gold!`);
        } else if (roll <= 80) {
          RPG._giveItem(p, { id:'relic', name:'Ancient Relic', type:'material' }, 1);
          RPG._save(); return m.reply('🗺️ Kamu menemukan *Ancient Relic*!');
        } else {
          const mob = { name:'Bandit', hp:60, atk:12, gold:[25,35], exp:[10,16] };
          const eq = RPG._calcEquip(p);
          const pdmg = Math.max(1, eq.atk + rand(0,5));
          const mdmg = Math.max(1, mob.atk - Math.floor(eq.def/3));
          p.hp = clamp(p.hp - mdmg, 0, 9999);
          const g = rand(...mob.gold); const e = rand(...mob.exp);
          p.gold += g; p.exp += e;
          RPG._lvlUp(p);
          RPG._save();
          return m.reply(`⚔️ Disergap *${mob.name}*! Kamu serang ${pdmg}, kena ${mdmg}\nReward: +${g} Gold, +${e} EXP`);
        }
      }
      case 'roll': {
        const p = RPG._getP(m.sender);
        if (!p) return m.reply('Buat karakter dulu.');
        const n = rand(1,6);
        const reward = n>=5 ? 30 : n>=3 ? 10 : 0;
        p.gold += reward;
        RPG._save();
        return m.reply(`🎲 Dadu: ${n} → +${reward} Gold`);
      }

      case 'stamina': {
        const p = RPG._getP(m.sender); if (!p) return m.reply('Buat karakter dulu.');
        return m.reply(`⚡ Stamina: ${p.stamina}/${p.staminaMax}`);
      }

      default: break;
    }
  },

  async maybeRandomEvent(m, ctx) {
    try {
      if (now() - global.db.rpg.lastRandomEvent < 120000) return;
      if (!m.isGroup) return;
      if (Math.random() < 0.04) {
        global.db.rpg.lastRandomEvent = now();
        const t = rand(1,3);
        if (t === 1) {
          await ctx.Mane.sendMessage(m.chat, { text: '✨ Meteor kecil jatuh! Ketik *claimmeteor* untuk ambil shard pertama kali!' });
        } else if (t === 2) {
          await ctx.Mane.sendMessage(m.chat, { text: '🎯 Event Quiz kilat! Jawab benar dapat 50 Gold. Pertanyaan: 2+2*3 = ? (ketik: jawab <angka>)' });
          global.db.rpg.quizAnswer = 8;
        } else {
          await ctx.Mane.sendMessage(m.chat, { text: '🧩 Tebak kata: _W__BOT_ (6 huruf). Jawab: tebak <kata>' });
          global.db.rpg.tebak = 'warbot';
        }
      }
    } catch {}
  },
};
module.exports = RPG;